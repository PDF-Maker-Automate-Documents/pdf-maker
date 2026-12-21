import type { Principal } from "../types.js";

export interface AuthProvider {
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, hash: string): Promise<boolean>;
  signSession(principal: Principal): Promise<string>;
  verifySession(token: string): Promise<Principal | null>;
  hashApiKey(rawKey: string): string;
  generateApiKey(): { raw: string; prefix: string; hash: string };
}
