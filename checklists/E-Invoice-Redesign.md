# E-invoice redesign (PVADP › E-invoice)

Status: implemented 2026-12-06, uncommitted. Design boards: EinvToday, EinvHub, EinvCreate, EinvCheck, EinvMobile, EinvPlan (Design artifact, version 59).

## Decisions (user, 2026-12-06: "Ok, mach dein Vorschlag")

- [x] Check and Attach become tasks of their own next to Create.
- [x] Create uses sections with progress on one page (no strict step-by-step wizard).
- [x] Findings are shown only once a field was edited and left, or after "Validate". Blocking still uses every finding.
- [x] Preview on demand: the first page of the hybrid PDF, created from the current values.

## Implemented

- [x] `/pdf/e-invoice` overview (`EInvoiceHubPage`) with three task cards, each locked by the permission its endpoint needs (create: generate/create, check: read, attach: attach). Includes a "continue the open invoice" card, recent checks from `GET validations?limit=8` (503 → "not available on this server"), and export via `validations/export`.
- [x] Locked state (`EInvoiceLocked`) through the new `renderLocked` prop of `RequireDesignerPermission`. It covers account vs role, the account-rights link (account only), a PDF-viewer alternative, and the permission name folded into `<details>`.
- [x] `/pdf/e-invoice/create` (`EInvoicePage`):
  - Layout: back link, a sections column with progress ("n of 5 complete", per-section "n open", Layout optional), the form in the middle, and a sticky summary on the right (totals, state, "n required entries missing · Show", actions, preview).
  - Standard cards (ZUGFeRD, Factur-X, XRechnung) with where each is used and the version.
  - Required markers (`aria-required`). The message sits at the field (`aria-describedby`), and party roles are translated in messages (previously "Der Name des seller").
  - "Validate" is enabled while findings block. It reveals every finding and focuses the first one, and only then calls the backend.
  - Width: ≤1440 px the sections become a strip above the form; ≤900 px it is a single column with a fixed bottom bar (amount payable, open count) above the phone tab bar. Lines become cards on phones, and the lines table fits its panel on desktop.
- [x] `/pdf/e-invoice/check` (`EInvoiceCheckPage`):
  - A PDF is sent to `inspect`, and the result shows separate levels: found/recognised (with checksum), findings, PDF/XML comparison, conformance. A PDF without an invoice gets its own message. Actions: download XML (`extract`), open in viewer.
  - An XML has its standard recognised from the file, then `validate` runs on request (needs the validate right).
- [x] `/pdf/e-invoice/attach` (`EInvoiceAttachPage`):
  - Takes a PDF and an XML (standard recognised from the XML) and runs `attach/preflight`.
  - "What will change" covers: original pages kept vs conversion to PDF/A-3, signatures becoming invalid, a replaced attachment, the comparison result, size and file name.
  - One consent checkbox per approval the preflight requires (`requiredApprovals`). Attach stays disabled until all are ticked, and any input change discards the preflight.
  - Result: download and open in viewer.
- [x] `createSections.ts`: section mapping, visibility, `fieldFromInputId` (inverse of `fieldInputId`), `sniffInvoiceStandard`.
- [x] `einvoiceShared.tsx`: view header, file slot (click or drop), standard/profile choice.
- [x] `exportValidationEvidence()` added to the API client.
- [x] Locales: `eInvoice.json` sections `hub`, `locked`, `standards`, `create`, `files`, `check` and new `attach.*` keys, in all 6 languages.

## Tests

- [x] `eInvoiceWorkspace.test.tsx` adjusted to the new behaviour: radio cards, Validate reveals findings, title "Create an invoice". New cases: touched-on-blur and section progress (47 tests).
- [x] New `eInvoiceArea.test.tsx` (17 tests): rules, overview, locked, check, attach.
- [x] `appRouteSmoke`: the editor route is now `/pdf/e-invoice/create`.
- [x] Mocked Playwright: "E-invoice: overview, create with sections, check and attach" and "E-invoice: a private account …", on desktop and phone.
- [x] `e2e/e-invoice-authenticated.spec.ts` (live server, not run here): start URL changed to `/pdf/e-invoice/create`.

## Later

- [ ] "Take over as new invoice" from Check (`semanticData` lacks addresses, unit price and tax, so it needs a server-side mapping).
- [ ] Revalidate from the history (`validations/{id}/revalidate` needs the same XML uploaded again; needs a file prompt in the row).
- [ ] Open a history entry (the server does not keep the document, only its checksum).
- [ ] "New invoice" while a regular PDF design is open: the editor attaches the invoice to the open document (existing behaviour). Decide whether it should always start a fresh document.
- [ ] Inline messages for line cells (currently they show `aria-invalid` and the message in the findings list).
- [ ] Active-section highlight while scrolling (IntersectionObserver).
- [ ] Phone: optional one-section-per-screen mode with Back/Next, as on the EinvMobile board.
