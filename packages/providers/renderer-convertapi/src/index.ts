import { randomUUID } from "node:crypto";
import type { HtmlRenderInput, PageSettings, PdfRenderer } from "@pdf-maker/core";
import { buildConvertApiPageParameters } from "@pdf-maker/template-engine";

export interface ConvertApiRendererOptions {
  secret: string;
  fetchImpl?: typeof fetch;
}

export class ConvertApiRenderer implements PdfRenderer {
  constructor(private readonly options: ConvertApiRendererOptions) {}

  async renderHtml(input: HtmlRenderInput, page: PageSettings): Promise<Buffer> {
    if (!this.options.secret) {
      throw new Error("CONVERTAPI_SECRET is not configured");
    }

    const form = new FormData();
    form.append(
      "File",
      new Blob([input.bodyHtml], { type: "text/html" }),
      `template-${randomUUID()}.html`,
    );
    if (input.css?.trim()) form.append("UserCss", input.css);
    if (input.headerHtml?.trim()) form.append("Header", input.headerHtml);
    if (input.footerHtml?.trim()) form.append("Footer", input.footerHtml);

    const params = new URLSearchParams({
      Auth: this.options.secret,
      FileName: `template-${randomUUID()}.pdf`,
      Background: "false",
      RespectViewport: "false",
      ConversionDelay: "5",
    });
    for (const { Name, Value } of buildConvertApiPageParameters(page)) {
      params.set(Name, String(Value));
    }

    const url = new URL("https://v2.convertapi.com/convert/html/to/pdf");
    url.searchParams.set("token", this.options.secret);
    for (const [name, value] of params) {
      url.searchParams.set(name, value);
    }

    const fetchImpl = this.options.fetchImpl ?? fetch;
    const response = await fetchImpl(url, { method: "POST", body: form });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`ConvertAPI failed (${response.status}): ${text.slice(0, 300)}`);
    }

    const data = (await response.json()) as { Files?: Array<{ FileData?: string }> };
    const fileData = data.Files?.[0]?.FileData;
    if (!fileData) {
      throw new Error("ConvertAPI did not return a PDF file");
    }
    return Buffer.from(fileData, "base64");
  }
}

export function createConvertApiRenderer(options: ConvertApiRendererOptions): PdfRenderer {
  return new ConvertApiRenderer(options);
}
