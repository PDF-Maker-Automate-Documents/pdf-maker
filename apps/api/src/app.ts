import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import multer from "multer";
import swaggerUi from "swagger-ui-express";
import {
  ForbiddenError,
  ValidationError,
  createApiKeySchema,
  createTemplateSchema,
  generatePdfSchema,
  loginSchema,
  previewDraftSchema,
  registerSchema,
  updateTemplateSchema,
} from "@pdf-maker/core";
import type { AppContainer } from "./container.js";
import { asyncHandler, errorHandler, requireAuth, type AuthedRequest } from "./http.js";
import { buildOpenApiDocument } from "./openapi.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"]);

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function parseBody<T>(schema: { parse: (value: unknown) => T }, body: unknown): T {
  try {
    return schema.parse(body);
  } catch (error) {
    throw new ValidationError("Invalid request body", error);
  }
}

function sessionCookie(_token: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

export function createApp(container: AppContainer) {
  const app = express();
  const auth = requireAuth(container);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: container.config.WEB_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "5mb" }));
  app.use(cookieParser());
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(buildOpenApiDocument()));
  app.get("/openapi.json", (_req, res) => {
    res.json(buildOpenApiDocument());
  });

  app.get("/v1/auth/config", (_req, res) => {
    res.json({ success: true, allowPublicSignup: container.config.ALLOW_PUBLIC_SIGNUP });
  });

  app.post(
    "/v1/auth/register",
    asyncHandler(async (req, res) => {
      if (!container.config.ALLOW_PUBLIC_SIGNUP) {
        throw new ForbiddenError("Public signup is disabled");
      }
      const result = await container.services.auth.register(parseBody(registerSchema, req.body));
      res.cookie("pm_session", result.token, sessionCookie(result.token));
      res.status(201).json({ success: true, user: result.user, token: result.token });
    }),
  );

  app.post(
    "/v1/auth/login",
    asyncHandler(async (req, res) => {
      const result = await container.services.auth.login(parseBody(loginSchema, req.body));
      res.cookie("pm_session", result.token, sessionCookie(result.token));
      res.json({ success: true, user: result.user, token: result.token });
    }),
  );

  app.post("/v1/auth/logout", (_req, res) => {
    res.clearCookie("pm_session", { path: "/" });
    res.json({ success: true });
  });

  app.get(
    "/v1/auth/me",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const user = await container.services.auth.me(req.principal!);
      res.json({ success: true, user });
    }),
  );

  app.get(
    "/v1/api-keys",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const keys = await container.services.apiKeys.list(req.principal!.userId);
      res.json({ success: true, keys });
    }),
  );

  app.post(
    "/v1/api-keys",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const body = parseBody(createApiKeySchema, req.body);
      const created = await container.services.apiKeys.create(req.principal!.userId, body.name);
      res.status(201).json({ success: true, key: created.key, raw: created.raw });
    }),
  );

  app.delete(
    "/v1/api-keys/:id",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      await container.services.apiKeys.revoke(req.principal!.userId, param(req.params.id));
      res.json({ success: true });
    }),
  );

  app.get(
    "/v1/templates",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const templates = await container.services.templates.list(req.principal!.userId);
      res.json({ success: true, templates });
    }),
  );

  app.post(
    "/v1/templates",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const template = await container.services.templates.create(
        req.principal!.userId,
        parseBody(createTemplateSchema, req.body),
      );
      res.status(201).json({ success: true, template });
    }),
  );

  app.get(
    "/v1/templates/:id",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const template = await container.services.templates.get(req.principal!.userId, param(req.params.id));
      res.json({ success: true, template });
    }),
  );

  app.patch(
    "/v1/templates/:id",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const template = await container.services.templates.update(
        req.principal!.userId,
        param(req.params.id),
        parseBody(updateTemplateSchema, req.body),
      );
      res.json({ success: true, template });
    }),
  );

  app.delete(
    "/v1/templates/:id",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      await container.services.templates.remove(req.principal!.userId, param(req.params.id));
      res.json({ success: true });
    }),
  );

  app.post(
    "/v1/templates/preview",
    auth,
    asyncHandler(async (req, res) => {
      const body = parseBody(previewDraftSchema, req.body);
      const html = await container.services.pdf.previewDraft(body);
      if (String(req.query.format || "") === "json") {
        res.json({ success: true, html });
        return;
      }
      res.type("html").send(html);
    }),
  );

  app.post(
    "/v1/templates/:id/preview",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const html = await container.services.pdf.previewHtml(
        req.principal!.userId,
        param(req.params.id),
        req.body?.data,
      );
      if (String(req.query.format || "") === "json") {
        res.json({ success: true, html });
        return;
      }
      res.type("html").send(html);
    }),
  );

  app.get(
    "/v1/templates/:id/placeholders",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const placeholders = await container.services.pdf.placeholders(req.principal!.userId, param(req.params.id));
      res.json({ success: true, placeholders });
    }),
  );

  app.post(
    "/v1/pdf",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const input = parseBody(generatePdfSchema, req.body);
      const result = await container.services.pdf.generate(req.principal!.userId, input);
      if (input.output === "binary" && result.buffer) {
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${result.run.id}.pdf"`);
        res.send(result.buffer);
        return;
      }
      res.json({
        success: true,
        run: result.run,
        url: result.url,
        base64: result.base64,
      });
    }),
  );

  app.get(
    "/v1/runs",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const runs = await container.services.pdf.listRuns(req.principal!.userId);
      res.json({ success: true, runs });
    }),
  );

  app.post(
    "/v1/uploads",
    auth,
    upload.single("file"),
    asyncHandler(async (req: AuthedRequest, res) => {
      const file = req.file;
      if (!file) throw new ValidationError("No image file provided");
      if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
        throw new ValidationError("Only JPEG, PNG, GIF, and WebP images are allowed");
      }
      const extension = extname(file.originalname || "").replace(".", "").toLowerCase() || "jpg";
      const key = `images/${req.principal!.userId}/${randomUUID()}.${extension}`;
      const stored = await container.storage.put(key, file.buffer, file.mimetype);
      res.status(201).json({
        success: true,
        result: [{ url: stored.url, name: file.originalname, size: file.size }],
      });
    }),
  );

  app.get(
    "/v1/files/*key",
    asyncHandler(async (req, res) => {
      const raw = req.params.key;
      const key = Array.isArray(raw) ? raw.join("/") : String(raw || "");
      const body = await container.storage.get(key);
      if (!body) {
        res.status(404).json({ success: false, message: "File not found" });
        return;
      }
      const contentType = key.endsWith(".pdf")
        ? "application/pdf"
        : key.endsWith(".png")
          ? "image/png"
          : key.endsWith(".webp")
            ? "image/webp"
            : key.endsWith(".gif")
              ? "image/gif"
              : "image/jpeg";
      res.setHeader("Content-Type", contentType);
      res.send(body);
    }),
  );

  app.use(errorHandler);
  return app;
}
