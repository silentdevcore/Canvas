# PDF sidebar redesign (PVADP hub sidebar)

Design: artifact boards "PDF-Seitenleiste: heute", "Vorschlag: PDF-Seitenleiste – ausgeklappt / eingeklappt / Telefon", "PDF-Seitenleiste: Vorschlag".

## Decisions (approved with the proposals)
- A "New PDF" button opens a menu: Blank document, From a template, With code, From a file (convert, or import when convert is not allowed). Shortcut `N`.
- Items are grouped: Create (Editor, With code, Templates), Files (Import PDF, Convert to PDF), Check (PDF Viewer, E-invoice), Switch to PVAD (Migrations). Shorter labels; the group title gives the context.
- Locked items stay visible with a lock. A click explains why and offers the next step: role → ask an administrator; account → "View account rights" (account portal subscription page); approval → "Migrations".
- "Recently opened": the three latest saved templates, plus "All my templates →".
- Footer: Help and documentation, Keyboard shortcuts (`?`), collapse/expand (`⌘\` / `Ctrl+\`).
- Collapsed: an icon rail with group separators, a lock dot on locked items and tooltips.
- Phones: the menu is a full-height drawer with the area name and a close button. When closed, a slim bar below the header names the current page and opens the menu; the page content starts below it. Choosing a page or pressing Escape closes the drawer.

## Checklist
- [x] `HubSidebar`: groups, primary menu (`role="menu"`), locked items as `aria-disabled` buttons with an explanation, recent section, footer, toggle moved to the footer, tooltips, Escape and outside-click handling, closes on navigation on phones.
- [x] `PdfLayout`: groups, primary options, denial explanations with actions, recent templates (only with `pdfTemplatesRead`), shortcuts `N`, `?`, `⌘\` / `Ctrl+\` (not in inputs or the code editor).
- [x] `ShortcutsDialog` (focus trap, Escape, focus restored).
- [x] `hub-layout.css`: sticky full-height sidebar below the header, rail, phone drawer and page bar, explanation inline when expanded (not cut off by the scrolling list).
- [x] Header height variable: 72 px; 56 px in the editor workspace on desktop only.
- [x] Texts in 6 locales (`common.json`: `sidebar.*`, renamed `pdfSidebar` labels).
- [x] Unit tests: route smoke tests updated to the new labels and button-based locked items; recent-templates request mocked so it does not consume ordered fetch mocks.
- [x] Browser test (desktop + mobile): groups, New menu, recent document, locked explanation, collapse via `Ctrl+\`, shortcuts dialog, `N`, phone bar below the header, drawer closes on navigation and Escape.
- [x] Viewer trust test (`pdf-viewer-trust-authenticated.spec.ts`): phone toggle assertion changed to "bar below the header". Not run here: it registers real users against the running API.

## Later (agreed to merge later)
- PVADS (`SpreadsheetLayout`): adopt groups, the "New" menu and recent documents. It already gets the shared improvements (footer, rail, locked explanations, phone bar).
- Recent list: real "recently opened" history (today: latest saved templates), including imported and converted files.
- Pinning favourite tools in the sidebar.
- Remember the open/closed state of groups.
- `/` search shortcut is listed in the dialog but only works on pages that have a search field.
