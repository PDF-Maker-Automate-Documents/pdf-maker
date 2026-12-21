import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";

export function GdocEditorPage() {
  const { id = "" } = useParams();
  const templateQuery = useQuery({ queryKey: ["template", id], queryFn: () => api.getTemplate(id) });
  const [name, setName] = useState("");
  const [googleDocId, setGoogleDocId] = useState("");
  const [sampleJson, setSampleJson] = useState("{}");
  const [placeholders, setPlaceholders] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");

  useEffect(() => {
    const template = templateQuery.data?.template;
    if (!template?.gdoc) return;
    setName(template.name);
    setGoogleDocId(template.gdoc.googleDocId);
    setSampleJson(JSON.stringify(template.gdoc.sampleData || {}, null, 2));
  }, [templateQuery.data]);

  async function save() {
    setMessage("");
    const sampleData = JSON.parse(sampleJson);
    await api.updateTemplate(id, { name, gdoc: { googleDocId, sampleData } });
    setMessage("Saved");
  }

  async function detect() {
    setMessage("");
    const result = await api.placeholders(id);
    setPlaceholders(result.placeholders);
  }

  async function generate() {
    setMessage("");
    const sampleData = JSON.parse(sampleJson);
    const result = await api.generatePdf({ templateId: id, data: sampleData, output: "url" });
    setPdfUrl(result.url || "");
    setMessage("PDF generated");
  }

  if (templateQuery.isLoading) return <div className="p-8">Loading…</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">Google Doc template</h1>
      <p className="text-sm text-muted-foreground">
        Share the doc with the service account email, then use placeholders like {"{{customer_name}}"} or {"{customer_name}"}.
      </p>
      <div className="space-y-2">
        <Label>Name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label>Google Doc ID</Label>
        <Input value={googleDocId} onChange={(e) => setGoogleDocId(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label>Sample JSON</Label>
        <Textarea rows={12} value={sampleJson} onChange={(e) => setSampleJson(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button onClick={save}>Save</Button>
        <Button variant="outline" onClick={detect}>
          Detect placeholders
        </Button>
        <Button variant="secondary" onClick={generate}>
          Generate PDF
        </Button>
      </div>
      {placeholders.length > 0 && <p className="text-sm">Placeholders: {placeholders.join(", ")}</p>}
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
      {pdfUrl && (
        <a className="text-sm underline" href={pdfUrl} target="_blank" rel="noreferrer">
          Open generated PDF
        </a>
      )}
    </div>
  );
}
