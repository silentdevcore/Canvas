# Start page redesign (`/`, IndexPage)

Design: artifact boards "Startseite: heute", "Vorschlag: Startseite", "Startseite: Datei ablegen, erster Besuch, Telefon", "Vorschlag: Startseite – PVADE entdecken", "Startseite: Vorschlag im Überblick".

## Decisions (approved with the proposal)
- The page is a work page first. The product part stays and is expanded below it ("Discover PVADE"), with corrected statements.
- Dropped files first ask "What would you like to do?" and show the possible ways, including locked ones with their reason.
- "Continue" shows saved PDF templates only. Spreadsheets follow once saved spreadsheets can be listed.
- The "Sign DOCX" card is removed. Signing stays in the export dialog.

## Checklist
- [x] Greeting by time of day and first name. Search over saved documents, tools and catalog templates (`/` focuses it). Catalog results open `/pdf/template?view=catalog&q=…`; the templates page now reads `q`.
- [x] Drop zone and "Choose files" for all formats → `FileRouteDialog`, grouped by kind (`features/home/fileRoutes.ts`):
  - PDF → viewer (via the viewer handoff) or PDF import.
  - Documents and images → convert page (images land in the Images tab).
  - Spreadsheets → spreadsheet import.
  - Reports and code → migration overview.
  - JSON → spreadsheet import or migration.
  - Unknown → migration.
  - Locked ways show the role or account reason, plus "View account rights".
- [x] In-memory file handoff (`features/home/incomingFiles.ts`), taken once by: convert page, PDF import, spreadsheet import, migration drop zone.
- [x] Quick starts: Blank PDF, From a template, PDF with code, New spreadsheet. Disabled without the permission.
- [x] Continue: the 5 most recently changed saved templates, with first-page previews (`SavedTemplatePreview`), draft tag and relative time. Without saved templates: "First steps".
- [x] Tools: PDF and spreadsheets side by side, grouped and named like the sidebar. Locked tools show a lock; a click explains why, with "View account rights". "Convert to spreadsheet" is marked "soon".
- [x] Templates by type: 7 template groups, "All 169 templates".
- [x] Account line: what the account does not include, account rights, help, keyboard shortcuts.
- [x] Product part:
  - Intro with figures counted from the code (templates, 13 export and 16 import formats, 6 interface languages).
  - Formats in and out, noting that the account decides which ones are available.
  - Six functions with illustrations; the eight report designers are named as they appear in the code.
  - "New in PVADE".
  - Security band with real text.
- [x] Removed: duplicate hero cards and tool grid, "Sign DOCX", the 19-tile category grid, false claims ("no account required", "7 import formats", the internal design note).
- [x] `home.json` rewritten in 6 locales (German uses "Sie" like the rest of the app).
- [x] Tests:
  - Unit (`homeFileRoutes.test.ts`).
  - Route smoke and localization tests updated.
  - Browser test, desktop and mobile: greeting, Continue, locked tool, account line, search, the dialog with two files, convert handoff, viewer handoff.

## Later (agreed to merge later)
- Saved spreadsheets in "Continue" and in search (needs a list endpoint).
- Opening a PVADE design JSON directly in the editor from the drop zone.
- Search inside the content of saved documents; keyboard navigation in the result list.
- "New in PVADE" from a release feed instead of fixed texts.
- Linking the showcase "Learn more" entries to specific documentation sections.
- `N` shortcut on the start page (the shortcuts dialog lists it, but it only works in the PDF area).
