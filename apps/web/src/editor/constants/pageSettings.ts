import type { PageSettings } from "@pdf-maker/core";
import { DEFAULT_PAGE_SETTINGS as CORE_DEFAULT_PAGE_SETTINGS } from "@pdf-maker/core";

export const PAPER_FORMAT_OPTIONS = [
  { value: "Letter", label: "Letter", dimensions: "8.5in x 11in" },
  { value: "Legal", label: "Legal", dimensions: "8.5in x 14in" },
  { value: "Tabloid", label: "Tabloid", dimensions: "11in x 17in" },
  { value: "Ledger", label: "Ledger", dimensions: "17in x 11in" },
  { value: "A0", label: "A0", dimensions: "33.1in x 46.8in" },
  { value: "A1", label: "A1", dimensions: "23.4in x 33.1in" },
  { value: "A2", label: "A2", dimensions: "16.5in x 23.4in" },
  { value: "A3", label: "A3", dimensions: "11.7in x 16.5in" },
  { value: "A4", label: "A4", dimensions: "8.27in x 11.7in" },
  { value: "A5", label: "A5", dimensions: "5.8in x 8.3in" },
  { value: "A6", label: "A6", dimensions: "4.1in x 5.8in" },
  { value: "Custom", label: "Custom", dimensions: null },
];

export const ORIENTATION_OPTIONS = [
  { value: "portrait", label: "Portrait" },
  { value: "landscape", label: "Landscape" },
] as const;

export const TEXT_DIRECTION_OPTIONS = [
  { value: "ltr", label: "Left to right" },
  { value: "rtl", label: "Right to left" },
] as const;

export const YES_NO_OPTIONS = [
  { value: true, label: "Yes" },
  { value: false, label: "No" },
];

export const PAPER_FORMATS: Record<string, { width: string; height: string }> = {
  Letter: { width: "8.5in", height: "11in" },
  Legal: { width: "8.5in", height: "14in" },
  Tabloid: { width: "11in", height: "17in" },
  Ledger: { width: "17in", height: "11in" },
  A0: { width: "33.1in", height: "46.8in" },
  A1: { width: "23.4in", height: "33.1in" },
  A2: { width: "16.5in", height: "23.4in" },
  A3: { width: "11.7in", height: "16.5in" },
  A4: { width: "8.27in", height: "11.7in" },
  A5: { width: "5.8in", height: "8.3in" },
  A6: { width: "4.1in", height: "5.8in" },
};

export const DEFAULT_PAGE_SETTINGS: PageSettings = { ...CORE_DEFAULT_PAGE_SETTINGS };

export function normalizePageSettings(settings: Partial<PageSettings> = {}): PageSettings {
  return { ...DEFAULT_PAGE_SETTINGS, ...settings };
}
