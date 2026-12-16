# AI-Handoff: Try PVADE – Re-Review Welle 2 (PDF-Aufgaben)

Stand: 2026-12-13. Status: E4-Gesamtprüfung durchgeführt; bereit zum Re-Review.

## Arbeitsstand und Umfang

- Worktree: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`
- Branch: `feature/create-pdf-workspace-redesign`. Welle 2 ist lokal committet in `13c1316b`, die E4-Nacharbeiten im
  Commit danach (beide nicht gepusht).
- Plan, Entscheidungen (W1–W13, E2-1…E2-8) und Prüfprotokoll: `checklists/Try-PVADE-Alle-Produktbereiche.md`.
  Entwurf: Design-Artefakt der Version 1, Zeile „Welle 2 – Entwurf E2“ (https://claude.ai/artifact/DNWPRb4J9c99cYZ8DUE5Q4).
- Regeln: keine Commits, Pushes, Merges oder Resets ohne Nutzerauftrag; kein `git stash` ohne Tag; nur synthetische Daten;
  keine Live-Server-Tests; Ports 5173–5178 und 5086 gehören dem Nutzer. Korrekturen brauchen einen Nutzerauftrag.

## Was sich geändert hat

| Bereich | Dateien |
| --- | --- |
| Musterdateien beim Bauen | `tools/demo-samples/PVAD.DemoTasks/` (Programm = Code-Paket `pvade-demo-pdf-tasks-code.zip`), `PVAD.DemoFixtures/` (nur Build: Gegenbeispiele, Umwandlungen), `tasks-input/`, `fixtures-input/`, `package/PVAD.DemoTasks.csproj`, `package/README.tasks.md`, `generate.mjs` (Abschnitt `tasks` im Manifest, `--check`) |
| Veröffentlichte Dateien | `websites/PVAD.Demo/public/examples/try/` (PDFs, PNG-Vorschauen, Prüfberichte als JSON, XML, Quellen, ZIP) |
| Demo-Seiten | `src/try/taskWorkspace.js` (gemeinsamer Arbeitsbereich), `src/try/taskDemos.js` (5 Demos), `src/try/pdfStage.js` (`countMatches`, Bereichsrahmen), `src/try/startPage.js` (10 Karten, „Secure a PDF“, Coming next = Welle 3), `src/main.js`, `src/site.css` |
| Engine (freigegeben W13, W11) | `PdfPadesSigningService.CreateAppearance` (Textfarbe), `DocxFileImporter` (Absatzhöhe aus Zeilenumbruch) + Tests |
| Doku (E4) | `websites/PVAD.Documentation/src/main.js`: Links zu den neuen Demos in PDF/A, PDF Trust, Electronic invoicing, Importer; Inventar/Allocation neu erzeugt (nur Zeilenverschiebungen); 28 Aufgaben in `product-metadata/documentation-maintenance.json` mit neuem Nachweis, alte Nachweise unverändert |
| Tests | `websites/PVAD.Demo/tests/task-demos.test.js`, `demo-links.test.js`, `branding-navigation.test.js`, `tools/demo-samples/samples.test.mjs`, `pvad-designer/e2e/try-pdf-tasks.spec.ts`, `demo-redesign.spec.ts`, `playwright.sites.config.ts` |
| Release-Fragmente | `pdf-signature-appearance-text`, `docx-wrapped-paragraph-height`, `try-pvade-pdf-task-demos` |

## Prüfschwerpunkte für das Re-Review

1. **Ehrliche Kennzeichnung (W3, W4-neu).** E-Rechnung „Structure checked – conformance not evaluated“; Signatur
   „Signed with a demo certificate – not trusted“, Status „Indeterminate“; PDF/A „PVADE structural validator – PDF/A-2b/3b
   only, no independent validator“; Bild „Image placed on a page – no text recognition“. Kein Text verspricht mehr als der
   Bericht der Engine (Test: `task-demos.test.js`, Verbotsliste „conformant“, „fully validated“, HTML-Umwandlung).
2. **Berichte = Engine-Ausgabe.** Jede Seite zeigt den beim Bauen geschriebenen Bericht; SHA-256 von PDF, Bericht, XML und
   Quelle stehen im Manifest und werden geprüft. `generate.mjs --check` rendert alles neu und vergleicht Byte für Byte.
3. **Schwärzen (E2-2, E2-3).** Kein Balken (die Engine entfernt nur); Vorher-Ansicht umrandet die Bereiche; Suche im Browser:
   „Original: 1 match / Redacted: 0 matches“. Bereiche müssen Formen ganz einschließen (PVADPDFREDACT210), daher umfasst
   der Summenbereich die ganze Zeile. Poppler: geschwärzter Text nicht mehr extrahierbar.
4. **Signatur (E2-4).** Rückfall wie freigegeben: Byte im signierten Teil geändert → „Invalid“ (PVADPDFTRUST105);
   Poppler „Digest Mismatch“ bzw. „Signature is Valid / Certificate issuer is unknown“.
5. **Platzhalter.** `[PACKAGE ID]`, `[VERSION]`, `[SDK CALL]`, `[API ENDPOINT]`, `[AUTH HEADER]` bleiben Platzhalter
   (Code-Paket-csproj, Code-Reiter „Convert to PDF“).
6. **Engine-Fixes.** W13: `0.07 0.09 0.15 rg` nach `BT`; W11: Höhe = geschätzte Zeilen × Schriftgröße × 1,4 + 2
   (gleiche Schätzung wie `MarkdownFileImporter`, fett etwas breiter).

## Ergebnisse der Gesamtprüfung (E4)

| Prüfung | Ergebnis |
| --- | --- |
| `generate.mjs --check` (native Testsitzung) | byte-gleich, 22 Dateien; zwei Läufe hintereinander identisch |
| Demo-Unit (`npm --prefix websites/PVAD.Demo test`) | 33 bestanden |
| `node --test tools/demo-samples/samples.test.mjs` (läuft in CI) | 10 bestanden – **in E4 behoben**: „no stray files“ kannte die neuen Dateien nicht; wäre in CI für `13c1316b` rot gewesen |
| Importer.Tests / FileImporter.Tests (native Testsitzung) | 735 / 30 bestanden |
| Export.Tests | 220 bestanden, 1 vorbestehender Fehler (unten) |
| Browser: `try-pdf-tasks.spec.ts` + Start/Rechnung/Bericht/Viewer, Chromium + WebKit, Desktop + Telefon (Scratch-Konfiguration) | 126 bestanden, 6 übersprungen (nur-Telefon-Tests), 0 Fehler; axe WCAG 2.1 A/AA ohne Befund |
| Browser: `playwright.sites.config.ts` (Repo, Chromium Desktop + Mobile, inkl. Doku-Seiten) nach Doku-Änderung | 93 bestanden, 5 übersprungen (nur-Telefon-Tests), 0 Fehler |
| Documentation-Unit / Doku-Prüfung `pvad-docs.mjs check` | 79 / 164 bestanden |
| `pvad-version.mjs check`, `validate-change`, Pfad-/Namens-/Storage-/Abhängigkeitsprüfungen aus `ci.yml` | bestanden |
| Produktions-Build Demo und Documentation, `git diff --check` | ok, sauber |
| Sichtprüfung (Poppler, pdf.js, Screenshots) | Signaturfeld lesbar; DOCX ohne Überlappung; Bildseite; keine Konsolenfehler |

## Demo-Zertifikat (entschieden 2026-12-13: „ja, Zertifikat entfernen, Commit umschreiben und E4 committen“)

- [x] Kein privater Schlüssel mehr im Repo oder im Code-Paket. `PVAD.DemoTasks` erzeugt bei jedem Lauf ein selbst
  ausgestelltes Zertifikat mit neuem Schlüssel nur im Speicher (`DemoCertificate()`, RSA 2048, Key Usage
  digitalSignature/nonRepudiation). Der lokale, ungepushte Commit wurde umgeschrieben, sodass die `.pfx` nie in der
  Historie des Branches liegt.
- Folge: `invoice.signed.pdf` und `invoice.signed.changed.pdf` ändern bei jedem Neuerzeugen ihre Bytes.
  `generate.mjs --check` vergleicht für diese zwei Dateien Seitenzahl, Text und Bericht (byte-gleich), für alle anderen
  weiterhin die Bytes. Test: Code-Paket enthält keine `.pfx/.p12/.pem/.key`.

## Bekannte Grenzen (bewusst oder zur Kenntnis)

- W12: Änderungen in späteren Revisionen nach dem Signieren meldet die Prüfung nur als Info (PVADPDFTRUST111).
- W14: Das Signaturfeld kürzt/umbricht lange Zeilen nicht; die Demo nutzt deshalb ein breiteres Feld.
- E-Rechnung: XSD/Schematron nicht ausgewertet; ein Profil (Factur-X 1.09.2, EN 16931).
- Umwandeln: keine Texterkennung für Bilder; HTML wird nicht umgewandelt; Code nur über API-Platzhalter.
- Vorbestehend, nicht Teil dieser Arbeit: `ExporterTests.Word_Export_DoesNotThrow_WhenPagesAndElementsAreNull`
  (`DesignDataLanguage.ForLanguage` bei `Pages = null`).
- Firefox nicht geprüft (Playwright-Firefox lokal nicht installiert).

## Reproduktion

```bash
cd /Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign
npm --prefix websites/PVAD.Demo test
node --test tools/demo-samples/samples.test.mjs
(cd pvad-designer && npx playwright test -c playwright.sites.config.ts)
node tools/documentation/pvad-docs.mjs check
node tools/versioning/pvad-version.mjs check
# braucht .NET SDK laut global.json und die native Testsitzung:
node tools/demo-samples/generate.mjs --check
node tools/native-licensing/test-session.mjs exec -- dotnet test tests/PVAD.Importer.Tests/PVAD.Importer.Tests.csproj
node tools/native-licensing/test-session.mjs exec -- dotnet test tests/PVAD.FileImporter.Tests/PVAD.FileImporter.Tests.csproj
```
