import type { Template } from "@pdf-maker/core";

export function editorPath(template: Pick<Template, "id" | "type">) {
  return template.type === "html" ? `/templates/${template.id}/html` : `/templates/${template.id}/gdoc`;
}
