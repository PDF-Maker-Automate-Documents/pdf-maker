import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { HtmlTemplateContent, PageSettings } from "@pdf-maker/core";
import { ArrowLeft, Braces, Eye, FileJson, FileText, Pencil, Save, Settings } from "lucide-react";
import { PageSpinner, Spinner } from "@/components/Spinner";
import { api } from "@/lib/api";
import { isApiFileUrl } from "@/lib/files";
import { toast } from "@/lib/toast";
import { CssEditorTab } from "@/editor/CssEditorTab";
import { HtmlEditorTab } from "@/editor/HtmlEditorTab";
import { JsonDataTab } from "@/editor/JsonDataTab";
import { VisualEditor, getLiveEditorHtml } from "@/editor/VisualEditor";
import { WysiwygPreviewPanel } from "@/editor/WysiwygPreviewPanel";
import { WysiwygSettingsTab } from "@/editor/WysiwygSettingsTab";
import {
  BarcodeQrHelp,
  ChartsHelp,
  IfConditionHelp,
  LineItemsHelp,
  TextFieldsHelp,
} from "@/editor/WysiwygHelpPanels";
import { WysiwygHelpButton } from "@/editor/WysiwygTutorial";
import type { EditorInstance } from "@/editor/utils/insertAtCursor";

const FIELDS_SUB_TABS = [
  { id: "text", label: "Text" },
  { id: "lineitems", label: "Line Items" },
  { id: "if", label: "If Condition" },
  { id: "barcode_qr", label: "Barcode & QR" },
  { id: "charts", label: "Charts" },
] as const;

const VISUAL_MODES = ["body", "css", "header", "footer"] as const;
type VisualMode = (typeof VISUAL_MODES)[number];
type RightTab = "json" | "fields" | "settings" | "preview";
type FieldsSubTab = (typeof FIELDS_SUB_TABS)[number]["id"];

export function HtmlEditorPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const templateQuery = useQuery({ queryKey: ["template", id], queryFn: () => api.getTemplate(id) });

  const [name, setName] = useState("");
  const [content, setContent] = useState<HtmlTemplateContent | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("json");
  const [fieldsSubTab, setFieldsSubTab] = useState<FieldsSubTab>("text");
  const [visualMode, setVisualMode] = useState<VisualMode>("body");
  const [editingName, setEditingName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const editorRef = useRef<EditorInstance | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const blobToCanonical = useRef(new Map<string, string>());

  useEffect(() => {
    const template = templateQuery.data?.template;
    if (!template?.html) return;
    setName(template.name);
    setContent(template.html);
  }, [templateQuery.data]);

  useEffect(() => {
    if (editingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [editingName]);

  useEffect(() => {
    return () => {
      for (const blobUrl of blobToCanonical.current.keys()) {
        URL.revokeObjectURL(blobUrl);
      }
      blobToCanonical.current.clear();
    };
  }, []);

  const rightTabs = useMemo(
    () =>
      [
        { id: "json" as const, label: "JSON Data", Icon: FileJson },
        { id: "fields" as const, label: "Fields", Icon: Braces },
        { id: "settings" as const, label: "Settings", Icon: Settings },
        { id: "preview" as const, label: "Preview", Icon: Eye },
      ] as const,
    [],
  );

  const updateContent = useCallback((updater: (current: HtmlTemplateContent) => HtmlTemplateContent) => {
    setContent((current) => (current ? updater(current) : current));
  }, []);

  const getVisualHtml = () => {
    if (!content) return "";
    if (visualMode === "header") return content.headerHtml;
    if (visualMode === "footer") return content.footerHtml;
    if (visualMode === "css") return content.css;
    return content.bodyHtml;
  };

  const setVisualHtml = (html: string) => {
    updateContent((current) => {
      if (visualMode === "header") return { ...current, headerHtml: html };
      if (visualMode === "footer") return { ...current, footerHtml: html };
      if (visualMode === "css") return { ...current, css: html };
      return { ...current, bodyHtml: html };
    });
  };

  const parseErrorMessage = (err: unknown, fallback: string) => {
    if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
      return err.message;
    }
    return fallback;
  };

  const save = useCallback(async () => {
    if (!content) return false;
    setSaving(true);
    try {
      let bodyHtml = content.bodyHtml;
      if (visualMode === "body" && editorRef.current) {
        const liveBody = getLiveEditorHtml(editorRef.current, blobToCanonical.current);
        if (typeof liveBody === "string" && liveBody) {
          bodyHtml = liveBody;
          if (liveBody !== content.bodyHtml) {
            updateContent((current) => ({ ...current, bodyHtml: liveBody }));
          }
        }
      }

      await api.updateTemplate(id, {
        name,
        html: { ...content, bodyHtml },
      });
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      toast.success("Template saved");
      return true;
    } catch (err) {
      const message = parseErrorMessage(err, "Failed to save template");
      toast.error(message);
      setPreviewError(message);
      setRightTab("preview");
      return false;
    } finally {
      setSaving(false);
    }
  }, [content, id, name, queryClient, updateContent, visualMode]);

  const runPreview = useCallback(async () => {
    if (!content) return;
    setPreviewError("");
    setPreviewing(true);
    try {
      const result = await api.previewDraft({
        bodyHtml: content.bodyHtml,
        headerHtml: content.headerHtml,
        footerHtml: content.footerHtml,
        css: content.css,
        data: content.sampleData || {},
        settings: content.settings,
        title: name,
      });
      setPreviewHtml(result.html);
    } catch (err) {
      setPreviewHtml("");
      setPreviewError(parseErrorMessage(err, "Preview failed"));
    } finally {
      setPreviewing(false);
    }
  }, [content, name]);

  const generatePdf = useCallback(async () => {
    setGenerating(true);
    try {
      if (!(await save())) return;
      if (!content) return;
      const result = await api.generatePdf({ templateId: id, data: content.sampleData || {}, output: "url" });
      const nextUrl = result.url || "";
      const blobUrl = nextUrl && isApiFileUrl(nextUrl) ? await api.fetchFileBlobUrl(nextUrl) : nextUrl;
      setPdfUrl(blobUrl);
      if (blobUrl) window.open(blobUrl, "_blank", "noopener,noreferrer");
      queryClient.invalidateQueries({ queryKey: ["runs"] });
    } catch (err) {
      const message = parseErrorMessage(err, "PDF generation failed");
      toast.error(message);
      setPreviewError(message);
      setRightTab("preview");
    } finally {
      setGenerating(false);
    }
  }, [content, id, queryClient, save]);

  if (templateQuery.isError) {
    return <div className="p-8 text-sm text-red-600">Could not load this template.</div>;
  }
  if (!content) return <PageSpinner />;

  return (
    <div className="flex h-screen w-screen bg-white">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col border-r border-gray-200">
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/"
              title="Back to Templates"
              className="group relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#407bff] hover:bg-blue-50"
            >
              <FileText className="h-5 w-5 transition-opacity group-hover:opacity-0" />
              <ArrowLeft className="absolute h-5 w-5 opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
            {editingName ? (
              <input
                ref={nameInputRef}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setEditingName(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "Escape") setEditingName(false);
                }}
                className="min-w-0 max-w-[240px] truncate rounded border border-blue-300 px-2 py-0.5 text-sm font-semibold text-gray-800 outline-none focus:ring-1 focus:ring-blue-400"
              />
            ) : (
              <button type="button" onClick={() => setEditingName(true)} className="flex min-w-0 items-center gap-1.5 text-left" title="Rename template">
                <span className="truncate text-sm font-semibold text-gray-800">{name}</span>
                <Pencil className="h-3.5 w-3.5 shrink-0 text-gray-400" />
              </button>
            )}
          </div>

          <div data-tour-id="mode-switcher" className="flex shrink-0 rounded-md bg-gray-100 p-0.5">
            {VISUAL_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setVisualMode(mode)}
                className={`rounded px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  visualMode === mode ? "bg-blue-100 text-blue-700" : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {mode}
              </button>
            ))}
            <WysiwygHelpButton />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          {visualMode === "body" ? (
            <div className="min-h-0 flex-1">
              <VisualEditor
                key={visualMode}
                mode={visualMode}
                html={getVisualHtml()}
                sampleData={content.sampleData || {}}
                textDirection={content.settings?.textDirection || "ltr"}
                onChange={setVisualHtml}
                onTextDirectionChange={(dir) =>
                  updateContent((current) => ({
                    ...current,
                    settings: { ...current.settings, textDirection: dir },
                  }))
                }
                editorRef={editorRef}
                blobToCanonical={blobToCanonical}
              />
            </div>
          ) : visualMode === "css" ? (
            <CssEditorTab key={visualMode} css={content.css} onChange={setVisualHtml} />
          ) : (
            <HtmlEditorTab
              key={visualMode}
              mode={visualMode}
              html={getVisualHtml()}
              onChange={setVisualHtml}
              showPageFieldsButton
            />
          )}
        </div>
      </div>

      <div data-tour-id="editor-right-panel" className="flex min-h-0 w-[500px] shrink-0 flex-col">
        <div className="flex h-14 shrink-0 items-center gap-4 border-b border-gray-200 px-2">
          {rightTabs.map(({ id: tabId, label, Icon }) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setRightTab(tabId)}
              className={`flex h-10 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-[10px] font-medium transition-colors ${
                rightTab === tabId ? "bg-blue-50 text-[#407bff]" : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }`}
              data-tour-id={tabId === "preview" ? "preview-tab" : undefined}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={generatePdf}
            disabled={generating}
            className="flex h-10 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-[10px] font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700 disabled:opacity-50"
            title="Generate PDFs"
            data-tour-id="generate-button"
          >
            {generating ? <Spinner className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
            Generate
          </button>

          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="flex h-11 flex-col items-center justify-center gap-0.5 rounded-md bg-[#407bff] px-5 text-[10px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
            data-tour-id="save-button"
          >
            {saving ? <Spinner className="h-3.5 w-3.5 text-white" /> : <Save className="h-4 w-4" />}
            Save
          </button>
        </div>

        {pdfUrl && (
          <div className="border-b bg-blue-50 px-3 py-2 text-xs">
            <a href={pdfUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#407bff] hover:underline">
              Open PDF
            </a>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-hidden">
          {rightTab === "json" && (
            <JsonDataTab
              sampleData={content.sampleData || {}}
              onChange={(sampleData) => updateContent((current) => ({ ...current, sampleData }))}
            />
          )}

          {rightTab === "fields" && (
            <div className="flex h-full flex-col">
              <div className="flex shrink-0 gap-0.5 overflow-x-auto border-b px-2">
                {FIELDS_SUB_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFieldsSubTab(tab.id)}
                    className={`shrink-0 whitespace-nowrap px-2.5 py-2.5 text-[11px] font-medium ${
                      fieldsSubTab === tab.id ? "border-b-2 border-[#407bff] text-[#407bff]" : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                {fieldsSubTab === "text" && <TextFieldsHelp />}
                {fieldsSubTab === "lineitems" && <LineItemsHelp />}
                {fieldsSubTab === "if" && <IfConditionHelp apiMode />}
                {fieldsSubTab === "barcode_qr" && <BarcodeQrHelp />}
                {fieldsSubTab === "charts" && <ChartsHelp />}
              </div>
            </div>
          )}

          {rightTab === "preview" && (
            <WysiwygPreviewPanel
              contentHtml={previewHtml}
              settings={content.settings}
              error={previewError}
              loading={previewing}
              onRefresh={() => void runPreview()}
            />
          )}

          {rightTab === "settings" && (
            <div className="h-full overflow-y-auto">
              <WysiwygSettingsTab
                name={name}
                settings={content.settings}
                onNameChange={setName}
                onSettingsChange={(key: keyof PageSettings, value: PageSettings[keyof PageSettings]) =>
                  updateContent((current) => ({
                    ...current,
                    settings: { ...current.settings, [key]: value },
                  }))
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
