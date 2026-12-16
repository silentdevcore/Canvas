# Sign-in and status pages redesign

Design: artifact R8R7DkW768yLm4QoQk7V1W, boards "Heute", "Designer laden", "Designer Abo", "Designer 404", "Website 404", "Statisch", "Projekt öffnen", "Zustände", "Telefon", "Überblick".
Branch: `feature/remaining-pages-redesign`.

## Decisions (S1–S7, approved 2026-12-16)
- S1: one status layout for all apps (`websites/shared/statusPages.ts` + `status-pages.css`, Designer `StatusPage.tsx`); Designer amber, websites navy, real PVADE logo instead of the text box.
- S2: Designer errors keep the app frame: signed in → normal AppHeader; sign-in and access errors → slim header with logo, Help and PVADE Account.
- S3: loading shows the header frame instead of a floating card; "Try again" only after 10 s.
- S4: heading 32 px; one plain sentence; the server message only when it says more than the title; raw code under "Technical details for support" with Copy; no focus frame on the heading.
- S5: website status pages inside the site header/footer, legal links everywhere, 404 with popular destinations.
- S6: static 404/500/maintenance fallbacks restyled with the inline logo (fixes the clipped "PVADI"); still no script, no external URL.
- S7: open project: one primary action per state, the file as a card with its type, the target organization visible.

## Checklist
- [x] Shared renderer: tone per status key (wait/fix/stop), category eyebrow ("Page · 404"), icon, folded diagnostics with Copy, optional header/footer/logo/links/legal links, all links origin-limited.
- [x] Company, Documentation, Demo 404 inside the site chrome with popular links; Account 404 with logo and legal links; Admin 404 button ≥ 44 px.
- [x] Static fallbacks (`vitePvadVersion.js`): logo, category, icon, no `xmlns`, no script.
- [x] Designer `StatusPage`: app header or slim header, work-state note, secondary "Check again", popular links filtered by permission, account links tolerate a broken runtime configuration.
- [x] Designer loading (`DesignerAuthLoading`) with slow hint and retry after 10 s; permission page code under "Technical details".
- [x] `/open-project` card layout; security checks unchanged.
- [x] Texts in 6 locales (`status.json`, `nativeProject.json`).
- [x] AppHeader accessibility found by the scan: contrast of area codes and search text, accessible names contain the visible text (logo, search, user menu).
- [x] Language constants moved to `src/i18n/languages.ts` (no i18next start-up when components are tested).
- [x] Tests: shared node tests, Jest, website tests, type-check, website builds.
- [x] Browser test `playwright.status-pages.config.ts` (desktop + phone, axe WCAG 2.1 AA, keyboard, 320 px reflow, no-JS fallbacks); API calls are mocked so a locally running API does not change the result.
- [x] Release fragment `status-and-sign-in-pages-redesign`.

## Later
- [x] Docs pdf-trust download pages (checklists/PDF-Trust-Downloads-Redesign.md) and the old `websites/shared/templates` (removed 2026-12-16).
- [x] "Security and hosting" page replacing the raw `SECURITY_AND_HOSTING.md` link (checklists/Security-Page.md).
- Admin 404 could adopt the shared icon/eyebrow layout.
