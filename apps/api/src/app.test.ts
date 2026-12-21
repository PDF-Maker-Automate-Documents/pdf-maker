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
    const container: AppContainer = {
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
});
