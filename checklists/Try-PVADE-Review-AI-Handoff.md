# AI-Handoff: Try PVADE – Re-Review der Demo-Neugestaltung

Stand: 2026-12-13. Status: bereit zum Re-Review; Umsetzung der Schritte 3–7 abgeschlossen, nichts committed.

## Arbeitsstand und Umfang

- Worktree: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`
- Branch: `feature/create-pdf-workspace-redesign`, HEAD beim Handoff: `784ca963`
- Gegenstand: uncommittete Änderungen für die Demo-Seite „Try PVADE“ (Plan, Entscheidungen und Prüfprotokoll:
  `checklists/Try-PVADE-Redesign.md`; Entwurf: https://claude.ai/artifact/DNWPRb4J9c99cYZ8DUE5Q4).
- Bestehende Änderungen erhalten. Keine Commits, Pushes oder Merges ohne Nutzerauftrag. Kein `git stash` ohne Tag.
- Keine Live-Server-Tests, keine echten Konten; nur synthetische Daten. Ports 5173–5178, 5086 gehören dem Nutzer
  (5175 läuft derzeit mit diesem Branch, auf Wunsch des Nutzers).
- Vor einer Korrektur Branch, Status und Fundstellen erneut prüfen; Korrekturen brauchen einen Nutzerauftrag.

## Was sich geändert hat

| Bereich | Dateien |
| --- | --- |
| Musterdateien (echte PDFs beim Bauen, E1 a) | `tools/demo-samples/` (C#-Programm = Code-Paket, `generate.mjs`, `samples.test.mjs`, Eingaben), Ausgabe `websites/PVAD.Demo/public/examples/try/` |
| Startseite, alte Links | `websites/PVAD.Demo/src/try/startPage.js`, `src/main.js`, `src/renderers.js`, `src/interactions.js`, `index.html`; `src/state.js` gelöscht |
| Rechnung | `src/try/invoiceModel.js`, `src/try/invoiceWorkspace.js` |
| Bericht, Viewer (pdf.js, E2) | `src/try/pdfStage.js`, `reportWorkspace.js`, `viewerWorkspace.js`, `common.js`, `vite.config.js` (Alias auf `pvad-designer/node_modules/pdfjs-dist`) |
| Gemeinsam | `websites/shared/siteChrome.js` (Feather-Icons), `websites/shared/brand.test.js` (überspringt gelöschte, noch versionierte Dateien), `src/site.css` |
| Tests | `websites/PVAD.Demo/tests/*.test.js`, `pvad-designer/e2e/demo-redesign.spec.ts`, `try-invoice.spec.ts`, `try-report-viewer.spec.ts`, `pvad-designer/playwright.sites.config.ts` |

`websites/PVAD.Demo/src/demoData.js` ist unverändert (Fingerabdruck der Doku-Pflege, 28 Aufgaben).

## Prüfschwerpunkte für das Re-Review

1. **Ehrliche Kennzeichnung.** Jede Datei als „Live preview“ oder „Sample file“; Musterdateien enthalten keine
   Nutzeränderungen, und die Seite sagt das. Keine erfundenen Versionen/Paket-IDs (`[PACKAGE ID]`, `[VERSION]`,
   `[SDK CALL]`, `[API ENDPOINT]` bleiben Platzhalter). Prüfen: Texte in `startPage.js`, `invoiceWorkspace.js`, Code-Reiter.
2. **Sicherheit des Teilen-Links.** `decodeShare` in `invoiceModel.js` prüft Grenzen (≤ 200 Positionen, Text ≤ 300,
   Referenz ≤ 40); alle Eingaben laufen durch `escapeHtml`. Daten bleiben im URL-Fragment (nicht an den Server).
3. **Code ↔ PDF ↔ Eingabe gehören zusammen.** `generate.mjs --check` rendert neu und vergleicht Byte für Byte;
   `samples.test.mjs` prüft Manifest, Summen, Seitenzahlen, ZIP-Inhalt, Feldnamen (`/TU`). Erzeugt in einer synthetischen
   nativen Testsitzung (E1 a, ausdrücklich freigegeben); es werden nur PDFs/PNGs/ZIP veröffentlicht, keine Binärdateien.
4. **Alte Links.** `#demo/<id>` aus Doku und Company: vier leiten per `replaceState` auf die neuen Demos, zwei bleiben
   „View example“-Seiten, geplante/unbekannte → „Example not found“ (`legacyRoutes`, `viewExamples` in `startPage.js`).
5. **pdf.js-Herkunft (E2).** Keine zweite Installation; der Demo-Build braucht `npm ci` in `pvad-designer` vorher
   (in `ci.yml` und `release.yml` so vorhanden). `report-viewer.test.js` sichert Alias, fehlende eigene Lockfile und Lazy-Import ab.
6. **Barrierefreiheit.** axe WCAG 2.1 A/AA auf Startseite, „View example“, Rechnung, Bericht, Viewer, Fehlerseite – Desktop und
   Telefon – ohne Befund (jetzt als e2e-Test). Tastatur: logische Reihenfolge, sichtbarer Fokus, Tabs mit Pfeiltasten/Home/End,
   Fokus auf `h1` nach Seitenwechsel.

## Ergebnisse der Gesamtprüfung (Schritt 7)

| Prüfung | Ergebnis |
| --- | --- |
| Browser-Suite `playwright.sites.config.ts` (Chromium Desktop + Mobile) | 77 bestanden, 5 übersprungen (nur-Telefon-Tests auf Desktop) |
| Demo-Unit (`npm --prefix websites/PVAD.Demo test`) | 23 bestanden |
| Musterdateien `node --test tools/demo-samples/samples.test.mjs` / `generate.mjs --check` | 9 bestanden / byte-gleich (10 Dateien) |
| Doku-Prüfung `node tools/documentation/pvad-docs.mjs check` | 154 bestanden |
| Company / Documentation / Shared (`--experimental-strip-types`) | 93 / 79 / 41 bestanden |
| Demo-Build, `git diff --check` | ok, sauber |

Ladezeit (Produktions-Build, `vite preview`, Chromium; „Slow 4G“ = 1,6 Mbit/s, 150 ms Latenz, CPU ×4):

| Seite | lokal: erste Darstellung | Slow 4G: erste Darstellung / bereit | übertragen |
| --- | --- | --- | --- |
| Startseite | 60 ms | 0,7 s / 1,7 s (Hero-Bild) | 213 KB |
| Rechnung | 72 ms | 0,8 s / 0,8 s | 50 KB |
| Bericht | 52 ms | 0,7 s / 5,1 s (erste PDF-Seite) | 425 KB + Worker |
| Viewer | 48 ms | 0,7 s / 5,1 s (Formularfelder) | 424 KB + Worker |

Hauptbundle 34 KB gzip; pdf.js wird erst im Bericht/Viewer geladen (110 + 46 KB JS, 33 KB CSS, Worker 280 KB, je gzip).

Fehler und Ausfälle (geprüft im Produktions-Build):

- `manifest.json` fehlt → Demos laufen; Code-Reiter sagt „The code could not be loaded here“ mit Link zum Code-Paket (behoben in Schritt 7, Test).
- pdf.js gesperrt oder offline nach dem Laden der Startseite → Hinweis mit Download-Link statt leerem Viewer.
- Vorschaubilder fehlen → Karten behalten ihre Höhe, kein Überlauf.
- Ohne JavaScript → `<noscript>` mit Links zu drei Musterdateien und Code-Paket (behoben in Schritt 7, Test).
- Kaputter Teilen-Link → Standarddaten mit Hinweis; PDF 404 → Hinweis mit Download (bestehende Tests).

In Schritt 7 behoben: PDF-Formularfelder hatten keinen zugänglichen Namen (pdf.js setzt `/TU` nur als `title` des
Containers; jetzt `aria-label` am Feld, und `form.pdf` trägt die sichtbaren Beschriftungen als `/TU`); Link im Fließtext
nur farblich erkennbar (jetzt unterstrichen).

## Bekannte Grenzen (bewusst, mit Nutzer abgestimmt oder offen)

- Engine: Arabische Ligaturen (Lam-Alif) werden beim Kopieren als ein Zeichen geliefert (ﻻ statt لا); Suche in pdf.js findet sie. Der frühere Fehler (Text rückwärts) ist behoben (Fertigstellung, C).
- Code-Paket: echte Paket-ID/Version fehlen (Platzhalter), bis sie dokumentiert sind.
- Datumsfeld zeigt das Format der Browser-Sprache; darunter steht seit dem Feinschliff das Datum im Format der Dokumentsprache („On the invoice: …“).
- Live-Vorschau ist HTML; Seitenumbrüche nur näherungsweise (so gekennzeichnet).
- Bericht/Viewer brauchen bei langsamer Verbindung ca. 4–5 s bis zur ersten Seite (pdf.js + PDF mit eingebetteten Schriften); nach dem Feinschliff 3,9 s per Klick von der Startseite, Datensatzwechsel 1,4 s (Messung in `checklists/Try-PVADE-Fertigstellung.md`, B).
- Chromium und WebKit (Desktop Safari, iPhone 13) geprüft; Firefox nicht, weil der Playwright-Firefox auf dem Prüfrechner nicht startet (siehe Fertigstellung, B).

## Offene Entscheidungen für den Nutzer

- [x] Demo-Unit-Tests und `tools/demo-samples/samples.test.mjs` laufen in CI (2026-12-13, Nutzerauftrag): Schritt
  „Test Demo and its sample files“ im Job `frontend` von `.github/workflows/ci.yml`, mit Poppler/unzip; ein übersprungener
  Test lässt den Schritt fehlschlagen. Doku-Pflege: drei Aufgaben (`migrate-documentation-map`, `INV-08`, `INV-09`) mit
  neuem Nachweis, alte Nachweise unverändert. `generate.mjs --check` (braucht .NET und native Testsitzung) und die
  Sites-Browser-Suite bleiben lokal.
- [x] Doku und Company verlinken direkt die neuen Adressen (2026-12-13, Nutzerauftrag) über `websites/shared/demoRoutes.js`;
  Test `demo-links.test.js`; Doku-Pflege für 28 Aufgaben mit neuem Nachweis. Die Weiterleitung bleibt für externe alte Links.
- [ ] Commit der Schritte 3–7 (nur auf Auftrag).

## Reproduktion

```bash
cd /Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign
npm --prefix websites/PVAD.Demo test
node --test tools/demo-samples/samples.test.mjs
(cd pvad-designer && npx playwright test -c playwright.sites.config.ts)
node tools/documentation/pvad-docs.mjs check
npm --prefix websites/PVAD.Demo run build
# Musterdateien neu erzeugen/abgleichen (braucht .NET SDK laut global.json; lokal Wrapper im Scratchpad):
node tools/demo-samples/generate.mjs --check
```
