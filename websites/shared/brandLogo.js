// The approved PVADE wordmarks (PVAD with a superscript e, p or s) for the public websites.
// Static `new URL` literals let Vite emit the files and work unchanged in Node tests.
const wordmarks = Object.freeze({
  light: new URL('./brand/pvade-farbe-transparent.svg', import.meta.url).href,
  dark: new URL('./brand/pvade-weiss-orange-transparent.svg', import.meta.url).href,
  pdf: new URL('./brand/pvadp-farbe-transparent.svg', import.meta.url).href,
  spreadsheet: new URL('./brand/pvads-farbe-transparent.svg', import.meta.url).href,
});

/**
 * Returns a wordmark as an <img>. `product` picks the PDF (PVADᵖ) or spreadsheet (PVADˢ) mark on a light
 * background; otherwise `background` picks the platform mark (PVADᵉ). Give `alt` only when nothing else
 * names the link or area; a link that already has a name keeps the image decorative (empty alt).
 */
export function pvadeLogo({ background = 'light', product = undefined, alt = '', className = '' } = {}) {
  const src = (product && wordmarks[product]) || wordmarks[background] || wordmarks.light;
  return `<img class="pvade-logo${className ? ` ${className}` : ''}" src="${src}" alt="${alt}" width="1860" height="520" draggable="false">`;
}
