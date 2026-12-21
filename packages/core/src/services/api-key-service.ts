import { NotFoundError, UnauthorizedError } from "../errors.js";
import type { ApiKeyRepository, AuthProvider } from "../ports/index.js";
import type { ApiKey, Principal, PublicApiKey } from "../types.js";

function toPublic(key: ApiKey): PublicApiKey {
  return {
    id: key.id,
    name: key.name,
    prefix: key.prefix,
    lastUsedAt: key.lastUsedAt,
    createdAt: key.createdAt,
  };
}

export class ApiKeyService {
  constructor(
    private readonly keys: ApiKeyRepository,
    private readonly auth: AuthProvider,
  ) {}

  async create(userId: string, name: string): Promise<{ key: PublicApiKey; raw: string }> {
    const generated = this.auth.generateApiKey();
    const created = await this.keys.create({
      userId,
      name: name.trim(),
      prefix: generated.prefix,
      hash: generated.hash,
    });
    return { key: toPublic(created), raw: generated.raw };
  }

  async list(userId: string): Promise<PublicApiKey[]> {
    const keys = await this.keys.listByUser(userId);
    return keys.map(toPublic);
  }

  async revoke(userId: string, id: string): Promise<void> {
    const deleted = await this.keys.delete(id, userId);
    if (!deleted) {
      throw new NotFoundError("API key not found");
    }
  }

  async verify(raw: string): Promise<Principal> {
    const hash = this.auth.hashApiKey(raw);
    const key = await this.keys.findByHash(hash);
    if (!key) {
      throw new UnauthorizedError("Invalid API key");
    }
    await this.keys.touch(key.id);
    return { userId: key.userId, email: "" };
  }
}
