import { resolve } from "node:path";
import {
  ApiKeyService,
  AuthService,
  PdfService,
  TemplateService,
  type DocsProvider,
  type EmailProvider,
  type PdfRenderer,
  type StorageProvider,
} from "@pdf-maker/core";
import { createLocalAuth } from "@pdf-maker/auth-local";
import { connectMongo, createMongoRepositories } from "@pdf-maker/db-mongo";
import { createGoogleDocsProvider, UnconfiguredDocsProvider } from "@pdf-maker/docs-google";
import { createConsoleEmail } from "@pdf-maker/email-console";
import { createSmtpEmail } from "@pdf-maker/email-smtp";
import { createConvertApiRenderer } from "@pdf-maker/renderer-convertapi";
import { createLocalStorage } from "@pdf-maker/storage-local";
import { createS3Storage } from "@pdf-maker/storage-s3";
import { createHtmlRenderPipeline } from "@pdf-maker/template-engine";
import type { AppConfig } from "./config.js";

export interface AppContainer {
  config: AppConfig;
  auth: ReturnType<typeof createLocalAuth>;
  storage: StorageProvider;
  services: {
    auth: AuthService;
    apiKeys: ApiKeyService;
    templates: TemplateService;
    pdf: PdfService;
  };
}

function createStorage(config: AppConfig): StorageProvider {
  if (config.STORAGE_DRIVER === "s3") {
    if (!config.S3_BUCKET || !config.S3_REGION) {
      throw new Error("S3_BUCKET and S3_REGION are required when STORAGE_DRIVER=s3");
    }
    return createS3Storage({
      bucket: config.S3_BUCKET,
      region: config.S3_REGION,
      endpoint: config.S3_ENDPOINT,
      accessKeyId: config.S3_ACCESS_KEY_ID,
      secretAccessKey: config.S3_SECRET_ACCESS_KEY,
      publicBaseUrl: config.S3_PUBLIC_BASE_URL,
    });
  }
  return createLocalStorage({
    rootDir: resolve(process.cwd(), config.DATA_DIR),
    publicBaseUrl: config.PUBLIC_BASE_URL,
  });
}

function createEmail(config: AppConfig): EmailProvider {
  if (config.EMAIL_DRIVER === "smtp") {
    if (!config.SMTP_HOST || !config.SMTP_FROM) {
      throw new Error("SMTP_HOST and SMTP_FROM are required when EMAIL_DRIVER=smtp");
    }
    return createSmtpEmail({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT ?? 587,
      user: config.SMTP_USER,
      pass: config.SMTP_PASS,
      from: config.SMTP_FROM,
    });
  }
  return createConsoleEmail();
}

function createRenderer(config: AppConfig): PdfRenderer {
  return createConvertApiRenderer({ secret: config.CONVERTAPI_SECRET || "" });
}

function createDocs(config: AppConfig): DocsProvider {
  if (config.GOOGLE_SERVICE_ACCOUNT_FILE) {
    return createGoogleDocsProvider({ serviceAccountFile: config.GOOGLE_SERVICE_ACCOUNT_FILE });
  }
  return new UnconfiguredDocsProvider();
}

export async function createContainer(config: AppConfig): Promise<AppContainer> {
  if (config.DATABASE_DRIVER !== "mongo") {
    throw new Error(`Unsupported DATABASE_DRIVER: ${config.DATABASE_DRIVER}`);
  }
  await connectMongo(config.MONGODB_URI);
  const repos = createMongoRepositories();
  const auth = createLocalAuth({ jwtSecret: config.JWT_SECRET, expiresIn: config.JWT_EXPIRES_IN });
  const storage = createStorage(config);
  const email = createEmail(config);
  const templates = new TemplateService(repos.templates);
  const pdf = new PdfService(
    templates,
    repos.runs,
    createRenderer(config),
    createDocs(config),
    storage,
    createHtmlRenderPipeline(),
  );

  return {
    config,
    auth,
    storage,
    services: {
      auth: new AuthService(repos.users, auth, email),
      apiKeys: new ApiKeyService(repos.apiKeys, auth),
      templates,
      pdf,
    },
  };
}
