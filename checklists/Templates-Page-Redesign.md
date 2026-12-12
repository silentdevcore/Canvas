# Templates page redesign (`/pdf/template`)

Design: artifact "Vorlagen: Vorschlag" (boards TemplatesToday, TemplatesHub, TemplatesDetail, TemplatesStates, TemplatesPlan).

## Decisions
- Previews are rendered in the browser from the template content, only for cards that are visible (IntersectionObserver).
- 13 catalog groups replace the 19 chips. Arabic templates move to their real document category; right-to-left becomes a property.
- Favorites are stored in the browser (`localStorage`); a server preference can follow later.
- "Use" opens the template immediately, as before.
- Duplicating a saved template is done in the client (read the document, create a copy); no new endpoint.
- The catalog has no data bindings, so the detail shows form fields instead of data fields and has no sample-data toggle.

## Checklist
- [x] Data: Arabic templates get their real category plus `direction: 'rtl'`; the `arabic` category is removed.
- [x] Catalog model (`features/templates/catalog.ts`): 13 groups, derived facts (pages, elements, form fields, languages, direction, format), filtering and sorting.
- [x] Favorites hook (browser storage).
- [x] `TemplateMiniPreview` renders any page size and width, lazily.
- [x] Page header: title, global search (`/` shortcut), Import, Blank document.
- [x] Views: Overview, My templates, Catalog, Favorites (URL `?view=`), category in URL (`?category=`).
- [x] Overview: recently edited saved templates with preview, status and actions; catalog below.
- [x] Filter column: groups with counts, format, properties (form fields, multilingual, right-to-left, multi-page); mobile filter sheet and horizontal group bar.
- [x] Catalog cards: real preview, format/pages/fields/language/RTL badges, favorite star, Preview and Use on hover/focus.
- [x] Detail dialog: page list, large preview, facts, form fields, Use, Favorite, Open as code, similar templates.
- [x] My templates list: preview, name, status, version, updated; actions Open, Duplicate, Rename, Publish, Archive/Restore; archived filter.
- [x] Empty states: no saved templates, no results with suggestions.
- [x] All text translated in 6 locales; dates via `Intl`.
- [x] Unit tests (catalog model, favorites, page behaviour).
- [x] Typecheck, Jest (125 suites / 1255 tests), locale parity, Playwright mocked suite desktop + mobile (73 passed).

## Open
- `tools/dependencies/designer-tooling-smoke.mjs` and the legacy `e2e/account-designer-flow.spec.ts` were updated to the new page but not run (need a production build / native license).
- Template names and descriptions are still English in every language (the `templates` namespace is empty); unchanged by this work.
- Catalog templates have no data bindings; the detail lists form fields instead.
