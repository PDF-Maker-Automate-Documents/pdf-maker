import { describe, expect, it } from "vitest";
import { createLocalAuth } from "./index.js";

describe("local auth", () => {
  const auth = createLocalAuth({ jwtSecret: "test-secret-value-32chars-min" });

  it("hashes and verifies passwords", async () => {
    const hash = await auth.hashPassword("password123");
    expect(await auth.verifyPassword("password123", hash)).toBe(true);
    expect(await auth.verifyPassword("nope", hash)).toBe(false);
  });

  it("signs and verifies sessions", async () => {
    const token = await auth.signSession({ userId: "u1", email: "a@b.com" });
    expect(await auth.verifySession(token)).toEqual({ userId: "u1", email: "a@b.com" });
    expect(await auth.verifySession("bad")).toBeNull();
  });

  it("hashes api keys", () => {
    const generated = auth.generateApiKey();
    expect(generated.raw.startsWith("pm_")).toBe(true);
    expect(auth.hashApiKey(generated.raw)).toBe(generated.hash);
  });
});
