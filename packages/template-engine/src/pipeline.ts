import type { HtmlRenderPipeline } from "@pdf-maker/core";
import type { PageSettings } from "@pdf-maker/core";
import { extractHtmlPlaceholders } from "./placeholders.js";
import { renderFullHtmlDocument, renderPreviewHtmlDocument } from "./render.js";
import { validateWysiwygHtmlTemplate } from "./validate.js";

export function createHtmlRenderPipeline(): HtmlRenderPipeline {
  return {
    renderPdfParts: (input) => renderFullHtmlDocument(input),
    renderPreview: (input) =>
      renderPreviewHtmlDocument({
        bodyHtml: input.bodyHtml,
        headerHtml: input.headerHtml,
        footerHtml: input.footerHtml,
        css: input.css,
        data: input.data,
        settings: input.settings as Partial<PageSettings> | undefined,
        title: input.title,
      }),
    validateHtml: (input) => validateWysiwygHtmlTemplate(input),
    extractPlaceholders: (parts) => extractHtmlPlaceholders(parts),
  };
}
