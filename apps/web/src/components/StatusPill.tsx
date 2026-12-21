import type { RunStatus } from "@pdf-maker/core";
import { cn } from "@/lib/utils";

const styles: Record<RunStatus, { label: string; pill: string; dot: string; text: string }> = {
  success: { label: "Success", pill: "bg-green-100", dot: "bg-green-600", text: "text-green-600" },
  failed: { label: "Failed", pill: "bg-red-100", dot: "bg-red-600", text: "text-red-600" },
  pending: { label: "Pending", pill: "bg-amber-100", dot: "bg-amber-500", text: "text-amber-600" },
};

export function StatusPill({ status }: { status: RunStatus }) {
  const style = styles[status];
  return (
    <div className={cn("flex w-fit items-center rounded-2xl px-4 py-1 shadow-sm", style.pill)}>
      <span className={cn("h-2 w-2 rounded-full", style.dot)} />
      <span className={cn("ml-2 text-[10px] font-medium", style.text)}>{style.label}</span>
    </div>
  );
}
