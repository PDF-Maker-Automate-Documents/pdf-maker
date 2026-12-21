import { AppError, NotFoundError, ValidationError } from "../errors.js";
import type { DocsProvider, PdfRenderer, RunRepository, StorageProvider } from "../ports/index.js";
import type { GeneratePdfInput, ListRunsQuery } from "../schemas.js";
import type { PageSettings, PdfOutput, Run, Template } from "../types.js";

export interface HtmlRenderPipeline {
  renderPdfParts(input: {
    bodyHtml: string;
    headerHtml: string;
    footerHtml: string;
    css: string;
    data: Record<string, unknown>;
    settings: PageSettings;
    title?: string;
  }): Promise<{
    bodyHtml: string;
    headerHtml: string;
    footerHtml: string;
    userCss: string;
  }>;
  renderPreview(input: {
    bodyHtml: string;
    headerHtml?: string;
    footerHtml?: string;
    css?: string;
    data?: Record<string, unknown>;
    settings?: Partial<PageSettings>;
    title?: string;
  }): Promise<string>;
  validateHtml(input: {
    bodyHtml: string;
    headerHtml?: string;
    footerHtml?: string;
    sampleData?: Record<string, unknown>;
  }): Promise<{ ok: true } | { ok: false; errors: Array<{ part: string; message: string }> }>;
  extractPlaceholders(parts: string[]): string[];
}

export interface GeneratePdfResult {
  run: Run;
  buffer?: Buffer;
  base64?: string;
  url?: string;
}

export interface PdfServiceOptions {
  onRunComplete?: (userId: string, run: Run) => Promise<void>;
}

const FILE_URL_PATTERN = /((?:https?:\/\/[^"'>\s]+)?\/v1\/files\/([^"'>\s]+))/g;

function mimeFromKey(key: string): string {
  if (key.endsWith(".png")) return "image/png";
  if (key.endsWith(".webp")) return "image/webp";
  if (key.endsWith(".gif")) return "image/gif";
  if (key.endsWith(".pdf")) return "application/pdf";
  return "image/jpeg";
}

export function fileKeyOwnedByUser(key: string, userId: string): boolean {
  const normalized = key.replace(/^\/+/, "");
  return normalized.startsWith(`pdfs/${userId}/`) || normalized.startsWith(`images/${userId}/`);
}

async function inlineOwnedFiles(html: string, userId: string, storage: StorageProvider): Promise<string> {
  const matches = [...html.matchAll(FILE_URL_PATTERN)];
  if (matches.length === 0) return html;

  const replacements = new Map<string, string>();
  for (const match of matches) {
    const full = match[1];
    if (!full || replacements.has(full)) continue;
    let key = match[2] || "";
    try {
      key = decodeURIComponent(key);
    } catch {
      continue;
    }
    if (!fileKeyOwnedByUser(key, userId)) continue;
    const body = await storage.get(key);
    if (!body) continue;
    replacements.set(full, `data:${mimeFromKey(key)};base64,${body.toString("base64")}`);
  }

  let result = html;
  for (const [from, to] of replacements) {
    result = result.split(from).join(to);
  }
  return result;
}

export class PdfService {
  constructor(
    private readonly templates: {
      get(userId: string, id: string): Promise<Template>;
    },
    private readonly runs: RunRepository,
    private readonly renderer: PdfRenderer,
    private readonly docs: DocsProvider,
    private readonly storage: StorageProvider,
    private readonly html: HtmlRenderPipeline,
    private readonly options: PdfServiceOptions = {},
  ) {}

  async previewHtml(
    userId: string,
    templateId: string,
    data?: Record<string, unknown>,
  ): Promise<string> {
    const template = await this.templates.get(userId, templateId);
    if (template.type !== "html" || !template.html) {
      throw new ValidationError("Preview is only available for HTML templates");
    }
    const html = await this.html.renderPreview({
      bodyHtml: template.html.bodyHtml,
      headerHtml: template.html.headerHtml,
      footerHtml: template.html.footerHtml,
      css: template.html.css,
      data: data ?? template.html.sampleData,
      settings: template.html.settings,
      title: template.name,
    });
    return inlineOwnedFiles(html, userId, this.storage);
  }

  async previewDraft(
    userId: string,
    input: {
      bodyHtml: string;
      headerHtml?: string;
      footerHtml?: string;
      css?: string;
      data?: Record<string, unknown>;
      settings?: Partial<PageSettings>;
      title?: string;
    },
  ): Promise<string> {
    const validation = await this.html.validateHtml({
      bodyHtml: input.bodyHtml,
      headerHtml: input.headerHtml,
      footerHtml: input.footerHtml,
      sampleData: input.data,
    });
    if (!validation.ok) {
      throw new ValidationError(validation.errors[0]?.message || "Invalid template", validation.errors);
    }
    const html = await this.html.renderPreview(input);
    return inlineOwnedFiles(html, userId, this.storage);
  }

  async placeholders(userId: string, templateId: string): Promise<string[]> {
    const template = await this.templates.get(userId, templateId);
    if (template.type === "gdoc") {
      if (!template.gdoc?.googleDocId) {
        throw new ValidationError("Google Doc ID is missing");
      }
      return this.docs.listPlaceholders(userId, template.gdoc.googleDocId);
    }
    if (!template.html) {
      return [];
    }
    return this.html.extractPlaceholders([
      template.html.bodyHtml,
      template.html.headerHtml,
      template.html.footerHtml,
    ]);
  }

  async listRuns(
    userId: string,
    query: ListRunsQuery = { limit: 50, offset: 0 },
  ): Promise<{ runs: Run[]; total: number; limit: number; offset: number }> {
    const filters = { templateId: query.templateId, status: query.status };
    const [runs, total] = await Promise.all([
      this.runs.listByUser(userId, query),
      this.runs.countByUser(userId, filters),
    ]);
    return { runs, total, limit: query.limit, offset: query.offset };
  }

  async getRun(userId: string, id: string): Promise<Run> {
    const run = await this.runs.findById(id, userId);
    if (!run) {
      throw new NotFoundError("Run not found");
    }
    return run;
  }

  async generate(userId: string, input: GeneratePdfInput): Promise<GeneratePdfResult> {
    const template = await this.templates.get(userId, input.templateId);
    const output: PdfOutput = input.output ?? "url";
    const run = await this.runs.create({
      userId,
      templateId: template.id,
      templateType: template.type,
      status: "pending",
      output,
    });

    try {
      const buffer = await this.renderTemplate(userId, template, input.data);
      const key = `pdfs/${userId}/${run.id}.pdf`;
      const stored = await this.storage.put(key, buffer, "application/pdf");
      const url = output === "url" ? await this.storage.getUrl(key) : stored.url;
      const updated =
        (await this.runs.update(run.id, {
          status: "success",
          fileKey: key,
          fileUrl: url,
        })) ?? run;

      const completed = { ...updated, status: "success" as const, fileKey: key, fileUrl: url };
      await this.notifyRun(userId, completed);
      return {
        run: completed,
        buffer: output === "binary" ? buffer : undefined,
        base64: output === "base64" ? buffer.toString("base64") : undefined,
        url: output === "url" ? url : undefined,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "PDF generation failed";
      const failed = (await this.runs.update(run.id, { status: "failed", error: message })) ?? {
        ...run,
        status: "failed" as const,
        error: message,
      };
      await this.notifyRun(userId, failed);
      if (error instanceof AppError) throw error;
      throw new AppError(message, 502, "pdf_generation_failed");
    }
  }

  private async notifyRun(userId: string, run: Run): Promise<void> {
    if (!this.options.onRunComplete) return;
    try {
      await this.options.onRunComplete(userId, run);
    } catch {
      // Delivery failures must not fail PDF generation.
    }
  }

  private async renderTemplate(
    userId: string,
    template: Template,
    data?: Record<string, unknown>,
  ): Promise<Buffer> {
    if (template.type === "gdoc") {
      if (!template.gdoc?.googleDocId) {
        throw new ValidationError("Google Doc ID is missing");
      }
      return this.docs.renderDoc(userId, template.gdoc.googleDocId, data ?? template.gdoc.sampleData);
    }

    if (!template.html) {
      throw new ValidationError("HTML template content is missing");
    }

    const payload = data ?? template.html.sampleData;
    const validation = await this.html.validateHtml({
      bodyHtml: template.html.bodyHtml,
      headerHtml: template.html.headerHtml,
      footerHtml: template.html.footerHtml,
      sampleData: payload,
    });
    if (!validation.ok) {
      throw new ValidationError(validation.errors[0]?.message || "Invalid template", validation.errors);
    }

    const parts = await this.html.renderPdfParts({
      bodyHtml: template.html.bodyHtml,
      headerHtml: template.html.headerHtml,
      footerHtml: template.html.footerHtml,
      css: template.html.css,
      data: payload,
      settings: template.html.settings,
      title: template.name,
    });

    return this.renderer.renderHtml(
      {
        bodyHtml: await inlineOwnedFiles(parts.bodyHtml, userId, this.storage),
        headerHtml: await inlineOwnedFiles(parts.headerHtml, userId, this.storage),
        footerHtml: await inlineOwnedFiles(parts.footerHtml, userId, this.storage),
        css: await inlineOwnedFiles(parts.userCss, userId, this.storage),
      },
      template.html.settings,
    );
  }
}
