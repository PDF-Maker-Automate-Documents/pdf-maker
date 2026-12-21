import { NotFoundError } from "../errors.js";
import type { UserRepository } from "../ports/index.js";
import type { PublicWebhook, Run, User } from "../types.js";

export interface WebhookSigner {
  randomSecret(): string;
  sign(secret: string, payload: string): string;
}

export interface WebhookTransport {
  post(url: string, payload: string, signature: string): Promise<void>;
}

function toPublic(user: User): PublicWebhook {
  return {
    url: user.webhookUrl ?? null,
    hasSecret: Boolean(user.webhookSecret),
  };
}

export class WebhookService {
  constructor(
    private readonly users: UserRepository,
    private readonly signer: WebhookSigner,
    private readonly transport: WebhookTransport,
  ) {}

  async get(userId: string): Promise<PublicWebhook> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError("Account not found");
    return toPublic(user);
  }

  async set(userId: string, url: string): Promise<PublicWebhook & { secret: string }> {
    const secret = this.signer.randomSecret();
    const user = await this.users.updateWebhook(userId, { url, secret });
    if (!user) throw new NotFoundError("Account not found");
    return { ...toPublic(user), secret };
  }

  async clear(userId: string): Promise<void> {
    const user = await this.users.updateWebhook(userId, null);
    if (!user) throw new NotFoundError("Account not found");
  }

  async dispatch(userId: string, run: Run): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user?.webhookUrl || !user.webhookSecret) return;
    const event = run.status === "success" ? "run.succeeded" : "run.failed";
    const payload = JSON.stringify({ event, run });
    const signature = this.signer.sign(user.webhookSecret, payload);
    await this.transport.post(user.webhookUrl, payload, signature);
  }
}
