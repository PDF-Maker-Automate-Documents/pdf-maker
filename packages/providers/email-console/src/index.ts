import type { EmailMessage, EmailProvider } from "@pdf-maker/core";

export class ConsoleEmailProvider implements EmailProvider {
  constructor(private readonly log: (message: string) => void = console.log) {}

  async send(msg: EmailMessage): Promise<void> {
    this.log(`[email] to=${msg.to} subject=${msg.subject}\n${msg.text}`);
  }
}

export function createConsoleEmail(): EmailProvider {
  return new ConsoleEmailProvider();
}
