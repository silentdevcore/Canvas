# Convert to PDF redesign (`/pdf/convert`)

## Current image-conversion status (2026-12-13)

- [x] Label the Images tab as Beta and retain a localized OCR/layout review notice throughout the image workflow, in all six interface locales.
- [x] Check the badge and notice in desktop/mobile browser scenarios with explicitly mocked API responses; this does not establish OCR accuracy.
- [x] Record the [image-to-PDF quality analysis and proposed benchmark](Image-To-PDF-Quality-Analysis.md).
- [ ] Measure the proposed alternatives before choosing a new default engine or removing the Beta designation.

The remaining sections record the earlier design and its implementation history.

Design: artifact boards "In PDF umwandeln: heute", "Vorschlag: In PDF umwandeln – Start / Ziel und Optionen / Liste und Ergebnis", "In PDF umwandeln: Fehler und Telefon", "In PDF umwandeln: Vorschlag im Überblick".

## Decisions (approved with the proposals)
- Direct "Download PDF" is the default goal: import endpoint → `templates/render-design`, without opening the editor. "Edit in the editor" stays available for a single file.
- Several files at once; "Download all PDFs" downloads them one by one.
- PDFs are not converted here; they point to "PDF import" and the PDF viewer. Spreadsheets point to the spreadsheet import.
- Diagnostic options for image analysis (diagnostics, debug overlay, fallback layer) only for administrators, under "Advanced".

## Checklist
- [x] Drop zone for several files; type detected from the extension; list with kind, size, remove.
- [x] Goal: Download PDF / Edit in the editor (single file only).
- [x] Images: embed / recognize text (OCR, searchable) / rebuild as editable (editor only, one PNG/JPEG); OCR languages as chips with search; page size chips; advanced: preprocessing and uncertainty threshold as a slider.
- [x] Markdown base address under "Advanced".
- [x] Queue: status per file, "Stop after this file", notes from the importer, readable errors with technical details, per-file "View" (viewer handoff) and "PDF" download, "Download all PDFs".
- [x] Single file: result card with first-page preview, pages, size, Download / Open in the viewer / Open in the editor.
- [x] Errors: unsupported, cannot be read, not in this account, PDF creation unavailable (with "Open in the editor"), offline, failed. OCR responses are checked for real PDF bytes.
- [x] Menu icon changed from the eye to arrows (no longer the same as the viewer).
- [x] `ExportService.imageOcrPdfBlob` (blob-returning OCR); `downloadImageOcrPdf` uses it.
- [x] Texts in 6 locales (`convert.json`, OCR language names kept).
- [x] Browser test (desktop + mobile): five files, skipped PDF/XLSX with links, editor goal disabled for several files, two direct PDFs (one with a note), unreadable image, download, single-file result with preview, viewer handoff.

## Later (agreed to merge later)
- ZIP download for "Download all PDFs".
- Real cancellation of a running server request (today the queue stops after the current file).
- Page size for documents (the document importers keep the source size).
- Server-side batch conversion endpoint (files are processed one by one from the browser).

## Images separated from documents (2026-12-02)
Design: artifact boards "Bilder zu PDF: was technisch geht", "Vorschlag: Bilder zu PDF – Start / Sammeln und Einstellungen / Erstellen und Ergebnis", "Bilder zu PDF: Dokumente, gemischt, Telefon", "Bilder zu PDF: Vorschlag im Überblick".

Decisions (approved with the proposals): one menu entry with two areas; without text recognition the PDF is built in the browser; "Rebuild as editable" stays as a link in the Images area and opens the editor directly.

- [x] Areas "Documents" and "Images" (tabs); dropped files are split by type, with a notice and a button to the other area.
- [x] Documents area: image options removed (no OCR/embed/rebuild choices, no admin diagnostics there).
- [x] Images: collect (drop, choose, camera on touch devices), thumbnails with EXIF orientation, drag to reorder plus keyboard buttons (earlier/later), rotate (not TIFF), remove, sort by name, reverse.
- [x] One PDF (default) or one PDF per image; file name for the single PDF.
- [x] Text recognition switch (only with the `image.ocr` right) with languages; one `convert-image-to-pdf` request per image; rotated images are redrawn before upload; merged with pdf-lib in the browser.
- [x] Without text recognition: built in the browser with pdf-lib (PNG kept on high quality, otherwise JPEG at the chosen quality), page size, automatic/portrait/landscape orientation, margin; TIFF goes through `import-image` + render.
- [x] Limits shown and enforced before start (25 MB, 40 megapixels, no OCR for GIF).
- [x] Result: preview, pages, searchable yes/no with languages, size, download, open in viewer; per-image results for "one PDF per image"; "Change settings".
- [x] Texts in 6 locales (`convert.json`: `tabs.*`, `images.*`).
- [x] Browser tests (desktop + mobile): split notice, OCR order and languages, merged 3-page PDF, browser-built PDFs per image with a real `%PDF-` download.

### Later (agreed)
- Multi-page TIFF (the converter reads one image).
- Margin and quality also with text recognition (server parameters).
- Server endpoint for several images in one request.
- Word count / "little text recognized" hint (the PDF response has no word count; only the debug JSON has it).
- Administrator diagnostics for "Rebuild as editable" (removed from this page).
