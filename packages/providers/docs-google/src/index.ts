import { readFileSync } from "node:fs";
import { google, type docs_v1, type drive_v3 } from "googleapis";
import type { DocsProvider, GoogleConnection, GoogleDocRef, UserRepository } from "@pdf-maker/core";
import { extractGdocPlaceholders, flattenTemplateData } from "@pdf-maker/template-engine";
import { GOOGLE_OAUTH_SCOPES, selectGoogleAuthMode } from "./credentials.js";
import { decryptSecret, encryptSecret, preserveRefreshToken } from "./crypto.js";
import { isAllowedReturnUrl, signOAuthState, verifyOAuthState } from "./oauth-state.js";

export { decryptSecret, encryptSecret, preserveRefreshToken } from "./crypto.js";
export { isAllowedReturnUrl, signOAuthState, verifyOAuthState } from "./oauth-state.js";
export { GOOGLE_OAUTH_SCOPES, selectGoogleAuthMode } from "./credentials.js";

const FOLDER_MIME = "application/vnd.google-apps.folder";
const DOC_MIME = "application/vnd.google-apps.document";

export interface GoogleDocsRuntimeOptions {
  clientId?: string;
  clientSecret?: string;
  redirectUri: string;
  apiKey?: string;
  tokenSecret: string;
  stateSecret: string;
  webOrigin: string;
  users: UserRepository;
  serviceAccountFile?: string;
  impersonateUser?: string;
}

export interface GoogleStatus {
  connected: boolean;
  email: string | null;
  oauthConfigured: boolean;
  dwdConfigured: boolean;
  mode: "oauth" | "dwd" | null;
}

export interface GooglePickerCredentials {
  connected: boolean;
  clientId: string | null;
  apiKey: string | null;
  appId: string | null;
  token: string | null;
}

type GoogleAuthClient = InstanceType<typeof google.auth.OAuth2> | InstanceType<typeof google.auth.JWT>;

interface GoogleClients {
  auth: GoogleAuthClient;
  docs: docs_v1.Docs;
  drive: drive_v3.Drive;
}

function collectText(doc: docs_v1.Schema$Document): string {
  const chunks: string[] = [];
  const walk = (elements?: docs_v1.Schema$StructuralElement[]) => {
    for (const element of elements || []) {
      for (const item of element.paragraph?.elements || []) {
        if (item.textRun?.content) chunks.push(item.textRun.content);
      }
      if (element.table?.tableRows) {
        for (const row of element.table.tableRows) {
          for (const cell of row.tableCells || []) {
            walk(cell.content);
          }
        }
      }
    }
  };
  walk(doc.body?.content);
  walk(doc.headers ? Object.values(doc.headers).flatMap((header) => header.content || []) : undefined);
  walk(doc.footers ? Object.values(doc.footers).flatMap((footer) => footer.content || []) : undefined);
  return chunks.join("");
}

function docUrl(id: string): string {
  return `https://docs.google.com/document/d/${id}/edit`;
}

function appIdFromClientId(clientId?: string): string | null {
  const prefix = clientId?.split("-")[0];
  return prefix && /^\d+$/.test(prefix) ? prefix : null;
}

export class GoogleDocsRuntime implements DocsProvider {
  constructor(private readonly options: GoogleDocsRuntimeOptions) {}

  oauthConfigured(): boolean {
    return Boolean(this.options.clientId && this.options.clientSecret);
  }

  dwdConfigured(): boolean {
    return Boolean(this.options.serviceAccountFile && this.options.impersonateUser);
  }

  async status(userId: string): Promise<GoogleStatus> {
    const user = await this.options.users.findById(userId);
    const oauthConnected = Boolean(user?.google?.refreshTokenEnc);
    if (oauthConnected) {
      return {
        connected: true,
        email: user?.google?.email ?? null,
        oauthConfigured: this.oauthConfigured(),
        dwdConfigured: this.dwdConfigured(),
        mode: "oauth",
      };
    }
    if (this.dwdConfigured()) {
      return {
        connected: true,
        email: this.options.impersonateUser ?? null,
        oauthConfigured: this.oauthConfigured(),
        dwdConfigured: true,
        mode: "dwd",
      };
    }
    return {
      connected: false,
      email: null,
      oauthConfigured: this.oauthConfigured(),
      dwdConfigured: this.dwdConfigured(),
      mode: null,
    };
  }

  connectUrl(userId: string, returnUrl: string): string {
    if (!this.oauthConfigured()) {
      throw new Error("Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.");
    }
    if (!isAllowedReturnUrl(returnUrl, this.options.webOrigin)) {
      throw new Error("Invalid return URL");
    }
    const client = this.oauthClient();
    const state = signOAuthState(
      { userId, returnUrl, exp: Date.now() + 10 * 60 * 1000 },
      this.options.stateSecret,
    );
    return client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: GOOGLE_OAUTH_SCOPES,
      state,
    });
  }

  async handleCallback(code: string, state: string): Promise<{ returnUrl: string }> {
    const payload = verifyOAuthState(state, this.options.stateSecret);
    if (!isAllowedReturnUrl(payload.returnUrl, this.options.webOrigin)) {
      throw new Error("Invalid return URL");
    }
    const client = this.oauthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.refresh_token) {
      throw new Error("Google did not return a refresh token. Reconnect and grant consent.");
    }
    client.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: "v2", auth: client });
    const profile = await oauth2.userinfo.get();
    const connection: GoogleConnection = {
      id: profile.data.id || "",
      email: (profile.data.email || "").toLowerCase(),
      refreshTokenEnc: encryptSecret(tokens.refresh_token, this.options.tokenSecret),
      updatedAt: new Date(),
    };
    await this.options.users.updateGoogle(payload.userId, connection);
    return { returnUrl: payload.returnUrl };
  }

  async disconnect(userId: string): Promise<void> {
    await this.options.users.updateGoogle(userId, null);
  }

  async pickerCredentials(userId: string): Promise<GooglePickerCredentials> {
    const user = await this.options.users.findById(userId);
    if (!user?.google?.refreshTokenEnc || !this.oauthConfigured()) {
      return {
        connected: false,
        clientId: this.options.clientId ?? null,
        apiKey: this.options.apiKey ?? null,
        appId: appIdFromClientId(this.options.clientId),
        token: null,
      };
    }
    const token = await this.refreshUserAccessToken(userId, user.google);
    return {
      connected: true,
      clientId: this.options.clientId ?? null,
      apiKey: this.options.apiKey ?? null,
      appId: appIdFromClientId(this.options.clientId),
      token,
    };
  }

  async listPlaceholders(userId: string, docId: string): Promise<string[]> {
    const { docs } = await this.clientsFor(userId);
    const { data } = await docs.documents.get({ documentId: docId });
    return extractGdocPlaceholders(collectText(data));
  }

  async getDoc(userId: string, docId: string): Promise<GoogleDocRef> {
    const { drive } = await this.clientsFor(userId);
    const { data } = await drive.files.get({
      fileId: docId,
      fields: "id,name,mimeType,webViewLink",
      supportsAllDrives: true,
    });
    if (!data.id) throw new Error("Google Doc not found");
    if (data.mimeType && data.mimeType !== DOC_MIME) {
      throw new Error("Select a Google Doc. Convert Word files to Google Docs first.");
    }
    return {
      id: data.id,
      name: data.name || "Untitled",
      url: data.webViewLink || docUrl(data.id),
    };
  }

  async createDoc(userId: string, name: string): Promise<GoogleDocRef> {
    const { drive } = await this.clientsFor(userId);
    const folderId = await this.ensureTemplatesFolder(drive);
    const created = await drive.files.create({
      requestBody: {
        name,
        mimeType: DOC_MIME,
        parents: folderId ? [folderId] : undefined,
      },
      fields: "id,name,webViewLink",
      supportsAllDrives: true,
    });
    if (!created.data.id) throw new Error("Failed to create Google Doc");
    return {
      id: created.data.id,
      name: created.data.name || name,
      url: created.data.webViewLink || docUrl(created.data.id),
    };
  }

  async renderDoc(userId: string, docId: string, data: Record<string, unknown>): Promise<Buffer> {
    const { docs, drive } = await this.clientsFor(userId);
    const copy = await drive.files.copy({
      fileId: docId,
      requestBody: {
        name: `PDF Maker copy ${Date.now()}`,
        mimeType: DOC_MIME,
      },
      supportsAllDrives: true,
    });
    const copyId = copy.data.id;
    if (!copyId) throw new Error("Failed to copy Google Doc");

    try {
      const flat = flattenTemplateData(data);
      const requests = Object.entries(flat).flatMap(([key, value]) => [
        {
          replaceAllText: {
            containsText: { text: `{{${key}}}`, matchCase: true },
            replaceText: value,
          },
        },
        {
          replaceAllText: {
            containsText: { text: `{${key}}`, matchCase: true },
            replaceText: value,
          },
        },
      ]);

      if (requests.length) {
        await docs.documents.batchUpdate({
          documentId: copyId,
          requestBody: { requests },
        });
      }

      const exported = await drive.files.export(
        { fileId: copyId, mimeType: "application/pdf" },
        { responseType: "arraybuffer" },
      );
      return Buffer.from(exported.data as ArrayBuffer);
    } finally {
      await drive.files.delete({ fileId: copyId, supportsAllDrives: true }).catch(() => undefined);
    }
  }

  private oauthClient() {
    return new google.auth.OAuth2(this.options.clientId, this.options.clientSecret, this.options.redirectUri);
  }

  private async clientsFor(userId: string): Promise<GoogleClients> {
    const user = await this.options.users.findById(userId);
    const mode = selectGoogleAuthMode({
      hasUserRefreshToken: Boolean(user?.google?.refreshTokenEnc),
      oauthConfigured: this.oauthConfigured(),
      dwdConfigured: this.dwdConfigured(),
    });
    const auth = mode === "oauth" ? await this.oauthAuth(userId, user!.google!) : this.dwdAuth();
    return {
      auth,
      docs: google.docs({ version: "v1", auth }),
      drive: google.drive({ version: "v3", auth }),
    };
  }

  private async oauthAuth(userId: string, connection: GoogleConnection) {
    const client = this.oauthClient();
    const refreshToken = decryptSecret(connection.refreshTokenEnc, this.options.tokenSecret);
    client.setCredentials({ refresh_token: refreshToken });
    const refreshed = await client.refreshAccessToken();
    const nextRefresh = preserveRefreshToken(refreshToken, refreshed.credentials.refresh_token);
    if (nextRefresh !== refreshToken || refreshed.credentials.access_token) {
      await this.options.users.updateGoogle(userId, {
        ...connection,
        refreshTokenEnc: encryptSecret(nextRefresh, this.options.tokenSecret),
        updatedAt: new Date(),
      });
    }
    client.setCredentials({
      refresh_token: nextRefresh,
      access_token: refreshed.credentials.access_token,
      expiry_date: refreshed.credentials.expiry_date,
    });
    return client;
  }

  private async refreshUserAccessToken(userId: string, connection: GoogleConnection): Promise<string> {
    const client = await this.oauthAuth(userId, connection);
    const token = client.credentials.access_token;
    if (!token) throw new Error("Could not refresh Google access token");
    return token;
  }

  private dwdAuth() {
    if (!this.options.serviceAccountFile || !this.options.impersonateUser) {
      throw new Error("Domain-wide delegation is not configured.");
    }
    const credentials = JSON.parse(readFileSync(this.options.serviceAccountFile, "utf8")) as {
      client_email: string;
      private_key: string;
    };
    return new google.auth.JWT({
      email: credentials.client_email,
      key: credentials.private_key,
      scopes: GOOGLE_OAUTH_SCOPES,
      subject: this.options.impersonateUser,
    });
  }

  private async ensureTemplatesFolder(drive: drive_v3.Drive): Promise<string | null> {
    const parentId = await this.findOrCreateFolder(drive, "PDF Maker");
    if (!parentId) return null;
    return this.findOrCreateFolder(drive, "Templates", parentId);
  }

  private async findOrCreateFolder(
    drive: drive_v3.Drive,
    name: string,
    parentId?: string,
  ): Promise<string | null> {
    const parentClause = parentId ? `'${parentId}' in parents` : "'root' in parents";
    const listed = await drive.files.list({
      q: `mimeType='${FOLDER_MIME}' and name='${name.replace(/'/g, "\\'")}' and ${parentClause} and trashed=false`,
      fields: "files(id,name)",
      pageSize: 1,
      spaces: "drive",
    });
    const existing = listed.data.files?.[0]?.id;
    if (existing) return existing;
    const created = await drive.files.create({
      requestBody: {
        name,
        mimeType: FOLDER_MIME,
        parents: parentId ? [parentId] : undefined,
      },
      fields: "id",
    });
    return created.data.id ?? null;
  }
}

export function createGoogleDocsRuntime(options: GoogleDocsRuntimeOptions): GoogleDocsRuntime {
  return new GoogleDocsRuntime(options);
}

export class UnconfiguredDocsProvider implements DocsProvider {
  async renderDoc(): Promise<Buffer> {
    throw new Error("Google Docs is not configured. Connect Google or set domain-wide delegation.");
  }

  async listPlaceholders(): Promise<string[]> {
    throw new Error("Google Docs is not configured. Connect Google or set domain-wide delegation.");
  }

  async getDoc(): Promise<GoogleDocRef> {
    throw new Error("Google Docs is not configured. Connect Google or set domain-wide delegation.");
  }

  async createDoc(): Promise<GoogleDocRef> {
    throw new Error("Google Docs is not configured. Connect Google or set domain-wide delegation.");
  }
}
