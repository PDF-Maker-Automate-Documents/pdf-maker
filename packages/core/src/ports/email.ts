import type { EmailMessage } from "../types.js";

export interface EmailProvider {
  send(msg: EmailMessage): Promise<void>;
}
