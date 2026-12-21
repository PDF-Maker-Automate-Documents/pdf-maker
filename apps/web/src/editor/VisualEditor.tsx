import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import suneditor, { plugins as sunEditorPlugins } from "suneditor";
import "./styles/suneditor/suneditor.css";
import "./styles/suneditor/suneditor-contents.css";
import "./styles/editorOnlyVisibility.css";
import "./styles/customEditorStyle.css";

import { api } from "@/lib/api";
import { restoreCanonicalFileUrls, rewriteHtmlFileUrls } from "@/lib/files";
import { getEditorHtml, type EditorInstance } from "./utils/insertAtCursor";
import { EDITOR_ONLY_CLASS } from "./constants/editorOnly";
import { buildVariableAutocompleteOptions, syncVariableAutocompleteData } from "./utils/variableAutocomplete";
import {
  HidePreviewTrPlugin,
  HidePreviewPPlugin,
  HidePreviewPrePlugin,
  HIDE_PREVIEW_PLUGIN_KEYS,
} from "./plugins/hideInPreviewPlugins";
import { EDITOR_FONT_LIST, ensureGoogleFontsStylesheet } from "./constants/editorFonts";
import { compressImageFile } from "./utils/compressImage";

const HIDE_PREVIEW_BUTTONS = HIDE_PREVIEW_PLUGIN_KEYS;

const SUNEDITOR_BUTTON_LIST = [
  ["undo", "redo"],
  "|",
  ["blockStyle", "font", "fontSize"],
  "|",
  ["bold", "italic", "underline", "strike", "subscript", "superscript"],
  "|",
  ["fontColor", "backgroundColor"],
  "|",
  ["removeFormat", "copyFormat", "textStyle"],
  "|",
  [
    "blockquote",
    "paragraphStyle",
    "|",
    "align",
    "list_numbered",
    "list_bulleted",
    "|",
    "dir",
    "outdent",
    "indent",
    "lineHeight",
  ],
  ["table", "link", "image"],
  [":Insert-default.more_plus", "hr", "anchor", "|", "template", "layout"],
  "|",
  HIDE_PREVIEW_BUTTONS,
  "|",
  ["fullScreen", "showBlocks", "codeBlock", "codeView"],
];

const ALL_PLUGINS = {
  ...sunEditorPlugins,
  hidePreview_tr: HidePreviewTrPlugin,
  hidePreview_p: HidePreviewPPlugin,
  hidePreview_pre: HidePreviewPrePlugin,
};

function buildHidePreviewPluginOptions(getOnContentChange: () => ((html: string) => void) | undefined) {
  return HIDE_PREVIEW_PLUGIN_KEYS.reduce<Record<string, { getOnContentChange: typeof getOnContentChange }>>((acc, key) => {
    acc[key] = { getOnContentChange };
    return acc;
  }, {});
}

type ImageUploadInfo = {
  isUpdate?: boolean;
  element?: HTMLImageElement;
  files?: FileList | File[] | { name?: string };
  url?: string;
  anchor?: unknown;
  inputWidth?: string;
  inputHeight?: string;
  align?: string;
  alt?: string;
};

async function insertUploadedImages(
  editor: EditorInstance | null,
  info: ImageUploadInfo,
  uploads: Array<{ url: string; name: string; size: number }>,
) {
  const imagePlugin = editor?.$?.plugins?.image;
  if (!imagePlugin || !uploads.length) return;

  for (let i = 0; i < uploads.length; i += 1) {
    const uploaded = uploads[i];
    const fileMeta = {
      name: uploaded.name,
      size: uploaded.size || 0,
    };
    const isLast = i === uploads.length - 1;

    if (info.isUpdate && info.element && i === 0) {
      info.element.src = uploaded.url;
      imagePlugin.fileManager?.setFileData?.(info.element, fileMeta);
      editor?.$?.component?.select?.(info.element, imagePlugin.constructor?.key);
      break;
    }

    if (typeof imagePlugin.create === "function") {
      imagePlugin.create(
        uploaded.url,
        info.anchor || null,
        info.inputWidth || "auto",
        info.inputHeight || "auto",
        info.align || "none",
        fileMeta,
        info.alt || "",
        isLast,
      );
    }
  }
}

export function VisualEditor({
  mode,
  html,
  sampleData,
  textDirection = "ltr",
  onChange,
  onTextDirectionChange,
  editorRef,
  blobToCanonical,
}: {
  mode: string;
  html: string;
  sampleData: Record<string, unknown>;
  textDirection?: "ltr" | "rtl";
  onChange: (html: string) => void;
  onTextDirectionChange?: (dir: "ltr" | "rtl") => void;
  editorRef: MutableRefObject<EditorInstance | null>;
  blobToCanonical: MutableRefObject<Map<string, string>>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const instanceRef = useRef<EditorInstance | null>(null);
  const modeRef = useRef(mode);
  const onChangeRef = useRef(onChange);
  const onTextDirectionChangeRef = useRef(onTextDirectionChange);
  const sampleDataRef = useRef(sampleData);
  const textDirectionRef = useRef(textDirection);
  const lastEmittedHtmlRef = useRef(html);
  const [ready, setReady] = useState(false);

  modeRef.current = mode;
  onChangeRef.current = onChange;
  onTextDirectionChangeRef.current = onTextDirectionChange;
  sampleDataRef.current = sampleData;
  textDirectionRef.current = textDirection;

  const emitCanonical = useCallback((nextHtml: string) => {
    const canonical = restoreCanonicalFileUrls(nextHtml, blobToCanonical.current);
    lastEmittedHtmlRef.current = canonical;
    onChangeRef.current(canonical);
  }, [blobToCanonical]);

  const getAutocompleteOptions = useCallback(() => {
    return buildVariableAutocompleteOptions(sampleDataRef.current, {
      onAfterSelect: () => {
        const editor = instanceRef.current;
        if (!editor) return;
        editor.$?.history?.push?.(false);
        const nextHtml = getEditorHtml(editor);
        if (restoreCanonicalFileUrls(nextHtml, blobToCanonical.current) === lastEmittedHtmlRef.current) return;
        emitCanonical(nextHtml);
      },
    });
  }, [blobToCanonical, emitCanonical]);

  useEffect(() => {
    if (!textareaRef.current || !containerRef.current) return;

    ensureGoogleFontsStylesheet();

    let editorInstance: EditorInstance | null = null;
    let cancelled = false;

    const handleImageUploadBefore = async ({ info }: { info: ImageUploadInfo }) => {
      if (info?.url && !(info.files && "length" in info.files && info.files.length)) {
        if (/^\/\{\{[\s\S]*?\}\}/.test(info.url)) {
          return {
            ...info,
            url: (info.files as { name?: string } | undefined)?.name,
            alt: info.alt || (info.files as { name?: string } | undefined)?.name,
          };
        }
        return true;
      }

      const files = info?.files && "length" in info.files ? Array.from(info.files as ArrayLike<File>).filter(Boolean) : [];
      if (!files.length) return true;

      const editor = editorInstance || instanceRef.current;
      if (!editor) return false;

      try {
        editor.$?.ui?.showLoading?.();

        const compressed = await Promise.all(files.map((file) => compressImageFile(file)));
        const uploads = [];
        for (const file of compressed) {
          const result = await api.uploadImage(file);
          const uploaded = result.result[0];
          let displayUrl = uploaded.url;
          try {
            displayUrl = await api.fetchFileBlobUrl(uploaded.url);
            blobToCanonical.current.set(displayUrl, uploaded.url);
          } catch {
            displayUrl = uploaded.url;
          }
          uploads.push({ url: displayUrl, name: uploaded.name, size: uploaded.size });
        }

        await insertUploadedImages(editor, info, uploads);
        return undefined;
      } catch (error) {
        console.error("Image upload failed", error);
        const message = error instanceof Error ? error.message : "Image upload failed";
        editor.$?.ui?.alertOpen?.(message, "error");
        return false;
      } finally {
        editor.$?.ui?.hideLoading?.();
      }
    };

    editorInstance = suneditor.create(textareaRef.current, {
      charCounter: true,
      plugins: ALL_PLUGINS,
      toolbar_sticky: -1,
      value: html,
      textDirection: textDirectionRef.current === "rtl" ? "rtl" : "ltr",
      allowedClassName: EDITOR_ONLY_CLASS,
      autocomplete: getAutocompleteOptions(),
      ...buildHidePreviewPluginOptions(() => (nextHtml: string) => emitCanonical(nextHtml)),
      events: {
        onChange: ({ data }: { data: string }) => {
          if (modeRef.current === mode) {
            emitCanonical(data);
          }
        },
        onImageUploadBefore: handleImageUploadBefore as never,
      },
      buttonList: SUNEDITOR_BUTTON_LIST,
      font: { items: EDITOR_FONT_LIST },
      image: {
        allowMultiple: false,
        uploadSizeLimit: 20 * 1024 * 1024,
        uploadSingleSizeLimit: 8 * 1024 * 1024,
        acceptedFormats: "image/jpeg,image/png,image/gif,image/webp",
      },
      link: {
        noAutoPrefix: true,
      },
      autoLinkify: false,
    }) as unknown as EditorInstance;

    instanceRef.current = editorInstance;
    editorRef.current = editorInstance;
    setReady(true);

    void rewriteHtmlFileUrls(html, blobToCanonical.current).then((rewritten) => {
      if (cancelled || !instanceRef.current || rewritten === html) return;
      instanceRef.current.$?.html?.set?.(rewritten);
    });

    const wysiwyg = editorInstance.$?.frameContext?.get?.("wysiwyg");
    let observer: MutationObserver | null = null;

    if (wysiwyg && typeof MutationObserver !== "undefined") {
      const syncDirFromEditor = () => {
        const nextDir = wysiwyg.classList.contains("se-rtl") ? "rtl" : "ltr";
        if (nextDir !== textDirectionRef.current) {
          textDirectionRef.current = nextDir;
          onTextDirectionChangeRef.current?.(nextDir);
        }
      };

      observer = new MutationObserver(syncDirFromEditor);
      observer.observe(wysiwyg, {
        attributes: true,
        attributeFilter: ["class", "dir"],
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      (editorInstance as unknown as { destroy?: () => void })?.destroy?.();
      instanceRef.current = null;
      if (editorRef.current === editorInstance) {
        editorRef.current = null;
      }
      setReady(false);
    };
  }, [mode, editorRef, getAutocompleteOptions, blobToCanonical, emitCanonical]);

  useEffect(() => {
    if (!ready || !instanceRef.current) return;
    syncVariableAutocompleteData(instanceRef.current, sampleData);
  }, [sampleData, ready]);

  useEffect(() => {
    if (!ready || !instanceRef.current) return;
    const currentDir = instanceRef.current.$?.options?.get?.("_rtl") ? "rtl" : "ltr";
    if (currentDir === textDirection) return;
    instanceRef.current.$?.ui?.setDir?.(textDirection);
  }, [textDirection, ready]);

  useEffect(() => {
    if (!ready || !instanceRef.current) return;
    if (html === lastEmittedHtmlRef.current) return;

    const current = restoreCanonicalFileUrls(getEditorHtml(instanceRef.current), blobToCanonical.current);
    if (current === html) {
      lastEmittedHtmlRef.current = html;
      return;
    }

    void rewriteHtmlFileUrls(html, blobToCanonical.current).then((rewritten) => {
      if (!instanceRef.current) return;
      instanceRef.current.$?.html?.set?.(rewritten);
      lastEmittedHtmlRef.current = html;
    });
  }, [html, ready, mode, blobToCanonical]);

  return (
    <div className="flex h-full flex-col">
      <div ref={containerRef} className="flex h-full min-h-0 w-full flex-1 overflow-hidden">
        <textarea ref={textareaRef} />
      </div>
    </div>
  );
}

export function getLiveEditorHtml(
  editor: EditorInstance | null,
  blobToCanonical: Map<string, string>,
) {
  return restoreCanonicalFileUrls(getEditorHtml(editor), blobToCanonical);
}
