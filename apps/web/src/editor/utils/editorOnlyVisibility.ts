import { EDITOR_ONLY_CLASS } from "../constants/editorOnly";
import { getEditorHtml, type EditorInstance } from "./insertAtCursor";

function getWysiwygRoot(instance: EditorInstance | null | undefined) {
  return instance?.$?.frameContext?.get?.("wysiwyg");
}

function getElementFromSelection(instance: EditorInstance | null | undefined) {
  let node = instance?.$?.selection?.getNode?.();
  if (!node) return null;
  if (node.nodeType === Node.TEXT_NODE) {
    node = node.parentElement;
  }
  return node instanceof Element ? node : null;
}

export function findClosestTag(instance: EditorInstance | null | undefined, tagName: string) {
  const wysiwyg = getWysiwygRoot(instance);
  const element = getElementFromSelection(instance);
  if (!wysiwyg || !element) return null;

  const tag = tagName.toLowerCase();
  const match = element.closest(tag);
  if (!match || !wysiwyg.contains(match)) return null;
  return match;
}

export function toggleEditorOnlyOnClosestTag(instance: EditorInstance | null | undefined, tagName: string) {
  const target = findClosestTag(instance, tagName);
  if (!target) {
    return {
      success: false as const,
      message: `Place the cursor inside a <${tagName}> element first.`,
    };
  }

  target.classList.toggle(EDITOR_ONLY_CLASS);
  const isMarked = target.classList.contains(EDITOR_ONLY_CLASS);

  return {
    success: true as const,
    isMarked,
    message: isMarked
      ? `<${tagName.toUpperCase()}> hidden in preview`
      : `<${tagName.toUpperCase()}> visible in preview again`,
    html: getEditorHtml(instance),
  };
}
