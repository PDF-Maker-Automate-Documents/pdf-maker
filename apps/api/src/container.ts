import { accessSync, constants } from "node:fs";
import { resolve } from "node:path";
import {
  ApiKeyService,
  AuthService,
  PdfService,
  TemplateService,
  WebhookService,
  type DocsProvider,
  type EmailProvider,
  type PdfRenderer,
  type StorageProvider,
} from "@pdf-maker/core";
import { createLocalAuth } from "@pdf-maker/auth-local";
import { connectMongo, createMongoRepositories } from "@pdf-maker/db-mongo";
import {
  createGoogleDocsRuntime,
  UnconfiguredDocsProvider,
  type GoogleDocsRuntime,
} from "@pdf-maker/docs-google";
import { createConsoleEmail } from "@pdf-maker/email-console";
import { createSmtpEmail } from "@pdf-maker/email-smtp";
import { createConvertApiRenderer } from "@pdf-maker/renderer-convertapi";
import { createLocalStorage } from "@pdf-maker/storage-local";
import { createS3Storage } from "@pdf-maker/storage-s3";
import { createHtmlRenderPipeline } from "@pdf-maker/template-engine";
import type { AppConfig } from "./config.js";
import { webhookSigner, webhookTransport } from "./webhooks.js";

export interface AppContainer {
  config: AppConfig;
  auth: ReturnType<typeof createLocalAuth>;
  storage: StorageProvider;
  google: GoogleDocsRuntime | null;
  services: {
    auth: AuthService;
    apiKeys: ApiKeyService;
    templates: TemplateService;
    pdf: PdfService;
    webhooks: WebhookService;
  };
}

function oauthConfigured(config: AppConfig): boolean {
  return Boolean(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET);
}

function dwdConfigured(config: AppConfig): boolean {
  return Boolean(config.GOOGLE_SERVICE_ACCOUNT_FILE && config.GOOGLE_IMPERSONATE_USER);
}

export function assertAdapterConfig(config: AppConfig): void {
  if (config.STORAGE_DRIVER === "s3" && (!config.S3_BUCKET || !config.S3_REGION)) {
    throw new Error("S3_BUCKET and S3_REGION are required when STORAGE_DRIVER=s3");
  }
  if (config.EMAIL_DRIVER === "smtp" && (!config.SMTP_HOST || !config.SMTP_FROM)) {
    throw new Error("SMTP_HOST and SMTP_FROM are required when EMAIL_DRIVER=smtp");
  }
  if (config.PDF_RENDERER !== "convertapi") {
    throw new Error(`Unsupported PDF_RENDERER: ${config.PDF_RENDERER}`);
  }
  if (config.DOCS_DRIVER !== "google" && config.DOCS_DRIVER !== "none") {
    throw new Error(`Unsupported DOCS_DRIVER: ${config.DOCS_DRIVER}`);
  }
  if (dwdConfigured(config) && config.GOOGLE_SERVICE_ACCOUNT_FILE) {
    try {
      accessSync(config.GOOGLE_SERVICE_ACCOUNT_FILE, constants.R_OK);
    } catch {
      throw new Error(`GOOGLE_SERVICE_ACCOUNT_FILE is not readable: ${config.GOOGLE_SERVICE_ACCOUNT_FILE}`);
    }
  }
  if (config.NODE_ENV !== "production") return;

  if (config.PDF_RENDERER === "convertapi" && !config.CONVERTAPI_SECRET) {
    throw new Error("CONVERTAPI_SECRET is required in production when PDF_RENDERER=convertapi");
  }
  if (config.DOCS_DRIVER === "google") {
    if (!oauthConfigured(config) && !dwdConfigured(config)) {
      throw new Error(
        "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or GOOGLE_SERVICE_ACCOUNT_FILE plus GOOGLE_IMPERSONATE_USER, are required in production when DOCS_DRIVER=google",
      );
    }
    if (config.GOOGLE_SERVICE_ACCOUNT_FILE && !config.GOOGLE_IMPERSONATE_USER) {
      throw new Error("GOOGLE_IMPERSONATE_USER is required when using a Google service account");
    }
  }
}

function createStorage(config: AppConfig): StorageProvider {
  if (config.STORAGE_DRIVER === "s3") {
    return createS3Storage({
      bucket: config.S3_BUCKET!,
      region: config.S3_REGION!,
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
    return createSmtpEmail({
      host: config.SMTP_HOST!,
      port: config.SMTP_PORT ?? 587,
      user: config.SMTP_USER,
      pass: config.SMTP_PASS,
      from: config.SMTP_FROM!,
    });
  }
  return createConsoleEmail();
}

function createRenderer(config: AppConfig): PdfRenderer {
  if (config.PDF_RENDERER === "convertapi") {
    return createConvertApiRenderer({ secret: config.CONVERTAPI_SECRET || "" });
  }
  throw new Error(`Unsupported PDF_RENDERER: ${config.PDF_RENDERER}`);
}

export async function createContainer(config: AppConfig): Promise<AppContainer> {
  if (config.DATABASE_DRIVER !== "mongo") {
    throw new Error(`Unsupported DATABASE_DRIVER: ${config.DATABASE_DRIVER}`);
  }
  assertAdapterConfig(config);
  await connectMongo(config.MONGODB_URI);
  const repos = createMongoRepositories();
  const auth = createLocalAuth({ jwtSecret: config.JWT_SECRET, expiresIn: config.JWT_EXPIRES_IN });
  const storage = createStorage(config);
  const email = createEmail(config);
  const google =
    config.DOCS_DRIVER === "google"
      ? createGoogleDocsRuntime({
          clientId: config.GOOGLE_CLIENT_ID,
          clientSecret: config.GOOGLE_CLIENT_SECRET,
          redirectUri: config.GOOGLE_REDIRECT_URI || `${config.PUBLIC_BASE_URL}/v1/google/callback`,
          apiKey: config.GOOGLE_API_KEY,
          tokenSecret: config.GOOGLE_TOKEN_SECRET || config.JWT_SECRET,
          stateSecret: config.JWT_SECRET,
          webOrigin: config.WEB_ORIGIN,
          users: repos.users,
          serviceAccountFile: config.GOOGLE_SERVICE_ACCOUNT_FILE,
          impersonateUser: config.GOOGLE_IMPERSONATE_USER,
        })
      : null;
  const docs: DocsProvider = google ?? new UnconfiguredDocsProvider();
  const templates = new TemplateService(repos.templates, docs);
  const webhooks = new WebhookService(repos.users, webhookSigner, webhookTransport);
  const pdf = new PdfService(
    templates,
    repos.runs,
    createRenderer(config),
    docs,
    storage,
    createHtmlRenderPipeline(),
    {
      onRunComplete: (userId, run) => webhooks.dispatch(userId, run),
    },
  );

  return {
    config,
    auth,
    storage,
    google,
    services: {
      auth: new AuthService(repos.users, auth, email, { allowDemoUser: config.ALLOW_DEMO_USER }),
      apiKeys: new ApiKeyService(repos.apiKeys, auth),
      templates,
      pdf,
      webhooks,
    },
  };
}
