import { api } from "@/lib/api";

const FILE_URL_PATTERN = /((?:https?:\/\/[^"'>\s]+)?\/v1\/files\/[^"'>\s]+)/g;

export function isApiFileUrl(url: string): boolean {
  return url.includes("/v1/files/");
}

export async function openAuthedFile(url: string): Promise<void> {
  const blobUrl = isApiFileUrl(url) ? await api.fetchFileBlobUrl(url) : url;
  window.open(blobUrl, "_blank", "noopener,noreferrer");
}

export async function rewriteHtmlFileUrls(
  html: string,
  blobToCanonical: Map<string, string>,
): Promise<string> {
  const matches = [...html.matchAll(FILE_URL_PATTERN)];
  let result = html;
  for (const match of matches) {
    const canonical = match[1];
    if (!canonical) continue;
    try {
      const blobUrl = await api.fetchFileBlobUrl(canonical);
      blobToCanonical.set(blobUrl, canonical);
      result = result.split(canonical).join(blobUrl);
    } catch {
      // Keep the original URL if the file cannot be loaded.
    }
  }
  return result;
}

export function restoreCanonicalFileUrls(html: string, blobToCanonical: Map<string, string>): string {
  let result = html;
  for (const [blobUrl, canonical] of blobToCanonical) {
    result = result.split(blobUrl).join(canonical);
  }
  return result;
}
