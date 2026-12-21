import type { PageSettings } from "@pdf-maker/core";
import {
  ORIENTATION_OPTIONS,
  PAPER_FORMAT_OPTIONS,
  TEXT_DIRECTION_OPTIONS,
  YES_NO_OPTIONS,
} from "./constants/pageSettings";
import { shouldShowCustomOrientationWarning } from "./utils/pageLayout";

const MARGIN_FIELDS = [
  ["marginTop", "Top"],
  ["marginRight", "Right"],
  ["marginBottom", "Bottom"],
  ["marginLeft", "Left"],
] as const;

export function WysiwygSettingsTab({
  name,
  settings,
  onNameChange,
  onSettingsChange,
}: {
  name: string;
  settings: PageSettings;
  onNameChange: (name: string) => void;
  onSettingsChange: <K extends keyof PageSettings>(key: K, value: PageSettings[K]) => void;
}) {
  const showCustomSize = settings.pageSize === "Custom";
  const showOrientationWarning = shouldShowCustomOrientationWarning(settings);

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Template name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Paper format</label>
            <select
              value={settings.pageSize}
              onChange={(e) => onSettingsChange("pageSize", e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {PAPER_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                  {opt.dimensions ? ` (${opt.dimensions})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Orientation</label>
            <select
              value={settings.orientation}
              onChange={(e) => onSettingsChange("orientation", e.target.value as PageSettings["orientation"])}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {ORIENTATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Text direction</label>
            <select
              value={settings.textDirection || "ltr"}
              onChange={(e) => onSettingsChange("textDirection", e.target.value as PageSettings["textDirection"])}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {TEXT_DIRECTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">Matches SunEditor dir / se-rtl in preview and PDF</p>
          </div>
        </div>

        {showCustomSize && (
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Custom paper size</label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-gray-500">Width</label>
                <input
                  type="text"
                  value={settings.customWidth}
                  onChange={(e) => onSettingsChange("customWidth", e.target.value)}
                  placeholder="210mm"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-gray-500">Height</label>
                <input
                  type="text"
                  value={settings.customHeight}
                  onChange={(e) => onSettingsChange("customHeight", e.target.value)}
                  placeholder="297mm"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">Valid units are mm, px and cm. eg: 30mm</p>
            {showOrientationWarning && (
              <p className="mt-1 text-xs text-red-600">
                If the custom width is greater than the custom height, change the orientation to Landscape.
              </p>
            )}
          </div>
        )}

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">Margin</label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MARGIN_FIELDS.map(([field, label]) => (
              <div key={field}>
                <label className="mb-1 block text-xs text-gray-500">{label}</label>
                <input
                  type="number"
                  min={0}
                  value={settings[field]}
                  onChange={(e) => onSettingsChange(field, Number(e.target.value))}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            ))}
          </div>
          <div className="mt-3">
            <label className="mb-1 block text-xs text-gray-500">Margin unit</label>
            <select
              value={settings.marginUnit}
              onChange={(e) => onSettingsChange("marginUnit", e.target.value as PageSettings["marginUnit"])}
              className="w-full max-w-xs rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="mm">mm</option>
              <option value="px">px</option>
              <option value="cm">cm</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Print background</label>
            <select
              value={String(settings.printBackground)}
              onChange={(e) => onSettingsChange("printBackground", e.target.value === "true")}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {YES_NO_OPTIONS.map((opt) => (
                <option key={String(opt.value)} value={String(opt.value)}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">Print background graphics</p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Display header/footer</label>
            <select
              value={String(settings.displayHeaderFooter)}
              onChange={(e) => onSettingsChange("displayHeaderFooter", e.target.value === "true")}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {YES_NO_OPTIONS.map((opt) => (
                <option key={String(opt.value)} value={String(opt.value)}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">Display header/footer</p>
          </div>
        </div>
      </div>
    </div>
  );
}
