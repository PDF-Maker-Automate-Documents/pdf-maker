import { X } from "lucide-react";
import {
  GALLERY_CATEGORIES,
  GALLERY_TEMPLATES,
  type GalleryTemplate,
} from "./constants/wysiwygGalleryTemplates";

export function WysiwygTemplateGalleryModal({
  open,
  onClose,
  selectedId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  selectedId: string | null;
  onSelect: (item: GalleryTemplate) => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
      <div
        className="relative w-full max-w-[900px] rounded-lg bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          aria-label="Close template gallery"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-base font-semibold text-gray-800">Template gallery</h2>
        <p className="mb-4 mt-2 text-xs text-gray-500">
          Pick a starter template. You can edit HTML, CSS, settings, and sample JSON after creation.
        </p>
        <div className="max-h-[60vh] space-y-6 overflow-y-auto pr-1">
          {GALLERY_CATEGORIES.map((category) => {
            const items = GALLERY_TEMPLATES.filter((template) => template.categoryId === category.id);
            if (!items.length) return null;
            return (
              <section key={category.id}>
                <h3 className="mb-2 text-sm font-semibold text-gray-800">{category.label}</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {items.map((item) => {
                    const isSelected = selectedId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelect(item)}
                        className={`overflow-hidden rounded-lg border-2 bg-white text-left transition hover:border-blue-300 ${
                          isSelected ? "border-[#407bff] shadow-sm" : "border-gray-200"
                        }`}
                      >
                        <div className="border-b border-gray-100 bg-gray-50 p-2">
                          <img
                            src={item.imageUrl}
                            alt={`${item.name} preview`}
                            className="mx-auto h-36 w-full object-cover object-top"
                            loading="lazy"
                          />
                        </div>
                        <div className="p-3">
                          <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                          <p className="mt-1 text-xs text-gray-500">{item.description}</p>
                          <span className="mt-2 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                            {item.settings?.pageSize}
                          </span>
                          <span className="ml-2 mt-2 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                            {item.settings?.orientation}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
