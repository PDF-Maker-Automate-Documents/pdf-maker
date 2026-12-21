import { PluginCommand } from "suneditor/src/interfaces/index.js";
import { toast } from "@/lib/toast";
import { createHidePreviewIcon } from "../utils/hidePreviewIcon";
import { toggleEditorOnlyOnClosestTag } from "../utils/editorOnlyVisibility";
import type { EditorInstance } from "../utils/insertAtCursor";

type HidePreviewPluginOptions = {
  title?: string;
  getOnContentChange?: () => ((html: string) => void) | undefined;
};

function createHideInPreviewPlugin(tag: string, displayLabelShort: string, displayLabelLong: string) {
  const pluginKey = `hidePreview_${tag}`;

  class HideInPreviewPlugin extends PluginCommand {
    static key = pluginKey;
    static className = "";
    tagName: string;
    getOnContentChange?: HidePreviewPluginOptions["getOnContentChange"];

    constructor(kernel: unknown, pluginOptions: HidePreviewPluginOptions = {}) {
      super(kernel as never);
      this.tagName = tag;
      this.title = pluginOptions.title || `Hide ${displayLabelLong} in output`;
      this.icon = createHidePreviewIcon(displayLabelShort);
      this.getOnContentChange = pluginOptions.getOnContentChange;
    }

    action() {
      const result = toggleEditorOnlyOnClosestTag({ $: this.$ } as EditorInstance, this.tagName);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      const onContentChange = this.getOnContentChange?.();
      if (onContentChange && result.html !== undefined) {
        onContentChange(result.html);
      }

      toast.success(result.message);
    }
  }

  return HideInPreviewPlugin;
}

export const HidePreviewTrPlugin = createHideInPreviewPlugin("tr", "Row", "Row");
export const HidePreviewPPlugin = createHideInPreviewPlugin("p", "P", "Paragraph");
export const HidePreviewPrePlugin = createHideInPreviewPlugin("pre", "Pre", "Preformatted Text");

export const HIDE_PREVIEW_PLUGIN_KEYS = ["hidePreview_tr", "hidePreview_p", "hidePreview_pre"];
