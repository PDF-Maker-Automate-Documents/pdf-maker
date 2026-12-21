import type { Environment } from "nunjucks";
import QRCode from "qrcode";
import bwipjs from "bwip-js";
import { buildChartSvg, normalizeChartOptions, svgToDataUri } from "./chart-svg.js";

const BARCODE_TYPES = new Set(["code128", "code39", "ean13", "ean8", "upca"]);

function escapeHtmlAttr(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (value === undefined || value === null) return fallback;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes"].includes(normalized)) return true;
  if (["false", "0", "no"].includes(normalized)) return false;
  return fallback;
}

function normalizeScalar(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") throw new Error("QR/barcode value must be a scalar field");
  return String(value).trim();
}

function normalizeFilterOptions(rest: unknown[], defaults: Record<string, unknown> = {}) {
  const args = [...rest];
  if (args.length > 0 && typeof args[args.length - 1] === "function") args.pop();
  if (args.length === 0) return { ...defaults };
  const first = args[0];
  if (first && typeof first === "object" && (first as { __keywords?: boolean }).__keywords) {
    const { __keywords: _kw, ...kwargs } = first as Record<string, unknown>;
    return { ...defaults, ...kwargs };
  }
  if (args.length === 1 && typeof first === "object" && first !== null) {
    return { ...defaults, ...(first as Record<string, unknown>) };
  }
  const [type, style, includeText, width, margin, scale, height, alt] = args;
  const opts = { ...defaults };
  if (type !== undefined) opts.type = type;
  if (style !== undefined) opts.style = style;
  if (includeText !== undefined) opts.includeText = includeText;
  if (width !== undefined) opts.width = width;
  if (margin !== undefined) opts.margin = margin;
  if (scale !== undefined) opts.scale = scale;
  if (height !== undefined) opts.height = height;
  if (alt !== undefined) opts.alt = alt;
  return opts;
}

function buildImgTag(dataUri: string, { alt, style }: { alt: string; style: string }) {
  const safeStyle = style ? ` style="${escapeHtmlAttr(style)}"` : "";
  return `<img src="${escapeHtmlAttr(dataUri)}" alt="${escapeHtmlAttr(alt)}"${safeStyle} />`;
}

export function registerFilters(env: Environment): void {
  env.addFilter("format_date", (value: unknown, format = "YYYY-MM-DD") => {
    const date = value instanceof Date ? value : new Date(String(value ?? ""));
    if (Number.isNaN(date.getTime())) return "";
    if (format === "locale") return date.toLocaleDateString("en-US");
    return date.toISOString().slice(0, 10);
  });

  env.addFilter("currency", (value: unknown, code = "USD") => {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return "";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: String(code) }).format(amount);
  });

  env.addFilter(
    "render_qr",
    function renderQrFilter(this: unknown, value: unknown, ...rest: unknown[]) {
      const callback = rest[rest.length - 1] as (err: Error | null, result?: string) => void;
      (async () => {
        try {
          const options = normalizeFilterOptions(rest);
          const width = clampNumber(options.width, 64, 512, 200);
          const margin = clampNumber(options.margin, 0, 10, 1);
          const text = normalizeScalar(value);
          if (!text) throw new Error("QR code value is empty");
          const dataUri = await QRCode.toDataURL(text, { width, margin });
          callback(
            null,
            buildImgTag(dataUri, {
              alt: options.alt ? String(options.alt) : "QR Code",
              style: options.style ? String(options.style) : "",
            }),
          );
        } catch (error) {
          callback(error as Error);
        }
      })();
    },
    true,
  );

  env.addFilter(
    "render_barcode",
    function renderBarcodeFilter(this: unknown, value: unknown, ...rest: unknown[]) {
      const callback = rest[rest.length - 1] as (err: Error | null, result?: string) => void;
      (async () => {
        try {
          const options = normalizeFilterOptions(rest);
          const type = String(options.type || "code128").toLowerCase();
          if (!BARCODE_TYPES.has(type)) {
            throw new Error(`Unsupported barcode type "${options.type}". Allowed: ${Array.from(BARCODE_TYPES).join(", ")}`);
          }
          const text = normalizeScalar(value);
          if (!text) throw new Error("Barcode value is empty");
          const png = await bwipjs.toBuffer({
            bcid: type,
            text,
            scale: clampNumber(options.scale, 1, 5, 2),
            height: clampNumber(options.height, 5, 40, 10),
            includetext: parseBoolean(options.includeText, true),
          });
          const dataUri = `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
          callback(
            null,
            buildImgTag(dataUri, {
              alt: options.alt ? String(options.alt) : "Barcode",
              style: options.style ? String(options.style) : "",
            }),
          );
        } catch (error) {
          callback(error as Error);
        }
      })();
    },
    true,
  );

  env.addFilter("render_chart", function renderChartFilter(value: unknown, ...rest: unknown[]) {
    const options = normalizeFilterOptions(rest);
    const chartOptions = normalizeChartOptions(options);
    return buildImgTag(svgToDataUri(buildChartSvg(value, chartOptions as unknown as Record<string, unknown>)), chartOptions);
  });
}
