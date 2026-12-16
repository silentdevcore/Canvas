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

## Review handoff (checklists/AI-Handoff-Remaining-Pages-Review.md), worked 2026-12-16
- [x] P1 docs CI: inventory evaluates the PDF Trust catalog; inventory and allocation regenerated; 30 task source scopes refreshed with evidence recorded after the checks ran. `pvad-docs.mjs check` 189/189.
- [x] P2 "Choose another project": the inbox replaces a waiting PVADP/PVADS file only with a valid new file; cancel or wrong type keeps it.
- [x] P3 public claims: "No marketing tracking" with technical telemetry named; 24 hours only for queued files, seven days for kept results; PVADE Cloud marked "Planned" on the security page and the start page (owner decision 2026-12-16).
- [x] `/security/` and other clean aliases with a trailing slash render the page and show the address without the slash; unknown paths stay 404.
- [x] Status page shows short instructions from the server (three words or more, not generic, not a repeat of the title); Account actions fall back to "Try again" when the Account address is not configured.
- [x] Project card shows PVADP/PVADS, no badge for invalid files, neutral lead text in 6 languages; sign-in opens the Designer start page (no PDF-only right needed).
- [x] Status e2e: duplicate "legacy" storage case removed; run on freshly built servers (12/12).
- [x] Follow-up handoff (checklists/AI-Handoff-Remaining-Pages-Followup.md, base aa6ef824): an empty or oversized replacement (known size 0 or > 25 MiB) is refused with the existing "tooLarge" message before it can displace the waiting project; the waiting file, its expiry and name stay, and it still opens. Exactly 25 MiB is accepted and clears the error. PWA launch handles (no size) are still checked in read(). Jest: native project + status message suites 38/38 (3 fail without the fix); type-check clean.
- [x] Archive evidence (2026-12-16, uncommitted tree on aa6ef824): backend tests with the real fixtures `docs/fixtures/native-projects/minimal.pvadp|pvads` pass: PVAD.Api.Tests DesignerProjectsControllerTests 22/22, PVAD.Core.Tests PvadProjectArchiveTests 78/78. This proves the reader/controller, not the browser round trip.
- Open: legal review of the security page; real connected round trip of both archives in the Designer (open via /open-project, export as project, reopen; wrong type, cancel, expiry, account/organization switch). Not run: it needs a signed-in account on a connected API, and no account was created for it.
