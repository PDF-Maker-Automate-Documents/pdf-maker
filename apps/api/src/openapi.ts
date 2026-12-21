import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  createApiKeySchema,
  createGoogleDocSchema,
  createTemplateSchema,
  generatePdfSchema,
  listRunsQuerySchema,
  listTemplatesQuerySchema,
  loginSchema,
  previewDraftSchema,
  registerSchema,
  updateTemplateSchema,
  webhookSchema,
} from "@pdf-maker/core";

extendZodWithOpenApi(z);

const idParam = z.object({ id: z.string() });
const secured: Array<Record<string, string[]>> = [{ ApiKeyAuth: [] }, { BearerAuth: [] }, { CookieAuth: [] }];

export function buildOpenApiDocument() {
  const registry = new OpenAPIRegistry();

  registry.registerComponent("securitySchemes", "ApiKeyAuth", {
    type: "apiKey",
    in: "header",
    name: "x-api-key",
  });
  registry.registerComponent("securitySchemes", "BearerAuth", {
    type: "http",
    scheme: "bearer",
  });
  registry.registerComponent("securitySchemes", "CookieAuth", {
    type: "apiKey",
    in: "cookie",
    name: "pm_session",
  });

  registry.registerPath({
    method: "get",
    path: "/health",
    responses: { 200: { description: "Service health" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/auth/config",
    responses: { 200: { description: "Public auth settings" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/auth/register",
    request: { body: { content: { "application/json": { schema: registerSchema } } } },
    responses: {
      201: { description: "Registered" },
      403: { description: "Public signup is disabled" },
    },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/auth/login",
    request: { body: { content: { "application/json": { schema: loginSchema } } } },
    responses: { 200: { description: "Logged in" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/auth/logout",
    responses: { 200: { description: "Logged out" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/auth/me",
    security: secured,
    responses: { 200: { description: "Current user" }, 401: { description: "Unauthorized" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/google/connect",
    security: secured,
    responses: { 302: { description: "Redirect to Google OAuth" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/google/callback",
    responses: { 302: { description: "OAuth callback" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/google/status",
    security: secured,
    responses: { 200: { description: "Google connection status" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/google/disconnect",
    security: secured,
    responses: { 200: { description: "Google disconnected" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/google/picker-token",
    security: secured,
    responses: { 200: { description: "Drive Picker credentials" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/google/docs",
    security: secured,
    request: { body: { content: { "application/json": { schema: createGoogleDocSchema } } } },
    responses: { 201: { description: "Google Doc created" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/api-keys",
    security: secured,
    responses: { 200: { description: "API keys" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/api-keys",
    security: secured,
    request: { body: { content: { "application/json": { schema: createApiKeySchema } } } },
    responses: { 201: { description: "API key created" } },
  });
  registry.registerPath({
    method: "delete",
    path: "/v1/api-keys/{id}",
    security: secured,
    request: { params: idParam },
    responses: { 200: { description: "API key revoked" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/templates",
    security: secured,
    request: { query: listTemplatesQuerySchema },
    responses: { 200: { description: "Templates" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/templates",
    security: secured,
    request: { body: { content: { "application/json": { schema: createTemplateSchema } } } },
    responses: { 201: { description: "Template created" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/templates/{id}",
    security: secured,
    request: { params: idParam },
    responses: { 200: { description: "Template" } },
  });
  registry.registerPath({
    method: "patch",
    path: "/v1/templates/{id}",
    security: secured,
    request: {
      params: idParam,
      body: { content: { "application/json": { schema: updateTemplateSchema } } },
    },
    responses: { 200: { description: "Template updated" } },
  });
  registry.registerPath({
    method: "delete",
    path: "/v1/templates/{id}",
    security: secured,
    request: { params: idParam },
    responses: { 200: { description: "Template deleted" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/templates/preview",
    security: secured,
    request: { body: { content: { "application/json": { schema: previewDraftSchema } } } },
    responses: { 200: { description: "Draft preview HTML" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/templates/{id}/preview",
    security: secured,
    request: { params: idParam },
    responses: { 200: { description: "Template preview HTML" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/templates/{id}/placeholders",
    security: secured,
    request: { params: idParam },
    responses: { 200: { description: "Template placeholders" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/pdf",
    security: secured,
    request: { body: { content: { "application/json": { schema: generatePdfSchema } } } },
    responses: { 200: { description: "PDF generated" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/runs",
    security: secured,
    request: { query: listRunsQuerySchema },
    responses: { 200: { description: "PDF generation runs" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/runs/{id}",
    security: secured,
    request: { params: idParam },
    responses: { 200: { description: "PDF generation run" }, 404: { description: "Run not found" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/webhook",
    security: secured,
    responses: { 200: { description: "Current webhook" } },
  });
  registry.registerPath({
    method: "put",
    path: "/v1/webhook",
    security: secured,
    request: { body: { content: { "application/json": { schema: webhookSchema } } } },
    responses: { 200: { description: "Webhook saved; secret returned once" } },
  });
  registry.registerPath({
    method: "delete",
    path: "/v1/webhook",
    security: secured,
    responses: { 200: { description: "Webhook removed" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/uploads",
    security: secured,
    responses: { 201: { description: "Image uploaded" } },
  });
  registry.registerPath({
    method: "get",
    path: "/v1/files/{key}",
    security: secured,
    request: { params: z.object({ key: z.string() }) },
    responses: {
      200: { description: "Stored file. Fetch with the same session or API key used to generate it." },
      401: { description: "Unauthorized" },
      404: { description: "File not found" },
    },
  });

  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: "3.0.3",
    info: { title: "PDF Maker API", version: "0.1.0" },
    servers: [{ url: "/" }],
  });
}
