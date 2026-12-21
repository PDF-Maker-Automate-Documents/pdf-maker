import { describe, expect, it } from "vitest";
import { generatePdfSchema, listTemplatesQuerySchema, registerSchema } from "./schemas.js";

describe("schemas", () => {
  it("rejects short passwords", () => {
    const result = registerSchema.safeParse({
      email: "a@b.com",
      password: "short",
      name: "Ada",
    });
    expect(result.success).toBe(false);
  });

  it("defaults pdf output to url", () => {
    const parsed = generatePdfSchema.parse({ templateId: "abc" });
    expect(parsed.output).toBe("url");
  });

  it("treats blank template search as unset", () => {
    const parsed = listTemplatesQuerySchema.parse({ q: "  " });
    expect(parsed.q).toBeUndefined();
    expect(parsed.limit).toBe(50);
  });
});
