import { createHmac, randomBytes } from "node:crypto";
import type { WebhookSigner, WebhookTransport } from "@pdf-maker/core";

export const webhookSigner: WebhookSigner = {
  randomSecret() {
    return randomBytes(32).toString("hex");
  },
  sign(secret, payload) {
    return createHmac("sha256", secret).update(payload).digest("hex");
  },
};

export const webhookTransport: WebhookTransport = {
  async post(url, payload, signature) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pdfmaker-signature": `sha256=${signature}`,
      },
      body: payload,
    });
    if (!response.ok) {
      throw new Error(`Webhook delivery failed (${response.status})`);
    }
  },
};
