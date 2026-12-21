import { flattenJsonKeys } from "./flattenJsonKeys";
import { nunjucksVar } from "./nunjucksRef";
import type { EditorInstance } from "./insertAtCursor";

export function buildVariableAutocompleteOptions(
  sampleData: Record<string, unknown> | undefined,
  hooks: { onAfterSelect?: () => void } = {},
) {
  const keys = flattenJsonKeys(sampleData || {}).filter((key) => key !== "data");
  const data = keys.map((key) => ({ key }));
  const { onAfterSelect } = hooks;

  return {
    delayTime: 100,
    limitSize: 20,
    searchStartLength: 0,
    triggers: {
      "{{": {
        data,
        onSelect: (item: { key: string }) => {
          const text = nunjucksVar(item.key);
          if (typeof onAfterSelect === "function") {
            setTimeout(onAfterSelect, 0);
          }
          return text;
        },
      },
    },
  };
}

export function syncVariableAutocompleteData(
  instance: EditorInstance | null | undefined,
  sampleData: Record<string, unknown> | undefined,
) {
  const plugin = instance?.$?.plugins?.autocomplete;
  if (!plugin?.triggerContexts) return;

  const ctx = plugin.triggerContexts.get("{{");
  if (!ctx) return;

  const keys = flattenJsonKeys(sampleData || {}).filter((key) => key !== "data");
  ctx.directData = keys.map((key) => ({ key }));
  ctx.cachingData?.clear();
}
