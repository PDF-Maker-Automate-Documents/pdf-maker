import type {
  ApiKey,
  GoogleConnection,
  Run,
  RunListFilters,
  RunListQuery,
  Template,
  TemplateListFilters,
  TemplateListQuery,
  User,
} from "../types.js";

export interface UserRepository {
  create(input: { email: string; passwordHash: string; name: string }): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  count(): Promise<number>;
  deleteByEmail(email: string): Promise<boolean>;
  updateWebhook(
    userId: string,
    webhook: { url: string; secret: string } | null,
  ): Promise<User | null>;
  updateGoogle(userId: string, google: GoogleConnection | null): Promise<User | null>;
}

export interface ApiKeyRepository {
  create(input: Omit<ApiKey, "id" | "createdAt" | "lastUsedAt">): Promise<ApiKey>;
  listByUser(userId: string): Promise<ApiKey[]>;
  findByHash(hash: string): Promise<ApiKey | null>;
  delete(id: string, userId: string): Promise<boolean>;
  touch(id: string): Promise<void>;
}

export interface TemplateRepository {
  create(input: Omit<Template, "id" | "createdAt" | "updatedAt">): Promise<Template>;
  update(
    id: string,
    userId: string,
    patch: Partial<Pick<Template, "name" | "html" | "gdoc">>,
  ): Promise<Template | null>;
  findById(id: string, userId: string): Promise<Template | null>;
  listByUser(userId: string, query?: TemplateListQuery): Promise<Template[]>;
  countByUser(userId: string, filters?: TemplateListFilters): Promise<number>;
  delete(id: string, userId: string): Promise<boolean>;
}

export interface RunRepository {
  create(input: Omit<Run, "id" | "createdAt">): Promise<Run>;
  update(id: string, patch: Partial<Omit<Run, "id" | "userId" | "createdAt">>): Promise<Run | null>;
  findById(id: string, userId: string): Promise<Run | null>;
  listByUser(userId: string, query?: RunListQuery): Promise<Run[]>;
  countByUser(userId: string, filters?: RunListFilters): Promise<number>;
}
