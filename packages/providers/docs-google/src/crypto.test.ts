import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, preserveRefreshToken } from "./crypto.js";

describe("google token crypto", () => {
  it("round-trips a refresh token", () => {
    const encrypted = encryptSecret("refresh-token", "test-secret-value-32chars-min");
    expect(encrypted).not.toContain("refresh-token");
    expect(decryptSecret(encrypted, "test-secret-value-32chars-min")).toBe("refresh-token");
  });

  it("keeps the existing refresh token when Google omits a new one", () => {
    expect(preserveRefreshToken("stored-refresh", undefined)).toBe("stored-refresh");
    expect(preserveRefreshToken("stored-refresh", "")).toBe("stored-refresh");
    expect(preserveRefreshToken("stored-refresh", "rotated")).toBe("rotated");
  });
});
