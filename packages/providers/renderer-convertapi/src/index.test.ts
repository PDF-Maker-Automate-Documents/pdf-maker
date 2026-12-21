import { DEFAULT_PAGE_SETTINGS, type PageSettings } from "@pdf-maker/core";
import { describe, expect, it } from "vitest";
import { ConvertApiRenderer } from "./index.js";

function pageSettings(overrides: Partial<PageSettings> = {}): PageSettings {
  return { ...DEFAULT_PAGE_SETTINGS, ...overrides };
}

async function requestUrlFor(page: PageSettings): Promise<URL> {
  let requested: URL | undefined;
  const renderer = new ConvertApiRenderer({
    secret: "test-secret",
    fetchImpl: async (input) => {
      requested = input instanceof URL ? input : new URL(String(input));
      return new Response(JSON.stringify({ Files: [{ FileData: Buffer.from("%PDF-1.4").toString("base64") }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
  });

  await renderer.renderHtml({ bodyHtml: "<p>Hello</p>" }, page);
  if (!requested) throw new Error("ConvertAPI request was not made");
  return requested;
}

describe("ConvertApiRenderer", () => {
  it("sends A4 page size, margins, print layout, and font delay", async () => {
    const url = await requestUrlFor(
      pageSettings({
        pageSize: "A4",
        orientation: "portrait",
        marginTop: 12,
        marginRight: 14,
        marginBottom: 16,
        marginLeft: 18,
        printBackground: true,
      }),
    );

    expect(url.searchParams.get("PageSize")).toBe("a4");
    expect(url.searchParams.get("PageOrientation")).toBe("portrait");
    expect(url.searchParams.get("MarginTop")).toBe("12");
    expect(url.searchParams.get("MarginRight")).toBe("14");
    expect(url.searchParams.get("MarginBottom")).toBe("16");
    expect(url.searchParams.get("MarginLeft")).toBe("18");
    expect(url.searchParams.get("Background")).toBe("true");
    expect(url.searchParams.get("RespectViewport")).toBe("false");
    expect(url.searchParams.get("ConversionDelay")).toBe("5");
  });

  it("sends Letter landscape settings", async () => {
    const url = await requestUrlFor(pageSettings({ pageSize: "Letter", orientation: "landscape" }));
    expect(url.searchParams.get("PageSize")).toBe("letter");
    expect(url.searchParams.get("PageOrientation")).toBe("landscape");
    expect(url.searchParams.get("RespectViewport")).toBe("false");
  });

  it("sends custom page dimensions in millimeters", async () => {
    const url = await requestUrlFor(
      pageSettings({
        pageSize: "Custom",
        customWidth: "100mm",
        customHeight: "150mm",
        printBackground: false,
      }),
    );

    expect(url.searchParams.get("PageWidth")).toBe("100");
    expect(url.searchParams.get("PageHeight")).toBe("150");
    expect(url.searchParams.has("PageSize")).toBe(false);
    expect(url.searchParams.get("Background")).toBe("false");
  });
});
