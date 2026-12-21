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
  NotFoundError,
  ValidationError,
  createApiKeySchema,
  createGoogleDocSchema,
  createTemplateSchema,
  fileKeyOwnedByUser,
  generatePdfSchema,
  googleConnectQuerySchema,
  listRunsQuerySchema,
  listTemplatesQuerySchema,
  loginSchema,
  previewDraftSchema,
  registerSchema,
  updateTemplateSchema,
  webhookSchema,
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

function parseQuery<T>(schema: { parse: (value: unknown) => T }, query: unknown): T {
  try {
    return schema.parse(query);
  } catch (error) {
    throw new ValidationError("Invalid query", error);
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

function contentTypeForKey(key: string): string {
  if (key.endsWith(".pdf")) return "application/pdf";
  if (key.endsWith(".png")) return "image/png";
  if (key.endsWith(".webp")) return "image/webp";
  if (key.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

async function canRegister(container: AppContainer): Promise<boolean> {
  if (container.config.ALLOW_PUBLIC_SIGNUP) return true;
  return (await container.services.auth.userCount()) === 0;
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

  app.get(
    "/v1/auth/config",
    asyncHandler(async (_req, res) => {
      res.json({
        success: true,
        allowPublicSignup: container.config.ALLOW_PUBLIC_SIGNUP,
        canRegister: await canRegister(container),
      });
    }),
  );

  app.post(
    "/v1/auth/register",
    asyncHandler(async (req, res) => {
      if (!(await canRegister(container))) {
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
    "/v1/google/connect",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      if (!container.google) throw new ValidationError("Google Docs is not configured");
      const query = parseQuery(googleConnectQuerySchema, req.query);
      const returnUrl = query.returnUrl || `${container.config.WEB_ORIGIN}/settings`;
      try {
        res.redirect(container.google.connectUrl(req.principal!.userId, returnUrl));
      } catch (error) {
        throw new ValidationError(error instanceof Error ? error.message : "Could not start Google OAuth");
      }
    }),
  );

  app.post(
    "/v1/google/connect",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      if (!container.google) throw new ValidationError("Google Docs is not configured");
      const query = parseQuery(googleConnectQuerySchema, {
        returnUrl: typeof req.body?.returnUrl === "string" ? req.body.returnUrl : undefined,
      });
      const returnUrl = query.returnUrl || `${container.config.WEB_ORIGIN}/settings`;
      try {
        res.json({ success: true, url: container.google.connectUrl(req.principal!.userId, returnUrl) });
      } catch (error) {
        throw new ValidationError(error instanceof Error ? error.message : "Could not start Google OAuth");
      }
    }),
  );

  app.get(
    "/v1/google/callback",
    asyncHandler(async (req, res) => {
      if (!container.google) throw new ValidationError("Google Docs is not configured");
      const code = typeof req.query.code === "string" ? req.query.code : "";
      const state = typeof req.query.state === "string" ? req.query.state : "";
      const fallback = `${container.config.WEB_ORIGIN}/settings`;
      if (!code || !state) {
        res.redirect(`${fallback}?google=error`);
        return;
      }
      try {
        const result = await container.google.handleCallback(code, state);
        const url = new URL(result.returnUrl);
        url.searchParams.set("google", "connected");
        res.redirect(url.toString());
      } catch {
        res.redirect(`${fallback}?google=error`);
      }
    }),
  );

  app.get(
    "/v1/google/status",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      if (!container.google) {
        res.json({
          success: true,
          connected: false,
          email: null,
          oauthConfigured: false,
          dwdConfigured: false,
          mode: null,
        });
        return;
      }
      const status = await container.google.status(req.principal!.userId);
      res.json({ success: true, ...status });
    }),
  );

  app.post(
    "/v1/google/disconnect",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      if (!container.google) throw new ValidationError("Google Docs is not configured");
      await container.google.disconnect(req.principal!.userId);
      res.json({ success: true });
    }),
  );

  app.post(
    "/v1/google/picker-token",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      if (!container.google) throw new ValidationError("Google Docs is not configured");
      const credentials = await container.google.pickerCredentials(req.principal!.userId);
      res.json({ success: true, ...credentials });
    }),
  );

  app.post(
    "/v1/google/docs",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      if (!container.google) throw new ValidationError("Google Docs is not configured");
      const body = parseBody(createGoogleDocSchema, req.body ?? {});
      try {
        const doc = await container.google.createDoc(
          req.principal!.userId,
          body.name || `New Template ${new Date().toISOString()}`,
        );
        res.status(201).json({ success: true, doc });
      } catch (error) {
        throw new ValidationError(error instanceof Error ? error.message : "Could not create Google Doc");
      }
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
      const page = parseQuery(listTemplatesQuerySchema, req.query);
      const result = await container.services.templates.list(req.principal!.userId, page);
      res.json({ success: true, ...result });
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
    asyncHandler(async (req: AuthedRequest, res) => {
      const body = parseBody(previewDraftSchema, req.body);
      const html = await container.services.pdf.previewDraft(req.principal!.userId, body);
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
      const query = parseQuery(listRunsQuerySchema, req.query);
      const result = await container.services.pdf.listRuns(req.principal!.userId, query);
      res.json({ success: true, ...result });
    }),
  );

  app.get(
    "/v1/runs/:id",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const run = await container.services.pdf.getRun(req.principal!.userId, param(req.params.id));
      res.json({ success: true, run });
    }),
  );

  app.get(
    "/v1/webhook",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const webhook = await container.services.webhooks.get(req.principal!.userId);
      res.json({ success: true, webhook });
    }),
  );

  app.put(
    "/v1/webhook",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const body = parseBody(webhookSchema, req.body);
      const webhook = await container.services.webhooks.set(req.principal!.userId, body.url);
      res.json({ success: true, webhook });
    }),
  );

  app.delete(
    "/v1/webhook",
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      await container.services.webhooks.clear(req.principal!.userId);
      res.json({ success: true });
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
    auth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const raw = req.params.key;
      const key = Array.isArray(raw) ? raw.join("/") : String(raw || "");
      if (!fileKeyOwnedByUser(key, req.principal!.userId)) {
        throw new NotFoundError("File not found");
      }
      const body = await container.storage.get(key);
      if (!body) {
        throw new NotFoundError("File not found");
      }
      res.setHeader("Content-Type", contentTypeForKey(key));
      res.send(body);
    }),
  );

  app.use(errorHandler);
  return app;
}
