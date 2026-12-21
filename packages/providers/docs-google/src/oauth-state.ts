import { createHmac, timingSafeEqual } from "node:crypto";

export interface GoogleOAuthState {
  userId: string;
  returnUrl: string;
  exp: number;
}

function encode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function signOAuthState(state: GoogleOAuthState, secret: string): string {
  const body = encode(JSON.stringify(state));
  return `${body}.${sign(body, secret)}`;
}

export function verifyOAuthState(token: string, secret: string): GoogleOAuthState {
  const [body, signature] = token.split(".");
  if (!body || !signature) {
    throw new Error("Invalid OAuth state");
  }
  const expected = sign(body, secret);
  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    throw new Error("Invalid OAuth state");
  }
  const parsed = JSON.parse(decode(body)) as GoogleOAuthState;
  if (!parsed.userId || !parsed.returnUrl || typeof parsed.exp !== "number") {
    throw new Error("Invalid OAuth state");
  }
  if (parsed.exp < Date.now()) {
    throw new Error("OAuth state expired");
  }
  return parsed;
}

export function isAllowedReturnUrl(returnUrl: string, webOrigin: string): boolean {
  try {
    const allowed = new URL(webOrigin);
    const target = new URL(returnUrl);
    return target.origin === allowed.origin;
  } catch {
    return false;
  }
}
