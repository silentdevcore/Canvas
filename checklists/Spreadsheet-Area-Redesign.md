# Spreadsheet area redesign (PVADS)

Design: artifact boards "Tabellen: heute", "Vorschlag: Tabellen-Editor", "Vorschlag: Tabellen – Daten, Regeln, Kontextmenü", "Vorschlag: Bereich Tabellen – Import und Aus Daten erstellen", "Tabellen: Telefon und Zustände", "Tabellen: Vorschlag im Überblick".

## Decisions (approved: all recommendations)
- Tools are grouped in tabs instead of a compact bar with "More".
- "Create from data" replaces the locked "Convert to spreadsheet".
- The extra export formats and "Use in a PDF document" ship now.
- Saving workbooks on the server comes later (it needs a new API). Until then the editor shows an honest storage status, and workbooks are saved as project files.

## Checklist
- [x] Editor head:
  - Workbook name, renamed in place (`renameWorkbook`).
  - Status "Only in this browser · saved".
  - Undo and redo (disabled when nothing to undo or redo).
  - File menu: new workbook, open or save a project file, import, old local drafts.
  - Check, with the result in the status bar and the notes in a popover.
  - Export menu.
- [x] Export menu (`ExportMenu`):
  - XLSX, plus XLS and TSV through the server's `export`.
  - CSV and JSON written in the browser.
  - PDF, HTML and PNG through `render` (the PDF response is checked).
  - "Use in a PDF document" uses `to-design` and `openImportedDesign`.
  - Formats without the account right show a lock.
- [x] Ribbon tabs, each with labelled groups:
  - Start: font, alignment, merge, number format.
  - Insert: rows, columns, image, comment and link.
  - Data: sort A→Z / Z→A (server `sort`), filter range, find and replace (server `find-replace`), rules.
  - Sheet: freeze, page setup, protection.
- [x] Server results are taken over with `applyServerWorkbook`: one undo step, the same sheet stays active.
- [x] Context menu on cells and column headers (`SpreadsheetGrid` `onContextMenu`): copy, clear, insert or delete rows and columns, comment, freeze.
- [x] Rules panel (`RulesPanel`) beside the grid: existing rules in plain words, new formatting rules, input limits.
- [x] Sheet tabs with a menu. Rename and delete use dialogs (`SheetDialog`) instead of `prompt` and `confirm`; deleting shows how many cells are filled.
- [x] Replace guard (`useReplaceGuard`): a new workbook, an import or "create from data" first offers to save the browser-only workbook as a project file.
- [x] Sidebar like the PDF area:
  - "New spreadsheet" menu (empty, from data, from a file, Workbook JSON) and groups.
  - Recently opened: the workbook in this browser.
  - Shortcuts N and ⌘\.
  - The editor starts with the rail collapsed.
- [x] Import page: drop zone, format list (XLS marked "soon"), what is kept, replace guard. The format and account checks are unchanged.
- [x] New page `/spreadsheet/convert` "Create from data": paste or load JSON rows, preview, server `from-data`.
- [x] Texts in 6 locales: `spreadsheet.json` (`workspace`, `importPage`, `fromData`), `common.json` (`newSheet`, `recentSheet`, renamed `spreadsheetSidebar`). The English operator and validation type names were raw identifiers before ("greaterThan") and are fixed.
- [x] Phones: the ribbon scrolls sideways (icons only), the rules panel slides in from the side, and the head stays compact.
- [x] Tests:
  - Unit: `spreadsheetWorkspace.test.ts`.
  - Route smoke test updated.
  - New browser test, desktop and mobile: create from data, rename, sort, rules, sheet rename dialog, all export formats, PDF download, replace guard.
  - Import test selector updated; the account flow test opens the File menu for old drafts.

## Later (agreed to merge later)
- Saving workbooks on the server, like PDF templates (new API); then "Continue" on the start page and the search include spreadsheets.
- Phone bottom tool bar as in the design (today the ribbon scrolls).
- "Fill a template with data" (server `fill`) on the from-data page.
- A real auto-filter UI (today only the filter range is set and exported).
- Multi-key sort and an explicit "my data has a header row" choice (today: a selected range, or all rows below row 1).
- XLS import (server import is still deferred).
- Paste from the context menu (browser clipboard permissions).
