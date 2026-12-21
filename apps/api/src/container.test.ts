import { describe, expect, it } from "vitest";
import { assertAdapterConfig } from "./container.js";
import type { AppConfig } from "./config.js";

function baseConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    NODE_ENV: "development",
    PORT: 4000,
    WEB_ORIGIN: "http://localhost:5173",
    PUBLIC_BASE_URL: "http://localhost:4000",
    DATABASE_DRIVER: "mongo",
    MONGODB_URI: "mongodb://127.0.0.1:27017/pdfmaker",
    AUTH_DRIVER: "local",
    JWT_SECRET: "test-secret-value-32chars-min",
    JWT_EXPIRES_IN: "7d",
    ALLOW_PUBLIC_SIGNUP: true,
    ALLOW_DEMO_USER: true,
    STORAGE_DRIVER: "local",
    DATA_DIR: "./data",
    EMAIL_DRIVER: "console",
    PDF_RENDERER: "convertapi",
    DOCS_DRIVER: "google",
    ...overrides,
  };
}

describe("adapter config", () => {
  it("allows missing renderer credentials outside production", () => {
    expect(() => assertAdapterConfig(baseConfig())).not.toThrow();
  });

  it("fails production startup when ConvertAPI credentials are missing", () => {
    expect(() =>
      assertAdapterConfig(
        baseConfig({
          NODE_ENV: "production",
          CONVERTAPI_SECRET: "",
          DOCS_DRIVER: "none",
        }),
      ),
    ).toThrow(/CONVERTAPI_SECRET/);
  });

  it("fails production startup when Google credentials are missing", () => {
    expect(() =>
      assertAdapterConfig(
        baseConfig({
          NODE_ENV: "production",
          CONVERTAPI_SECRET: "secret",
          DOCS_DRIVER: "google",
        }),
      ),
    ).toThrow(/GOOGLE_CLIENT_ID/);
  });

  it("allows production Google Docs when OAuth client credentials are set", () => {
    expect(() =>
      assertAdapterConfig(
        baseConfig({
          NODE_ENV: "production",
          CONVERTAPI_SECRET: "secret",
          DOCS_DRIVER: "google",
          GOOGLE_CLIENT_ID: "client-id",
          GOOGLE_CLIENT_SECRET: "client-secret",
        }),
      ),
    ).not.toThrow();
  });

  it("allows HTML-only production when docs driver is none", () => {
    expect(() =>
      assertAdapterConfig(
        baseConfig({
          NODE_ENV: "production",
          CONVERTAPI_SECRET: "secret",
          DOCS_DRIVER: "none",
        }),
      ),
    ).not.toThrow();
  });
});
