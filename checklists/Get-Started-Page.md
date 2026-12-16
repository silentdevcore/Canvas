# Get started (Documentation, Start chapter, `/#get-started`)

Source: checklists/AI-Handoff-PVADE-Einstieg-NuGet-Docker-Cloud.md. Design proposal: https://claude.ai/artifact/CPywzhhKg574Sq9qzPTehE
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
- Docker stack not started: a long-running "canvas" stack with `canvas_pvad-*` volumes exists on this machine; a test start needs an isolated project name, volumes and a test public key. Health call therefore not executed.
- First PDF over REST is only linked to the API reference; a verified, authenticated REST example is still to be written.
- When a NuGet package is published: replace the project reference with `dotnet add package` and remove "Not yet on NuGet".
- PVADE Cloud: update when provider, region and release are decided.
