import nunjucks from "nunjucks";
import type { PageSettings } from "@pdf-maker/core";
import { registerFilters } from "./filters.js";
import {
  GOOGLE_FONTS_CSS_URL,
  getPageMargins,
  getSunEditorContentsCss,
  getSunEditorContentsOverrideCss,
  normalizePageSettings,
  remapSystemFontsInCss,
  resolvePageDimensions,
} from "./page-layout.js";

const env = new nunjucks.Environment(null, { autoescape: false, throwOnUndefined: false });
registerFilters(env);

export interface RenderInput {
  bodyHtml: string;
  headerHtml?: string;
  footerHtml?: string;
  css?: string;
  data?: Record<string, unknown>;
  settings?: Partial<PageSettings>;
  title?: string;
  includeSunEditorCss?: boolean;
}

function renderPartAsync(templateString: string, context: Record<string, unknown>): Promise<string> {
  return new Promise((resolve, reject) => {
    env.renderString(templateString || "", context, (err, res) => {
      if (err) reject(err);
      else resolve(res || "");
    });
  });
}

export async function renderPart(templateString: string, context: Record<string, unknown>): Promise<string> {
  if (!templateString) return "";
  return renderPartAsync(templateString, context);
}

function getPdfSurfaceLayoutCss({ isRtl, colorAdjust }: { isRtl: boolean; colorAdjust: string }) {
  return `
    html, body { height: 100%; margin: 0; padding: 0; box-sizing: border-box; direction: ${isRtl ? "rtl" : "ltr"}; -webkit-print-color-adjust: ${colorAdjust}; print-color-adjust: ${colorAdjust}; display: flex; flex-direction: column; }
    *, *::before, *::after { box-sizing: border-box; }
    .se-pdf-surface { box-sizing: border-box; flex: 1; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; padding: 0 !important; font-family: Roboto, Helvetica, sans-serif; }
    .se-pdf-surface > main { flex: 1; display: flex; flex-direction: column; min-height: 0; width: 100%; }
    .se-rtl, .se-rtl * { direction: rtl; }
    .show-only-in-editor { display: none !important; }
  `.trim();
}

async function renderTemplateParts(input: RenderInput) {
  const pageSettings = normalizePageSettings(input.settings);
  const data = input.data && typeof input.data === "object" ? input.data : {};
  const context = { ...data, data };
  const includeSunEditorCss = input.includeSunEditorCss !== false;
  const userCss = includeSunEditorCss ? getSunEditorContentsCss() : "";
  const userCssOverride = includeSunEditorCss ? getSunEditorContentsOverrideCss() : "";

  const [renderedBody, renderedHeader, renderedFooter] = await Promise.all([
    renderPart(input.bodyHtml, context),
    renderPart(input.headerHtml || "", context),
    renderPart(input.footerHtml || "", context),
  ]);

  const dimensions = resolvePageDimensions(pageSettings);
  const margins = getPageMargins(pageSettings);
  const isRtl = pageSettings.textDirection === "rtl";
  const displayHeaderFooter = pageSettings.displayHeaderFooter !== false;
  const colorAdjust = pageSettings.printBackground ? "exact" : "economy";
  const surfaceClasses = [includeSunEditorCss ? "sun-editor-editable" : "se-html-surface", isRtl ? "se-rtl" : ""]
    .filter(Boolean)
    .join(" ");

  return {
    renderedBody,
    renderedHeader: displayHeaderFooter ? renderedHeader : "",
    renderedFooter: displayHeaderFooter ? renderedFooter : "",
    css: remapSystemFontsInCss(input.css || ""),
    userCss,
    userCssOverride,
    pageSettings,
    dimensions,
    margins,
    isRtl,
    displayHeaderFooter,
    colorAdjust,
    surfaceClasses,
    includeSunEditorCss,
    title: input.title == null ? "" : String(input.title),
  };
}

export async function renderFullHtmlDocument(input: RenderInput) {
  const parts = await renderTemplateParts(input);
  const pdfSurfaceLayoutCss = getPdfSurfaceLayoutCss({ isRtl: parts.isRtl, colorAdjust: parts.colorAdjust });
  const noBgClass = parts.pageSettings.printBackground ? "" : " se-pdf-no-background";
  const editorCssBlock = parts.includeSunEditorCss ? `<style>${parts.userCss}\n${parts.userCssOverride}</style>` : "";

  return {
    bodyHtml: `<!DOCTYPE html>
      <html lang="en" dir="${parts.isRtl ? "rtl" : "ltr"}">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>PDF</title>
          <link rel="stylesheet" href="${GOOGLE_FONTS_CSS_URL}" />
          ${editorCssBlock}
          <style>${pdfSurfaceLayoutCss}</style>
          <style>${parts.css}</style>
        </head>
        <body>
          <div class="se-pdf-surface ${parts.surfaceClasses}${noBgClass}" dir="${parts.isRtl ? "rtl" : "ltr"}">
            <main>${parts.renderedBody}</main>
          </div>
        </body>
      </html>`,
    headerHtml: parts.displayHeaderFooter ? `<div dir="${parts.isRtl ? "rtl" : "ltr"}">${parts.renderedHeader}</div>` : "",
    footerHtml: parts.displayHeaderFooter ? `<div dir="${parts.isRtl ? "rtl" : "ltr"}">${parts.renderedFooter}</div>` : "",
    userCss: "",
  };
}

function escapeCssContent(value: string) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\A ")
    .replace(/\r/g, "");
}

function getPreviewHeaderFooterMetadataCss(title = "") {
  const dateLabel = new Date().toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" });
  return `
    #header .pageNumber::before, #footer .pageNumber::before { content: "1"; }
    #header .totalPages::before, #footer .totalPages::before { content: "1"; }
    #header .date::before, #footer .date::before { content: "${escapeCssContent(dateLabel)}"; }
    #header .title::before, #footer .title::before { content: "${escapeCssContent(title)}"; }
  `.trim();
}

function getPreviewOverrideCss({
  isRtl,
  width,
  height,
  margins,
}: {
  isRtl: boolean;
  width: string;
  height: string;
  margins: { top: string; right: string; bottom: string; left: string };
}) {
  const contentMinHeight = `calc(${height} - ${margins.top} - ${margins.bottom})`;
  return `
    html { width: ${width}; height: 100%; min-height: ${height}; padding: ${margins.top} ${margins.right} ${margins.bottom} ${margins.left}; position: relative; display: flex; flex-direction: column; }
    html, body { margin: 0; box-sizing: border-box; background: #fff; direction: ${isRtl ? "rtl" : "ltr"}; }
    body { flex: 1; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: ${contentMinHeight}; }
    *, *::before, *::after { box-sizing: border-box; }
    .show-only-in-editor { display: none !important; }
    .se-rtl, .se-rtl * { direction: rtl; }
    .se-preview-no-background, .se-preview-no-background * { background-color: transparent !important; background-image: none !important; }
    .se-preview-no-background { background-color: #fff !important; }
    .se-preview-body { box-sizing: border-box; flex: 1; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: ${contentMinHeight}; padding: 0 !important; font-family: Roboto, Helvetica, sans-serif; }
    .se-preview-body > main { flex: 1; display: flex; flex-direction: column; width: 100%; min-height: 0; }
    header, footer { font-family: Helvetica, Arial, sans-serif; width: 100%; font-size: 7.6px; line-height: 1.1; text-align: center; position: absolute; overflow: hidden; pointer-events: none; z-index: 2; }
    header { top: 0; left: 0; padding-top: 0.25cm; }
    footer { bottom: 0; left: 0; padding-bottom: 0.25cm; }
    .left { flex: 1; padding-left: 0.7cm; padding-right: 0.1cm; }
    .center { flex: 1; padding-left: 0.1cm; padding-right: 0.1cm; text-align: center; }
    .right { flex: 1; padding-left: 0.1cm; padding-right: 0.7cm; text-align: right; }
  `.trim();
}

export async function renderPreviewHtmlDocument(input: RenderInput, options: { includeEditorCss?: boolean } = {}) {
  const parts = await renderTemplateParts({ ...input, includeSunEditorCss: input.includeSunEditorCss !== false });
  const includeEditorCss = options.includeEditorCss !== false;
  const noBgClass = parts.pageSettings.printBackground ? "" : " se-preview-no-background";
  const headerBand = parts.displayHeaderFooter && String(parts.renderedHeader || "").trim() ? parts.renderedHeader : "";
  const footerBand = parts.displayHeaderFooter && String(parts.renderedFooter || "").trim() ? parts.renderedFooter : "";
  let editorCssBlock = "";
  if (parts.includeSunEditorCss) {
    editorCssBlock = includeEditorCss
      ? `<style>${parts.userCss} ${parts.userCssOverride}</style>`
      : `<style>${parts.userCssOverride}</style>`;
  }

  return `<!DOCTYPE html>
    <html lang="en" dir="${parts.isRtl ? "rtl" : "ltr"}">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Template Preview</title>
        <link rel="stylesheet" href="${GOOGLE_FONTS_CSS_URL}" />
        ${editorCssBlock}
        <style>${getPreviewOverrideCss({ isRtl: parts.isRtl, width: parts.dimensions.width, height: parts.dimensions.height, margins: parts.margins })}</style>
        <style>${getPreviewHeaderFooterMetadataCss(parts.title)}</style>
        <style>${parts.css}</style>
      </head>
      <body>
        <header id="header" dir="${parts.isRtl ? "rtl" : "ltr"}">${headerBand}</header>
        <div class="se-preview-body ${parts.surfaceClasses}${noBgClass}" dir="${parts.isRtl ? "rtl" : "ltr"}"><main>${parts.renderedBody}</main></div>
        <footer id="footer" dir="${parts.isRtl ? "rtl" : "ltr"}">${footerBand}</footer>
      </body>
    </html>`;
}
