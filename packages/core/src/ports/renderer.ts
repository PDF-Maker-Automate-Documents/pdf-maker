import type { PageSettings } from "../types.js";

export interface HtmlRenderInput {
  bodyHtml: string;
  headerHtml?: string;
  footerHtml?: string;
  css?: string;
}

export interface PdfRenderer {
  renderHtml(input: HtmlRenderInput, page: PageSettings): Promise<Buffer>;
}
