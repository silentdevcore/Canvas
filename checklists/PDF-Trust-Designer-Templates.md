# PDF Trust templates in the Designer catalog (`/pdf/template`)

Design proposal: https://claude.ai/artifact/R6rUhbFa2eGEPbeGXzDCeX
(boards Heute, Katalog, Detail, Editor, Telefon). Branch `feature/remaining-pages-redesign`.

## Decisions (approved 2026-12-17)
- V1: a new "Export profile" filter (PDF/A-2b, PDF/UA-1) next to Category and Format, plus search words (PDF Trust, PDF/A, PDF/UA, archiving, accessibility; translated keywords per language). Both templates sit in "Reports & minutes"; no new category.
- V2: cards show the real page preview and a badge "PDF/A-2b preset" or "PDF/UA-1 preset". No conformance promise on the card.
- V3: the detail view has a "Profile preset" box: the steps Open template → Edit → Export PDF → Check PDF, "Save project" (.pvadp) vs "Export PDF", the note that edits can change the check result, and links to the finished test PDFs and to signing in the PDF Viewer.
- V4: opening any document starts from the default page settings, then applies its own; profiles, protection and metadata no longer carry over (store `setCurrentTemplate(template, pageSettings?)`).
- V5: synthetic content in all six Designer languages; the document language follows the content language, Arabic is right-to-left.
- V6: the documentation chapter "PDF Trust files" links to the editable templates (`/pdf/template?view=catalog&profile=PdfA2B,PdfUa1`).
- Out of scope: PDF/A-3b template, PAdES (stays a separate step after export, linked to the PDF Viewer).

## Checklist
- [x] Template definitions `report-pdf-a-archive` and `report-pdf-ua-accessible` with an optional typed preset (`TemplateDefinition.pageSettings`), content in `src/data/pdfTrustTemplates.ts`, overrides for de/fr/es/it/ar.
- [x] PDF/UA template: H1/H2/P roles, reading order, image with alternative text and a visible caption, decorative band and footer as artifacts. Synthetic bar chart as an RGB PNG without text inside the image.
- [x] Loader sets profile, document title (translated template name) and document language; PDF/UA also sets tagged export. Normal templates get no profile.
- [x] Leak fix in the store; test fails without the fix and passes with it.
- [x] Catalog: profile filter (also `?profile=` deep link), card badges, translated names/descriptions/keywords in `locales/*/templates.json`, detail box in `locales/*/gallery.json` (6 languages; German uses "Sie" like the rest of the catalog).
- [x] Filter legends now use gray-500 (axe color contrast); phone detail dialog no longer wider than the screen (`minmax(0, 1fr)`; affected every template before).
- [x] Documentation card `#test-files-templates` in the PDF Trust files chapter; test in `tests/pdf-trust-pages.test.js`; inventory/allocation regenerated, 30 task fingerprints refreshed, evidence recorded after the checks passed.
- [x] Release fragments `designer-pdf-trust-templates` (minor) and `designer-template-page-settings-reset` (patch). Also shortened the `documentation-get-started` summary to the 300-character limit.
- [x] Jest `pdfTrustTemplates.test.ts` (12) and `pdfTrustTemplateExportFixture.test.ts` (export payload of both templates × 6 languages, written to `test-assets/pdf-trust/designer-templates.json`).
- [x] Server exporter (same code as `POST /templates/render-design`): `PdfTrustDesignerTemplateExportTests` 15/15 with the ephemeral test license — 12 exports, missing alternative text blocked with PVADPDFUA007, 2 PVADP archive round trips (edited title, profile, language, roles, reading order and alternative text kept, reopened project renders).
- [x] Independent validator veraPDF 1.31.166 (`pvad-verapdf:1.31.166`, built locally): PDF/A-2b 6/6 and PDF/UA-1 6/6 compliant (`tools/pdfa/validate-pdfa.sh 2b`, `tools/pdfua/validate-pdfua.sh`, one file per call).
- [x] Manual check of the exported PDFs (de, ar): reading order, headings, alternative text present; Arabic set right-to-left with the Arabic font.
- [x] Browser with synthetic API answers (dev server 5176): catalog/detail en, de desktop; en, ar phone; editor shows Accessibility profile PDF/UA-1 after "Use template", switching to "Executive Report" shows None/None; axe on filters clean.

## Findings
- The exporter's rich text path ignores the element language: Arabic rich text is written with a Latin font and references `.notdef`, which fails PDF/A and PDF/UA. The new templates therefore use text elements. The existing "Arabic Report" uses rich text and is affected; fixing `PdfRichTextRenderer` font selection is open.
- `tools/pdfa/validate-pdfa.sh` stops at the first non-compliant file (`set -e` around `docker run`), unlike the PDF/UA script.
- The orange primary button ("Use template") has 3.18:1 contrast with white text (design-system colour, unchanged).
- One full Jest run showed a single failure in `leaveGuard.test.tsx`; it passed alone three times and in the next two full runs.

## Not done / later
- Export through the running API with a signed-in account and the Viewer's check step: no test account; not created. The server exporter evidence above uses the same code without HTTP and authentication.
- Check with an account that lacks export/check rights: not run (needs accounts).
- PDF/A-3b template and a PAdES example after export.
- Editor hint "Set by the template" in Page › Document and export (shown on the design board) was not built; the profile is visible in the existing fields.

## Review follow-up (2026-12-17)
- [x] Export language: new shared rule `src/utils/documentLanguage.ts` (explicit export language → language tab only in a multilingual document → document language → tab → browser). Used by the export button and Word export (CreatePage), More formats (ExportModal, now also sends the language), Live preview, code view and code viewer. Opening the English PDF/UA template in a de-DE browser now exports `targetLanguage: en`.
- [x] Regression tests `documentOutputLanguage.test.tsx` (7): payload actually sent to `render-design` for en/de-DE and ar/fr-FR via the export button path and via More formats; multilingual tab choice; explicit export language. Without the fix 5 of 7 fail (checked by reverting temporarily). Existing preview test changed to a multilingual document (its single-language case now correctly exports the document language).
- [x] Server: fixture now built with the export rule (`targetLanguage` = locale); `PdfTrustDesignerTemplateExportTests` asserts catalog `/Lang` for all six PDF/UA files and an explicit export language (`/Lang` de); 16/16 with the test license (`artifacts/native-engine-tests/1797534095158-ad3076e6`). PDF/A files carry no language entry (no dc:language, not required for PDF/A-2b).
- [x] Playwright `Templates:` desktop + mobile 2/2: fixed count 169 replaced by named checks (both trust templates with badge, an ordinary template), each profile alone, both together, URL, reload, documentation link + reset (profile leaves the URL and stays gone after reload), unknown value removed; details/favorites/saved templates run through. The reset check fails without the URL fix.
- [x] Profile filter and URL: `parseProfiles` (known values, catalog order) in `features/templates/catalog.ts`; filter changes, reset and "reset all" write/remove `profile`; an opened link with unknown values is rewritten once; other parameters kept.
- [x] Full Jest 146 suites / 1626 tests, `tsc`, Designer build, `pvad-version validate-change --base-ref develop` and `check` green; release fragment `designer-export-document-language` (patch).
- [x] Docs audit against develop: 30 unmapped sources, assessed – status pages (StatusPage.tsx, 6× status.json): UI of the status pages, no documentation claim; template content (templateContent.ts, 5 overrides, pdfTrustTemplates.ts, 6× templates.json): covered by the card `#test-files-templates`, no further claim; i18n index/languages.ts: refactor only (same six languages); native project launch (NativeProjectLaunchPage.tsx, nativeProjectLaunch.ts, 6× nativeProject.json): launch page wording and "Choose another project", consistent with the 25 MiB limit in native-designer-project-formats.md. No documentation change needed.
- [ ] Real HTTP export with an authorized account, download and Viewer check; account without export right: not run (no test account; none created). Evidence so far: mocks (Jest, Playwright), exporter (xUnit), veraPDF; the local API rejects an unauthenticated render with 401.

## Branch verification (2026-12-17)

- [x] After the separate Docker commit `cf0beb97`, the combined worktree passed all 1,626 Designer Jest tests, TypeScript, the Designer production build and both catalog Playwright tests (desktop and mobile).
- [x] All 16 licensed .NET export tests passed on the combined worktree (`artifacts/native-engine-tests/1797537131525-56c17d60`).
- The desktop catalog run logged a duplicate `ship-l` element key in an existing template. The duplicate IDs are also present in the review base `5a335ab3`; both catalog tests passed.
