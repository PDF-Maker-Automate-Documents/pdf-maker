import mongoose, { Schema } from "mongoose";
import type {
  ApiKey,
  ApiKeyRepository,
  GoogleConnection,
  ListPage,
  Run,
  RunListFilters,
  RunListQuery,
  TemplateListFilters,
  TemplateListQuery,
  RunRepository,
  Template,
  TemplateRepository,
  User,
  UserRepository,
} from "@pdf-maker/core";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    webhookUrl: { type: String, default: null },
    webhookSecret: { type: String, default: null },
    google: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

const apiKeySchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    prefix: { type: String, required: true },
    hash: { type: String, required: true, unique: true },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const templateSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    type: { type: String, enum: ["html", "gdoc"], required: true },
    name: { type: String, required: true },
    html: { type: Schema.Types.Mixed },
    gdoc: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

const runSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    templateId: { type: String, required: true },
    templateType: { type: String, enum: ["html", "gdoc"], required: true },
    status: { type: String, enum: ["pending", "success", "failed"], required: true },
    output: { type: String, enum: ["url", "base64", "binary"], required: true },
    fileKey: String,
    fileUrl: String,
    error: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

function getModel(name: string, schema: Schema) {
  return mongoose.models[name] || mongoose.model(name, schema);
}

type Doc = Record<string, any>;

function pageOrDefault(page?: ListPage, fallbackLimit = 50): ListPage {
  return {
    limit: page?.limit ?? fallbackLimit,
    offset: page?.offset ?? 0,
  };
}

function runFilter(userId: string, filters?: RunListFilters) {
  return {
    userId,
    ...(filters?.templateId ? { templateId: filters.templateId } : {}),
    ...(filters?.status ? { status: filters.status } : {}),
  };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function templateFilter(userId: string, filters?: TemplateListFilters) {
  const term = filters?.q?.trim();
  if (!term) return { userId };
  const escaped = escapeRegex(term);
  return {
    userId,
    $or: [
      { name: { $regex: escaped, $options: "i" } },
      { $expr: { $regexMatch: { input: { $toString: "$_id" }, regex: escaped, options: "i" } } },
    ],
  };
}

function toUser(doc: Doc): User {
  return {
    id: String(doc._id),
    email: doc.email,
    passwordHash: doc.passwordHash,
    name: doc.name,
    webhookUrl: doc.webhookUrl ?? null,
    webhookSecret: doc.webhookSecret ?? null,
    google: toGoogle(doc.google),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toGoogle(value: unknown): GoogleConnection | null {
  if (!value || typeof value !== "object") return null;
  const google = value as Record<string, unknown>;
  if (typeof google.refreshTokenEnc !== "string" || !google.refreshTokenEnc) return null;
  return {
    id: String(google.id || ""),
    email: String(google.email || ""),
    refreshTokenEnc: google.refreshTokenEnc,
    updatedAt: google.updatedAt instanceof Date ? google.updatedAt : new Date(String(google.updatedAt || Date.now())),
  };
}

function toApiKey(doc: Doc): ApiKey {
  return {
    id: String(doc._id),
    userId: doc.userId,
    name: doc.name,
    prefix: doc.prefix,
    hash: doc.hash,
    lastUsedAt: doc.lastUsedAt ?? null,
    createdAt: doc.createdAt,
  };
}

function toTemplate(doc: Doc): Template {
  return {
    id: String(doc._id),
    userId: doc.userId,
    type: doc.type,
    name: doc.name,
    html: doc.html,
    gdoc: doc.gdoc,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toRun(doc: Doc): Run {
  return {
    id: String(doc._id),
    userId: doc.userId,
    templateId: doc.templateId,
    templateType: doc.templateType,
    status: doc.status,
    output: doc.output,
    fileKey: doc.fileKey ?? undefined,
    fileUrl: doc.fileUrl ?? undefined,
    error: doc.error ?? undefined,
    createdAt: doc.createdAt,
  };
}

export async function connectMongo(uri: string): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(uri);
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect();
}

export class MongoUserRepository implements UserRepository {
  private readonly Model = getModel("User", userSchema);

  async create(input: { email: string; passwordHash: string; name: string }): Promise<User> {
    const doc = await this.Model.create(input);
    return toUser(doc.toObject() as Doc);
  }

  async findById(id: string): Promise<User | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = (await this.Model.findById(id).lean()) as Doc | null;
    return doc ? toUser(doc) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const doc = (await this.Model.findOne({ email: email.toLowerCase() }).lean()) as Doc | null;
    return doc ? toUser(doc) : null;
  }

  async count(): Promise<number> {
    return this.Model.countDocuments();
  }

  async deleteByEmail(email: string): Promise<boolean> {
    const result = await this.Model.deleteOne({ email: email.toLowerCase() });
    return result.deletedCount > 0;
  }

  async updateWebhook(
    userId: string,
    webhook: { url: string; secret: string } | null,
  ): Promise<User | null> {
    if (!mongoose.isValidObjectId(userId)) return null;
    const doc = (await this.Model.findByIdAndUpdate(
      userId,
      webhook
        ? { webhookUrl: webhook.url, webhookSecret: webhook.secret }
        : { webhookUrl: null, webhookSecret: null },
      { new: true },
    ).lean()) as Doc | null;
    return doc ? toUser(doc) : null;
  }

  async updateGoogle(userId: string, google: GoogleConnection | null): Promise<User | null> {
    if (!mongoose.isValidObjectId(userId)) return null;
    const doc = (await this.Model.findByIdAndUpdate(userId, { google }, { new: true }).lean()) as Doc | null;
    return doc ? toUser(doc) : null;
  }
}

export class MongoApiKeyRepository implements ApiKeyRepository {
  private readonly Model = getModel("ApiKey", apiKeySchema);

  async create(input: Omit<ApiKey, "id" | "createdAt" | "lastUsedAt">): Promise<ApiKey> {
    const doc = await this.Model.create(input);
    return toApiKey(doc.toObject() as Doc);
  }

  async listByUser(userId: string): Promise<ApiKey[]> {
    const docs = (await this.Model.find({ userId }).sort({ createdAt: -1 }).lean()) as Doc[];
    return docs.map(toApiKey);
  }

  async findByHash(hash: string): Promise<ApiKey | null> {
    const doc = (await this.Model.findOne({ hash }).lean()) as Doc | null;
    return doc ? toApiKey(doc) : null;
  }

  async delete(id: string, userId: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(id)) return false;
    const result = await this.Model.deleteOne({ _id: id, userId });
    return result.deletedCount > 0;
  }

  async touch(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) return;
    await this.Model.updateOne({ _id: id }, { lastUsedAt: new Date() });
  }
}

export class MongoTemplateRepository implements TemplateRepository {
  private readonly Model = getModel("Template", templateSchema);

  async create(input: Omit<Template, "id" | "createdAt" | "updatedAt">): Promise<Template> {
    const doc = await this.Model.create(input);
    return toTemplate(doc.toObject() as Doc);
  }

  async update(
    id: string,
    userId: string,
    patch: Partial<Pick<Template, "name" | "html" | "gdoc">>,
  ): Promise<Template | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = (await this.Model.findOneAndUpdate({ _id: id, userId }, patch, { new: true }).lean()) as Doc | null;
    return doc ? toTemplate(doc) : null;
  }

  async findById(id: string, userId: string): Promise<Template | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = (await this.Model.findOne({ _id: id, userId }).lean()) as Doc | null;
    return doc ? toTemplate(doc) : null;
  }

  async listByUser(userId: string, query?: TemplateListQuery): Promise<Template[]> {
    const { limit, offset } = pageOrDefault(query, 50);
    const docs = (await this.Model.find(templateFilter(userId, query))
      .sort({ updatedAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean()) as Doc[];
    return docs.map(toTemplate);
  }

  async countByUser(userId: string, filters?: TemplateListFilters): Promise<number> {
    return this.Model.countDocuments(templateFilter(userId, filters));
  }

  async delete(id: string, userId: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(id)) return false;
    const result = await this.Model.deleteOne({ _id: id, userId });
    return result.deletedCount > 0;
  }
}

export class MongoRunRepository implements RunRepository {
  private readonly Model = getModel("Run", runSchema);

  async create(input: Omit<Run, "id" | "createdAt">): Promise<Run> {
    const doc = await this.Model.create(input);
    return toRun(doc.toObject() as Doc);
  }

  async update(id: string, patch: Partial<Omit<Run, "id" | "userId" | "createdAt">>): Promise<Run | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = (await this.Model.findByIdAndUpdate(id, patch, { new: true }).lean()) as Doc | null;
    return doc ? toRun(doc) : null;
  }

  async findById(id: string, userId: string): Promise<Run | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = (await this.Model.findOne({ _id: id, userId }).lean()) as Doc | null;
    return doc ? toRun(doc) : null;
  }

  async listByUser(userId: string, query?: RunListQuery): Promise<Run[]> {
    const { limit, offset } = pageOrDefault(query, 50);
    const docs = (await this.Model.find(runFilter(userId, query))
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean()) as Doc[];
    return docs.map(toRun);
  }

  async countByUser(userId: string, filters?: RunListFilters): Promise<number> {
    return this.Model.countDocuments(runFilter(userId, filters));
  }
}

export function createMongoRepositories() {
  return {
    users: new MongoUserRepository(),
    apiKeys: new MongoApiKeyRepository(),
    templates: new MongoTemplateRepository(),
    runs: new MongoRunRepository(),
  };
}
