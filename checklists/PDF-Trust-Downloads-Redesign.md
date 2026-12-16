# PDF Trust files (Documentation chapter "PDF Trust files", `/#test-files`)

Design: artifact Vn9kAjX3vWQ8CQ8uvRMXpo, boards "Vorschlag: Synthetisches Korpus (Desktop)", "Vorschlag: PAdES-Negativkorpus (Desktop)", "Vorschlag: Telefon", "Heute".
Branch: `feature/remaining-pages-redesign`.

## Decisions (T1–T5, approved 2026-12-16)
- T1: Documentation frame (logo, "Documentation", breadcrumbs, footer) in the website look; URLs and file names unchanged.
- T2: the four sets are linked by tabs with counts; the scattered "Back to …" buttons are gone.
- T3: each row shows the expected result (from the expected JSON or the manifest), file size and a download icon; the test password stays visible in its row.
- T4: side panel with usage steps (including SHA-256 from the manifest), what Invalid and Indeterminate mean, and the PDF Trust guide.
- T5: test certificates and CRLs are linked in a warning box ("never add them to a production trust store").
- Technique: the pages stay self-contained static HTML in `public/` (no script, no external URL) because DocFX also copies the folder (`docs/docfx.json`). `pdfTrustPages.js` generates them from the manifests; `npm run pdf-trust:pages` after a manifest change. Copying the password therefore has no button (select it instead).

- Follow-up 2026-12-16 (user): the files belong in the Documentation like the other chapters, not on separate pages. New chapter "Test files" (renamed "PDF Trust files" on 2026-12-16 by user decision; anchor stays `#test-files`) (between "API & reference" and "Release notes") with the four sets in the sidebar and "On this page"; all Documentation links point to `#test-files-…`. The static pages stay only as the self-contained fallback that DocFX copies.

## Checklist
- [x] Chapter "Test files" in `src/main.js` (tab, sidebar group, section, "On this page", copy button for the test password); data `src/pdfTrustCatalog.json` from the same generator; styles in `src/site.css`.
- [x] Documentation links (PDF Viewer, PDF/A, PDF/UA, PDF Trust) open the chapter instead of the download folders.
- [x] Generator `websites/PVAD.Documentation/pdfTrustPages.js` and npm script `pdf-trust:pages`; `staticLogo()` exported from `shared/vitePvadVersion.js`.
- [x] Four generated pages (synthetic, external producers, PAdES profiles, PAdES negative); phone layout with stacked rows and wrapped tabs.
- [x] Test `tests/pdf-trust-pages.test.js`: pages and chapter data equal generator output, chapter wiring, self-contained, tabs, existing links, results from the expected reports, trust material with warning.
- [x] Contract test ignores link fragments (`#pdf-trust-details`, `#content`); title/h1, reproducibility sentence and hashes still checked.
- [x] axe WCAG 2.2 AA clean at 1440, 390 and 320 px (chapter and static pages); no horizontal overflow; Documentation build and PAdES corpus contract green.
- [x] Release fragment `pdf-trust-download-pages-redesign`.

## Later
- The Documentation site itself has no "PDF Trust files" entry besides the PDF Trust links; consider one in the guide navigation.
- Short case descriptions of the PAdES negative set need a review by whoever owns the corpus.
