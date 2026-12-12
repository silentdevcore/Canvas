# PDF import redesign (`/pdf/import`)

Design: artifact boards "PDF importieren: heute", "Vorschlag: PDF importieren – Start / Seiten und Optionen / Import und Ergebnis", "PDF importieren: Fehler und Telefon", "PDF importieren: Vorschlag im Überblick".

## Decisions (approved with the proposals)
- Page choice is applied in the browser after the server import (the whole PDF is uploaded).
- The result step appears only when the server reports notes (warnings); otherwise the editor opens directly.
- Chart recognition is a visible option, default "Safe" (server parameter `chartRecognition`).
- Password-protected PDFs are reported clearly; no unlocking yet.

## Checklist
- [x] Start: drop zone, "Choose PDF file", what is taken over, links to the PDF viewer and "Convert to PDF".
- [x] Steps indicator (choose → pages and options → import → edit).
- [x] Pages: thumbnails read in the browser (pdf.js, lazy), All / None / range field, per-page checkbox, "Scan" tag for pages without text, file facts (pages, size, page size).
- [x] Options: chart recognition Off / Safe / With review, name in the editor, warning when only scans are selected.
- [x] Import with upload progress (XHR), processing state and cancel.
- [x] Result: pages / texts / graphics / charts, notes of the selected pages with "Show in the editor" (opens at that page).
- [x] Errors: not a PDF, damaged, password, not in the account, too large, offline, failed – readable text, next step, raw message only under "Technical details".
- [x] `openImportedDesign` in `useTemplateLoader`; `react-pdf` preview loaded lazily so the route bundle and Jest stay unaffected.
- [x] Texts in 6 locales (`importer.json`).
- [x] Browser test (desktop + mobile): range, chart option sent to the server, readable error, notes, editor opens at the noted page with only the chosen pages.

## Later (agreed to merge later)
- Server parameter `pages` so only the chosen pages are uploaded/processed (large PDFs).
- Unlocking password-protected PDFs (needs server support).
- "Try a sample" button (no sample PDF is shipped in the designer yet).
- Showing import notes inside the editor (they are stored in the template data as `pdfImport.diagnostics`, but the editor has no panel for them yet).
