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
  type PdfRenderer,
} from "@pdf-maker/core";
import { createApp } from "./app.js";
import type { AppContainer } from "./container.js";

class FakeRenderer implements PdfRenderer {
  async renderHtml(): Promise<Buffer> {
    return Buffer.from("%PDF-fake");
  }
}

describe("api", () => {
  let mongod: MongoMemoryServer;
  let app: ReturnType<typeof createApp>;
  let container: AppContainer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectMongo(mongod.getUri());
    const repos = createMongoRepositories();
    const auth = createLocalAuth({ jwtSecret: "test-secret-value-32chars-min" });
    const storage = createLocalStorage({
      rootDir: await mkdtemp(join(tmpdir(), "pdfmaker-api-")),
      publicBaseUrl: "http://localhost:4000",
    });
    const templates = new TemplateService(repos.templates);
    container = {
      config: {
        NODE_ENV: "test",
        PORT: 4000,
        WEB_ORIGIN: "http://localhost:5173",
        PUBLIC_BASE_URL: "http://localhost:4000",
        DATABASE_DRIVER: "mongo",
        MONGODB_URI: mongod.getUri(),
        AUTH_DRIVER: "local",
        JWT_SECRET: "test-secret-value-32chars-min",
        JWT_EXPIRES_IN: "7d",
        ALLOW_PUBLIC_SIGNUP: true,
        STORAGE_DRIVER: "local",
        DATA_DIR: "./data",
        EMAIL_DRIVER: "console",
        PDF_RENDERER: "convertapi",
        DOCS_DRIVER: "google",
      },
      auth,
      storage,
      services: {
        auth: new AuthService(repos.users, auth, createConsoleEmail()),
        apiKeys: new ApiKeyService(repos.apiKeys, auth),
        templates,
        pdf: new PdfService(
          templates,
          repos.runs,
          new FakeRenderer(),
          new UnconfiguredDocsProvider(),
          storage,
          createHtmlRenderPipeline(),
        ),
      },
    };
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
    expect(preview.text).toContain("World");

    const pdf = await request(app)
      .post("/v1/pdf")
      .set("Authorization", `Bearer ${token}`)
      .send({ templateId, output: "base64" });
    expect(pdf.status).toBe(200);
    expect(pdf.body.base64).toBeTruthy();

    const keyRes = await request(app)
      .post("/v1/api-keys")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "ci" });
    expect(keyRes.status).toBe(201);

    const viaKey = await request(app)
      .get("/v1/templates")
      .set("x-api-key", keyRes.body.raw);
    expect(viaKey.status).toBe(200);
    expect(viaKey.body.templates).toHaveLength(1);
  });

  it("reports public signup status and rejects registration when it is disabled", async () => {
    const openConfig = await request(app).get("/v1/auth/config");
    expect(openConfig.status).toBe(200);
    expect(openConfig.body.allowPublicSignup).toBe(true);

    const closedApp = createApp({
      ...container,
      config: { ...container.config, ALLOW_PUBLIC_SIGNUP: false },
    });

    const closedConfig = await request(closedApp).get("/v1/auth/config");
    expect(closedConfig.status).toBe(200);
    expect(closedConfig.body.allowPublicSignup).toBe(false);

    const register = await request(closedApp).post("/v1/auth/register").send({
      email: "closed@example.com",
      password: "password123",
      name: "Closed",
    });
    expect(register.status).toBe(403);
  });
});
