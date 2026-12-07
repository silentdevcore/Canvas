// The approved PVADE wordmark (PVAD with a superscript e) for Account, Admin and Documentation.
// Static `new URL` literals let Vite emit the files and work unchanged in Node tests.
const wordmarks = Object.freeze({
  light: new URL('./brand/pvade-farbe-transparent.svg', import.meta.url).href,
  dark: new URL('./brand/pvade-weiss-orange-transparent.svg', import.meta.url).href,
});

/**
 * Returns the wordmark as an <img>. Give `alt` only when nothing else names the link or area;
 * a link that already has a name keeps the image decorative (empty alt).
 */
export function pvadeLogo({ background = 'light', alt = '', className = '' } = {}) {
  const src = wordmarks[background] ?? wordmarks.light;
  return `<img class="pvade-logo${className ? ` ${className}` : ''}" src="${src}" alt="${alt}" width="1860" height="520" draggable="false">`;
}
