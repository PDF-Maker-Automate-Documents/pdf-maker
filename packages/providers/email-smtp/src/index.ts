import nodemailer from "nodemailer";
import type { EmailMessage, EmailProvider } from "@pdf-maker/core";

export interface SmtpEmailOptions {
  host: string;
  port: number;
  user?: string;
  pass?: string;
  from: string;
  secure?: boolean;
}

export class SmtpEmailProvider implements EmailProvider {
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly options: SmtpEmailOptions) {
    this.transporter = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure: options.secure ?? options.port === 465,
      auth: options.user && options.pass ? { user: options.user, pass: options.pass } : undefined,
    });
  }

  async send(msg: EmailMessage): Promise<void> {
    await this.transporter.sendMail({
      from: this.options.from,
      to: msg.to,
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
    });
  }
}

export function createSmtpEmail(options: SmtpEmailOptions): EmailProvider {
  return new SmtpEmailProvider(options);
}
