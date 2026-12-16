# PR-Entwurf: Create-PDF-Integration auf develop

Stand: 2026-12-16. Lokal vorbereitet; Hauptintegration `773fc354` auf `integration/create-pdf-workspace` committed. PR nicht geöffnet, nichts gepusht oder gemergt.
Quelle: Integrations-Worktree `.worktrees/create-pdf-integration` (Basis develop `48ebc511`, VERSION 2.0.0,
Hauptintegration `773fc354`). Zahlen und Grenzen: `checklists/Create-PDF-Branch-Review-Fixes.md`,
Abschnitt „UI-Nacharbeiten und aktuelle Integrationsabnahme (2026-12-16)“.

## Titel

Integrate Create PDF workspace, Try PVADE demos and review fixes into develop

## Beschreibung

### Summary

Brings the eleven feature commits after #218 (`784ca963..874c8f19`) onto develop as one integration,
plus the fixes from the Create PDF branch reviews (R1–R7, N1–N5, F1–F4) and an acceptance pass.

- **Try PVADE demo:** interactive examples, PDF task demos, wave 3 demos (report/code/spreadsheet migration,
  mail merge), dark-mode fields; regenerated with the 2.0.0 engine.
- **Create PDF / code workspace:** leaving with unsaved changes (also code that is hidden or kept from a
  left workspace) asks before sign-out, organization switch or navigation.
- **iText 7 migration:** a `using` document is saved in a `finally` block on every exit; an explicit
  `Close()` in the middle of a block finishes the file there and is saved exactly once; generated names
  avoid every identifier of the declaration space.
- **Engine/importer fixes carried over:** redaction with embedded fonts, signature appearance text, DOCX
  wrapped paragraph height, Arabic text extraction order, long spreadsheet render, number formats, cached
  XLSX formula values, data-binding shared elements and calendar dates, concurrent migration approvals.
- **Workspace UI:** layer context actions, page-template insertion boundaries and compact per-column table controls; workflow documentation in six languages.
- **Tooling:** demo sample manifests now record `engine.uncommittedChanges`.

Release fragments: new ones under `product-metadata/release-fragments/` (no VERSION change, no edit to
published release entries).

### Test plan (integration worktree, SDK 10.0.405 / runtime 10.0.16, no override)

- [x] iText 62/62, Core 176/176, Export 242/242, Generator 154/154, ImageOcr 114/114 (four tests return early
      without native OCR, see limitations)
- [ ] Api.Tests 1488 passed / **3 failed** (`ConvertImageToPdf_*`, OCR platform) / 107 skipped
- [x] MigrationApproval with `PVAD_RUN_POSTGRES_TESTS=1` 16/16
- [x] Designer type check, Jest 142 suites / 1582 tests, time zones 4 × 17/17
- [x] Playwright sites 113 passed / 5 skipped
- [x] Playwright account-policy on the combined final UI state: 108 passed / 50 deliberately skipped / 0 failed
- [x] Connected browser/backend rehearsal: private and organization accounts passed with real Kestrel/PostgreSQL,
      no HTTP response mocks; code persistence and C# worker execution retained. Cleanup passed.
- [x] Demo samples: `generate.mjs --check` 31 files, `samples.test.mjs` 12/12, Demo site 43/43, build ok
- [x] SDK example `docs/examples/first-pdf` builds and writes a one-page PDF; `samples/PVAD.Demo` fails (license, see below)
- [x] Docs: site 80/80, tooling 53/53, `pvad-docs check` 176/176, audit vs develop 367 changes / 1 unmapped (`main.tsx`)
- [x] `git diff --check` clean; `pvad-version check` 2.0.0; versioning tests 23 + 9 + 8
- [x] After source commit `773fc354`: regenerated demo samples, fresh render 31 files matched, sample tests 12/12;
      manifest records source commit `773fc354` with `uncommittedChanges: false`. `validate-change --base-ref develop` passed (23 fragments).

Note: the three UI follow-ups (layer-tree context menu, page insert marker, compact column control) were added in
the same worktree in parallel (`checklists/Create-PDF-UI-Abnahme.md`); their acceptance is recorded there and
the combined account-policy and connected runs above now passed. The new UI interactions themselves have targeted
synthetic HTTP browser coverage; connected coverage exercises the existing real backend workflows.

### Known limitations and follow-ups

- **OCR on macOS arm64 not proven:** the three `ImageConversionControllerTests.ConvertImageToPdf_*` tests fail
  locally because the OCR libraries are macOS x64 only (`libleptonica-1.82.0.dylib`, `libtesseract50`) and the
  test host is arm64 (an x64 .NET 10.0.16 runtime is not installed); identical on unchanged develop. A real image-to-PDF OCR run is still needed on a
  supported platform (macOS x64 with .NET 10.0.16, or the Linux WebApi container). The improved diagnostic is
  not OCR evidence.
- **Provenance:** demo samples were regenerated from clean source commit `773fc354`; the manifest records
  `uncommittedChanges: false`. A separate generated-artifact commit follows that source commit; the manifest
  intentionally identifies the source used for rendering rather than referring to its own containing commit.
- **Commit validation:** `node tools/versioning/pvad-version.mjs validate-change --base-ref develop` passed
  after the source commit (23 fragments); repeat after the generated-artifact commit.
- **SDK examples:** no REST client SDK examples exist yet (`checklists/SDK-Beispiele-und-Demo.md`, not started);
  `samples/PVAD.Demo` predates native licensing and stops with `PvadLicenseException` (unchanged since `fdc9ac41`).
- **Data binding:** checking all sample datasets instead of only the active one is a missing Designer feature.
- **Not in scope:** real Container/Area/Circle, production hosting/keys, NPOI legal approval.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
