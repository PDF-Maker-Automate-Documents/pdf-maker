import { describe, expect, it } from "vitest";
import { extractHtmlPlaceholders, flattenTemplateData } from "./placeholders.js";
import { renderPart, renderPreviewHtmlDocument } from "./render.js";
import { validateWysiwygHtmlTemplate } from "./validate.js";
import { buildChartSvg } from "./chart-svg.js";
import { buildConvertApiPageParameters } from "./page-layout.js";

describe("template engine", () => {
  it("renders nunjucks variables", async () => {
    const html = await renderPart("<p>{{ name }}</p>", { name: "Ada" });
    expect(html).toBe("<p>Ada</p>");
  });

  it("extracts placeholders", () => {
    expect(extractHtmlPlaceholders(["Hello {{ customer_name }} {% for item in line_items %}{{ item.name }}{% endfor %}"])).toEqual([
      "customer_name",
      "item.name",
      "line_items",
    ]);
  });

  it("rejects broken templates", async () => {
    const result = await validateWysiwygHtmlTemplate({ bodyHtml: "{{ name" });
    expect(result.ok).toBe(false);
  });

  it("renders a preview document", async () => {
    const html = await renderPreviewHtmlDocument({
      bodyHtml: "<p>{{ name }}</p>",
      data: { name: "Ada" },
      title: "Demo",
    });
    expect(html).toContain("Ada");
    expect(html).toContain("Template Preview");
    expect(html).toContain(".left { flex: 1; padding-left: 0.7cm; padding-right: 0.1cm; }");
    expect(html).toContain(".center { flex: 1; padding-left: 0.1cm; padding-right: 0.1cm; text-align: center; }");
    expect(html).toContain(".right { flex: 1; padding-left: 0.1cm; padding-right: 0.7cm; text-align: right; }");
  });

  it("builds chart svg and convertapi params", () => {
    expect(buildChartSvg([10, 20, 30], { type: "bar" })).toContain("<svg");
    expect(buildConvertApiPageParameters({ pageSize: "A4" }).some((p) => p.Name === "PageSize")).toBe(true);
  });

  it("flattens nested data", () => {
    expect(flattenTemplateData({ customer: { name: "Ada" } })).toEqual({ "customer.name": "Ada" });
  });
});
