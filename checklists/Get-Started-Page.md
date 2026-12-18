# Get started (Documentation, Start chapter, `/#get-started`)

Design proposal: https://claude.ai/artifact/CPywzhhKg574Sq9qzPTehE
(boards Main desktop, Telefon, Heute). Branch `feature/remaining-pages-redesign`.

## Decisions (approved 2026-12-16)
- G1: "Get started" is the first section of the Start chapter, not a new tab. `#quickstarts` stays below it, because the handbook mounts its first-pdf guide there and the allocation lists it as a target.
- G2: three cards (.NET SDK, Docker on your servers, PVADE Cloud · Planned), each with a flow built from HTML and CSS: dashed frame = where it runs, filled box = PVADE, folded corner = output file, dotted = planned. Each flow has a text caption. A comparison table sits below the cards.
- G3: honest state. A license note (both working paths need a native PDF license); "Not yet on NuGet"; image built locally, no registry.
- G4: one example for all paths, the verified synthetic offer "Offer DEMO-001" (no invoice example exists). Real code, real commands, expected output, a small page preview, `.pvadp`/`.pvads` named as editable project files.
- G5: PVADE Cloud only as the planned model: no endpoint, no sign-up, no price/SLA/availability; a rented cloud server running the Docker API is path 2.

## Checklist
- [x] Section, three cards, flows, comparison, three path details (`src/main.js` renderGetStarted, `src/site.css` `.gs-*`).
- [x] "On this page" entries: Get started, .NET SDK, Docker on your servers, PVADE Cloud (planned); they also feed the search.
- [x] Copy buttons for the three commands (shared `data-copy-text` handler).
- [x] Cloud icon added to the shared icon set (`websites/shared/siteChrome.js`).
- [x] Tests `tests/get-started.test.js`: placement and kept target, commands/code equal the repository sources, no unpublished package/registry/endpoint.
- [x] Browser (dev server 5174): 1440/390/320 px no horizontal overflow, axe WCAG 2.2 AA clean on the section; direct link `#get-started-docker`, search "docker", Copy (clipboard holds the compose command), browser Back.
- [x] SDK example executed: `node tools/native-licensing/with-test-license.mjs test tests/PVAD.Generator.Tests/PVAD.Generator.Tests.csproj --filter FullyQualifiedName~DocumentationPdfExampleTests` passed 1/1 (ephemeral test license).
- [x] Docker call checked without starting: `pvad-compose.mjs -f deploy/api/docker-compose.api.yml config --services` lists pvad-database and pvad-webapi.
- [x] Documentation inventory/allocation regenerated, task scopes refreshed, `pvad-docs.mjs check` green.
- [x] Release fragment `documentation-get-started`.

## Not done / later
- First PDF over REST: a verified, authenticated example is still to be written. See the Docker migration and Production checks below.
- When a NuGet package is published: replace the project reference with `dotnet add package` and remove "Not yet on NuGet".
- PVADE Cloud: update when provider, region and release are decided.

## Docker follow-up (2026-12-17)
- [x] Docker path renamed "Start the API and check that it is ready"; lead, card result, flow (ends at `/health/ready`, no offer.pdf), comparison row "This guide ends with" changed together. The claim "both create the same offer PDF" is gone.
- [x] Step 1: `PVAD_LICENSE_PUBLIC_KEY_FILE` with placeholder and the real Compose error text. Reproduced: without the variable `config --services` fails with "required variable PVAD_LICENSE_PUBLIC_KEY_FILE is missing a value"; with a throwaway public key it lists pvad-database, pvad-webapi.
- [x] Step 2: native license as a second Compose file (secret mounted read-only at `/run/secrets/pvad_native_license`, `NativeLicensing__LicensePath` = path inside the container), link to the published `docs/guides/PVAD.Native-Library-Activation.md` (in `publicGuidePaths`; 200 in the built site; contains the operator row). deploy/api/README.md and docs/native-library-licensing.md are not part of the website build, so the help is in the chapter. Note: the README's link anchor `#api-and-worker-activation` does not exist in docs/native-library-licensing.md (not changed).
- [x] Tests: `tests/get-started.test.js` new case for both license files, the published link and the readiness end point. Documentation tests 98/0, `pvad-docs.mjs check` 194/0, production build ok.
- [x] Built site (vite preview 4184), desktop 1366 and 390 px: `#get-started-docker` in view, guide link 200, 4 copy buttons, YAML copy holds `NativeLicensing__LicensePath`, no horizontal overflow.
- [ ] **Real start in an own Compose project** (`-p pvad-getstarted-check`, port 5097, own volumes, throwaway public key, `canvas` untouched; removed afterwards with `down -v`, image `pvad-getstarted-check-pvad-webapi:latest` kept):
  - Build and container start: ok.
  - Production (Compose default): API exits 78 with `PVADSTART001` – retention approvals are embedded in the build (`data-processing-inventory.json`), not configurable by an operator. Blocks the documented path.
  - Staging control (`PVAD_API_ENVIRONMENT=Staging`): API fails at startup with `relation "administration.mail_outbox" does not exist` – a fresh database gets no schema and no migration step for Docker is documented. `/health/ready` therefore not reached in Docker.
  - The response format was checked on the local `dotnet run` API (Development, existing database): `/health/ready` → 200 `Healthy`; unauthenticated `POST /api/pvad/templates/render-design` → 401.
- [ ] Authenticated PDF call for DEMO-001: not run. Needs a running Docker API (above), an account with API access (none created) and a native license signed for the build's manufacturer keys (the Dockerfile has no test trust-store option; no such license available). No REST example published.
- The status decision and further checks are recorded below.

## Docker status and startup investigation (2026-12-17)

- [x] The Start chapter identifies Docker as self-hosted and marks a fresh-checkout start as unverified in the card and detail. The detail retains both license requirements and the native activation guide. The start command, readiness request and expected successful response have been removed from the public steps. The API operations README now points directly to the API/worker section of the maintained license guide.
- [x] Verification: all 98 website documentation tests and all 194 combined documentation tests passed. The production website build passed. At 1440 and 390 px the built page showed the status and both license copy controls without horizontal overflow. The guide returned HTTP 200 and contained the target heading. Version validation and 32 versioning and release-author tests passed.
- [x] Schema investigation: the persistence project already ships EF migrations and a design-time context that uses `administration.__ef_migrations_history`. The existing HTTPS and operator rehearsals apply the generated SQL to a disposable database before starting the API. The following command generated the idempotent SQL without connecting to a database:

  ```bash
  dotnet ef migrations script --idempotent --no-build \
    --project src/Infrastructure/PVAD.Infrastructure.Persistence/PVAD.Infrastructure.Persistence.csproj \
    --output /tmp/pvad-fresh-docker-schema.sql
  ```

  Applied the generated script twice with `psql -v ON_ERROR_STOP=1` in a disposable, network-isolated `postgres:17-alpine` container using temporary storage. The first run created `administration.mail_outbox` and recorded 41 migrations. The second succeeded with the same table and 41 migration records. The container was removed.
- [x] Package a one-time migration step before API startup using the EF migrations from the same source revision as the API. The SQL check above only covered the database. The isolated Compose startup and restart are recorded below.
- [ ] Production gate: `PvadRetentionPolicyCatalog` reads the embedded `product-metadata/data-processing-inventory.json`. The global flag is false and 12 of 13 policies are `pending-legal`. `PVADSTART001` can pass with the existing gate only after the responsible policy owners record the actual approvals in the inventory and the image is rebuilt. A change to where the approvals come from would require a separate product decision.
- [ ] Keep authenticated REST PDF export and Viewer validation as separate acceptance checks. Restore the public Docker start steps only after the documented fresh-checkout route reaches readiness.

## Docker migration step (2026-12-17)
- [x] One-time service `pvad-database-migrations` in `deploy/api/docker-compose.api.yml`: built from the same Dockerfile and context as the API (new stages `migrations-script` = `dotnet ef migrations script --idempotent --configuration Release`, `migrations` = `postgres:17-alpine` + `deploy/api/apply-database-migrations.sh`, `psql -v ON_ERROR_STOP=1`). Waits for a healthy database, no ports, read-only, `restart: 'no'`; `pvad-webapi` (now `target: final`, still the last stage) waits for `service_completed_successfully`. Documented in `deploy/api/README.md` ("Database Schema", incl. backup before a newer image and `run --rm pvad-database-migrations`).
- [x] Contract test in `tools/configuration/container-contract.test.mjs`; container/compose tests 17/0, versioning tests 40/0, `pvad-version check` and `validate-change` green, fragment `api-docker-database-migrations` (patch, api).
- [x] Own Compose project `pvad-getstarted-check` (port 5097, own volumes, throwaway public key, `canvas` untouched), Staging for technical diagnosis:
  - empty database: migrations applied 41, step exit 0; `/health/ready` 200 `Healthy`; unauthenticated `POST /api/pvad/templates/render-design` 401.
  - `down` (volumes kept) + `up` on the same database: step exit 0, 41 recorded, nothing reapplied; `/health/ready` 200 `Healthy`.
  - Production (Compose default) on the same database: step exit 0; API exits 78 with `PVADSTART001` (restart loop). Gate unchanged: `productionApproved` false, 12 of 13 retention policies `pending-legal`.
  - Stack removed with `down -v`; images `pvad-getstarted-check-*` kept locally.
- [x] Documentation maintenance: Dockerfile fingerprint refreshed in 5 tasks after the listed checks passed (98/0); `pvad-docs.mjs check` 194/0.
- [ ] Production acceptance: needs the responsible owners to approve the 12 pending retention policies in `product-metadata/data-processing-inventory.json` and a rebuilt image. Not changed here.
- [ ] Website start commands stay withheld until the documented (Production) route reaches `/health/ready`.
- [ ] Authenticated HTTP PDF export (DEMO-001) and Viewer check: separate acceptance (account with API access and a native license for the build's manufacturer keys needed).

## Review follow-up: migration gate and upgrade path (2026-12-17)
- [x] P2: the retention gate now runs before automatic schema changes. `PVAD.WebApi --retention-approval-status` prints the build's `PvadRetentionPolicyCatalog.IsProductionReady` (approved/pending) without starting a host; the Dockerfile stage `migrations-script` writes it into the migrations image. `apply-database-migrations.sh` gets the API's `ASPNETCORE_ENVIRONMENT` and, in Production without approval, exits 78 with `PVADSTART001` before connecting. The API's own startup gate is unchanged.
- [x] Regression tests: `tools/configuration/database-migrations.test.mjs` (stand-in psql records calls; Production/production/unset + pending → 78 and no call; approved or Staging/Development → script once; missing approval file → stop, no call). It fails when the gate is removed (checked by reverting temporarily). Contract test: same environment as the API, approval written in the build, CLI mode reads the catalog. Configuration tests 193/0.
- [x] Docker regression in `pvad-getstarted-check` (port 5097, own volumes): database prepared with 36 of 41 migrations (`migrations script 0 20261111100000_DropFormerNameJobBackup`). Production `up --build`: step exit 78 with `PVADSTART001 … No migration was applied`, `up` exit 1, API only created, still 36 migrations, last `20261111100000_DropFormerNameJobBackup`; image approval state `pending`. Staging on the same database: 36 → 41, `/health/ready` 200 `Healthy`; restart (`down` + `up`): 41 kept, `Healthy`. Removed with `down -v`; `canvas` untouched.
- [x] P3: `deploy/api/README.md` no longer points to the removed `deploy/rename/docker-compose.api-legacy.yml`. New "Upgrading An Existing Installation": same Compose project name (reuses `<project>_pvad-*` volumes), backup, `down` without `-v`, `up --build -d`, migration step before the API; former-name installations are not supported by current builds (overlays removed with the hard cut). The upgrade steps themselves were exercised only as the restart above, not from an older release.
- [x] Documentation maintenance: Dockerfile fingerprint refreshed in 5 tasks after the checks passed (98/0); `pvad-docs.mjs check` 194/0. Fragment `api-docker-database-migrations` updated; `validate-change` and `pvad-version check` green.
- [ ] Unchanged open items: Production acceptance after the 12 retention approvals; website start commands; authenticated HTTP PDF export and Viewer check.

## Branch verification (2026-12-17)

- [x] The migration service and the Production check before schema changes are committed separately in `cf0beb97`. The [upgrade guide](../deploy/api/README.md#upgrading-an-existing-installation) now includes the explicit env file for stop and start, plus recovery when the new API fails after a successful migration. The explicit env-file configuration was checked with Compose. The version upgrade and rollback are recorded below.
- [x] On the combined Docker, Designer and Documentation worktree, `pvad-docs.mjs check` passed 194 tests, the Documentation production build passed and `pvad-version validate-change --base-ref develop` passed.

## Staging upgrade and rollback rehearsal (2026-12-17)

- [x] Built the previous API at `48ebc511` and the new API and migration images at `4d9a5b46` from separate Git snapshots. Confirmed the revision labels before testing. The previous schema used the first 40 EF migrations, whose source files matched between revisions.
- [x] Started the previous API with its historical Compose file in the dedicated project `pvad-rollback-m7l7n5` on loopback port 5099. `/health/ready` returned HTTP 200 `Healthy`. Seeded one synthetic database record and one synthetic file in the API data volume. Stopped the API, captured a PostgreSQL custom-format dump and a data-volume tar archive, then used `down` without `-v`. Both volumes were preserved.
- [x] Started the new API and migration job with the same project and env file. The job exited 0, the history went from 40 to 41 migrations and the new API reported `Healthy`. Both synthetic records were preserved.
- [x] Changed both synthetic records to simulate writes after the upgrade, stopped the new stack, and restored the pre-upgrade database and volume archives. The previous API reported `Healthy` again. The history went back to 40 migrations, the last migration added by the upgrade was absent, and both restored records matched their pre-upgrade values.
- [x] Removed the rehearsal containers, volumes and temporary backups. The 12 running Compose containers in `canvas` had the same IDs before and after. This rehearsal used `Staging`; Production readiness, authenticated PDF export and the Viewer check remain open.

## Docker font directory follow-up (2026-12-17)

- [ ] The [PDF Trust template HTTP acceptance](PDF-Trust-Designer-Templates.md#isolated-http-acceptance-2026-12-17) passed with the API's complete bundled font directory. Docker image `4d9a5b46` contains `/app/fonts/NotoSansArabic-Regular.ttf`. A disposable container with the base Compose mount `deploy/api/fonts:/app/fonts:ro` reproduced that the default host folder hides this file. Keep the bundled fonts available with the default setup and check the Arabic export in Docker before restoring the public start steps.
- [ ] Authenticated HTTP export of the two Trust templates was checked locally in Development with temporary native trust. The shipped Docker build, `DEMO-001` and Production readiness remain separate checks.

## Font configuration correction (2026-12-18)

- [x] Compose now mounts the optional host font directory at `/app/custom-fonts`. The API loader checks the configured directory first and falls back to the bundled fonts next to the API assembly. The original public one-argument font loader constructor retains its behavior.
- [x] Verified 18 Compose and container contract tests. A disposable container using the corrected mount layout and the previously built API image retained both Arabic and Latin packaged font files. The corrected API code was also exercised over real HTTP with an empty custom font directory, two synthetic test accounts and a temporary native license.
- [x] Built fresh API and migration images from `be6a5b19` plus the font correction. In isolated Compose project `pvad-font-accept-vksi9x` (Staging, port 5098, empty custom font directory), a fresh database reached all 41 migrations and `/health/ready` returned `Healthy` before and after the API restart. All 13 packaged TrueType fonts remained accessible, and anonymous PDF export returned HTTP 401. Removed the test containers and volumes and confirmed that the existing `canvas` containers retained their IDs. Logs are in `artifacts/pdf-trust-http/2026-12-18-docker-font-fallback`.
- [ ] A packaged-image run with production-compatible native licensing and the `DEMO-001` export remain open, alongside Production retention approval.
