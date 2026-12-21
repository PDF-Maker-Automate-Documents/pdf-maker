import { useEffect, useRef } from "react";
import suneditor from "suneditor";
import type SunEditor from "suneditor/src/lib/core";
import "suneditor/dist/css/suneditor.min.css";
import { api } from "@/lib/api";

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
    editor.onChange = (contents: string) => onChangeRef.current(contents);
    editor.onImageUploadBefore = (files, _info, _core, uploadHandler) => {
      const file = files[0];
      if (!file) return undefined;
      void api
        .uploadImage(file)
        .then((result) => {
          const uploaded = result.result[0];
          uploadHandler({
            result: [{ url: uploaded.url, name: uploaded.name, size: uploaded.size }],
          });
        })
        .catch((error: Error) => uploadHandler(error.message));
      return undefined;
    };
    editorRef.current = editor;
    return () => {
      editor.destroy();
      editorRef.current = null;
    };
    // Recreate only on mount; parent remounts via key when switching body/header/footer.
  }, []);

  return (
    <div className="h-full">
      <textarea ref={textareaRef} defaultValue={html} />
    </div>
  );
}
