import type {
  CreateTemplateInput,
  GeneratePdfInput,
  LoginInput,
  PublicApiKey,
  PublicUser,
  RegisterInput,
  Run,
  Template,
  UpdateTemplateInput,
} from "@pdf-maker/core";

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
  const request = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    const token = options.getToken?.();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const response = await fetch(`${options.baseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
    return parseResponse(response);
  };

  return {
    authConfig: () =>
      request("/v1/auth/config") as Promise<{ allowPublicSignup: boolean }>,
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
    listTemplates: () => request("/v1/templates") as Promise<{ templates: Template[] }>,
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
    listRuns: () => request("/v1/runs") as Promise<{ runs: Run[] }>,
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
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
