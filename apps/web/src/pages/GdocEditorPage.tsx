import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, ScanSearch } from "lucide-react";
import { PageSpinner, Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { isApiFileUrl } from "@/lib/files";
import { CodeEditor } from "@/editor/CodeEditor";
import { EditorTabs, EditorToolbar, type SaveStatus } from "@/editor/EditorToolbar";
import { PreviewPanel } from "@/editor/PreviewPanel";

type Tab = "document" | "json";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "document", label: "Document" },
  { id: "json", label: "JSON Data" },
];

function parseSampleData(jsonText: string) {
  try {
    return JSON.parse(jsonText) as Record<string, unknown>;
  } catch {
    throw new Error("Sample JSON is not valid JSON.");
  }
}

export function GdocEditorPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const templateQuery = useQuery({ queryKey: ["template", id], queryFn: () => api.getTemplate(id) });
  const [tab, setTab] = useState<Tab>("document");
  const [name, setName] = useState("");
  const [googleDocId, setGoogleDocId] = useState("");
  const [sampleJson, setSampleJson] = useState("{}");
  const [placeholders, setPlaceholders] = useState<string[] | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  useEffect(() => {
    const template = templateQuery.data?.template;
    if (!template?.gdoc) return;
    setName(template.name);
    setGoogleDocId(template.gdoc.googleDocId);
    setSampleJson(JSON.stringify(template.gdoc.sampleData || {}, null, 2));
  }, [templateQuery.data]);

  async function save() {
    setError("");
    setSaveStatus("saving");
    try {
      const sampleData = parseSampleData(sampleJson);
      await api.updateTemplate(id, { name, gdoc: { googleDocId, sampleData } });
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

  async function detect() {
    setError("");
    setDetecting(true);
    try {
      const result = await api.placeholders(id);
      setPlaceholders(result.placeholders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read placeholders");
    } finally {
      setDetecting(false);
    }
  }

  async function generate() {
    setGenerating(true);
    try {
      if (!(await save())) return;
      const result = await api.generatePdf({ templateId: id, data: parseSampleData(sampleJson), output: "url" });
      const nextUrl = result.url || "";
      setPdfUrl(nextUrl && isApiFileUrl(nextUrl) ? await api.fetchFileBlobUrl(nextUrl) : nextUrl);
      queryClient.invalidateQueries({ queryKey: ["runs"] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF generation failed");
    } finally {
      setGenerating(false);
    }
  }

  function markDirty() {
    setSaveStatus("dirty");
  }

  if (templateQuery.isError) {
    return <div className="p-8 text-sm text-red-600">Could not load this template.</div>;
  }
  if (templateQuery.isLoading) return <PageSpinner />;

  return (
    <div className="flex h-screen w-screen flex-col">
      <EditorToolbar
        name={name}
        onNameChange={(value) => {
          setName(value);
          markDirty();
        }}
        saveStatus={saveStatus}
        lastSavedAt={lastSavedAt}
        onSave={save}
        pdfUrl={pdfUrl}
      />

      <div className="flex min-h-0 flex-1">
        <div className="flex w-[55%] flex-col border-r">
          <EditorTabs tabs={TABS} active={tab} onChange={setTab} />
          <div className="min-h-0 flex-1 overflow-auto">
            {tab === "document" && (
              <div className="mx-auto max-w-2xl space-y-6 p-6">
                <div>
                  <label htmlFor="gdoc-id" className="mb-1 block text-sm font-medium text-gray-700">
                    Google Doc ID
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="gdoc-id"
                      value={googleDocId}
                      onChange={(e) => {
                        setGoogleDocId(e.target.value);
                        markDirty();
                      }}
                    />
                    {googleDocId && (
                      <Button asChild variant="outline" className="shrink-0">
                        <a
                          href={`https://docs.google.com/document/d/${googleDocId}/edit`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Open doc
                        </a>
                      </Button>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-xs leading-5 text-gray-700">
                  <p className="font-semibold text-gray-800">How it works</p>
                  <p className="mt-1">
                    Share the doc with your service account email, then write placeholders like{" "}
                    <code className="rounded bg-white px-1">{"{{customer_name}}"}</code> or{" "}
                    <code className="rounded bg-white px-1">{"{customer_name}"}</code>. Add matching keys under JSON Data.
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Placeholders</span>
                    <Button size="sm" variant="outline" onClick={detect} disabled={detecting}>
                      {detecting ? <Spinner className="h-3.5 w-3.5" /> : <ScanSearch className="h-4 w-4" />}
                      Detect placeholders
                    </Button>
                  </div>
                  {placeholders === null ? (
                    <p className="text-xs text-gray-500">Detect placeholders to list the fields found in the doc.</p>
                  ) : placeholders.length === 0 ? (
                    <p className="text-xs text-gray-500">No placeholders found in this doc.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {placeholders.map((placeholder) => (
                        <span
                          key={placeholder}
                          className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-primary"
                        >
                          {placeholder}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            {tab === "json" && (
              <CodeEditor
                language="json"
                value={sampleJson}
                onChange={(value) => {
                  setSampleJson(value);
                  markDirty();
                }}
              />
            )}
          </div>
        </div>

        <div className="w-[45%]">
          <PreviewPanel
            title="Generated PDF"
            subtitle="Rendered from the Google Doc with your sample JSON"
            src={pdfUrl}
            emptyText="Click Generate PDF to fill the doc with your sample data"
            error={error}
            generating={generating}
            onGeneratePdf={generate}
          />
        </div>
      </div>
    </div>
  );
}
