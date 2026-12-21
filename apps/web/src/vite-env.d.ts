/// <reference types="vite/client" />

declare module "suneditor/src/interfaces/index.js" {
  export { PluginCommand } from "suneditor/interfaces";
}

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_DOCS_URL?: string;
  readonly VITE_GITHUB_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
