import type { GoogleDocRef } from "../types.js";

export interface DocsProvider {
  renderDoc(userId: string, docId: string, data: Record<string, unknown>): Promise<Buffer>;
  listPlaceholders(userId: string, docId: string): Promise<string[]>;
  getDoc(userId: string, docId: string): Promise<GoogleDocRef>;
  createDoc(userId: string, name: string): Promise<GoogleDocRef>;
}
