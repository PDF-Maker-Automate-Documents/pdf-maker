import { renderPart } from "./render.js";

const PART_LABELS: Record<string, string> = { body: "Body", header: "Header", footer: "Footer" };

function getErrorSnippet(html: string, line: number | null, column: number | null, radius = 40) {
  if (!html || !line || !column) return null;
  const row = String(html).split("\n")[line - 1];
  if (typeof row !== "string") return null;
  const index = Math.max(0, Math.min(column - 1, row.length));
  const start = Math.max(0, index - radius);
  const end = Math.min(row.length, index + radius);
  return `${start > 0 ? "…" : ""}${row.slice(start, index)}${row.slice(index, end)}${end < row.length ? "…" : ""}`;
}

export function formatNunjucksError(error: unknown, part: string, html = "") {
  const label = PART_LABELS[part] || part;
  const raw = String((error as Error)?.message || error || "Failed to render template");
  const locationMatch = raw.match(/\[Line\s+(\d+),\s*Column\s+(\d+)\]/i);
  const line = locationMatch ? Number(locationMatch[1]) : null;
  const column = locationMatch ? Number(locationMatch[2]) : null;
  const location = line && column ? `line ${line}, column ${column}` : null;
  const detailLine =
    raw
      .split("\n")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .pop() || raw;
  let detail = detailLine.replace(/^\(unknown path\)\s*/i, "").replace(/^Error:\s*/i, "").replace(/\s+/g, " ").trim();
  const lower = detail.toLowerCase();
  if (lower.includes("expected variable end")) detail = 'Missing closing "}}" for a "{{ ... }}" variable';
  else if (lower.includes("expected block end") || lower.includes("expected blockend")) detail = 'Missing closing "%}" for a "{% ... %}" tag';
  else if (lower.includes("unexpected end of file")) detail = "Unexpected end of template — usually a missing {% endfor %}, {% endif %}, or {% endmacro %}";
  else if (lower.includes("expected elif, else, or endif") || lower.includes("parseif:")) detail = "Incomplete if block — missing {% endif %}";
  else if (lower.includes("expected endfor") || lower.includes("parsefor:")) detail = "Incomplete for loop — missing {% endfor %}";
  else if (lower.startsWith("filter not found:")) detail = `Unknown filter "${detail.split(":").slice(1).join(":").trim()}"`;
  else if (detail) detail = detail.charAt(0).toUpperCase() + detail.slice(1);

  const where = part !== "body" && location ? ` (${location})` : "";
  const snippet = getErrorSnippet(html, line, column);
  const near = snippet ? `\n\nNear : ${snippet}` : "";
  return `${label}${where}: ${detail || "Invalid template syntax"}${near}`;
}

export async function validateWysiwygHtmlTemplate(input: {
  bodyHtml?: string;
  headerHtml?: string;
  footerHtml?: string;
  sampleData?: Record<string, unknown>;
}): Promise<{ ok: true } | { ok: false; errors: Array<{ part: string; message: string }> }> {
  const data =
    input.sampleData && typeof input.sampleData === "object" && !Array.isArray(input.sampleData)
      ? input.sampleData
      : {};
  const context = { ...data, data };
  const parts = [
    { part: "body", html: input.bodyHtml || "" },
    { part: "header", html: input.headerHtml || "" },
    { part: "footer", html: input.footerHtml || "" },
  ];
  const errors: Array<{ part: string; message: string }> = [];
  for (const { part, html } of parts) {
    if (!html) continue;
    try {
      await renderPart(html, context);
    } catch (error) {
      errors.push({ part, message: formatNunjucksError(error, part, html) });
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true };
}
