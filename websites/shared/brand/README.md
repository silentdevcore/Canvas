# PVADE logos for the public websites

Copies of the approved Designer runtime files (`pvad-designer/public/brand/`, source
`output/pvad-logo/superscript-v2`, 2026-12-06). Keep them byte-identical; a test checks that.

- `pvade-farbe-transparent.svg`: wordmark for light backgrounds.
- `pvade-weiss-orange-transparent.svg`: wordmark for dark backgrounds.
- `pvadp-farbe-transparent.svg`, `pvads-farbe-transparent.svg`: PDF (PVADᵖ) and spreadsheet (PVADˢ) wordmarks
  for light backgrounds, used by the Company product cards and menu.
- Favicon, ICO and Apple touch icon are not here: like the Designer, each site serves them from its own
  `public/brand/` (Account, Admin, Documentation), as the entrypoint contract in `shared/brand.test.js` requires.

Account, Admin and Documentation show the PVADᵉ wordmark plus a plain name (Account, Administration, Documentation);
they get no product mark of their own. The Company site uses them since its redesign (checklists/Company-Website-Redesign.md); Demo does not yet.
