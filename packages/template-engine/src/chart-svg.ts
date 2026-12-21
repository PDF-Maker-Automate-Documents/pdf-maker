const CHART_TYPES = new Set(["bar", "line", "pie", "doughnut"]);
const DEFAULT_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4", "#F97316", "#64748B"];

export interface ChartOptions {
  type: string;
  x: string;
  y: string;
  labels?: string[];
  values?: unknown[];
  width: number;
  height: number;
  title: string;
  colors: string[];
  style: string;
  alt: string;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/'/g, "&apos;");
}

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/[$,%\s]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return NaN;
}

function normalizeColors(raw: unknown): string[] {
  if (Array.isArray(raw) && raw.length > 0) return raw.map((c) => String(c));
  if (typeof raw === "string" && raw.trim()) return [raw.trim()];
  return DEFAULT_COLORS;
}

function normalizeChartData(input: unknown, options: ChartOptions) {
  const xKey = options.x || "label";
  const yKey = options.y || "value";
  let labels: string[] = [];
  let values: number[] = [];

  if (Array.isArray(options.labels) && Array.isArray(options.values)) {
    labels = options.labels.map((l) => String(l));
    values = options.values.map((v) => toNumber(v));
  } else if (Array.isArray(input)) {
    if (input.length === 0) throw new Error("Chart data is empty");
    if (typeof input[0] === "number" || typeof input[0] === "string") {
      labels = input.map((_, i) => String(i + 1));
      values = input.map((v) => toNumber(v));
    } else if (typeof input[0] === "object" && input[0] !== null) {
      labels = input.map((row: Record<string, unknown>, i) => {
        const label = row[xKey];
        return label === undefined || label === null ? String(i + 1) : String(label);
      });
      values = input.map((row: Record<string, unknown>) => toNumber(row[yKey]));
    } else {
      throw new Error("Unsupported chart data shape");
    }
  } else if (input && typeof input === "object") {
    const obj = input as { labels?: unknown[]; values?: unknown[] };
    if (Array.isArray(obj.labels) && Array.isArray(obj.values)) {
      labels = obj.labels.map((l) => String(l));
      values = obj.values.map((v) => toNumber(v));
    } else {
      throw new Error('Chart object must have "labels" and "values" arrays, or use an array of objects');
    }
  } else {
    throw new Error("Chart data must be an array or { labels, values } object");
  }

  if (!labels.length || !values.length) throw new Error("Chart data is empty");
  if (labels.length !== values.length) throw new Error("Chart labels and values must have the same length");
  for (let i = 0; i < values.length; i += 1) {
    if (!Number.isFinite(values[i])) {
      throw new Error(`Chart value at index ${i} ("${labels[i]}") is not numeric`);
    }
  }
  return { labels, values };
}

export function normalizeChartOptions(raw: Record<string, unknown> = {}): ChartOptions {
  const type = String(raw.type || "bar").toLowerCase();
  if (!CHART_TYPES.has(type)) {
    throw new Error(`Unsupported chart type "${raw.type}". Allowed: ${Array.from(CHART_TYPES).join(", ")}`);
  }
  return {
    type,
    x: raw.x ? String(raw.x) : "label",
    y: raw.y ? String(raw.y) : "value",
    labels: Array.isArray(raw.labels) ? raw.labels.map(String) : undefined,
    values: Array.isArray(raw.values) ? raw.values : undefined,
    width: clampNumber(raw.width, 100, 1000, 480),
    height: clampNumber(raw.height, 60, 800, 300),
    title: raw.title ? String(raw.title) : "",
    colors: normalizeColors(raw.colors || raw.color),
    style: raw.style ? String(raw.style) : "",
    alt: raw.alt ? String(raw.alt) : "Chart",
  };
}

function niceMax(max: number): number {
  if (max <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const normalized = max / magnitude;
  if (normalized <= 1) return magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

function formatTick(value: number): string {
  if (Math.abs(value) >= 1000) return `${Math.round(value / 100) / 10}k`;
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1);
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, outerR: number, innerR: number, startAngle: number, endAngle: number) {
  const startOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  if (innerR <= 0) {
    return [`M ${cx} ${cy}`, `L ${startOuter.x} ${startOuter.y}`, `A ${outerR} ${outerR} 0 ${largeArc} 0 ${endOuter.x} ${endOuter.y}`, "Z"].join(" ");
  }
  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${endOuter.x} ${endOuter.y}`,
    `L ${endInner.x} ${endInner.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${startInner.x} ${startInner.y}`,
    "Z",
  ].join(" ");
}

function renderTitle(title: string, width: number): string {
  if (!title) return "";
  return `<text x="${width / 2}" y="22" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#111827">${escapeXml(title)}</text>`;
}

function renderCartesianChart(opts: {
  labels: string[];
  values: number[];
  width: number;
  height: number;
  title: string;
  colors: string[];
  type: string;
}) {
  const { labels, values, width, height, title, colors, type } = opts;
  const padTop = title ? 40 : 24;
  const padRight = 20;
  const padBottom = 48;
  const padLeft = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxVal = niceMax(Math.max(...values, 0));
  const gridLines = 4;
  let svg = renderTitle(title, width);
  svg += `<line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${padTop + plotH}" stroke="#CBD5E1" stroke-width="1"/>`;
  svg += `<line x1="${padLeft}" y1="${padTop + plotH}" x2="${padLeft + plotW}" y2="${padTop + plotH}" stroke="#CBD5E1" stroke-width="1"/>`;
  for (let i = 0; i <= gridLines; i += 1) {
    const ratio = i / gridLines;
    const y = padTop + plotH - ratio * plotH;
    svg += `<line x1="${padLeft}" y1="${y}" x2="${padLeft + plotW}" y2="${y}" stroke="#E2E8F0" stroke-width="1"/>`;
    svg += `<text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="10" fill="#64748B">${escapeXml(formatTick(maxVal * ratio))}</text>`;
  }
  const n = values.length;
  const color = colors[0] || DEFAULT_COLORS[0];
  if (type === "bar") {
    const gap = Math.min(12, plotW / (n * 4));
    const barW = Math.max(4, (plotW - gap * (n + 1)) / n);
    values.forEach((value, i) => {
      const barH = maxVal === 0 ? 0 : (value / maxVal) * plotH;
      const x = padLeft + gap + i * (barW + gap);
      const y = padTop + plotH - barH;
      svg += `<rect x="${x}" y="${y}" width="${barW}" height="${Math.max(0, barH)}" fill="${escapeXml(colors[i % colors.length])}" rx="2"/>`;
      svg += `<text x="${x + barW / 2}" y="${padTop + plotH + 16}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="10" fill="#475569">${escapeXml(labels[i])}</text>`;
    });
  } else {
    const points = values.map((value, i) => {
      const x = padLeft + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
      const y = padTop + plotH - (maxVal === 0 ? 0 : (value / maxVal) * plotH);
      return { x, y };
    });
    svg += `<polyline fill="none" stroke="${escapeXml(color)}" stroke-width="2.5" points="${points.map((p) => `${p.x},${p.y}`).join(" ")}"/>`;
    points.forEach((p, i) => {
      svg += `<circle cx="${p.x}" cy="${p.y}" r="3.5" fill="${escapeXml(color)}" stroke="#fff" stroke-width="1.5"/>`;
      svg += `<text x="${p.x}" y="${padTop + plotH + 16}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="10" fill="#475569">${escapeXml(labels[i])}</text>`;
    });
  }
  return svg;
}

function renderPieChart(opts: {
  labels: string[];
  values: number[];
  width: number;
  height: number;
  title: string;
  colors: string[];
  doughnut: boolean;
}) {
  const { labels, values, width, height, title, colors, doughnut } = opts;
  const padTop = title ? 36 : 16;
  const legendWidth = Math.min(160, width * 0.35);
  const chartAreaW = width - legendWidth - 16;
  const chartAreaH = height - padTop - 16;
  const cx = 16 + chartAreaW / 2;
  const cy = padTop + chartAreaH / 2;
  const outerR = Math.max(20, Math.min(chartAreaW, chartAreaH) / 2 - 8);
  const innerR = doughnut ? outerR * 0.55 : 0;
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0);
  if (total <= 0) throw new Error("Pie/doughnut chart requires positive values");

  let svg = renderTitle(title, width);
  let angle = 0;
  values.forEach((value, i) => {
    const slice = (Math.max(0, value) / total) * 360;
    const endAngle = angle + (slice >= 360 ? 359.99 : slice);
    svg += `<path d="${describeArc(cx, cy, outerR, innerR, angle, endAngle)}" fill="${escapeXml(colors[i % colors.length])}" stroke="#fff" stroke-width="1"/>`;
    angle += slice;
  });

  const legendX = width - legendWidth + 8;
  let legendY = padTop + 8;
  labels.forEach((label, i) => {
    const pct = ((Math.max(0, values[i]) / total) * 100).toFixed(0);
    svg += `<rect x="${legendX}" y="${legendY}" width="10" height="10" rx="2" fill="${escapeXml(colors[i % colors.length])}"/>`;
    svg += `<text x="${legendX + 16}" y="${legendY + 9}" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="#334155">${escapeXml(label)} (${pct}%)</text>`;
    legendY += 18;
  });
  return svg;
}

export function buildChartSvg(input: unknown, rawOptions: Record<string, unknown> = {}): string {
  const options = normalizeChartOptions(rawOptions);
  const { labels, values } = normalizeChartData(input, options);
  const body =
    options.type === "pie" || options.type === "doughnut"
      ? renderPieChart({ ...options, labels, values, doughnut: options.type === "doughnut" })
      : renderCartesianChart({ ...options, labels, values });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${options.width}" height="${options.height}" viewBox="0 0 ${options.width} ${options.height}">${body}</svg>`;
}

export function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}
