import { createDefaultHtmlContent } from "../default-html.js";
import { NotFoundError, ValidationError } from "../errors.js";
import type { DocsProvider, TemplateRepository } from "../ports/index.js";
import type { CreateTemplateInput, ListTemplatesQuery, UpdateTemplateInput } from "../schemas.js";
import {
  DEFAULT_PAGE_SETTINGS,
  type GdocTemplateContent,
  type HtmlTemplateContent,
  type Template,
} from "../types.js";

const EMPTY_HTML: HtmlTemplateContent = createDefaultHtmlContent();

const EMPTY_GDOC: GdocTemplateContent = { googleDocId: "", sampleData: {} };

export class TemplateService {
  constructor(
    private readonly templates: TemplateRepository,
    private readonly docs?: DocsProvider,
  ) {}

  async create(userId: string, input: CreateTemplateInput): Promise<Template> {
    if (input.type === "html") {
      return this.templates.create({
        userId,
        type: "html",
        name: input.name,
        html: { ...EMPTY_HTML, ...input.html, settings: input.html?.settings ?? { ...DEFAULT_PAGE_SETTINGS } },
      });
    }

    const gdoc = await this.resolveGdoc(userId, { ...EMPTY_GDOC, ...input.gdoc });
    return this.templates.create({
      userId,
      type: "gdoc",
      name: input.name,
      gdoc,
    });
  }

  async list(
    userId: string,
    page: ListTemplatesQuery = { limit: 50, offset: 0 },
  ): Promise<{ templates: Template[]; total: number; limit: number; offset: number }> {
    const filters = page.q ? { q: page.q } : undefined;
    const [templates, total] = await Promise.all([
      this.templates.listByUser(userId, page),
      this.templates.countByUser(userId, filters),
    ]);
    return { templates, total, limit: page.limit, offset: page.offset };
  }

  async get(userId: string, id: string): Promise<Template> {
    const template = await this.templates.findById(id, userId);
    if (!template) {
      throw new NotFoundError("Template not found");
    }
    return template;
  }

  async update(userId: string, id: string, patch: UpdateTemplateInput): Promise<Template> {
    const current = await this.get(userId, id);

    if (current.type === "html" && patch.gdoc) {
      throw new ValidationError("Cannot set Google Doc fields on an HTML template");
    }
    if (current.type === "gdoc" && patch.html) {
      throw new ValidationError("Cannot set HTML fields on a Google Doc template");
    }

    const next: Partial<Pick<Template, "name" | "html" | "gdoc">> = {};
    if (patch.name) next.name = patch.name;
    if (patch.html && current.html) {
      next.html = {
        ...current.html,
        ...patch.html,
        settings: { ...current.html.settings, ...patch.html.settings },
        sampleData: patch.html.sampleData ?? current.html.sampleData,
      };
    }
    if (patch.gdoc && current.gdoc) {
      next.gdoc = await this.resolveGdoc(userId, { ...current.gdoc, ...patch.gdoc });
    }

    const updated = await this.templates.update(id, userId, next);
    if (!updated) {
      throw new NotFoundError("Template not found");
    }
    return updated;
  }

  async remove(userId: string, id: string): Promise<void> {
    const deleted = await this.templates.delete(id, userId);
    if (!deleted) {
      throw new NotFoundError("Template not found");
    }
  }

  private async resolveGdoc(userId: string, gdoc: GdocTemplateContent): Promise<GdocTemplateContent> {
    const googleDocId = gdoc.googleDocId?.trim() || "";
    if (!googleDocId) {
      return { googleDocId: "", name: gdoc.name, url: gdoc.url, sampleData: gdoc.sampleData ?? {} };
    }
    if (!this.docs) {
      return {
        googleDocId,
        name: gdoc.name,
        url: gdoc.url || `https://docs.google.com/document/d/${googleDocId}/edit`,
        sampleData: gdoc.sampleData ?? {},
      };
    }
    const doc = await this.docs.getDoc(userId, googleDocId);
    return {
      googleDocId: doc.id,
      name: doc.name,
      url: doc.url,
      sampleData: gdoc.sampleData ?? {},
    };
  }
}
