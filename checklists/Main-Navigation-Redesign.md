# Main navigation redesign (AppHeader)

Design: artifact boards "Hauptnavigation: heute", "Vorschlag: Hauptnavigation – Desktop", "Hauptnavigation: Suchen oder Befehl, Zustände", "Vorschlag: Hauptnavigation – Telefon", "Hauptnavigation: Vorschlag im Überblick".

## Decisions (approved: all recommendations)
- Areas are named "Start", "PDF" and "Spreadsheets", with the product codes PVADP and PVADS shown small next to them.
- Documentation moves from the top tabs into the help menu "?".
- "Search or run a command" (⌘K / Ctrl K) is built now.
- On phones, the areas sit in a bar at the bottom; the hamburger menu is removed.

## Checklist
- [x] Areas are real links with `aria-current`. Areas without access (`pdfAccess`, `spreadsheetAccess`) are hidden.
- [x] Search or command (`CommandPalette`, loaded lazily):
  - Opens with ⌘K / Ctrl K from every page (not inside the code editor) or with the header button.
  - Groups: actions, own documents, tools, catalog templates, documentation sections.
  - Arrow keys and Enter; locked entries show a lock; the matching text is highlighted.
  - `/docs#section` scrolls to the section (DocsPage reads the hash). Catalog hits open the catalog with `q`.
- [x] Help menu: documentation, keyboard shortcuts (the dialog now also lists ⌘K), what's new, about PVADE.
- [x] Account menu (`DesignerUserMenu` / `UserMenuPanel`):
  - Translated in 6 languages.
  - Workspace as a choice (sub-view when there are several).
  - Account links to the account portal, marked as external.
  - Settings: language (sub-view; the language select is gone from the header) and experimental features (only with `designer.features.experimental` or `designer.features.manage`).
  - Sign out and version.
- [x] Bell unchanged.
- [x] Editor workspace and PDF viewer (`compact`): the search shrinks to an icon; no phone area bar (it would cover the viewer's own bottom toolbar).
- [x] Browser tests switch the language through the account menu (`chooseLanguage` helper, `[data-menu="language"]`). Phone tests no longer close the sidebar first.
- [x] Phones:
  - Bottom area bar.
  - Header with search, bell and avatar.
  - The avatar opens a sheet with account, settings and help.
  - The PDF/spreadsheet sidebar always starts closed on phones and no longer stores that state over the desktop preference. Its drawer sits above the area bar.
- [x] Tests:
  - Route smoke test and localization test updated.
  - New browser test, desktop and mobile: areas, palette by shortcut and by button, docs jump, help menu, shortcuts dialog, language switch in the account menu, phone sheet and area bar.
  - Viewer trust spec: the phone sidebar starts closed. Not run here, because it needs the real API.

## Later (agreed to merge later)
- The palette searches spreadsheets once saved spreadsheets can be listed; recent commands first.
- Workspace switch keeps the current page and asks about unsaved changes.
- The palette offers "Open file …", which reuses the start-page file routing.
- Release notes count ("3 new") on the help button.
- Remove the now unused `LanguageSwitcher` component and the old `.pdf-nav-links` / `.pdf-mobile-*` / `.designer-user-section` CSS.
