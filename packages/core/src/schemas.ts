import { z } from "zod";
import { DEFAULT_PAGE_SETTINGS } from "./types.js";

export const pageSettingsSchema = z
  .object({
    pageSize: z.string().default(DEFAULT_PAGE_SETTINGS.pageSize),
    orientation: z.enum(["portrait", "landscape"]).default("portrait"),
    customWidth: z.string().default(DEFAULT_PAGE_SETTINGS.customWidth),
    customHeight: z.string().default(DEFAULT_PAGE_SETTINGS.customHeight),
    marginTop: z.number().default(DEFAULT_PAGE_SETTINGS.marginTop),
    marginRight: z.number().default(DEFAULT_PAGE_SETTINGS.marginRight),
    marginBottom: z.number().default(DEFAULT_PAGE_SETTINGS.marginBottom),
    marginLeft: z.number().default(DEFAULT_PAGE_SETTINGS.marginLeft),
    marginUnit: z.enum(["mm", "px", "cm", "in"]).default("mm"),
    printBackground: z.boolean().default(true),
    displayHeaderFooter: z.boolean().default(false),
    textDirection: z.enum(["ltr", "rtl"]).default("ltr"),
  })
  .default(DEFAULT_PAGE_SETTINGS);

export const htmlContentSchema = z.object({
  bodyHtml: z.string().default(""),
  headerHtml: z.string().default(""),
  footerHtml: z.string().default(""),
  css: z.string().default(""),
  sampleData: z.record(z.unknown()).default({}),
  settings: pageSettingsSchema,
});

export const gdocContentSchema = z.object({
  googleDocId: z.string().default(""),
  name: z.string().optional(),
  url: z.string().optional(),
  sampleData: z.record(z.unknown()).default({}),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(80),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(80),
});

export const createHtmlTemplateSchema = z.object({
  type: z.literal("html"),
  name: z.string().min(1).max(120),
  html: htmlContentSchema.optional(),
});

export const createGdocTemplateSchema = z.object({
  type: z.literal("gdoc"),
  name: z.string().min(1).max(120),
  gdoc: gdocContentSchema.optional(),
});

export const createGoogleDocSchema = z.object({
  name: z.string().min(1).max(120).optional(),
});

export const googleConnectQuerySchema = z.object({
  returnUrl: z.string().url().optional(),
});

export const createTemplateSchema = z.discriminatedUnion("type", [
  createHtmlTemplateSchema,
  createGdocTemplateSchema,
]);

export const updateTemplateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  html: htmlContentSchema.partial().optional(),
  gdoc: gdocContentSchema.partial().optional(),
});

export const previewDraftSchema = z.object({
  bodyHtml: z.string().default(""),
  headerHtml: z.string().optional(),
  footerHtml: z.string().optional(),
  css: z.string().optional(),
  data: z.record(z.unknown()).optional(),
  settings: pageSettingsSchema.optional(),
  title: z.string().optional(),
});

export const generatePdfSchema = z.object({
  templateId: z.string().min(1),
  data: z.record(z.unknown()).optional(),
  output: z.enum(["url", "base64", "binary"]).default("url"),
});

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const listTemplatesQuerySchema = listQuerySchema.extend({
  q: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export const listRunsQuerySchema = listQuerySchema.extend({
  templateId: z.string().min(1).optional(),
  status: z.enum(["pending", "success", "failed"]).optional(),
});

export const webhookSchema = z.object({
  url: z.string().url(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type GeneratePdfInput = z.infer<typeof generatePdfSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
export type ListTemplatesQuery = z.infer<typeof listTemplatesQuerySchema>;
export type ListRunsQuery = z.infer<typeof listRunsQuerySchema>;
export type WebhookInput = z.infer<typeof webhookSchema>;
export type CreateGoogleDocInput = z.infer<typeof createGoogleDocSchema>;
export type GoogleConnectQuery = z.infer<typeof googleConnectQuerySchema>;
