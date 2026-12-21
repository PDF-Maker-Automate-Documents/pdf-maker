import { api } from "./api";

export async function connectGoogle(returnUrl = window.location.href) {
  const result = await api.startGoogleConnect(returnUrl);
  window.location.href = result.url;
}

export function extractDocId(value: string) {
  const match = value.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match?.[1] || value.trim();
}

type PickerDoc = {
  id: string;
  name?: string;
  mimeType?: string;
  url?: string;
};

type GooglePickerView = {
  setMimeTypes: (mimeTypes: string) => GooglePickerView;
};

type GooglePickerBuilder = {
  addView: (view: GooglePickerView) => GooglePickerBuilder;
  setOAuthToken: (token: string) => GooglePickerBuilder;
  setDeveloperKey: (key: string) => GooglePickerBuilder;
  setAppId: (appId: string) => GooglePickerBuilder;
  setCallback: (cb: (data: Record<string, unknown>) => void) => GooglePickerBuilder;
  build: () => { setVisible: (visible: boolean) => void };
};

declare global {
  interface Window {
    gapi?: {
      load: (api: string, options: { callback: () => void; onerror?: () => void }) => void;
    };
    google?: {
      picker: {
        Action: { PICKED: string; CANCEL: string };
        ViewId: { DOCUMENTS: string };
        Document: { ID: string; NAME: string; MIME_TYPE: string; URL: string };
        DocsView: new (viewId: string) => GooglePickerView;
        PickerBuilder: new () => GooglePickerBuilder;
      };
    };
  }
}

function loadPickerApi(): Promise<void> {
  if (window.google?.picker) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-google-picker]");
    const onReady = () => {
      if (!window.gapi) {
        reject(new Error("Google API failed to load"));
        return;
      }
      window.gapi.load("picker", {
        callback: () => resolve(),
        onerror: () => reject(new Error("Google Picker failed to load")),
      });
    };
    if (existing) {
      existing.addEventListener("load", onReady, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://apis.google.com/js/api.js";
    script.async = true;
    script.dataset.googlePicker = "true";
    script.onload = onReady;
    script.onerror = () => reject(new Error("Google API failed to load"));
    document.body.appendChild(script);
  });
}

export async function pickGoogleDoc(): Promise<PickerDoc | null> {
  const credentials = await api.googlePickerToken();
  if (!credentials.connected || !credentials.token) {
    throw new Error("Connect Google to pick a Doc from Drive.");
  }
  if (!credentials.apiKey || !credentials.clientId) {
    throw new Error("GOOGLE_API_KEY is not configured. Paste a Google Doc URL instead.");
  }

  await loadPickerApi();
  const pickerApi = window.google?.picker;
  if (!pickerApi) throw new Error("Google Picker is unavailable");

  return new Promise((resolve, reject) => {
    const view = new pickerApi.DocsView(pickerApi.ViewId.DOCUMENTS);
    view.setMimeTypes("application/vnd.google-apps.document");
    const builder = new pickerApi.PickerBuilder()
      .addView(view)
      .setOAuthToken(credentials.token!)
      .setDeveloperKey(credentials.apiKey!)
      .setCallback((data) => {
        const action = data.action;
        if (action === pickerApi.Action.CANCEL) {
          resolve(null);
          return;
        }
        if (action !== pickerApi.Action.PICKED) return;
        const docs = data.docs as Array<Record<string, string>> | undefined;
        const doc = docs?.[0];
        if (!doc) {
          resolve(null);
          return;
        }
        const mimeType = doc[pickerApi.Document.MIME_TYPE] || doc.mimeType;
        if (mimeType && mimeType !== "application/vnd.google-apps.document") {
          reject(new Error("Select a Google Doc. Convert Word files to Google Docs first."));
          return;
        }
        resolve({
          id: doc[pickerApi.Document.ID] || doc.id,
          name: doc[pickerApi.Document.NAME] || doc.name,
          mimeType,
          url: doc[pickerApi.Document.URL] || doc.url,
        });
      });
    if (credentials.appId) builder.setAppId(credentials.appId);
    builder.build().setVisible(true);
  });
}
