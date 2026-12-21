import type {
  CreateTemplateInput,
  GeneratePdfInput,
  LoginInput,
  GoogleDocRef,
  PublicApiKey,
  PublicUser,
  PublicWebhook,
  RegisterInput,
  Run,
  Template,
  UpdateTemplateInput,
} from "@pdf-maker/core";

export interface GoogleStatus {
  connected: boolean;
  email: string | null;
  oauthConfigured: boolean;
  dwdConfigured: boolean;
  mode: "oauth" | "dwd" | null;
}

export interface GooglePickerToken {
  connected: boolean;
  clientId: string | null;
  apiKey: string | null;
  appId: string | null;
  token: string | null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getToken?: () => string | null;
}

async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const data = await response.json();
    if (!response.ok) {
      throw new ApiError(data.message || "Request failed", response.status, data);
    }
    return data;
  }
  const text = await response.text();
  if (!response.ok) {
    throw new ApiError(text || "Request failed", response.status);
  }
  return text;
}

export function createApiClient(options: ApiClientOptions) {
  const baseUrl = options.baseUrl.replace(/\/$/, "");

  const authHeaders = () => {
    const headers = new Headers();
    const token = options.getToken?.();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  };

  const request = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    const token = options.getToken?.();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
    return parseResponse(response);
  };

  const resolveFileUrl = (url: string) => {
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:") || url.startsWith("data:")) {
      return url;
    }
    return `${baseUrl}${url.startsWith("/") ? url : `/${url}`}`;
  };

  return {
    authConfig: () =>
      request("/v1/auth/config") as Promise<{ allowPublicSignup: boolean; canRegister: boolean }>,
    register: (input: RegisterInput) =>
      request("/v1/auth/register", { method: "POST", body: JSON.stringify(input) }) as Promise<{
        user: PublicUser;
        token: string;
      }>,
    login: (input: LoginInput) =>
      request("/v1/auth/login", { method: "POST", body: JSON.stringify(input) }) as Promise<{
        user: PublicUser;
        token: string;
      }>,
    logout: () => request("/v1/auth/logout", { method: "POST" }),
    me: () => request("/v1/auth/me") as Promise<{ user: PublicUser }>,
    googleConnectUrl: (returnUrl: string) =>
      `${baseUrl}/v1/google/connect?returnUrl=${encodeURIComponent(returnUrl)}`,
    startGoogleConnect: (returnUrl: string) =>
      request("/v1/google/connect", { method: "POST", body: JSON.stringify({ returnUrl }) }) as Promise<{
        url: string;
      }>,
    googleStatus: () => request("/v1/google/status") as Promise<GoogleStatus>,
    disconnectGoogle: () => request("/v1/google/disconnect", { method: "POST" }),
    googlePickerToken: () =>
      request("/v1/google/picker-token", { method: "POST" }) as Promise<GooglePickerToken>,
    createGoogleDoc: (name?: string) =>
      request("/v1/google/docs", { method: "POST", body: JSON.stringify({ name }) }) as Promise<{
        doc: GoogleDocRef;
      }>,
    listTemplates: (query = "limit=100&offset=0") =>
      request(`/v1/templates?${query}`) as Promise<{
        templates: Template[];
        total: number;
        limit: number;
        offset: number;
      }>,
    getTemplate: (id: string) => request(`/v1/templates/${id}`) as Promise<{ template: Template }>,
    createTemplate: (input: CreateTemplateInput) =>
      request("/v1/templates", { method: "POST", body: JSON.stringify(input) }) as Promise<{ template: Template }>,
    updateTemplate: (id: string, input: UpdateTemplateInput) =>
      request(`/v1/templates/${id}`, { method: "PATCH", body: JSON.stringify(input) }) as Promise<{
        template: Template;
      }>,
    deleteTemplate: (id: string) => request(`/v1/templates/${id}`, { method: "DELETE" }),
    previewDraft: (input: Record<string, unknown>) =>
      request("/v1/templates/preview?format=json", {
        method: "POST",
        body: JSON.stringify(input),
      }) as Promise<{ html: string }>,
    previewTemplate: (id: string, data?: Record<string, unknown>) =>
      request(`/v1/templates/${id}/preview?format=json`, {
        method: "POST",
        body: JSON.stringify({ data }),
      }) as Promise<{ html: string }>,
    placeholders: (id: string) =>
      request(`/v1/templates/${id}/placeholders`) as Promise<{ placeholders: string[] }>,
    generatePdf: (input: GeneratePdfInput) =>
      request("/v1/pdf", { method: "POST", body: JSON.stringify(input) }) as Promise<{
        run: Run;
        url?: string;
        base64?: string;
      }>,
    listRuns: (query = "limit=100&offset=0") =>
      request(`/v1/runs?${query}`) as Promise<{ runs: Run[]; total: number; limit: number; offset: number }>,
    getRun: (id: string) => request(`/v1/runs/${id}`) as Promise<{ run: Run }>,
    getWebhook: () => request("/v1/webhook") as Promise<{ webhook: PublicWebhook }>,
    setWebhook: (url: string) =>
      request("/v1/webhook", { method: "PUT", body: JSON.stringify({ url }) }) as Promise<{
        webhook: PublicWebhook & { secret: string };
      }>,
    deleteWebhook: () => request("/v1/webhook", { method: "DELETE" }),
    listApiKeys: () => request("/v1/api-keys") as Promise<{ keys: PublicApiKey[] }>,
    createApiKey: (name: string) =>
      request("/v1/api-keys", { method: "POST", body: JSON.stringify({ name }) }) as Promise<{
        key: PublicApiKey;
        raw: string;
      }>,
    deleteApiKey: (id: string) => request(`/v1/api-keys/${id}`, { method: "DELETE" }),
    uploadImage: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return request("/v1/uploads", { method: "POST", body: form }) as Promise<{
        result: Array<{ url: string; name: string; size: number }>;
      }>;
    },
    fetchFileBlob: async (url: string) => {
      const resolved = resolveFileUrl(url);
      const headers = resolved.includes("/v1/files/") ? authHeaders() : new Headers();
      const response = await fetch(resolved, {
        headers,
        credentials: "include",
      });
      if (!response.ok) {
        throw new ApiError("Could not load file", response.status);
      }
      return response.blob();
    },
    fetchFileBlobUrl: async (url: string) => {
      const resolved = resolveFileUrl(url);
      const headers = resolved.includes("/v1/files/") ? authHeaders() : new Headers();
      const response = await fetch(resolved, {
        headers,
        credentials: "include",
      });
      if (!response.ok) {
        throw new ApiError("Could not load file", response.status);
      }
      return URL.createObjectURL(await response.blob());
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
