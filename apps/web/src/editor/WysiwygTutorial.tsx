import { useState, useEffect, useCallback } from "react";
import { CircleHelp, Code, Eye, FileText, Layers, Save, X } from "lucide-react";

const ICONS = {
  FiLayers: Layers,
  FiCode: Code,
  FiEye: Eye,
  FiSave: Save,
  BsFileEarmarkPdf: FileText,
};

export const WYSIWYG_EDITOR_TUTORIAL_STORAGE_KEY =
  "wysiwyg-editor-tutorial-seen";

export const WYSIWYG_EDITOR_TUTORIAL_SLIDES = [
  {
    title: "Edit the template visually",
    description:
      "Start in Body mode to design the main document, then switch to CSS, Header, or Footer when you need layout or print polish.",
    icon: "FiLayers",
    visual: "modes",
    target: "mode-switcher",
  },
  {
    title: "Use the right-side tools",
    description:
      "This panel is where you switch between Fields, Settings, Preview, and JSON Data for API templates.",
    icon: "FiCode",
    visual: "sidebar",
    target: "editor-right-panel",
  },
  {
    title: "Preview with real data",
    description:
      "Open Preview to render the current template with sample data. For API templates, update JSON Data first, then use Preview to verify loops, conditions, and field output.",
    icon: "FiEye",
    visual: "preview",
    target: "preview-tab",
  },
  {
    title: "Save when you're ready",
    description:
      "Your edits stay in the editor while you work, but use Save to persist the final body, header, footer, CSS, settings, and sample data.",
    icon: "FiSave",
    visual: "save",
    target: "save-button",
  },
  {
    title: "Generate a PDF",
    description:
      "Click Generate after saving to render a PDF from the current template and sample JSON.",
    icon: "BsFileEarmarkPdf",
    visual: "generate",
    target: "generate-button",
  },
];

function getIconComponent(iconName: string) {
  return ICONS[iconName as keyof typeof ICONS] || Layers;
}

function TutorialVisual({ type }: { type: string }) {
  if (type === "dropdown") {
    return (
      <div className="rounded-xl border border-white/80 bg-white/90 p-3 shadow-sm">
        <div className="mb-2 h-3 w-24 rounded bg-blue-100" />
        <div className="flex items-center justify-between rounded-lg border border-blue-100 bg-white px-3 py-2">
          <div>
            <div className="h-2.5 w-28 rounded bg-gray-300" />
            <div className="mt-2 h-2 w-16 rounded bg-gray-200" />
          </div>
          <div className="text-blue-500">▾</div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="h-8 rounded-lg bg-blue-50" />
          <div className="h-8 rounded-lg bg-gray-100" />
        </div>
      </div>
    );
  }

  if (type === "sidebar") {
    return (
      <div className="rounded-xl border border-white/80 bg-white/90 p-3 shadow-sm">
        <div className="flex gap-2">
          <div className="flex-1 space-y-2">
            <div className="h-3 w-20 rounded bg-blue-100" />
            <div className="h-10 rounded-lg bg-gray-100" />
            <div className="h-10 rounded-lg bg-gray-100" />
          </div>
          <div className="w-28 rounded-lg border border-blue-100 bg-blue-50 p-2">
            <div className="mb-2 h-2.5 w-12 rounded bg-blue-300" />
            <div className="space-y-2">
              <div className="h-2 rounded bg-white" />
              <div className="h-2 rounded bg-white" />
              <div className="h-2 rounded bg-white" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "preview") {
    return (
      <div className="rounded-xl border border-white/80 bg-white/90 p-3 shadow-sm">
        <div className="mb-3 flex gap-2">
          <div className="h-7 w-16 rounded-full bg-blue-600" />
          <div className="h-7 w-16 rounded-full bg-gray-200" />
          <div className="h-7 w-16 rounded-full bg-gray-200" />
        </div>
        <div className="rounded-lg border border-blue-100 bg-gray-50 p-3">
          <div className="mx-auto h-24 w-20 rounded bg-white shadow-sm" />
          <div className="mt-3 h-2.5 w-24 rounded bg-blue-200" />
          <div className="mt-2 h-2 w-full rounded bg-gray-200" />
          <div className="mt-2 h-2 w-4/5 rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  if (type === "copy") {
    return (
      <div className="rounded-xl border border-white/80 bg-white/90 p-3 shadow-sm">
        <div className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-200">
          <span>{"{ bodyHtml, css, ... }"}</span>
          <span className="rounded bg-blue-500 px-2 py-1 text-white">Copy</span>
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-2 w-11/12 rounded bg-gray-200" />
          <div className="h-2 w-4/5 rounded bg-gray-200" />
          <div className="h-2 w-3/5 rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  if (type === "save") {
    return (
      <div className="rounded-xl border border-white/80 bg-white/90 p-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-2.5 w-24 rounded bg-gray-300" />
            <div className="h-2 w-16 rounded bg-gray-200" />
          </div>
          <div className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">
            Save
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="h-9 rounded-lg bg-gray-100" />
          <div className="h-9 rounded-lg bg-gray-100" />
          <div className="h-9 rounded-lg bg-blue-50" />
        </div>
      </div>
    );
  }

  if (type === "generate") {
    return (
      <div className="rounded-xl border border-white/80 bg-white/90 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-100 bg-gray-50 p-3">
          <div className="flex-1">
            <div className="h-2.5 w-24 rounded bg-gray-300" />
            <div className="mt-2 h-2 w-32 rounded bg-gray-200" />
          </div>
          <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
            Generate
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
          <div className="h-2 w-2 rounded-full bg-blue-500" />
          <div className="h-2 w-20 rounded bg-gray-200" />
          <div className="text-gray-400">{"->"}</div>
          <div className="h-2 w-28 rounded bg-blue-100" />
        </div>
        <div className="mt-3 rounded-lg border border-dashed border-blue-200 bg-blue-50/70 p-3">
          <div className="h-2.5 w-28 rounded bg-blue-200" />
          <div className="mt-2 h-2 w-full rounded bg-white" />
          <div className="mt-2 h-2 w-5/6 rounded bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/80 bg-white/90 p-3 shadow-sm">
      <div className="mb-3 flex gap-2">
        <div className="h-7 w-16 rounded-full bg-blue-600" />
        <div className="h-7 w-16 rounded-full bg-gray-200" />
        <div className="h-7 w-16 rounded-full bg-gray-200" />
        <div className="h-7 w-16 rounded-full bg-gray-200" />
      </div>
      <div className="rounded-lg border border-blue-100 bg-white p-3">
        <div className="h-20 rounded bg-gray-100" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="h-2 rounded bg-gray-200" />
          <div className="h-2 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

type TutorialSlide = (typeof WYSIWYG_EDITOR_TUTORIAL_SLIDES)[number];

export function WysiwygTutorialModal({
  open,
  slides,
  currentIndex,
  onNext,
  onBack,
  onSelect,
  onClose,
}: {
  open: boolean;
  slides: TutorialSlide[];
  currentIndex: number;
  onNext: (index?: number) => void;
  onBack: () => void;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  const slide = slides[currentIndex] || slides[0];
  const Icon = getIconComponent(slide.icon);
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === slides.length - 1;
  const [highlightRect, setHighlightRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const updateHighlight = useCallback(() => {
    if (!slide?.target) {
      setHighlightRect(null);
      return;
    }

    const element = document.querySelector(`[data-tour-id="${slide.target}"]`);

    if (!element) {
      setHighlightRect(null);
      return;
    }

    const rect = element.getBoundingClientRect();
    const padding = 8;
    setHighlightRect({
      top: Math.max(rect.top - padding, 0),
      left: Math.max(rect.left - padding, 8),
      width: rect.width + padding * 2,
      height: rect.height + padding * 2,
    });
  }, [slide?.target]);

  useEffect(() => {
    updateHighlight();

    if (slide?.target) {
      const element = document.querySelector(
        `[data-tour-id="${slide.target}"]`
      );
      element?.scrollIntoView?.({
        block: "center",
        inline: "nearest",
        behavior: "smooth",
      });
    }

    const timer = window.setTimeout(updateHighlight, 250);
    window.addEventListener("resize", updateHighlight);
    window.addEventListener("scroll", updateHighlight, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", updateHighlight);
      window.removeEventListener("scroll", updateHighlight, true);
    };
  }, [slide?.target, updateHighlight]);

  if (!open || !slides?.length) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/10 px-4"
      onClick={onClose}
    >
      {highlightRect && (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-blue-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.32)] transition-all duration-200"
          style={{
            top: highlightRect.top,
            left: highlightRect.left,
            width: highlightRect.width,
            height: highlightRect.height,
            boxShadow:
              "0 0 0 9999px rgba(15, 23, 42, 0.32), 0 0 0 4px rgba(59, 130, 246, 0.15)",
          }}
        />
      )}

      <div
        className="relative z-[10000] w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          aria-label="Close tutorial"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="pr-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
            Quick tour
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-gray-900">
            {slide.title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            {slide.description}
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
          <div className="mb-4 inline-flex items-center rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
            Step {currentIndex + 1} of {slides.length}
          </div>
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <TutorialVisual type={slide.visual} />
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {slides.map((item, index) => (
            <button
              key={`${item.title}-${index}`}
              type="button"
              onClick={() => onSelect?.(index)}
              className={`h-2.5 rounded-full transition-all ${
                index === currentIndex
                  ? "w-8 bg-blue-600"
                  : "w-2.5 bg-gray-300 hover:bg-gray-400"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-medium text-gray-500 transition hover:text-gray-700"
            >
              Skip
            </button>
            {!isFirst && (
              <button
                type="button"
                onClick={() => onBack()}
                className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                Back
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => (isLast ? onClose() : onNext())}
            className="rounded-md bg-[#407bff] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {isLast ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function WysiwygHelpButton({
  slides = WYSIWYG_EDITOR_TUTORIAL_SLIDES,
  storageKey = WYSIWYG_EDITOR_TUTORIAL_STORAGE_KEY,
}: {
  slides?: TutorialSlide[];
  storageKey?: string;
}) {
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialIndex, setTutorialIndex] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem(storageKey)) {
      setTutorialOpen(true);
    }
  }, [storageKey]);

  const completeTutorial = useCallback(() => {
    localStorage.setItem(storageKey, "1");
    setTutorialOpen(false);
    setTutorialIndex(0);
  }, [storageKey]);

  const reopenTutorial = useCallback(() => {
    setTutorialIndex(0);
    setTutorialOpen(true);
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={reopenTutorial}
        className="rounded px-2 py-1.5 text-gray-500 transition hover:text-[#407bff]"
        title="Quick tutorial"
        aria-label="Quick tutorial"
      >
        <CircleHelp className="h-4 w-4" />
      </button>

      <WysiwygTutorialModal
        open={tutorialOpen}
        slides={slides}
        currentIndex={tutorialIndex}
        onNext={(index) =>
          setTutorialIndex((prev) =>
            typeof index === "number"
              ? index
              : Math.min(prev + 1, slides.length - 1)
          )
        }
        onBack={() => setTutorialIndex((prev) => Math.max(prev - 1, 0))}
        onSelect={(index) => setTutorialIndex(index)}
        onClose={completeTutorial}
      />
    </>
  );
}
