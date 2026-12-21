import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createLocalAuth } from "@pdf-maker/auth-local";
import { connectMongo, createMongoRepositories, disconnectMongo } from "@pdf-maker/db-mongo";
import { UnconfiguredDocsProvider } from "@pdf-maker/docs-google";
import { createConsoleEmail } from "@pdf-maker/email-console";
import { createLocalStorage } from "@pdf-maker/storage-local";
import { createHtmlRenderPipeline } from "@pdf-maker/template-engine";
import {
  ApiKeyService,
  AuthService,
  PdfService,
  TemplateService,
  WebhookService,
  type PdfRenderer,
} from "@pdf-maker/core";
import { createApp } from "./app.js";
import type { AppContainer } from "./container.js";
import { buildOpenApiDocument } from "./openapi.js";

class FakeRenderer implements PdfRenderer {
  async renderHtml(): Promise<Buffer> {
    return Buffer.from("%PDF-fake");
  }
}

async function createTestContainer(options: {
  mongoUri: string;
  allowPublicSignup?: boolean;
  allowDemoUser?: boolean;
}): Promise<AppContainer> {
  await connectMongo(options.mongoUri);
  const repos = createMongoRepositories();
  const auth = createLocalAuth({ jwtSecret: "test-secret-value-32chars-min" });
  const storage = createLocalStorage({
    rootDir: await mkdtemp(join(tmpdir(), "pdfmaker-api-")),
    publicBaseUrl: "http://localhost:4000",
  });
  const templates = new TemplateService(repos.templates);
  const webhooks = new WebhookService(
    repos.users,
    { randomSecret: () => "webhook-secret", sign: () => "signature" },
    { post: async () => undefined },
  );
  return {
    config: {
      NODE_ENV: "test",
      PORT: 4000,
      WEB_ORIGIN: "http://localhost:5173",
      PUBLIC_BASE_URL: "http://localhost:4000",
      DATABASE_DRIVER: "mongo",
      MONGODB_URI: options.mongoUri,
      AUTH_DRIVER: "local",
      JWT_SECRET: "test-secret-value-32chars-min",
      JWT_EXPIRES_IN: "7d",
      ALLOW_PUBLIC_SIGNUP: options.allowPublicSignup ?? true,
      ALLOW_DEMO_USER: options.allowDemoUser ?? true,
      STORAGE_DRIVER: "local",
      DATA_DIR: "./data",
      EMAIL_DRIVER: "console",
      PDF_RENDERER: "convertapi",
      DOCS_DRIVER: "google",
    },
    auth,
    storage,
    google: null,
    services: {
      auth: new AuthService(repos.users, auth, createConsoleEmail(), {
        allowDemoUser: options.allowDemoUser ?? true,
      }),
      apiKeys: new ApiKeyService(repos.apiKeys, auth),
      templates,
      webhooks,
      pdf: new PdfService(
        templates,
        repos.runs,
        new FakeRenderer(),
        new UnconfiguredDocsProvider(),
        storage,
        createHtmlRenderPipeline(),
        { onRunComplete: (userId, run) => webhooks.dispatch(userId, run) },
      ),
    },
  };
}

describe("api", () => {
  let mongod: MongoMemoryServer;
  let app: ReturnType<typeof createApp>;
  let container: AppContainer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    container = await createTestContainer({ mongoUri: mongod.getUri() });
    app = createApp(container);
  });

  afterAll(async () => {
    await disconnectMongo();
    await mongod.stop();
  });

  it("registers, creates a template, and generates a pdf", async () => {
    const register = await request(app).post("/v1/auth/register").send({
      email: "ada@example.com",
      password: "password123",
      name: "Ada",
    });
    expect(register.status).toBe(201);
    const token = register.body.token as string;

    const created = await request(app)
      .post("/v1/templates")
      .set("Authorization", `Bearer ${token}`)
      .send({ type: "html", name: "Hello" });
    expect(created.status).toBe(201);
    const templateId = created.body.template.id as string;

    const preview = await request(app)
      .post(`/v1/templates/${templateId}/preview`)
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(preview.status).toBe(200);
    expect(preview.text).toContain("INV-2026-0042");

    const pdf = await request(app)
      .post("/v1/pdf")
      .set("Authorization", `Bearer ${token}`)
      .send({ templateId, output: "url" });
    expect(pdf.status).toBe(200);
    expect(pdf.body.url).toContain("/v1/files/");
    const runId = pdf.body.run.id as string;

    const unauthFile = await request(app).get(new URL(pdf.body.url).pathname);
    expect(unauthFile.status).toBe(401);

    const ownerFile = await request(app)
      .get(new URL(pdf.body.url).pathname)
      .set("Authorization", `Bearer ${token}`);
    expect(ownerFile.status).toBe(200);
    expect(ownerFile.headers["content-type"]).toContain("application/pdf");

    const other = await request(app).post("/v1/auth/register").send({
      email: "grace@example.com",
      password: "password123",
      name: "Grace",
    });
    const stolen = await request(app)
      .get(new URL(pdf.body.url).pathname)
      .set("Authorization", `Bearer ${other.body.token}`);
    expect(stolen.status).toBe(404);

    const run = await request(app)
      .get(`/v1/runs/${runId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(run.status).toBe(200);
    expect(run.body.run.id).toBe(runId);

    const pagedRuns = await request(app)
      .get("/v1/runs?limit=1&offset=0")
      .set("Authorization", `Bearer ${token}`);
    expect(pagedRuns.status).toBe(200);
    expect(pagedRuns.body.runs).toHaveLength(1);
    expect(pagedRuns.body.total).toBeGreaterThanOrEqual(1);
    expect(pagedRuns.body.limit).toBe(1);

    const keyRes = await request(app)
      .post("/v1/api-keys")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "ci" });
    expect(keyRes.status).toBe(201);

    const viaKey = await request(app)
      .get("/v1/templates?limit=1&offset=0")
      .set("x-api-key", keyRes.body.raw);
    expect(viaKey.status).toBe(200);
    expect(viaKey.body.templates).toHaveLength(1);
    expect(viaKey.body.total).toBe(1);

    const searched = await request(app)
      .get(`/v1/templates?q=${encodeURIComponent("Hello")}&limit=1&offset=0`)
      .set("Authorization", `Bearer ${token}`);
    expect(searched.status).toBe(200);
    expect(searched.body.total).toBe(1);
    expect(searched.body.templates).toHaveLength(1);
    expect(searched.body.templates[0].id).toBe(templateId);

    const searchedById = await request(app)
      .get(`/v1/templates?q=${encodeURIComponent(templateId)}&limit=10&offset=0`)
      .set("Authorization", `Bearer ${token}`);
    expect(searchedById.status).toBe(200);
    expect(searchedById.body.templates.some((item: { id: string }) => item.id === templateId)).toBe(true);

    const missed = await request(app)
      .get("/v1/templates?q=does-not-exist&limit=10&offset=0")
      .set("Authorization", `Bearer ${token}`);
    expect(missed.status).toBe(200);
    expect(missed.body.total).toBe(0);
    expect(missed.body.templates).toHaveLength(0);

    const otherTemplate = await request(app)
      .post("/v1/templates")
      .set("Authorization", `Bearer ${token}`)
      .send({ type: "html", name: "Other" });
    expect(otherTemplate.status).toBe(201);
    const otherTemplateId = otherTemplate.body.template.id as string;

    const otherPdf = await request(app)
      .post("/v1/pdf")
      .set("Authorization", `Bearer ${token}`)
      .send({ templateId: otherTemplateId, output: "url" });
    expect(otherPdf.status).toBe(200);

    const filteredByTemplate = await request(app)
      .get(`/v1/runs?templateId=${templateId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(filteredByTemplate.status).toBe(200);
    expect(filteredByTemplate.body.total).toBe(1);
    expect(filteredByTemplate.body.runs).toHaveLength(1);
    expect(filteredByTemplate.body.runs[0].templateId).toBe(templateId);

    const filteredByStatus = await request(app)
      .get("/v1/runs?status=success")
      .set("Authorization", `Bearer ${token}`);
    expect(filteredByStatus.status).toBe(200);
    expect(filteredByStatus.body.total).toBeGreaterThanOrEqual(2);
    expect(filteredByStatus.body.runs.every((item: { status: string }) => item.status === "success")).toBe(true);

    const filteredFailed = await request(app)
      .get("/v1/runs?status=failed")
      .set("Authorization", `Bearer ${token}`);
    expect(filteredFailed.status).toBe(200);
    expect(filteredFailed.body.total).toBe(0);
    expect(filteredFailed.body.runs).toHaveLength(0);

    const filteredTogether = await request(app)
      .get(`/v1/runs?templateId=${otherTemplateId}&status=success&limit=10&offset=0`)
      .set("Authorization", `Bearer ${token}`);
    expect(filteredTogether.status).toBe(200);
    expect(filteredTogether.body.total).toBe(1);
    expect(filteredTogether.body.runs[0].templateId).toBe(otherTemplateId);

    const webhook = await request(app)
      .put("/v1/webhook")
      .set("Authorization", `Bearer ${token}`)
      .send({ url: "https://example.com/hooks/pdf" });
    expect(webhook.status).toBe(200);
    expect(webhook.body.webhook.secret).toBe("webhook-secret");
  });

  it("reports public signup status and rejects registration when it is disabled", async () => {
    const openConfig = await request(app).get("/v1/auth/config");
    expect(openConfig.status).toBe(200);
    expect(openConfig.body.allowPublicSignup).toBe(true);
    expect(openConfig.body.canRegister).toBe(true);

    const closedApp = createApp({
      ...container,
      config: { ...container.config, ALLOW_PUBLIC_SIGNUP: false },
    });

    const closedConfig = await request(closedApp).get("/v1/auth/config");
    expect(closedConfig.status).toBe(200);
    expect(closedConfig.body.allowPublicSignup).toBe(false);
    expect(closedConfig.body.canRegister).toBe(false);

    const register = await request(closedApp).post("/v1/auth/register").send({
      email: "closed@example.com",
      password: "password123",
      name: "Closed",
    });
    expect(register.status).toBe(403);
  });

  it("rejects demo login when the demo account is disabled", async () => {
    await request(app).post("/v1/auth/register").send({
      email: "demo@example.com",
      password: "password123",
      name: "Demo User",
    });

    const closedDemoApp = createApp({
      ...container,
      config: { ...container.config, ALLOW_DEMO_USER: false },
      services: {
        ...container.services,
        auth: new AuthService(
          createMongoRepositories().users,
          container.auth,
          createConsoleEmail(),
          { allowDemoUser: false },
        ),
      },
    });

    const login = await request(closedDemoApp).post("/v1/auth/login").send({
      email: "demo@example.com",
      password: "password123",
    });
    expect(login.status).toBe(401);
  });

  it("exposes OpenAPI auth schemes", async () => {
    const document = buildOpenApiDocument();
    expect(document.components?.securitySchemes).toMatchObject({
      ApiKeyAuth: { type: "apiKey", in: "header", name: "x-api-key" },
      BearerAuth: { type: "http", scheme: "bearer" },
      CookieAuth: { type: "apiKey", in: "cookie", name: "pm_session" },
    });
    expect(document.paths?.["/v1/runs/{id}"]).toBeTruthy();
    expect(document.paths?.["/v1/files/{key}"]).toBeTruthy();
  });
});

describe("api bootstrap", () => {
  let mongod: MongoMemoryServer;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const container = await createTestContainer({
      mongoUri: mongod.getUri(),
      allowPublicSignup: false,
    });
    app = createApp(container);
  });

  afterAll(async () => {
    await disconnectMongo();
    await mongod.stop();
  });

  it("allows the first account when signup is closed and the database is empty", async () => {
    const config = await request(app).get("/v1/auth/config");
    expect(config.body.allowPublicSignup).toBe(false);
    expect(config.body.canRegister).toBe(true);

    const first = await request(app).post("/v1/auth/register").send({
      email: "owner@example.com",
      password: "password123",
      name: "Owner",
    });
    expect(first.status).toBe(201);

    const second = await request(app).post("/v1/auth/register").send({
      email: "other@example.com",
      password: "password123",
      name: "Other",
    });
    expect(second.status).toBe(403);
  });
});
