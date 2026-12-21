import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, Minus, Plus } from "lucide-react";
import sunEditorContentsCss from "./styles/suneditor/suneditor-contents.css?inline";
import type { PageSettings } from "@pdf-maker/core";
import { Spinner } from "@/components/Spinner";
import { normalizePageSettings } from "./constants/pageSettings";
import { GOOGLE_FONTS_CSS_URL } from "./constants/editorFonts";
import { resolvePageDimensionsPx } from "./utils/pageLayout";

const ZOOM_MIN = 25;
const ZOOM_MAX = 200;
const ZOOM_STEP = 10;
const VIEWPORT_PADDING = 32;
const IFRAME_EDITOR_STYLE_ID = "se-preview-editor-css";
const IFRAME_FONTS_LINK_ID = "se-preview-google-fonts";

function clampZoom(value: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value));
}

function injectEditorStylesIntoIframe(iframe: HTMLIFrameElement | null) {
  const doc = iframe?.contentDocument;
  if (!doc?.head) return;

  if (!doc.getElementById(IFRAME_FONTS_LINK_ID)) {
    const link = doc.createElement("link");
    link.id = IFRAME_FONTS_LINK_ID;
    link.rel = "stylesheet";
    link.href = GOOGLE_FONTS_CSS_URL;
    doc.head.prepend(link);
  }

  if (!doc.getElementById(IFRAME_EDITOR_STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = IFRAME_EDITOR_STYLE_ID;
    style.textContent = sunEditorContentsCss;
    const firstStyle = doc.head.querySelector("style");
    if (firstStyle) {
      doc.head.insertBefore(style, firstStyle);
    } else {
      doc.head.appendChild(style);
    }
  }
}

export function WysiwygPreviewPanel({
  contentHtml,
  settings,
  error,
  loading,
  onRefresh,
}: {
  contentHtml: string;
  settings: PageSettings;
  error: string;
  loading: boolean;
  onRefresh: () => void;
}) {
  const pageSettings = normalizePageSettings(settings);
  const pageDimensionsPx = useMemo(() => resolvePageDimensionsPx(pageSettings), [pageSettings]);

  const viewportRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [zoomPercent, setZoomPercent] = useState<number | null>(null);
  const [pageHeightPx, setPageHeightPx] = useState(pageDimensionsPx.heightPx);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    setPageHeightPx(pageDimensionsPx.heightPx);
    setZoomPercent(null);
  }, [contentHtml, pageDimensionsPx.heightPx, pageDimensionsPx.widthPx]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const updateViewportSize = () => {
      setViewportSize({
        width: viewport.clientWidth,
        height: viewport.clientHeight,
      });
    };

    updateViewportSize();

    const observer = new ResizeObserver(updateViewportSize);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const measureIframeHeight = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const page = doc.querySelector(".se-preview-body") || doc.querySelector(".se-preview-page");
      const height = Math.max(
        (page as HTMLElement | null)?.scrollHeight || 0,
        doc.documentElement?.scrollHeight || 0,
        doc.body?.scrollHeight || 0,
        pageDimensionsPx.heightPx,
      );
      setPageHeightPx(height);
    } catch {
      setPageHeightPx(pageDimensionsPx.heightPx);
    }
  }, [pageDimensionsPx.heightPx]);

  const handleIframeLoad = useCallback(() => {
    injectEditorStylesIntoIframe(iframeRef.current);
    measureIframeHeight();
  }, [measureIframeHeight]);

  useEffect(() => {
    if (!contentHtml) return undefined;

    const iframe = iframeRef.current;
    if (!iframe) return undefined;

    let observer: ResizeObserver | undefined;
    const attachObserver = () => {
      try {
        injectEditorStylesIntoIframe(iframe);
        const doc = iframe.contentDocument;
        const page = doc?.querySelector(".se-preview-body") || doc?.querySelector(".se-preview-page");
        if (!page || typeof ResizeObserver === "undefined") return;
        observer = new ResizeObserver(() => measureIframeHeight());
        observer.observe(page);
      } catch {
        // ignore
      }
    };

    const timer = window.setTimeout(() => {
      injectEditorStylesIntoIframe(iframe);
      measureIframeHeight();
      attachObserver();
    }, 50);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [contentHtml, measureIframeHeight]);

  const fitScale = useMemo(() => {
    if (!viewportSize.width || !pageDimensionsPx.widthPx) return 1;
    const availableWidth = viewportSize.width - VIEWPORT_PADDING;
    return Math.max(0.01, availableWidth / pageDimensionsPx.widthPx);
  }, [viewportSize.width, pageDimensionsPx.widthPx]);

  const effectiveScale = zoomPercent == null ? fitScale : clampZoom(zoomPercent) / 100;
  const displayZoomPercent = Math.round((zoomPercent == null ? fitScale : clampZoom(zoomPercent) / 100) * 100);
  const scaledWidth = pageDimensionsPx.widthPx * effectiveScale;
  const scaledHeight = pageHeightPx * effectiveScale;

  return (
    <div className="flex h-full flex-col bg-[#f2f5fa]">
      <div className="flex items-center justify-between border-b bg-white px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Live Preview</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            {pageSettings.pageSize} · {pageSettings.orientation} · server-rendered
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-2 rounded-md bg-blue-500 px-4 py-2 text-xs font-medium text-white hover:bg-blue-600 disabled:opacity-60"
          >
            {loading ? <Spinner className="h-4 w-4 text-white" /> : <Eye className="h-4 w-4" />}
            Preview
          </button>
        </div>
      </div>

      {contentHtml ? (
        <div className="flex items-center gap-2 border-b bg-white px-4 py-2">
          <button
            type="button"
            onClick={() =>
              setZoomPercent((current) => {
                const base = current ?? Math.round(fitScale * 100);
                return clampZoom(base - ZOOM_STEP);
              })
            }
            disabled={loading}
            aria-label="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            min={ZOOM_MIN}
            max={ZOOM_MAX}
            step={1}
            value={displayZoomPercent}
            onChange={(e) => setZoomPercent(clampZoom(Number(e.target.value)))}
            disabled={loading}
            className="h-1.5 w-28 cursor-pointer accent-blue-500 disabled:opacity-60"
            aria-label="Preview zoom"
          />
          <button
            type="button"
            onClick={() =>
              setZoomPercent((current) => {
                const base = current ?? Math.round(fitScale * 100);
                return clampZoom(base + ZOOM_STEP);
              })
            }
            disabled={loading}
            aria-label="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[3rem] text-xs font-medium text-gray-600">{displayZoomPercent}%</span>
          <button
            type="button"
            onClick={() => setZoomPercent(null)}
            disabled={loading || zoomPercent == null}
            className="rounded border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            Fit
          </button>
        </div>
      ) : null}

      {error && (
        <div className="whitespace-pre-wrap border-b border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700">
          <p className="font-semibold text-red-800">Template error</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      <div ref={viewportRef} className="relative min-h-0 flex-1 overflow-auto p-4">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f2f5fa]/80">
            <Spinner className="h-8 w-8" />
          </div>
        )}
        {contentHtml ? (
          <div className="mx-auto" style={{ width: scaledWidth, height: scaledHeight }}>
            <div
              style={{
                transform: `scale(${effectiveScale})`,
                transformOrigin: "top left",
                width: pageDimensionsPx.widthPx,
                height: pageHeightPx,
              }}
            >
              <iframe
                ref={iframeRef}
                title="Template preview"
                srcDoc={contentHtml}
                onLoad={handleIframeLoad}
                sandbox="allow-same-origin"
                className="block border-0 bg-white shadow-sm"
                style={{
                  width: pageDimensionsPx.widthPx,
                  height: pageHeightPx,
                  overflow: "hidden",
                }}
              />
            </div>
          </div>
        ) : (
          <div className="flex h-full min-h-[300px] items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white text-sm text-gray-400">
            {error ? "Fix errors and click Preview" : "Click Preview to render"}
          </div>
        )}
      </div>
    </div>
  );
}
