import { describe, expect, it } from "vitest";
import type { EmailProvider } from "../../src/ports/email.js";

export function runEmailContract(name: string, factory: () => EmailProvider) {
  describe(`EmailProvider contract: ${name}`, () => {
    it("sends without throwing", async () => {
      const email = factory();
      await expect(
        email.send({
          to: "user@example.com",
          subject: "Hello",
          text: "Body",
        }),
      ).resolves.toBeUndefined();
    });
  });
}
