import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { z } from "zod";

loadEnv({ path: resolve(process.cwd(), "../../.env") });
loadEnv();

function envBoolean(defaultValue: boolean) {
  return z.preprocess((value) => {
    if (value === undefined || value === "") return defaultValue;
    if (typeof value === "boolean") return value;
    const normalized = String(value).trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(normalized)) return true;
    if (["0", "false", "no", "off"].includes(normalized)) return false;
    return value;
  }, z.boolean());
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  WEB_ORIGIN: z.string().default("http://localhost:5173"),
  PUBLIC_BASE_URL: z.string().default("http://localhost:4000"),
  DATABASE_DRIVER: z.enum(["mongo"]).default("mongo"),
  MONGODB_URI: z.string().min(1),
  AUTH_DRIVER: z.enum(["local"]).default("local"),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default("7d"),
  ALLOW_PUBLIC_SIGNUP: envBoolean(true),
  ALLOW_DEMO_USER: envBoolean(true),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  DATA_DIR: z.string().default("./data"),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PUBLIC_BASE_URL: z.string().optional(),
  EMAIL_DRIVER: z.enum(["console", "smtp"]).default("console"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  PDF_RENDERER: z.enum(["convertapi"]).default("convertapi"),
  CONVERTAPI_SECRET: z.string().optional(),
  DOCS_DRIVER: z.enum(["google", "none"]).default("google"),
  GOOGLE_SERVICE_ACCOUNT_FILE: z.string().optional(),
  GOOGLE_IMPERSONATE_USER: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().optional(),
  GOOGLE_API_KEY: z.string().optional(),
  GOOGLE_TOKEN_SECRET: z.string().optional(),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(overrides: Record<string, string | undefined> = {}): AppConfig {
  const source = { ...process.env, ...overrides };
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Invalid environment: ${issues}`);
  }
  const demoUnset =
    (overrides.ALLOW_DEMO_USER === undefined || overrides.ALLOW_DEMO_USER === "") &&
    (process.env.ALLOW_DEMO_USER === undefined || process.env.ALLOW_DEMO_USER === "");
  if (parsed.data.NODE_ENV === "production" && demoUnset) {
    return { ...parsed.data, ALLOW_DEMO_USER: false };
  }
  return parsed.data;
}
