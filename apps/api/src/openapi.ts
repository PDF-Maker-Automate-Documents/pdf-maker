import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  createApiKeySchema,
  createTemplateSchema,
  generatePdfSchema,
  loginSchema,
  registerSchema,
  updateTemplateSchema,
} from "@pdf-maker/core";

extendZodWithOpenApi(z);

export function buildOpenApiDocument() {
  const registry = new OpenAPIRegistry();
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
    path: "/v1/api-keys",
    request: { body: { content: { "application/json": { schema: createApiKeySchema } } } },
    responses: { 201: { description: "API key created" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/templates",
    request: { body: { content: { "application/json": { schema: createTemplateSchema } } } },
    responses: { 201: { description: "Template created" } },
  });
  registry.registerPath({
    method: "patch",
    path: "/v1/templates/{id}",
    request: { body: { content: { "application/json": { schema: updateTemplateSchema } } } },
    responses: { 200: { description: "Template updated" } },
  });
  registry.registerPath({
    method: "post",
    path: "/v1/pdf",
    request: { body: { content: { "application/json": { schema: generatePdfSchema } } } },
    responses: { 200: { description: "PDF generated" } },
  });

  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: "3.0.3",
    info: { title: "PDF Maker API", version: "0.1.0" },
    servers: [{ url: "/" }],
  });
}
