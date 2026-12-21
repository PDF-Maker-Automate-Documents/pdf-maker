import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

export function TemplatesPage() {
  const queryClient = useQueryClient();
  const templates = useQuery({ queryKey: ["templates"], queryFn: () => api.listTemplates() });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteTemplate(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["templates"] }),
  });

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Templates</h1>
          <p className="text-sm text-muted-foreground">Google Docs and WYSIWYG HTML templates.</p>
        </div>
        <Button asChild>
          <Link to="/templates/new">New template</Link>
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {templates.data?.templates.map((template) => (
          <Card key={template.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                <span>{template.name}</span>
                <span className="text-xs font-normal uppercase text-muted-foreground">{template.type}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button asChild size="sm">
                <Link to={template.type === "html" ? `/templates/${template.id}/html` : `/templates/${template.id}/gdoc`}>
                  Open
                </Link>
              </Button>
              <Button size="sm" variant="outline" onClick={() => remove.mutate(template.id)}>
                Delete
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
