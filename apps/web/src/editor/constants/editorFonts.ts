/** Google Fonts available in the visual editor and PDF output (ConvertAPI). */
export const EDITOR_FONT_LIST = [
  "Roboto",
  "Roboto Condensed",
  "Roboto Mono",
  "Oswald",
  "Nerko One",
  "Castoro",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Raleway",
  "Noto Sans",
  "Sansita Swashed",
  "Ubuntu",
  "Merriweather",
  "Lora",
  "Anton",
  "Lobster",
  "Bungee",
  "Lusitana",
];

/**
 * CSS2 stylesheet that defines @font-face for every EDITOR_FONT_LIST family.
 * ConvertAPI Chromium can fetch this; system fonts like Impact/Arial often cannot.
 */
export const GOOGLE_FONTS_CSS_URL =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Anton",
    "family=Bungee",
    "family=Castoro",
    "family=Lato:wght@400;700",
    "family=Lobster",
    "family=Lora:wght@400;700",
    "family=Lusitana:wght@400;700",
    "family=Merriweather:wght@400;700",
    "family=Montserrat:wght@400;700",
    "family=Nerko+One",
    "family=Noto+Sans:wght@400;700",
    "family=Open+Sans:wght@400;700",
    "family=Oswald:wght@400;700",
    "family=Raleway:wght@400;700",
    "family=Roboto+Condensed:wght@400;700",
    "family=Roboto+Mono:wght@400;700",
    "family=Roboto:wght@400;700",
    "family=Sansita+Swashed:wght@400;700",
    "family=Ubuntu:wght@400;700",
    "display=swap",
  ].join("&");

const GOOGLE_FONTS_LINK_ID = "template-builder-google-fonts";

/** Ensure Google Fonts CSS is loaded once for editor + live preview. */
export function ensureGoogleFontsStylesheet() {
  if (typeof document === "undefined") return;
  if (document.getElementById(GOOGLE_FONTS_LINK_ID)) return;

  const link = document.createElement("link");
  link.id = GOOGLE_FONTS_LINK_ID;
  link.rel = "stylesheet";
  link.href = GOOGLE_FONTS_CSS_URL;
  document.head.appendChild(link);
}
