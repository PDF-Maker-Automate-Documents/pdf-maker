const VARIABLE_RE = /\{\{\s*([a-zA-Z_][\w.]*)/g;
const FOR_RE = /\{%\s*for\s+[a-zA-Z_][\w]*\s+in\s+([a-zA-Z_][\w.]*)/g;
const GDOC_RE = /\{\{\s*([a-zA-Z_][\w.]*)\s*\}\}|\{([a-zA-Z_][\w.]*)\}/g;

function collect(source: string, regex: RegExp, group = 1): string[] {
  const found = new Set<string>();
  for (const match of source.matchAll(regex)) {
    const value = match[group];
    if (value && value !== "data") found.add(value);
  }
  return [...found];
}

export function extractHtmlPlaceholders(parts: string[]): string[] {
  const found = new Set<string>();
  for (const part of parts) {
    for (const key of collect(part || "", VARIABLE_RE)) found.add(key);
    for (const key of collect(part || "", FOR_RE)) found.add(key);
  }
  return [...found].sort();
}

export function extractGdocPlaceholders(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(GDOC_RE)) {
    const key = match[1] || match[2];
    if (key) found.add(key);
  }
  return [...found].sort();
}

export function flattenTemplateData(data: Record<string, unknown>, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(data || {})) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      Object.assign(out, flattenTemplateData(value as Record<string, unknown>, path));
    } else if (value !== null && value !== undefined && typeof value !== "object") {
      out[path] = String(value);
      if (!prefix) out[key] = String(value);
    }
  }
  return out;
}
