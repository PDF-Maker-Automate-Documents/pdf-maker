import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PageSettings } from "@pdf-maker/core";
import { DEFAULT_PAGE_SETTINGS } from "@pdf-maker/core";

export const PAPER_FORMATS: Record<string, { width: string; height: string }> = {
  Letter: { width: "8.5in", height: "11in" },
  Legal: { width: "8.5in", height: "14in" },
  Tabloid: { width: "11in", height: "17in" },
  Ledger: { width: "17in", height: "11in" },
  A0: { width: "33.1in", height: "46.8in" },
  A1: { width: "23.4in", height: "33.1in" },
  A2: { width: "16.5in", height: "23.4in" },
  A3: { width: "11.7in", height: "16.5in" },
  A4: { width: "8.27in", height: "11.7in" },
  A5: { width: "5.8in", height: "8.3in" },
  A6: { width: "4.1in", height: "5.8in" },
};

const CONVERTAPI_PAGE_SIZES = new Set([
  "a0",
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "a6",
  "letter",
  "legal",
  "ledger",
]);

export const GOOGLE_FONTS_CSS_URL =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Anton",
    "family=Bungee",
    "family=Castoro",
    "family=Lato:wght@400;700",
    "family=Lobster",
    "family=Lora:wght@400;700",
    "family=Lusitana:wght@400;700",
    "family=Merriweather:wght@400;700",
    "family=Montserrat:wght@400;700",
    "family=Nerko+One",
    "family=Noto+Sans:wght@400;700",
    "family=Open+Sans:wght@400;700",
    "family=Oswald:wght@400;700",
    "family=Raleway:wght@400;700",
    "family=Roboto+Condensed:wght@400;700",
    "family=Roboto+Mono:wght@400;700",
    "family=Roboto:wght@400;700",
    "family=Sansita+Swashed:wght@400;700",
    "family=Ubuntu:wght@400;700",
    "display=swap",
  ].join("&");

let sunEditorContentsCssCache: string | null = null;
let sunEditorContentsOverrideCssCache: string | null = null;

function stylesDir(): string {
  return join(dirname(fileURLToPath(import.meta.url)), "styles");
}

export function normalizePageSettings(settings: Partial<PageSettings> = {}): PageSettings {
  return { ...DEFAULT_PAGE_SETTINGS, ...settings };
}

function parseDimension(value: unknown): string | null {
  if (value == null || value === "") return null;
  const trimmed = String(value).trim();
  if (/^\d+(\.\d+)?(mm|cm|in|px)$/i.test(trimmed)) return trimmed;
  if (/^\d+(\.\d+)?$/.test(trimmed)) return `${trimmed}mm`;
  return trimmed;
}

function dimensionToMm(value: string): number | null {
  const match = String(value)
    .trim()
    .match(/^(\d+(?:\.\d+)?)(mm|cm|in|px)$/i);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const toMm: Record<string, number> = { mm: 1, cm: 10, in: 25.4, px: 25.4 / 96 };
  return amount * (toMm[unit] || 1);
}

export function resolvePageDimensions(settingsInput: Partial<PageSettings> = {}) {
  const settings = normalizePageSettings(settingsInput);
  let width: string;
  let height: string;

  if (settings.pageSize === "Custom") {
    width = parseDimension(settings.customWidth) || "210mm";
    height = parseDimension(settings.customHeight) || "297mm";
  } else {
    const format = PAPER_FORMATS[settings.pageSize] || PAPER_FORMATS.A4;
    width = format.width;
    height = format.height;
  }

  if (settings.orientation === "landscape") {
    return { width: height, height: width };
  }
  return { width, height };
}

export function getPageMargins(settingsInput: Partial<PageSettings> = {}) {
  const settings = normalizePageSettings(settingsInput);
  const unit = settings.marginUnit || "mm";
  return {
    top: `${settings.marginTop}${unit}`,
    right: `${settings.marginRight}${unit}`,
    bottom: `${settings.marginBottom}${unit}`,
    left: `${settings.marginLeft}${unit}`,
  };
}

function getMarginMm(settingsInput: Partial<PageSettings> = {}) {
  const settings = normalizePageSettings(settingsInput);
  const unit = settings.marginUnit || "mm";
  const toMm = (value: number) => {
    const mm = dimensionToMm(`${value}${unit}`);
    if (mm == null || Number.isNaN(mm)) return 0;
    return Math.max(0, Math.min(500, Math.round(mm)));
  };
  return {
    top: toMm(settings.marginTop),
    right: toMm(settings.marginRight),
    bottom: toMm(settings.marginBottom),
    left: toMm(settings.marginLeft),
  };
}

export function getSunEditorContentsCss(): string {
  if (sunEditorContentsCssCache != null) return sunEditorContentsCssCache;
  try {
    sunEditorContentsCssCache = readFileSync(join(stylesDir(), "suneditor-contents.min.css"), "utf8");
  } catch {
    sunEditorContentsCssCache = "";
  }
  return sunEditorContentsCssCache;
}

export function getSunEditorContentsOverrideCss(): string {
  if (sunEditorContentsOverrideCssCache != null) return sunEditorContentsOverrideCssCache;
  try {
    sunEditorContentsOverrideCssCache = readFileSync(
      join(stylesDir(), "suneditor-contents.override.css"),
      "utf8",
    );
  } catch {
    sunEditorContentsOverrideCssCache = "";
  }
  return sunEditorContentsOverrideCssCache;
}

export function buildConvertApiPageParameters(settingsInput: Partial<PageSettings> = {}) {
  const settings = normalizePageSettings(settingsInput);
  const margins = getMarginMm(settings);
  const pageSizeKey = String(settings.pageSize || "A4").toLowerCase();
  const useNamedSize =
    settings.pageSize !== "Custom" &&
    settings.pageSize !== "Tabloid" &&
    CONVERTAPI_PAGE_SIZES.has(pageSizeKey);

  const parameters: Array<{ Name: string; Value: string | number | boolean }> = [
    { Name: "MarginTop", Value: margins.top },
    { Name: "MarginRight", Value: margins.right },
    { Name: "MarginBottom", Value: margins.bottom },
    { Name: "MarginLeft", Value: margins.left },
    { Name: "Background", Value: settings.printBackground !== false },
  ];

  if (useNamedSize) {
    parameters.push({ Name: "PageSize", Value: pageSizeKey });
    parameters.push({
      Name: "PageOrientation",
      Value: settings.orientation === "landscape" ? "landscape" : "portrait",
    });
  } else {
    const { width, height } = resolvePageDimensions(settings);
    const widthMm = Math.max(10, Math.round(dimensionToMm(width) || 210));
    const heightMm = Math.max(10, Math.round(dimensionToMm(height) || 297));
    parameters.push({ Name: "PageWidth", Value: widthMm });
    parameters.push({ Name: "PageHeight", Value: heightMm });
  }

  return parameters;
}

export function remapSystemFontsInCss(css: string): string {
  if (!css) return "";
  return String(css)
    .replace(/['"]?Times New Roman['"]?/gi, "Lora")
    .replace(/['"]?Helvetica Neue['"]?/gi, "Roboto")
    .replace(/\bGeorgia\b/gi, "Merriweather")
    .replace(/\bArial\b/gi, "Roboto")
    .replace(/\bHelvetica\b/gi, "Roboto")
    .replace(/\bTimes\b/gi, "Lora");
}
