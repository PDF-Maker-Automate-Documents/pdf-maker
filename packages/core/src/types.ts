export type TemplateType = "html" | "gdoc";
export type PdfOutput = "url" | "base64" | "binary";
export type RunStatus = "pending" | "success" | "failed";

export interface Principal {
  userId: string;
  email: string;
}

export interface GoogleConnection {
  id: string;
  email: string;
  refreshTokenEnc: string;
  updatedAt: Date;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  webhookUrl?: string | null;
  webhookSecret?: string | null;
  google?: GoogleConnection | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListPage {
  limit: number;
  offset: number;
}

export interface TemplateListFilters {
  q?: string;
}

export interface TemplateListQuery extends ListPage, TemplateListFilters {}

export interface RunListFilters {
  templateId?: string;
  status?: RunStatus;
}

export interface RunListQuery extends ListPage, RunListFilters {}

export interface PublicWebhook {
  url: string | null;
  hasSecret: boolean;
}

export const DEMO_USER_EMAIL = "demo@example.com";

export interface PublicGoogleStatus {
  connected: boolean;
  email: string | null;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  google: PublicGoogleStatus;
}

export interface ApiKey {
  id: string;
  userId: string;
  name: string;
  prefix: string;
  hash: string;
  lastUsedAt: Date | null;
  createdAt: Date;
}

export interface PublicApiKey {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: Date | null;
  createdAt: Date;
}

export interface PageSettings {
  pageSize: string;
  orientation: "portrait" | "landscape";
  customWidth: string;
  customHeight: string;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  marginUnit: "mm" | "px" | "cm" | "in";
  printBackground: boolean;
  displayHeaderFooter: boolean;
  textDirection: "ltr" | "rtl";
}

export interface HtmlTemplateContent {
  bodyHtml: string;
  headerHtml: string;
  footerHtml: string;
  css: string;
  sampleData: Record<string, unknown>;
  settings: PageSettings;
}

export interface GdocTemplateContent {
  googleDocId: string;
  name?: string;
  url?: string;
  sampleData: Record<string, unknown>;
}

export interface GoogleDocRef {
  id: string;
  name: string;
  url: string;
}

export interface Template {
  id: string;
  userId: string;
  type: TemplateType;
  name: string;
  html?: HtmlTemplateContent;
  gdoc?: GdocTemplateContent;
  createdAt: Date;
  updatedAt: Date;
}

export interface Run {
  id: string;
  userId: string;
  templateId: string;
  templateType: TemplateType;
  status: RunStatus;
  output: PdfOutput;
  fileKey?: string;
  fileUrl?: string;
  error?: string;
  createdAt: Date;
}

export interface StoredFile {
  key: string;
  url: string;
  contentType: string;
  size: number;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  pageSize: "A4",
  orientation: "portrait",
  customWidth: "210mm",
  customHeight: "297mm",
  marginTop: 10,
  marginRight: 10,
  marginBottom: 10,
  marginLeft: 10,
  marginUnit: "mm",
  printBackground: true,
  displayHeaderFooter: false,
  textDirection: "ltr",
};
