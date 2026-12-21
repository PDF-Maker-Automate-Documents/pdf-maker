import { NotFoundError, ValidationError } from "../errors.js";
import type { TemplateRepository } from "../ports/index.js";
import type { CreateTemplateInput, ListQuery, UpdateTemplateInput } from "../schemas.js";
import {
  DEFAULT_PAGE_SETTINGS,
  type GdocTemplateContent,
  type HtmlTemplateContent,
  type Template,
} from "../types.js";

const EMPTY_HTML: HtmlTemplateContent = {
  bodyHtml: "<p>Hello {{ name }}</p>",
  headerHtml: "",
  footerHtml: "",
  css: "",
  sampleData: { name: "World" },
  settings: { ...DEFAULT_PAGE_SETTINGS },
};

export class TemplateService {
  constructor(private readonly templates: TemplateRepository) {}

  async create(userId: string, input: CreateTemplateInput): Promise<Template> {
    if (input.type === "html") {
      return this.templates.create({
        userId,
        type: "html",
        name: input.name,
        html: { ...EMPTY_HTML, ...input.html, settings: input.html?.settings ?? { ...DEFAULT_PAGE_SETTINGS } },
      });
    }

    return this.templates.create({
      userId,
      type: "gdoc",
      name: input.name,
      gdoc: input.gdoc,
    });
  }

  async list(
    userId: string,
    page: ListQuery = { limit: 50, offset: 0 },
  ): Promise<{ templates: Template[]; total: number; limit: number; offset: number }> {
    const [templates, total] = await Promise.all([
      this.templates.listByUser(userId, page),
      this.templates.countByUser(userId),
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
      next.gdoc = { ...current.gdoc, ...patch.gdoc } as GdocTemplateContent;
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
}
