import type { TemplateType } from "@pdf-maker/core";
import { FileCode, FileText } from "lucide-react";
import { Tooltip } from "@/components/Tooltip";

const types: Record<TemplateType, { label: string; icon: typeof FileText }> = {
  html: { label: "WYSIWYG HTML", icon: FileCode },
  gdoc: { label: "Google Doc", icon: FileText },
};

export function TemplateTypeBadge({ type }: { type: TemplateType }) {
  const { label, icon: Icon } = types[type];
  return (
    <Tooltip content={label} side="top" className="w-fit">
      <div className="flex w-fit items-center rounded-lg bg-gray-800 p-2">
        <Icon className="h-5 w-5 text-white" />
      </div>
    </Tooltip>
  );
}
