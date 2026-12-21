export function flattenJsonKeys(obj: unknown, prefix = ""): string[] {
  const keys: string[] = [];

  if (obj === null || obj === undefined || typeof obj !== "object") {
    return keys;
  }

  if (Array.isArray(obj)) {
    if (prefix) keys.push(prefix);
    return keys;
  }

  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flattenJsonKeys(value, path));
    } else {
      keys.push(path);
    }
  }

  return keys;
}
