const SAFE_NUNJUCKS_ID = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function isSafeNunjucksId(key: unknown) {
  return typeof key === "string" && SAFE_NUNJUCKS_ID.test(key);
}

function escapeSingleQuotes(value: unknown) {
  return String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export function nunjucksExpr(
  key: string | null | undefined,
  { root = "data", itemPrefix = null }: { root?: string; itemPrefix?: string | null } = {},
) {
  if (key == null || key === "") return root;

  if (itemPrefix) {
    return isSafeNunjucksId(key) ? `${itemPrefix}.${key}` : `${itemPrefix}['${escapeSingleQuotes(key)}']`;
  }

  return isSafeNunjucksId(key) ? key : `${root}['${escapeSingleQuotes(key)}']`;
}

export function nunjucksVar(
  key: string,
  options?: { root?: string; itemPrefix?: string | null },
) {
  return `{{ ${nunjucksExpr(key, options)} }}`;
}
