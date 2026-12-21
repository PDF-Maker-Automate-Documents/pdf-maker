import type { PageSettings } from "@pdf-maker/core";
import { normalizePageSettings, PAPER_FORMATS } from "../constants/pageSettings";

function parseDimension(value: unknown) {
  if (value == null || value === "") return null;
  const trimmed = String(value).trim();
  if (/^\d+(\.\d+)?(mm|cm|in|px)$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return `${trimmed}mm`;
  }
  return trimmed;
}

function dimensionToNumber(value: string | null) {
  if (!value) return null;
  const match = String(value)
    .trim()
    .match(/^(\d+(?:\.\d+)?)(mm|cm|in|px)$/i);
  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  const toMm: Record<string, number> = {
    mm: 1,
    cm: 10,
    in: 25.4,
    px: 25.4 / 96,
  };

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

export function resolvePageDimensionsPx(settingsInput: Partial<PageSettings> = {}) {
  const { width, height } = resolvePageDimensions(settingsInput);
  const widthMm = dimensionToNumber(parseDimension(width));
  const heightMm = dimensionToNumber(parseDimension(height));
  const mmToPx = 96 / 25.4;

  return {
    widthPx: (widthMm || 0) * mmToPx,
    heightPx: (heightMm || 0) * mmToPx,
  };
}

export function shouldShowCustomOrientationWarning(settingsInput: Partial<PageSettings> = {}) {
  const settings = normalizePageSettings(settingsInput);
  if (settings.pageSize !== "Custom") return false;
  if (settings.orientation === "landscape") return false;

  const width = dimensionToNumber(parseDimension(settings.customWidth));
  const height = dimensionToNumber(parseDimension(settings.customHeight));

  if (width == null || height == null) return false;
  return width > height;
}
