import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { HtmlTemplateContent, PageSettings } from "@pdf-maker/core";
import { DEFAULT_PAGE_SETTINGS } from "@pdf-maker/core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { CodeEditor } from "@/editor/CodeEditor";
import { VisualEditor } from "@/editor/VisualEditor";

type Tab = "visual" | "html" | "css" | "json" | "settings";
type VisualMode = "body" | "header" | "footer";

export function HtmlEditorPage() {
  const { id = "" } = useParams();
  const templateQuery = useQuery({ queryKey: ["template", id], queryFn: () => api.getTemplate(id) });
  const [name, setName] = useState("");
  const [content, setContent] = useState<HtmlTemplateContent | null>(null);
  const [tab, setTab] = useState<Tab>("visual");
  const [mode, setMode] = useState<VisualMode>("body");
  const [jsonText, setJsonText] = useState("{}");
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");

  useEffect(() => {
    const template = templateQuery.data?.template;
    if (!template?.html) return;
    setName(template.name);
    setContent(template.html);
    setJsonText(JSON.stringify(template.html.sampleData || {}, null, 2));
  }, [templateQuery.data]);

  const currentHtml = useMemo(() => {
    if (!content) return "";
    if (mode === "header") return content.headerHtml;
    if (mode === "footer") return content.footerHtml;
    return content.bodyHtml;
  }, [content, mode]);

  function updateHtml(value: string) {
    if (!content) return;
    if (mode === "header") setContent({ ...content, headerHtml: value });
    else if (mode === "footer") setContent({ ...content, footerHtml: value });
    else setContent({ ...content, bodyHtml: value });
  }

  async function save() {
    if (!content) return;
    setError("");
    const sampleData = JSON.parse(jsonText);
    await api.updateTemplate(id, { name, html: { ...content, sampleData } });
  }

  async function runPreview() {
    if (!content) return;
    setError("");
    try {
      const sampleData = JSON.parse(jsonText);
      const result = await api.previewDraft({
        bodyHtml: content.bodyHtml,
        headerHtml: content.headerHtml,
        footerHtml: content.footerHtml,
        css: content.css,
        data: sampleData,
        settings: content.settings,
        title: name,
      });
      setPreview(result.html);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed");
    }
  }

  async function generatePdf() {
    await save();
    const sampleData = JSON.parse(jsonText);
    const result = await api.generatePdf({ templateId: id, data: sampleData, output: "url" });
    setPdfUrl(result.url || "");
  }

  function updateSetting<K extends keyof PageSettings>(key: K, value: PageSettings[K]) {
    if (!content) return;
    setContent({ ...content, settings: { ...content.settings, [key]: value } });
  }

  if (!content) return <div className="p-8">Loading…</div>;

  return (
    <div className="flex h-screen flex-col">
      <div className="flex items-center gap-3 border-b px-4 py-2">
        <Input className="max-w-xs" value={name} onChange={(e) => setName(e.target.value)} />
        <Button size="sm" onClick={save}>
          Save
        </Button>
        <Button size="sm" variant="outline" onClick={runPreview}>
          Preview
        </Button>
        <Button size="sm" variant="secondary" onClick={generatePdf}>
          Generate PDF
        </Button>
        {pdfUrl && (
          <a className="text-sm underline" href={pdfUrl} target="_blank" rel="noreferrer">
            Open PDF
          </a>
        )}
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="flex w-1/2 flex-col border-r">
          <div className="flex items-center gap-2 border-b px-3">
            {(["visual", "html", "css", "json", "settings"] as Tab[]).map((item) => (
              <button
                key={item}
                className={`px-3 py-2 text-sm capitalize ${tab === item ? "border-b-2 border-primary font-medium" : "text-muted-foreground"}`}
                onClick={() => setTab(item)}
              >
                {item}
              </button>
            ))}
            {tab === "visual" || tab === "html" ? (
              <div className="ml-auto flex gap-1">
                {(["body", "header", "footer"] as VisualMode[]).map((item) => (
                  <Button key={item} size="sm" variant={mode === item ? "default" : "outline"} onClick={() => setMode(item)}>
                    {item}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            {tab === "visual" && mode === "body" && (
              <VisualEditor key={mode} html={currentHtml} onChange={updateHtml} />
            )}
            {(tab === "html" || (tab === "visual" && mode !== "body")) && (
              <CodeEditor language="html" value={currentHtml} onChange={updateHtml} />
            )}
            {tab === "css" && (
              <CodeEditor language="css" value={content.css} onChange={(css) => setContent({ ...content, css })} />
            )}
            {tab === "json" && <CodeEditor language="json" value={jsonText} onChange={setJsonText} />}
            {tab === "settings" && (
              <div className="grid grid-cols-2 gap-3 p-4 text-sm">
                <label>
                  Page size
                  <Input value={content.settings.pageSize} onChange={(e) => updateSetting("pageSize", e.target.value)} />
                </label>
                <label>
                  Orientation
                  <select
                    className="mt-1 h-9 w-full rounded-md border px-2"
                    value={content.settings.orientation}
                    onChange={(e) => updateSetting("orientation", e.target.value as PageSettings["orientation"])}
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </label>
                <label>
                  Margin top
                  <Input
                    type="number"
                    value={content.settings.marginTop}
                    onChange={(e) => updateSetting("marginTop", Number(e.target.value))}
                  />
                </label>
                <label>
                  Display header/footer
                  <select
                    className="mt-1 h-9 w-full rounded-md border px-2"
                    value={String(content.settings.displayHeaderFooter)}
                    onChange={(e) => updateSetting("displayHeaderFooter", e.target.value === "true")}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <p className="col-span-2 text-xs text-muted-foreground">
                  Defaults: {DEFAULT_PAGE_SETTINGS.pageSize}, margins in {content.settings.marginUnit}.
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="flex w-1/2 flex-col">
          {error && <div className="border-b bg-red-50 p-2 text-sm text-red-700">{error}</div>}
          <iframe title="Preview" className="h-full w-full bg-white" srcDoc={preview} />
        </div>
      </div>
    </div>
  );
}
