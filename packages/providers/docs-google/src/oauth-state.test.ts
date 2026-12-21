import { describe, expect, it } from "vitest";
import { isAllowedReturnUrl, signOAuthState, verifyOAuthState } from "./oauth-state.js";

describe("oauth state", () => {
  const secret = "test-secret-value-32chars-min";

  it("round-trips a signed state payload", () => {
    const token = signOAuthState(
      { userId: "user-1", returnUrl: "http://localhost:5173/settings", exp: Date.now() + 60_000 },
      secret,
    );
    expect(verifyOAuthState(token, secret)).toMatchObject({
      userId: "user-1",
      returnUrl: "http://localhost:5173/settings",
    });
  });

  it("rejects a tampered state", () => {
    const token = signOAuthState(
      { userId: "user-1", returnUrl: "http://localhost:5173/settings", exp: Date.now() + 60_000 },
      secret,
    );
    expect(() => verifyOAuthState(`${token}x`, secret)).toThrow(/Invalid OAuth state/);
  });

  it("allows return URLs on the web origin only", () => {
    expect(isAllowedReturnUrl("http://localhost:5173/settings", "http://localhost:5173")).toBe(true);
    expect(isAllowedReturnUrl("https://evil.example/phish", "http://localhost:5173")).toBe(false);
  });
});
