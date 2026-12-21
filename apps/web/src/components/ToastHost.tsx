import { useEffect, useState } from "react";
import { subscribeToasts } from "@/lib/toast";

export function ToastHost() {
  const [items, setItems] = useState<Array<{ id: number; kind: "success" | "error"; message: string }>>([]);

  useEffect(() => subscribeToasts(setItems), []);

  if (!items.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[11000] flex -translate-x-1/2 flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={`rounded-md px-3 py-2 text-xs font-medium text-white shadow-lg ${
            item.kind === "success" ? "bg-gray-800" : "bg-red-600"
          }`}
        >
          {item.message}
        </div>
      ))}
    </div>
  );
}
