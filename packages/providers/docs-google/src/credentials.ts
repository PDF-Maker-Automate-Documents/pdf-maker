export type GoogleAuthMode = "oauth" | "dwd";

export interface GoogleCredentialInput {
  hasUserRefreshToken: boolean;
  oauthConfigured: boolean;
  dwdConfigured: boolean;
}

export function selectGoogleAuthMode(input: GoogleCredentialInput): GoogleAuthMode {
  if (input.hasUserRefreshToken && input.oauthConfigured) return "oauth";
  if (input.dwdConfigured) return "dwd";
  throw new Error("Connect Google or configure domain-wide delegation.");
}

export const GOOGLE_OAUTH_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/drive.file",
];
