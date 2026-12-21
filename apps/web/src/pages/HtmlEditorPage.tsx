import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { HtmlTemplateContent, PageSettings } from "@pdf-maker/core";
import { PageSpinner } from "@/components/Spinner";
import { api } from "@/lib/api";
import { isApiFileUrl } from "@/lib/files";
import { cn } from "@/lib/utils";
import { CodeEditor } from "@/editor/CodeEditor";
import { EditorTabs, EditorToolbar, type SaveStatus } from "@/editor/EditorToolbar";
import { PreviewPanel } from "@/editor/PreviewPanel";
import { SettingsPanel } from "@/editor/SettingsPanel";
import { VisualEditor } from "@/editor/VisualEditor";

type Tab = "visual" | "html" | "css" | "json" | "settings";
type VisualMode = "body" | "header" | "footer";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "visual", label: "Visual" },
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "json", label: "JSON Data" },
  { id: "settings", label: "Settings" },
];

function parseSampleData(jsonText: string) {
  try {
    return JSON.parse(jsonText) as Record<string, unknown>;
  } catch {
    throw new Error("Sample JSON is not valid JSON.");
  }
}

export function HtmlEditorPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const templateQuery = useQuery({ queryKey: ["template", id], queryFn: () => api.getTemplate(id) });
  const [name, setName] = useState("");
  const [content, setContent] = useState<HtmlTemplateContent | null>(null);
  const [tab, setTab] = useState<Tab>("visual");
  const [mode, setMode] = useState<VisualMode>("body");
  const [jsonText, setJsonText] = useState("{}");
  const [preview, setPreview] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const initialPreviewDone = useRef(false);

  useEffect(() => {
    const template = templateQuery.data?.template;
    if (!template?.html) return;
    setName(template.name);
    setContent(template.html);
    setJsonText(JSON.stringify(template.html.sampleData || {}, null, 2));
  }, [templateQuery.data]);

  useEffect(() => {
    if (!content || initialPreviewDone.current) return;
    initialPreviewDone.current = true;
    void runPreview();
  }, [content]);

  const currentHtml = useMemo(() => {
    if (!content) return "";
    if (mode === "header") return content.headerHtml;
    if (mode === "footer") return content.footerHtml;
    return content.bodyHtml;
  }, [content, mode]);

  function edit(next: HtmlTemplateContent) {
    setContent(next);
    setSaveStatus("dirty");
  }

  function updateHtml(value: string) {
    if (!content) return;
    if (mode === "header") edit({ ...content, headerHtml: value });
    else if (mode === "footer") edit({ ...content, footerHtml: value });
    else edit({ ...content, bodyHtml: value });
  }

  function updateSetting<K extends keyof PageSettings>(key: K, value: PageSettings[K]) {
    if (!content) return;
    edit({ ...content, settings: { ...content.settings, [key]: value } });
  }

  async function save() {
    if (!content) return false;
    setError("");
    setSaveStatus("saving");
    try {
      const sampleData = parseSampleData(jsonText);
      await api.updateTemplate(id, { name, html: { ...content, sampleData } });
      setSaveStatus("saved");
      setLastSavedAt(new Date());
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      return true;
    } catch (err) {
      setSaveStatus("error");
      setError(err instanceof Error ? err.message : "Save failed");
      return false;
    }
  }

  async function runPreview() {
    if (!content) return;
    setError("");
    setPreviewing(true);
    try {
      const result = await api.previewDraft({
        bodyHtml: content.bodyHtml,
        headerHtml: content.headerHtml,
        footerHtml: content.footerHtml,
        css: content.css,
        data: parseSampleData(jsonText),
        settings: content.settings,
        title: name,
      });
      setPreview(result.html);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setPreviewing(false);
    }
  }

  async function generatePdf() {
    setGenerating(true);
    try {
      if (!(await save())) return;
      const result = await api.generatePdf({ templateId: id, data: parseSampleData(jsonText), output: "url" });
      const nextUrl = result.url || "";
      setPdfUrl(nextUrl && isApiFileUrl(nextUrl) ? await api.fetchFileBlobUrl(nextUrl) : nextUrl);
      queryClient.invalidateQueries({ queryKey: ["runs"] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF generation failed");
    } finally {
      setGenerating(false);
    }
  }

  if (templateQuery.isError) {
    return <div className="p-8 text-sm text-red-600">Could not load this template.</div>;
  }
  if (!content) return <PageSpinner />;

  const { settings } = content;
  const pageLabel = settings.pageSize === "Custom" ? `${settings.customWidth} x ${settings.customHeight}` : settings.pageSize;

  return (
    <div className="flex h-screen w-screen flex-col">
      <EditorToolbar
        name={name}
        onNameChange={(value) => {
          setName(value);
          setSaveStatus("dirty");
        }}
        saveStatus={saveStatus}
        lastSavedAt={lastSavedAt}
        onSave={save}
        pdfUrl={pdfUrl}
      />

      <div className="flex min-h-0 flex-1">
        <div className="flex w-[55%] flex-col border-r">
          <EditorTabs tabs={TABS} active={tab} onChange={setTab}>
            {(tab === "visual" || tab === "html") && (
              <div className="ml-auto flex shrink-0 gap-1 pl-2">
                {(["body", "header", "footer"] as VisualMode[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setMode(item)}
                    className={cn(
                      "rounded px-2 py-1 text-xs capitalize",
                      mode === item ? "bg-primary text-white" : "bg-gray-200 text-gray-600 hover:bg-gray-300",
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </EditorTabs>

          <div className="min-h-0 flex-1 overflow-auto">
            {tab === "visual" && mode === "body" && <VisualEditor key={mode} html={currentHtml} onChange={updateHtml} />}
            {(tab === "html" || (tab === "visual" && mode !== "body")) && (
              <CodeEditor language="html" value={currentHtml} onChange={updateHtml} />
            )}
            {tab === "css" && <CodeEditor language="css" value={content.css} onChange={(css) => edit({ ...content, css })} />}
            {tab === "json" && (
              <CodeEditor
                language="json"
                value={jsonText}
                onChange={(value) => {
                  setJsonText(value);
                  setSaveStatus("dirty");
                }}
              />
            )}
            {tab === "settings" && <SettingsPanel settings={settings} onChange={updateSetting} />}
          </div>
        </div>

        <div className="w-[45%]">
          <PreviewPanel
            html={preview}
            subtitle={`${pageLabel}, ${settings.orientation}, margins in ${settings.marginUnit}`}
            error={error}
            loading={previewing}
            generating={generating}
            onRefresh={runPreview}
            onGeneratePdf={generatePdf}
          />
        </div>
      </div>
    </div>
  );
}
