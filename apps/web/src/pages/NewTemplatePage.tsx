import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import type { HtmlTemplateContent, TemplateType } from "@pdf-maker/core";
import { CircleCheck, FileCode, FileText, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { editorPath } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { createDefaultTemplate } from "@/editor/constants/defaultTemplate";
import { getGalleryTemplateById } from "@/editor/constants/wysiwygGalleryTemplates";
import { WysiwygTemplateGalleryModal } from "@/editor/WysiwygTemplateGalleryModal";

const sources: Array<{ type: TemplateType; title: string; description: string; icon: typeof FileText }> = [
  {
    type: "html",
    title: "WYSIWYG HTML",
    description: "Design in a visual editor with HTML, CSS, header and footer, and {{placeholders}} filled from JSON.",
    icon: FileCode,
  },
  {
    type: "gdoc",
    title: "Google Doc",
    description: "Use an existing Google Doc as the template. Placeholders in the doc are replaced with your data.",
    icon: FileText,
  },
];

export function NewTemplatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("Untitled template");
  const [type, setType] = useState<TemplateType>("html");
  const [googleDocId, setGoogleDocId] = useState("");
  const [startMode, setStartMode] = useState<"blank" | "gallery">("blank");
  const [galleryId, setGalleryId] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const selectedGalleryTemplate = galleryId ? getGalleryTemplateById(galleryId) : null;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (type === "html" && startMode === "gallery" && !galleryId) {
      setError("Please select a template from the gallery");
      return;
    }

    setPending(true);
    try {
      const gallerySeed = startMode === "gallery" && galleryId ? getGalleryTemplateById(galleryId) : null;
      const seed = gallerySeed || createDefaultTemplate();
      const html: HtmlTemplateContent = {
        bodyHtml: seed.bodyHtml,
        headerHtml: seed.headerHtml || "",
        footerHtml: seed.footerHtml || "",
        css: seed.css || "",
        settings: seed.settings,
        sampleData: seed.sampleData || {},
      };

      const created =
        type === "html"
          ? await api.createTemplate({ type: "html", name, html })
          : await api.createTemplate({
              type: "gdoc",
              name,
              gdoc: { googleDocId: extractDocId(googleDocId), sampleData: {} },
            });
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      navigate(editorPath(created.template));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create template");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="bg-white pb-10">
      <PageHeader title="Create a template" description="Pick a source, name your template and start designing." />
      <form className="max-w-3xl space-y-6 px-4 md:px-6" onSubmit={onSubmit}>
        <div className="space-y-2">
          <Label>Template source</Label>
          <div className="grid gap-4 md:grid-cols-2">
            {sources.map((source) => {
              const selected = type === source.type;
              return (
                <button
                  key={source.type}
                  type="button"
                  onClick={() => setType(source.type)}
                  className={cn(
                    "relative flex flex-col rounded-lg border-2 p-5 text-left transition-all hover:shadow-md",
                    selected ? "border-primary bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300",
                  )}
                >
                  {selected && <CircleCheck className="absolute right-4 top-4 h-5 w-5 text-primary" />}
                  <div className="flex w-fit items-center rounded-lg bg-gray-800 p-2">
                    <source.icon className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-gray-800">{source.title}</h3>
                  <p className="mt-1 text-xs text-gray-600">{source.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">Template name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>

        {type === "html" && (
          <>
            <p className="mb-1 text-sm font-medium text-gray-800">
              Start from <span className="text-red-500">*</span>
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setStartMode("blank");
                  setGalleryId(null);
                }}
                className={`rounded-lg border-2 bg-white p-3 text-left transition hover:border-blue-300 ${
                  startMode === "blank" ? "border-[#407bff] shadow-sm" : "border-gray-200"
                }`}
              >
                <p className="text-sm font-semibold text-gray-800">Blank start</p>
                <p className="mt-1 text-xs text-gray-500">Begin with a simple default template and sample JSON.</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartMode("gallery");
                  setGalleryOpen(true);
                }}
                className={`rounded-lg border-2 bg-white p-3 text-left transition hover:border-blue-300 ${
                  startMode === "gallery" ? "border-[#407bff] shadow-sm" : "border-gray-200"
                }`}
              >
                <p className="text-sm font-semibold text-gray-800">Template gallery</p>
                <p className="mt-1 text-xs text-gray-500">Choose from invoices, contracts, labels, and more.</p>
              </button>
            </div>
            {startMode === "gallery" && (
              <div className="flex items-center justify-between rounded-md border border-blue-100 bg-blue-50 px-3 py-2">
                <p className="text-xs text-gray-700">
                  {selectedGalleryTemplate ? (
                    <>
                      Selected: <span className="font-semibold">{selectedGalleryTemplate.name}</span>
                    </>
                  ) : (
                    "No gallery template selected yet."
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(true)}
                  className="text-xs font-semibold text-[#407bff] hover:underline"
                >
                  {selectedGalleryTemplate ? "Change" : "Browse gallery"}
                </button>
              </div>
            )}
          </>
        )}

        {type === "gdoc" && (
          <div className="space-y-2">
            <Label htmlFor="gdoc">Google Doc URL or ID</Label>
            <Input
              id="gdoc"
              placeholder="https://docs.google.com/document/d/..."
              value={googleDocId}
              onChange={(e) => setGoogleDocId(e.target.value)}
              required
            />
            <p className="text-xs text-gray-500">Share the doc with your service account email first.</p>
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={pending} className="w-full md:w-[210px]">
          <Sparkles className="h-4 w-4" />
          {pending ? "Creating..." : "Create Template"}
        </Button>
      </form>
      <WysiwygTemplateGalleryModal
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        selectedId={galleryId}
        onSelect={(item) => {
          setStartMode("gallery");
          setGalleryId(item.id);
          setGalleryOpen(false);
        }}
      />
    </div>
  );
}

function extractDocId(value: string) {
  const match = value.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match?.[1] || value.trim();
}
