import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

export function NewTemplatePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("Untitled template");
  const [type, setType] = useState<"html" | "gdoc">("html");
  const [googleDocId, setGoogleDocId] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const created =
        type === "html"
          ? await api.createTemplate({ type: "html", name })
          : await api.createTemplate({
              type: "gdoc",
              name,
              gdoc: { googleDocId: extractDocId(googleDocId), sampleData: {} },
            });
      navigate(type === "html" ? `/templates/${created.template.id}/html` : `/templates/${created.template.id}/gdoc`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create template");
    }
  }

  return (
    <div className="p-8">
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>New template</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="flex gap-2">
              <Button type="button" variant={type === "html" ? "default" : "outline"} onClick={() => setType("html")}>
                WYSIWYG HTML
              </Button>
              <Button type="button" variant={type === "gdoc" ? "default" : "outline"} onClick={() => setType("gdoc")}>
                Google Doc
              </Button>
            </div>
            {type === "gdoc" && (
              <div className="space-y-2">
                <Label>Google Doc URL or ID</Label>
                <Input value={googleDocId} onChange={(e) => setGoogleDocId(e.target.value)} required />
              </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit">Create</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function extractDocId(value: string) {
  const match = value.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match?.[1] || value.trim();
}
