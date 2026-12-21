import type { PageSettings } from "@pdf-maker/core";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

const PAPER_FORMATS = ["A0", "A1", "A2", "A3", "A4", "A5", "A6", "Letter", "Legal", "Tabloid", "Ledger", "Custom"];

const MARGIN_FIELDS = [
  ["marginTop", "Top"],
  ["marginRight", "Right"],
  ["marginBottom", "Bottom"],
  ["marginLeft", "Left"],
] as const;

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

export function SettingsPanel({
  settings,
  onChange,
}: {
  settings: PageSettings;
  onChange: <K extends keyof PageSettings>(key: K, value: PageSettings[K]) => void;
}) {
  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Paper format">
            <NativeSelect value={settings.pageSize} onChange={(e) => onChange("pageSize", e.target.value)}>
              {PAPER_FORMATS.map((format) => (
                <option key={format} value={format}>
                  {format}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Orientation">
            <NativeSelect
              value={settings.orientation}
              onChange={(e) => onChange("orientation", e.target.value as PageSettings["orientation"])}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </NativeSelect>
          </Field>
          <Field label="Text direction">
            <NativeSelect
              value={settings.textDirection}
              onChange={(e) => onChange("textDirection", e.target.value as PageSettings["textDirection"])}
            >
              <option value="ltr">Left to right</option>
              <option value="rtl">Right to left</option>
            </NativeSelect>
          </Field>
          <Field label="Print background">
            <NativeSelect
              value={String(settings.printBackground)}
              onChange={(e) => onChange("printBackground", e.target.value === "true")}
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </NativeSelect>
          </Field>
        </div>

        {settings.pageSize === "Custom" && (
          <div>
            <span className="mb-2 block text-sm font-medium text-gray-700">Custom paper size</span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Width">
                <Input value={settings.customWidth} placeholder="210mm" onChange={(e) => onChange("customWidth", e.target.value)} />
              </Field>
              <Field label="Height">
                <Input value={settings.customHeight} placeholder="297mm" onChange={(e) => onChange("customHeight", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Margins</span>
            <NativeSelect
              className="h-8 w-24 text-xs"
              value={settings.marginUnit}
              onChange={(e) => onChange("marginUnit", e.target.value as PageSettings["marginUnit"])}
            >
              <option value="mm">mm</option>
              <option value="cm">cm</option>
              <option value="in">in</option>
              <option value="px">px</option>
            </NativeSelect>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MARGIN_FIELDS.map(([key, label]) => (
              <label key={key} className="block">
                <span className="mb-1 block text-xs text-gray-500">{label}</span>
                <Input
                  type="number"
                  min={0}
                  value={settings[key]}
                  onChange={(e) => onChange(key, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
        </div>

        <Field label="Header and footer" hint="Render the header and footer HTML on every page.">
          <NativeSelect
            value={String(settings.displayHeaderFooter)}
            onChange={(e) => onChange("displayHeaderFooter", e.target.value === "true")}
          >
            <option value="true">Show</option>
            <option value="false">Hide</option>
          </NativeSelect>
        </Field>
      </div>
    </div>
  );
}
