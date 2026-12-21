import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { AuthProvider, Principal } from "@pdf-maker/core";

export interface LocalAuthOptions {
  jwtSecret: string;
  expiresIn?: string;
}

export class LocalAuthProvider implements AuthProvider {
  constructor(private readonly options: LocalAuthOptions) {}

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async signSession(principal: Principal): Promise<string> {
    return jwt.sign(principal, this.options.jwtSecret, {
      expiresIn: this.options.expiresIn ?? "7d",
    } as jwt.SignOptions);
  }

  async verifySession(token: string): Promise<Principal | null> {
    try {
      const payload = jwt.verify(token, this.options.jwtSecret) as Principal;
      if (!payload?.userId) return null;
      return { userId: payload.userId, email: payload.email };
    } catch {
      return null;
    }
  }

  hashApiKey(rawKey: string): string {
    return createHash("sha256").update(rawKey).digest("hex");
  }

  generateApiKey(): { raw: string; prefix: string; hash: string } {
    const raw = `pm_${randomBytes(24).toString("hex")}`;
    return { raw, prefix: raw.slice(0, 10), hash: this.hashApiKey(raw) };
  }
}

export function createLocalAuth(options: LocalAuthOptions): AuthProvider {
  return new LocalAuthProvider(options);
}
