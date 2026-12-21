import { describe, expect, it } from "vitest";
import { generatePdfSchema, registerSchema } from "./schemas.js";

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
});
