import type { StoredFile } from "../types.js";

export interface StorageProvider {
  put(key: string, body: Buffer, contentType: string): Promise<StoredFile>;
  get(key: string): Promise<Buffer | null>;
  getUrl(key: string, opts?: { expiresIn?: number }): Promise<string>;
  delete(key: string): Promise<void>;
}
