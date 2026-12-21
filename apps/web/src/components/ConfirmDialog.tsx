import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  pending?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[201] w-[calc(100%-2rem)] max-w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-6 shadow-xl md:p-8">
          <Dialog.Title className="mb-1 text-base font-bold text-gray-800">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-xs text-gray-600">{description}</Dialog.Description>
          <div className="mt-6 flex gap-2">
            <Button variant="secondary" className="w-full" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="destructive" className="w-full" disabled={pending} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
          <Dialog.Close className="absolute right-0 top-1 m-3 text-gray-500 hover:text-gray-700 md:m-4" aria-label="Close">
            <X className="h-5 w-5" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
