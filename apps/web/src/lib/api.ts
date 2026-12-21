import { createApiClient } from "@pdf-maker/api-client";

const TOKEN_KEY = "pm_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL || "http://localhost:4000",
  getToken,
});
