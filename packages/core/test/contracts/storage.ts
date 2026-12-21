import { describe, expect, it } from "vitest";
import type { StorageProvider } from "../../src/ports/storage.js";

export function runStorageContract(name: string, factory: () => Promise<StorageProvider> | StorageProvider) {
  describe(`StorageProvider contract: ${name}`, () => {
    it("stores, reads, and deletes a file", async () => {
      const storage = await factory();
      const key = `contract/${Date.now()}.txt`;
      const body = Buffer.from("hello");
      const stored = await storage.put(key, body, "text/plain");
      expect(stored.key).toBe(key);
      expect(stored.size).toBe(body.length);

      const read = await storage.get(key);
      expect(read?.toString()).toBe("hello");

      const url = await storage.getUrl(key);
      expect(url.length).toBeGreaterThan(0);

      await storage.delete(key);
      expect(await storage.get(key)).toBeNull();
    });
  });
}
