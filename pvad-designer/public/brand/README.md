# Designer runtime logos

Approved visual direction: PVAD with small superscript lowercase e/p/s.
Technical and accessible identities remain PVADE/PVADP/PVADS.

Source set: user-selected manually constructed SVG artwork, superscript-v2,
2026-12-06. Geometry consists of paths; no external fonts or raster images.
Navy #062D55; Orange #FF7900. See docs/pvad-brand-asset-inventory.md for usage.

- pvade: Designer; pvadp: PDF; pvads: spreadsheets.
- farbe-transparent: light background; weiss-orange-transparent: dark background.
- schwarz-transparent / weiss-transparent: monochrome.
- icon: square Navy mark with white P and orange superscript.
- favicon.*: stable Designer e icon; never selected from the current route.
- installation PNGs: square source without pre-rounded platform mask.

The current application manifest keeps its identity and file launch handlers.
Do not replace it with a generic logo-package manifest. The `any` icons are not maskable. `maskable-192x192.png` / `maskable-512x512.png`
(source `pvade-maskable.svg`) are full-bleed navy with the whole mark inside the 80 % safe
circle; `designerLogoAssets.test.tsx` checks that on the PNG pixels. No customer export watermark is added.
