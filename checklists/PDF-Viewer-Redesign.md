# PDF viewer redesign (`/pdf/viewer`)

Design: artifact boards "PDF-Viewer: heute", "Vorschlag: PDF-Viewer – Dokument und Prüfung / Anmerkungen / Prüfung und Unterschrift", "PDF-Viewer: Zustände", "PDF-Viewer: Vorschlag im Überblick".

## Decisions
- The document check runs automatically once the PDF has loaded, when the account may inspect trust. A checkbox in the check panel turns it off (stored in the browser).
- The viewer's own language picker is removed; the viewer follows the application language.
- The sidebar gets an "Outline" tab with the PDF bookmarks.
- Signing is a guided dialog in three steps; a visible signature is placed by dragging a box on the page (sent as X/Y/Width/Height in PDF points, which the API already accepts).

## Checklist
- [x] One header row: file name, pages and size, "Open" menu (file, URL), page navigation, zoom, fit selection, search field, download, print.
- [x] Tool rail on the right (search, annotations, forms, document check, sign, info); panels open beside the document instead of above it.
- [x] Sidebar: page thumbnails (rendered when visible) and outline tab.
- [x] Document check: verdict and 7 checks (structure, signatures, encryption, PDF/A, PDF/UA, active content, e-invoices); signature cards and e-invoices visible; grids, hash and diagnostics under "Technical details"; status dot on the rail.
- [x] Errors: readable text; the technical message stays inside a disclosure.
- [x] Annotations: floating grouped toolbar over the page with a hint per tool, list grouped by page, selected-annotation controls, redaction box (mark → preflight → apply), Import and Save menus.
- [x] Search: field in the header, panel with options, previous/next and a hit list with page and snippet.
- [x] Print as a modal dialog at the button; signing as a modal dialog.
- [x] Fit page re-fits when the stage changes size; the shell has a fixed height so "fit page" fits the page.
- [x] Empty state with drop zone, file button and URL field.
- [x] Info panel: file, pages, size, source, page size, shortcuts, viewer events.
- [x] Phone: compact header, tool rail as bottom bar, panels as bottom sheet that folds while an annotation tool is active, sidebar as overlay.
- [x] Texts in 6 locales (`pdfViewer.ui.*`).
- [x] Tests: Jest smoke tests updated, mocked browser test (desktop + mobile), `pdf-viewer-trust-authenticated` synthetic workflow updated and passing.

## Open
- The live variant of `pdf-viewer-trust-authenticated` (`PVAD_RUN_LIVE_AUTH_TRUST=1`) was updated but not run (needs the running services).
- Fit page does not reserve room for the floating annotation toolbar; with annotations open the page can scroll slightly.
