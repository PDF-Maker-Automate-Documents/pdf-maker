import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, ExternalLink, RefreshCw, Save } from "lucide-react";
import { PageSpinner, Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { isApiFileUrl } from "@/lib/files";
import { connectGoogle, extractDocId, pickGoogleDoc } from "@/lib/google";
import { toast } from "@/lib/toast";
import { CodeEditor } from "@/editor/CodeEditor";
import { flattenJsonKeys } from "@/editor/utils/flattenJsonKeys";
import { PreviewPanel } from "@/editor/PreviewPanel";

type SidebarTab = "fields" | "preview";
type FieldsTab = "text" | "json";

function parseSampleData(jsonText: string) {
  try {
    return JSON.parse(jsonText) as Record<string, unknown>;
  } catch {
    throw new Error("Sample JSON is not valid JSON.");
  }
}

export function GdocEditorPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const templateQuery = useQuery({ queryKey: ["template", id], queryFn: () => api.getTemplate(id) });
  const googleStatus = useQuery({ queryKey: ["google-status"], queryFn: () => api.googleStatus() });

  const [name, setName] = useState("");
  const [googleDocId, setGoogleDocId] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [sampleJson, setSampleJson] = useState("{}");
  const [placeholders, setPlaceholders] = useState<string[] | null>(null);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("fields");
  const [fieldsTab, setFieldsTab] = useState<FieldsTab>("text");
  const [pasteValue, setPasteValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");

  useEffect(() => {
    const template = templateQuery.data?.template;
    if (!template?.gdoc) return;
    setName(template.name);
    setGoogleDocId(template.gdoc.googleDocId || "");
    setDocUrl(template.gdoc.url || (template.gdoc.googleDocId ? `https://docs.google.com/document/d/${template.gdoc.googleDocId}/edit` : ""));
    setSampleJson(JSON.stringify(template.gdoc.sampleData || {}, null, 2));
  }, [templateQuery.data]);

  const sampleData = useMemo(() => {
    try {
      return parseSampleData(sampleJson);
    } catch {
      return {};
    }
  }, [sampleJson]);

  const fieldKeys = useMemo(() => flattenJsonKeys(sampleData), [sampleData]);
  const connected = Boolean(googleStatus.data?.connected);
  const editorUrl = googleDocId ? `https://docs.google.com/document/d/${googleDocId}/edit` : "";

  async function save(nextDocId = googleDocId) {
    setError("");
    setSaving(true);
    try {
      const parsed = parseSampleData(sampleJson);
      const updated = await api.updateTemplate(id, {
        name,
        gdoc: {
          googleDocId: nextDocId,
          sampleData: parsed,
        },
      });
      if (updated.template.gdoc?.url) setDocUrl(updated.template.gdoc.url);
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      queryClient.invalidateQueries({ queryKey: ["template", id] });
      toast.success("Template saved");
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Save failed";
      setError(message);
      toast.error(message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function attachDoc(docId: string) {
    setGoogleDocId(docId);
    setDocUrl(`https://docs.google.com/document/d/${docId}/edit`);
    await save(docId);
  }

  async function pickDoc() {
    setError("");
    setPicking(true);
    try {
      if (!connected) {
        await connectGoogle(window.location.href);
        return;
      }
      if (googleStatus.data?.mode === "dwd") {
        setError("Drive Picker needs a user Google connection. Paste a Google Doc URL instead.");
        return;
      }
      try {
        const picked = await pickGoogleDoc();
        if (picked?.id) await attachDoc(picked.id);
      } catch (pickerError) {
        const message = pickerError instanceof Error ? pickerError.message : "Could not open Drive";
        setError(message);
        toast.error(message);
      }
    } finally {
      setPicking(false);
    }
  }

  async function detect() {
    setError("");
    setDetecting(true);
    try {
      if (!(await save())) return;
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
    setSidebarTab("preview");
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

  async function copyTag(tag: string) {
    await navigator.clipboard.writeText(tag);
    toast.success(`Copied ${tag}`);
  }

  if (templateQuery.isError) {
    return <div className="p-8 text-sm text-red-600">Could not load this template.</div>;
  }
  if (templateQuery.isLoading) return <PageSpinner />;

  return (
    <div className="flex h-screen w-screen bg-white">
      <div className="relative min-h-0 w-[75%] bg-[#f8fbfd]">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {!googleDocId ? (
          <div className="flex h-full items-center justify-center px-8">
            <div className="w-full max-w-xl rounded-xl border bg-white p-8 shadow-sm">
              <h1 className="text-lg font-bold text-gray-800">Pick your Google Doc</h1>
              <p className="mt-1 text-sm text-gray-500">
                Select a Google Doc from Drive and use it as the template. Copies are created in the connected Google
                account, so they use that account&apos;s Drive quota.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <Button onClick={() => void pickDoc()} disabled={picking}>
                  {picking ? <Spinner className="h-4 w-4 text-white" /> : null}
                  {connected ? "View Google Drive" : "Connect Google"}
                </Button>
                <div className="flex gap-2">
                  <Input
                    placeholder="Or paste a Google Doc URL or ID"
                    value={pasteValue}
                    onChange={(e) => setPasteValue(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      const docId = extractDocId(pasteValue);
                      if (docId) void attachDoc(docId);
                    }}
                  >
                    Use Doc
                  </Button>
                </div>
              </div>
              {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
            </div>
          </div>
        ) : (
          <div className="relative h-full w-full">
            <iframe id="edit-google-doc-iframe" title={name || "Google Doc"} src={editorUrl} className="h-full w-full border-0" />
            <div className="absolute right-0 top-0 flex h-[60px] items-center gap-3 bg-[#F8FBFD] px-4">
              <a
                href={docUrl || editorUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-10 items-center rounded-full border-2 border-[#c2e7ff] px-5 text-xs font-bold text-[#001d35] hover:shadow-lg"
              >
                Edit in fullscreen
                <ExternalLink className="ml-2 h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => void pickDoc()}
                className="flex h-10 items-center rounded-full bg-[#c2e7ff] px-5 text-xs font-bold text-[#001d35] hover:shadow-lg"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Replace Google Doc
              </button>
            </div>
          </div>
        )}
      </div>

      <aside className="flex w-[25%] min-w-[280px] flex-col border-l">
        <div className="flex h-14 items-center gap-2 border-b px-3">
          <button
            type="button"
            onClick={() => setSidebarTab("fields")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              sidebarTab === "fields" ? "bg-blue-50 text-[#407bff]" : "text-gray-600"
            }`}
          >
            Fields
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab("preview")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              sidebarTab === "preview" ? "bg-blue-50 text-[#407bff]" : "text-gray-600"
            }`}
          >
            Preview
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="ml-auto flex h-10 items-center rounded-full bg-[#407bff] px-4 text-xs font-bold text-white disabled:opacity-50"
          >
            {saving ? <Spinner className="mr-2 h-3.5 w-3.5 text-white" /> : <Save className="mr-2 h-3.5 w-3.5" />}
            Save
          </button>
        </div>

        {sidebarTab === "fields" ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-b px-4 py-3">
              <label className="mb-1 block text-xs font-medium text-gray-500">Template name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex border-b px-2">
              <button
                type="button"
                onClick={() => setFieldsTab("text")}
                className={`px-3 py-2 text-xs font-medium ${fieldsTab === "text" ? "border-b-2 border-[#407bff] text-[#407bff]" : "text-gray-500"}`}
              >
                Text
              </button>
              <button
                type="button"
                onClick={() => setFieldsTab("json")}
                className={`px-3 py-2 text-xs font-medium ${fieldsTab === "json" ? "border-b-2 border-[#407bff] text-[#407bff]" : "text-gray-500"}`}
              >
                JSON Data
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {fieldsTab === "json" ? (
                <CodeEditor language="json" value={sampleJson} onChange={setSampleJson} />
              ) : (
                <div className="space-y-4 p-4">
                  <p className="text-xs leading-5 text-gray-500">
                    Copy a tag into the Google Doc. Nested JSON uses dotted keys such as{" "}
                    <code className="rounded bg-gray-100 px-1">{"{{customer.name}}"}</code>.
                  </p>
                  {fieldKeys.length === 0 ? (
                    <p className="text-xs text-gray-500">Add keys in JSON Data to generate copyable tags.</p>
                  ) : (
                    <div className="space-y-2">
                      {fieldKeys.map((key) => (
                        <div key={key} className="flex items-center justify-between rounded-md border px-3 py-2">
                          <div>
                            <p className="text-xs font-medium text-gray-800">{key}</p>
                            <p className="text-[11px] text-gray-500">{`{{${key}}}`}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void copyTag(`{{${key}}}`)}
                            className="rounded-md p-1 text-gray-500 hover:bg-gray-100"
                            aria-label={`Copy ${key}`}
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <Button size="sm" variant="outline" onClick={() => void detect()} disabled={detecting || !googleDocId}>
                    {detecting ? <Spinner className="h-3.5 w-3.5" /> : null}
                    Detect placeholders
                  </Button>
                  {placeholders && (
                    <div className="flex flex-wrap gap-2">
                      {placeholders.length === 0 ? (
                        <p className="text-xs text-gray-500">No placeholders found in this doc.</p>
                      ) : (
                        placeholders.map((placeholder) => (
                          <span
                            key={placeholder}
                            className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-primary"
                          >
                            {placeholder}
                          </span>
                        ))
                      )}
                    </div>
                  )}
                  {error && <p className="text-xs text-red-600">{error}</p>}
                </div>
              )}
            </div>
          </div>
        ) : (
          <PreviewPanel
            title="Generated PDF"
            subtitle="Filled from the Google Doc with your sample JSON"
            src={pdfUrl}
            emptyText="Generate a PDF to preview the filled document"
            error={error}
            generating={generating}
            onGeneratePdf={() => void generate()}
          />
        )}
        <div className="border-t px-4 py-2 text-[11px] text-gray-400">
          Need HTML loops or images? <Link to="/templates/new" className="text-[#407bff]">Create an HTML template</Link>
        </div>
      </aside>
    </div>
  );
}
