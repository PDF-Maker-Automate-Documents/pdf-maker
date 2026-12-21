import { describe, expect, it } from "vitest";
import { selectGoogleAuthMode } from "./credentials.js";

describe("google credential selection", () => {
  it("prefers the template owner's OAuth tokens", () => {
    expect(
      selectGoogleAuthMode({
        hasUserRefreshToken: true,
        oauthConfigured: true,
        dwdConfigured: true,
      }),
    ).toBe("oauth");
  });

  it("falls back to domain-wide delegation", () => {
    expect(
      selectGoogleAuthMode({
        hasUserRefreshToken: false,
        oauthConfigured: true,
        dwdConfigured: true,
      }),
    ).toBe("dwd");
  });

  it("fails when neither OAuth nor DWD is available", () => {
    expect(() =>
      selectGoogleAuthMode({
        hasUserRefreshToken: false,
        oauthConfigured: true,
        dwdConfigured: false,
      }),
    ).toThrow(/Connect Google or configure domain-wide delegation/);
  });
});
