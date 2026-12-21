import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const placements = {
  right: "left-full top-1/2 ml-3 -translate-y-1/2",
  bottom: "left-1/2 top-full mt-2 -translate-x-1/2",
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
};

export function Tooltip({
  content,
  children,
  side = "right",
  className,
}: {
  content: ReactNode;
  children: ReactNode;
  side?: keyof typeof placements;
  className?: string;
}) {
  return (
    <div className={cn("group relative", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 hidden whitespace-nowrap rounded-md bg-gray-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg md:group-hover:block",
          placements[side],
        )}
      >
        {content}
      </span>
    </div>
  );
}
