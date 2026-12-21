import { AppError, ValidationError } from "../errors.js";
import type { DocsProvider, PdfRenderer, RunRepository, StorageProvider } from "../ports/index.js";
import type { GeneratePdfInput } from "../schemas.js";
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
    return this.html.renderPreview({
      bodyHtml: template.html.bodyHtml,
      headerHtml: template.html.headerHtml,
      footerHtml: template.html.footerHtml,
      css: template.html.css,
      data: data ?? template.html.sampleData,
      settings: template.html.settings,
      title: template.name,
    });
  }

  async previewDraft(input: {
    bodyHtml: string;
    headerHtml?: string;
    footerHtml?: string;
    css?: string;
    data?: Record<string, unknown>;
    settings?: Partial<PageSettings>;
    title?: string;
  }): Promise<string> {
    const validation = await this.html.validateHtml({
      bodyHtml: input.bodyHtml,
      headerHtml: input.headerHtml,
      footerHtml: input.footerHtml,
      sampleData: input.data,
    });
    if (!validation.ok) {
      throw new ValidationError(validation.errors[0]?.message || "Invalid template", validation.errors);
    }
    return this.html.renderPreview(input);
  }

  async placeholders(userId: string, templateId: string): Promise<string[]> {
    const template = await this.templates.get(userId, templateId);
    if (template.type === "gdoc") {
      if (!template.gdoc?.googleDocId) {
        throw new ValidationError("Google Doc ID is missing");
      }
      return this.docs.listPlaceholders(template.gdoc.googleDocId);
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

  async listRuns(userId: string): Promise<Run[]> {
    return this.runs.listByUser(userId, 50);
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
      const buffer = await this.renderTemplate(template, input.data);
      const key = `pdfs/${userId}/${run.id}.pdf`;
      const stored = await this.storage.put(key, buffer, "application/pdf");
      const url = output === "url" ? await this.storage.getUrl(key) : stored.url;
      const updated =
        (await this.runs.update(run.id, {
          status: "success",
          fileKey: key,
          fileUrl: url,
        })) ?? run;

      return {
        run: { ...updated, status: "success", fileKey: key, fileUrl: url },
        buffer: output === "binary" ? buffer : undefined,
        base64: output === "base64" ? buffer.toString("base64") : undefined,
        url: output === "url" ? url : undefined,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "PDF generation failed";
      await this.runs.update(run.id, { status: "failed", error: message });
      if (error instanceof AppError) throw error;
      throw new AppError(message, 502, "pdf_generation_failed");
    }
  }

  private async renderTemplate(template: Template, data?: Record<string, unknown>): Promise<Buffer> {
    if (template.type === "gdoc") {
      if (!template.gdoc?.googleDocId) {
        throw new ValidationError("Google Doc ID is missing");
      }
      return this.docs.renderDoc(template.gdoc.googleDocId, data ?? template.gdoc.sampleData);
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
        bodyHtml: parts.bodyHtml,
        headerHtml: parts.headerHtml,
        footerHtml: parts.footerHtml,
        css: parts.userCss,
      },
      template.html.settings,
    );
  }
}
