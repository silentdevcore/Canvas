# AI-Handoff: Try PVADE – Re-Review Welle 3 und Gesamtprüfung F

Stand: 2026-12-15. Status: Gesamtprüfung F durchgeführt; bereit zum Re-Review und zur Push-Entscheidung.

## Arbeitsstand und Umfang

- Worktree: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`
- Branch: `feature/create-pdf-workspace-redesign`, nichts gepusht. Commits dieser Reihe: `a1efd0dc` (Fertigstellung A–C),
  `994b6542` (W9, Konzept), `13c1316b` (Welle 2), `5cafacd4` (E4), `f903fdc9` (Welle 3, W15, W16, W18), `d93a1487` (W19,
  lange Liste), `7f1776e7` (Dunkelmodus), danach die F-Nacharbeiten (siehe unten; lokal committet nach Auftrag „ja, committe die F-Nacharbeiten“).
- Plan, Entscheidungen (W1–W19, E2-*, E5-2-*) und Prüfprotokoll: `checklists/Try-PVADE-Alle-Produktbereiche.md`.
  Vorheriger Handoff: `checklists/Try-PVADE-Welle2-Review-Handoff.md`. Entwurf: Design-Artefakt der Version 1,
  Zeile „Welle 3“ (https://claude.ai/artifact/DNWPRb4J9c99cYZ8DUE5Q4).
- Regeln: keine Commits, Pushes, Merges oder Resets ohne Nutzerauftrag; kein `git stash` ohne Tag; nur synthetische Daten;
  keine Live-Server-Tests; Ports 5173–5178 und 5086 gehören dem Nutzer. Engine-Änderungen brauchen eine Freigabe.

## Was Welle 3 geändert hat

| Bereich | Dateien |
| --- | --- |
| Musterdateien beim Bauen | `tools/demo-samples/PVAD.DemoWave3/` (nur Build, Engine-Projekte), `wave3-input/`, `PVAD.DemoMailMerge/` (Code-Paket `pvade-demo-mail-merge.zip`), `mail-merge-input/letters.csv`, `package/PVAD.DemoMailMerge.csproj`, `package/README.mail-merge.md`, `generate.mjs` (Abschnitt `wave3`, XLSX über `xlsxDigest`, `--check`) |
| Veröffentlichte Dateien | `websites/PVAD.Demo/public/examples/try/` (budget, price-list, order-lines, itext7, aspose-cells, booking-summary, invoice.imported, invoice-template, letter-01, Manifest) |
| Demo-Seiten | `src/try/wave3Demos.js` (5 Demos), `taskWorkspace.js` (eigene Bühne), `pdfStage.js` (Umrisse nach Art), `startPage.js` (13 Karten, 6 Filter, Serienbrief), `site.css`, `websites/shared/demoRoutes.js` (alte Adressen leiten weiter) |
| Engine | W15 `IText7Migration`, W16 `ExcelWorkbookExporter`, W18 `SpreadsheetCellText` + `SpreadsheetToDesignConverter` + `ImageDocumentExporter` (Spaltenbreiten), W19 `SpreadsheetToDesignConverter` (Seitenumbruch) + `SpreadsheetController`-Kommentar; Tests in `tests/PVAD.Export.Tests`, `tests/PVAD.Infrastructure.Spreadsheet.Tests`, `tests/PVAD.Migration.Pdf.Code.IText7.Tests` |
| Doku | `websites/PVAD.Documentation/src/main.js` (Links auf die neuen Demos), Inventar/Allocation neu, 28 Nachweise in `product-metadata/documentation-maintenance.json` |
| Tests | `websites/PVAD.Demo/tests/wave3-demos.test.js`, `branding-navigation.test.js`, `demo-links.test.js`, `tools/demo-samples/samples.test.mjs`, `pvad-designer/e2e/try-wave3.spec.ts`, `demo-redesign.spec.ts`, `playwright.sites.config.ts` |
| Release-Fragmente | `itext7-migration-paragraph-flow`, `xlsx-export-cached-formula-values`, `spreadsheet-render-number-formats`, `spreadsheet-render-long-sheets`, `try-pvade-wave3-demos`, `try-pvade-dark-mode-fields`, neu in F: `try-pvade-interactive-examples` (Welle 1) |

## Prüfschwerpunkte für das Re-Review

1. **Ehrliche Kennzeichnung.** Code-Migration „PVADE migration report – review the code before use“ (Warnung CANMIGITEXT005
   bleibt sichtbar); Berichts-Migration „Layout migrated – data fields become placeholders“; Import „Recognition preview – text
   boxes can be too narrow“ (W17 sichtbar, nicht versteckt); Designer ohne Deep Link, mit Anmeldung/Testzugang.
2. **Berichte = Engine-Ausgabe.** Spreadsheet-Bericht liest den Zelltext aus dem Design, das auch PDF und Bild erzeugt;
   Migrationsdiagnosen wörtlich; `--check` rendert alles neu (31 Dateien).
3. **W18/W19.** Formate nur der einfachen Art; Datumsformate als Rohwert (Grenze genannt). Lange Blätter: 36 Zeilen je A4-Seite,
   Kopf- bzw. eingefrorene Zeilen wiederholt, manuelle Umbrüche; `png`/`jpeg`-Render mehrseitiger Blätter als Zip (vom Nutzer
   bestätigt). Querformat/Papiergröße aus `PageSetup` und breite Blätter sind nicht umgesetzt.
4. **Platzhalter.** `[PACKAGE ID]`, `[VERSION]`, `[SDK CALL]`, `[API ENDPOINT]`, `[AUTH HEADER]` bleiben Platzhalter.
5. **Anbieternamen.** Nur die auf der Company-Seite genannten (iText, Aspose, JasperReports …).

## Gesamtprüfung F (2026-12-15)

Sichtprüfung aller 15 Adressen (Start, 13 Demos, Nicht-gefunden) in Chromium Desktop und WebKit Telefon: kein
Seitenüberlauf, keine Konsolenfehler außer `502` für `/api/pvad/v1/telemetry/browser` (nur lokal: die API läuft nicht,
der Vite-Proxy antwortet 502).

| Befund | Korrektur | Prüfung |
| --- | --- | --- |
| F-1 Ansichtsknöpfe „Before and after“, „Detected boxes“ brechen auf dem Telefon zweizeilig um; auf 320 px ragt die Import-Leiste 35 px hinaus | `.tw-task-view button` einzeilig, längere Beschriftung bekommt mehr Platz; unter 400 px kleinere Schrift | iPhone SE und iPhone 13: keine umbrochenen Knöpfe, kein Überlauf |
| F-2 Im Vorher/Nachher-Vergleich bricht Code um und verliert die Einrückung | `.tw-compare .tw-code` ohne Umbruch, seitlich scrollbar (Block ist fokussierbar) | Sichtprüfung Telefon |
| F-3 Release-Fragment für Welle 1 fehlte (offener Punkt „vor dem Push“) | `try-pvade-interactive-examples` | `pvad-version check` |

Prüfläufe nach den Korrekturen:

- e2e (Chromium + WebKit, Desktop + Telefon; Start, Doku, Rechnung, Bericht/Viewer, PDF-Aufgaben, Welle 3): 226 bestanden,
  10 übersprungen (nur für eine Geräteklasse). Repo-Suite `playwright.sites.config.ts` (Chromium): 113 bestanden, 5 übersprungen.
- Demo 43/43, Documentation 79/79, Company 93/93, `samples.test.mjs` 12/12, `pvad-docs check` 174/174; Produktions-Builds
  Demo, Documentation, Company.
- `generate.mjs --check`: 31 Dateien.
- Engine: Spreadsheet 15/15, API-Spreadsheet 17/17, iText 7 23/23, Export 240/241.
- `pvad-version check`, Former-Name-Guard, Speicher-Katalog, Abhängigkeits-Compliance (1 bekannter Blocker: NPOI wartet auf
  rechtliche Prüfung, unabhängig von der Demo), Markdown-Pfad-Audit (2 bekannte Altfundstellen).

## Bekannte Grenzen (bewusst oder zur Kenntnis)

- W17: Import-Textboxen zu schmal; die Demo zeigt es, Engine-Korrektur später.
- Firefox: Playwright-Firefox startet auf diesem macOS nicht; Vorschlag: CI unter Linux.
- `Word_Export_DoesNotThrow_WhenPagesAndElementsAreNull` schlägt in unverändertem Code fehl (`DesignDataLanguage.ForLanguage`),
  schon vor dieser Reihe.
- Code-Paket: echte Paket-ID/Version, sobald dokumentiert.
- WebKit meldet in e2e-Läufen „Importing a module script failed“, wenn ein Test während des Ladens weiter navigiert; bei
  normalem Laden tritt es nicht auf.

## Reproduktion

```sh
S=<scratchpad>; PATH=$S/sdk-wrap/bin:$PATH node tools/native-licensing/test-session.mjs exec -- node tools/demo-samples/generate.mjs --check
npm --prefix websites/PVAD.Demo test
cd pvad-designer && npx playwright test -c playwright.sites.config.ts
node tools/documentation/pvad-docs.mjs check
```
