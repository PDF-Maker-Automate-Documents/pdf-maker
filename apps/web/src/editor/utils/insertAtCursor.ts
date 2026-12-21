export type EditorInstance = {
  $?: {
    html?: {
      get?: () => string;
      set?: (html: string) => void;
      insert?: (html: string) => void;
    };
    history?: { push?: (undo?: boolean) => void };
    frameContext?: { get?: (key: string) => HTMLElement | undefined };
    selection?: { getNode?: () => Node | null };
    options?: { get?: (key: string) => unknown };
    ui?: {
      showLoading?: () => void;
      hideLoading?: () => void;
      alertOpen?: (message: string, type?: string) => void;
      setDir?: (dir: string) => void;
    };
    plugins?: {
      image?: {
        create?: (...args: unknown[]) => void;
        fileManager?: { setFileData?: (element: HTMLElement, meta: { name: string; size: number }) => void };
        constructor?: { key?: string };
      };
      autocomplete?: {
        triggerContexts?: Map<string, { directData?: Array<{ key: string }>; cachingData?: { clear: () => void } }>;
      };
    };
    component?: { select?: (element: HTMLElement, key?: string) => void };
  };
};

export function getEditorHtml(instance: EditorInstance | null | undefined) {
  return instance?.$?.html?.get?.() ?? "";
}

export function insertHtmlAtCursor(instance: EditorInstance | null | undefined, html: string) {
  if (!instance?.$?.html?.insert) return false;
  instance.$.html.insert(html);
  return true;
}

export function setEditorHtml(instance: EditorInstance | null | undefined, html: string) {
  if (!instance?.$?.html?.set) return false;
  instance.$.html.set(html);
  return true;
}
