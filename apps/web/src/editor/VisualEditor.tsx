import { useEffect, useRef } from "react";
import suneditor from "suneditor";
import type SunEditor from "suneditor/src/lib/core";
import "suneditor/dist/css/suneditor.min.css";
import { api } from "@/lib/api";
import { restoreCanonicalFileUrls, rewriteHtmlFileUrls } from "@/lib/files";

export function VisualEditor({
  html,
  onChange,
}: {
  html: string;
  onChange: (html: string) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editorRef = useRef<SunEditor | null>(null);
  const onChangeRef = useRef(onChange);
  const blobToCanonical = useRef(new Map<string, string>());
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!textareaRef.current) return;
    const editor = suneditor.create(textareaRef.current, {
      height: "100%",
      value: html,
      buttonList: [
        ["undo", "redo"],
        ["font", "fontSize", "formatBlock"],
        ["bold", "underline", "italic", "strike"],
        ["fontColor", "hiliteColor"],
        ["align", "list", "table", "link", "image"],
        ["fullScreen", "codeView"],
      ],
    });
    let ready = false;
    editor.onChange = (contents: string) => {
      if (!ready) return;
      onChangeRef.current(restoreCanonicalFileUrls(contents, blobToCanonical.current));
    };
    editor.onImageUploadBefore = (files, _info, _core, uploadHandler) => {
      const file = files[0];
      if (!file) return undefined;
      void api
        .uploadImage(file)
        .then(async (result) => {
          const uploaded = result.result[0];
          let displayUrl = uploaded.url;
          try {
            displayUrl = await api.fetchFileBlobUrl(uploaded.url);
            blobToCanonical.current.set(displayUrl, uploaded.url);
          } catch {
            displayUrl = uploaded.url;
          }
          uploadHandler({
            result: [{ url: displayUrl, name: uploaded.name, size: uploaded.size }],
          });
        })
        .catch((error: Error) => uploadHandler(error.message));
      return undefined;
    };
    editorRef.current = editor;
    void rewriteHtmlFileUrls(html, blobToCanonical.current).then((rewritten) => {
      if (editorRef.current && rewritten !== html) {
        editorRef.current.setContents(rewritten);
      }
      ready = true;
    });
    return () => {
      editor.destroy();
      editorRef.current = null;
      for (const blobUrl of blobToCanonical.current.keys()) {
        URL.revokeObjectURL(blobUrl);
      }
      blobToCanonical.current.clear();
    };
    // Recreate only on mount; parent remounts via key when switching body/header/footer.
  }, []);

  return (
    <div className="h-full">
      <textarea ref={textareaRef} defaultValue={html} />
    </div>
  );
}
