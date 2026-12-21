import { mkdir, readFile, rm, writeFile, stat } from "node:fs/promises";
import { dirname, join, normalize, resolve } from "node:path";
import type { StorageProvider, StoredFile } from "@pdf-maker/core";

export interface LocalStorageOptions {
  rootDir: string;
  publicBaseUrl: string;
}

function assertSafeKey(key: string): string {
  const normalized = normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  if (!normalized || normalized.includes("..")) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly options: LocalStorageOptions) {}

  private pathFor(key: string): string {
    return resolve(this.options.rootDir, assertSafeKey(key));
  }

  async put(key: string, body: Buffer, contentType: string): Promise<StoredFile> {
    const filePath = this.pathFor(key);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, body);
    return {
      key,
      url: await this.getUrl(key),
      contentType,
      size: body.length,
    };
  }

  async get(key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.pathFor(key));
    } catch {
      return null;
    }
  }

  async getUrl(key: string): Promise<string> {
    const encoded = assertSafeKey(key)
      .split("/")
      .map(encodeURIComponent)
      .join("/");
    return `${this.options.publicBaseUrl.replace(/\/$/, "")}/v1/files/${encoded}`;
  }

  async delete(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      await stat(this.pathFor(key));
      return true;
    } catch {
      return false;
    }
  }
}

export function createLocalStorage(options: LocalStorageOptions): StorageProvider {
  return new LocalStorageProvider(options);
}

export function resolveLocalPath(rootDir: string, key: string): string {
  return join(rootDir, assertSafeKey(key));
}
