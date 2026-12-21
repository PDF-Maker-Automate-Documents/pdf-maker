import { readFileSync } from "node:fs";
import { google, type docs_v1, type drive_v3 } from "googleapis";
import type { DocsProvider } from "@pdf-maker/core";
import { extractGdocPlaceholders, flattenTemplateData } from "@pdf-maker/template-engine";

export interface GoogleDocsOptions {
  serviceAccountFile: string;
}

function collectText(doc: docs_v1.Schema$Document): string {
  const chunks: string[] = [];
  const walk = (elements?: docs_v1.Schema$StructuralElement[]) => {
    for (const element of elements || []) {
      for (const item of element.paragraph?.elements || []) {
        if (item.textRun?.content) chunks.push(item.textRun.content);
      }
      if (element.table?.tableRows) {
        for (const row of element.table.tableRows) {
          for (const cell of row.tableCells || []) {
            walk(cell.content);
          }
        }
      }
    }
  };
  walk(doc.body?.content);
  return chunks.join("");
}

export class GoogleDocsProvider implements DocsProvider {
  private readonly docs: docs_v1.Docs;
  private readonly drive: drive_v3.Drive;

  constructor(options: GoogleDocsOptions) {
    const credentials = JSON.parse(readFileSync(options.serviceAccountFile, "utf8"));
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: [
        "https://www.googleapis.com/auth/documents",
        "https://www.googleapis.com/auth/drive",
      ],
    });
    this.docs = google.docs({ version: "v1", auth });
    this.drive = google.drive({ version: "v3", auth });
  }

  async listPlaceholders(docId: string): Promise<string[]> {
    const { data } = await this.docs.documents.get({ documentId: docId });
    return extractGdocPlaceholders(collectText(data));
  }

  async renderDoc(docId: string, data: Record<string, unknown>): Promise<Buffer> {
    const copy = await this.drive.files.copy({
      fileId: docId,
      requestBody: {
        name: `PDF Maker copy ${Date.now()}`,
        mimeType: "application/vnd.google-apps.document",
      },
    });
    const copyId = copy.data.id;
    if (!copyId) throw new Error("Failed to copy Google Doc");

    try {
      const flat = flattenTemplateData(data);
      const requests = Object.entries(flat).flatMap(([key, value]) => [
        {
          replaceAllText: {
            containsText: { text: `{{${key}}}`, matchCase: true },
            replaceText: value,
          },
        },
        {
          replaceAllText: {
            containsText: { text: `{${key}}`, matchCase: true },
            replaceText: value,
          },
        },
      ]);

      if (requests.length) {
        await this.docs.documents.batchUpdate({
          documentId: copyId,
          requestBody: { requests },
        });
      }

      const exported = await this.drive.files.export(
        { fileId: copyId, mimeType: "application/pdf" },
        { responseType: "arraybuffer" },
      );
      return Buffer.from(exported.data as ArrayBuffer);
    } finally {
      await this.drive.files.delete({ fileId: copyId }).catch(() => undefined);
    }
  }
}

export function createGoogleDocsProvider(options: GoogleDocsOptions): DocsProvider {
  return new GoogleDocsProvider(options);
}

export class UnconfiguredDocsProvider implements DocsProvider {
  async renderDoc(): Promise<Buffer> {
    throw new Error("Google Docs is not configured. Set GOOGLE_SERVICE_ACCOUNT_FILE.");
  }

  async listPlaceholders(): Promise<string[]> {
    throw new Error("Google Docs is not configured. Set GOOGLE_SERVICE_ACCOUNT_FILE.");
  }
}
