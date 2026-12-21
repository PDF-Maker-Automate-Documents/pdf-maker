export function createHidePreviewIcon(label: string) {
  const text = label.length > 3 ? label.slice(0, 3) : label;
  const fontSize = 12;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" class="se-hide-preview-icon" aria-hidden="true">
  <text x="12" y="16" text-anchor="middle" font-size="${fontSize}" font-family="ui-monospace, monospace" font-weight="600" fill="currentColor">${text}</text>
  <line x1="4" y1="20" x2="20" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
</svg>`;
}
