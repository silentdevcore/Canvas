# Try PVADE – Demo-Seite neu gestalten

Stand: 2026-12-13. Auftrag des Nutzers: „Ok, zeige mir den Design dafür“ (nach Konzept und Review in
`checklists/Demo-Experience-Konzept.md`, Abschnitt 10).
Entwürfe: eigene Design-Datei **„PVADE Try – Demo-Neugestaltung“** (https://claude.ai/artifact/DNWPRb4J9c99cYZ8DUE5Q4;
Tafeln *Plan und Entscheidungen*, *Startseite*, *Demo-Arbeitsbereich: Rechnung*, *Telefon*).
Vorgehen wie bei Company, Doku/Demo, Account und Admin: Entwurf → Freigabe → Einbau → Prüfung → Commit nur auf Auftrag.

## Regeln

- Keine Live-PDF-Erzeugung, keine Uploads ohne eigene Entscheidung (`websites/PVAD.Demo/SECURITY_AND_HOSTING.md`).
- Jede Datei ist sichtbar als „Live preview“ oder „Sample file“ gekennzeichnet.
- Spreadsheet/XLS bleibt zurückgestellt; Import und ausführbare Migration sind spätere Ausbauschritte.
- Keine erfundenen Zahlen, Versionen oder SDK-Aufrufe; Platzhalter in [ECKIGEN KLAMMERN] (z. B. `[VERSION]`, `[SDK CALL]`).
- Kopf, Fuß, Farben und Feather-Icons wie Company und Doku; synthetische Daten (Northwind Travel Desk).

## Entscheidungen (freigegeben 2026-12-13: „ja, du hast meine Freigabe für D1–D7“)

- [x] D1 → **wie empfohlen**. Name und Versprechen: „Try PVADE“ – „Pick an example, change the data and check the result.“ (empfohlen) / „Demos“ bleibt.
- [x] D2 → **wie empfohlen**. Startdemos: Rechnung (Leitdemo), mehrseitiger Bericht, PDF-Viewer mit Formular; übrige als „View example“ (empfohlen) / alle gleichrangig.
- [x] D3 → **wie empfohlen**. Ergebnisstufe: Vorschau live, Download = beim Bauen erzeugte echte PDF als „Sample file“ (empfohlen) / Live-Erzeugung sofort.
- [x] D4 → **wie empfohlen**. Extras in Version 1: Sprachumschalter (inkl. Arabisch, RTL), Belastungsproben, teilbarer Link, Code C#/JS/curl (empfohlen) / nur Grundablauf.
- [x] D5 → **wie empfohlen**. Oberfläche Englisch, Deutsch vorbereitet (empfohlen) / DE und EN sofort.
- [x] D6 → **wie empfohlen**. Musterdateien ohne Wasserzeichen (empfohlen) / „Demo“-Wasserzeichen.
- [x] D7 → **wie empfohlen**. Demo-Umfang in Wellen (empfohlen) / nur Version 1, kein Ausblick. Aufgenommen 2026-12-13 auf Wunsch des Nutzers.
  - Version 1: Rechnung, mehrseitiger Bericht, PDF-Viewer; dazu „E-Rechnung prüfen“, wenn Schritt 1 es bestätigt.
    Diagramm- und Master-Detail-Bericht werden Datensätze im Bericht-Demo statt eigener Karten.
  - Welle 2: E-Rechnung erstellen, Schwärzen (echt entfernt, per Suche belegt), Serienbrief, PDF/A prüfen,
    In PDF umwandeln (nur mitgelieferte Dateien).
  - Welle 3: Vorlage gestalten, Migration vorher/nachher, Signatur. Spreadsheet und Import bleiben zurückgestellt.
  - Startseite zeigt „Coming next“ nur für entschiedene Demos, ohne Termine und ohne Links; Prüfungen nur mit echten
    Prüfergebnissen.

## Schritte

- [x] 1 Machbarkeit prüfen (2026-12-13, siehe unten): PDF-Weg der Engine beim Bauen, Designer-PdfViewer, Designer-Übergabe, Beispielpakete.
- [x] 2 Entwurf freigeben. — Entwurf 2026-12-13, freigegeben 2026-12-13.
- [x] 3 Echte PDFs beim Bauen erzeugen, Vorschaubilder, Referenzabgleich. — 2026-12-13, siehe „Schritt 3“ unten.
- [x] 4 Rechnung vollständig (Arbeitsbereich, Kennzeichnung, Extras laut D4, Code-Paket). — 2026-12-13, siehe „Schritt 4“ unten.
- [x] 5 Bericht und PDF-Viewer. — 2026-12-13, siehe „Schritt 5“ unten.
- [x] 6 Startseite, Suche/Filter, alte `#demo/<id>`-Links, Doku-Verweise, Übergang zu Trial. — 2026-12-13, siehe „Schritt 6“ unten.
- [x] 7 Gesamtprüfung (Tastatur, Telefon, Fehler/Ausfall, Ladezeit) und Re-Review-Handoff. — 2026-12-13, siehe „Schritt 7“ unten.

## Schritt 1 – Machbarkeit (2026-12-13)

Geprüft am Code und mit einem Probe-Build im Scratchpad (keine Änderung am Repo).

| Thema | Befund | Folge |
| --- | --- | --- |
| Echte PDF aus Vorlage | `DesignJsonMapper.MapToPdfDocument(design, fontLoader)` (PVAD.WebApi/Infrastructure) rendert Designer-JSON zu PDF; derselbe Weg wie `POST api/templates/render-design`. Tabellen (`table` mit `cellData`), mehrseitige Flow-Tabellen und mehrsprachige Schriften inkl. RTL sind vorhanden. Bindungen (`binding`) füllt der Aufrufer vorher in `content`. | Machbar: kleines .NET-Werkzeug füllt `input.json` in die Vorlage und rendert. |
| Lizenz | Ohne signierte native Lizenz bricht das Rendern ab: `PvadLicenseException: A valid native license is required` (Probe, Status `PVADLIC001 Unlicensed`). Tests nutzen `tools/native-licensing/with-test-license.mjs` (synthetischer Schlüssel, isolierte Binärdateien). Laut `docs/native-library-licensing.md` sind Pack/Publish für synthetische Sitzungen gesperrt. | **Entscheidung E1 nötig.** |
| .NET SDK | `global.json` verlangt 10.0.405, lokal installiert ist 10.0.300. Probe-Build mit eigener `global.json` im Scratchpad: 0 Fehler. CI nutzt `setup-dotnet 10.0.x`. | Lokal SDK angleichen oder Werkzeug in CI laufen lassen; `global.json` bleibt unverändert. |
| E-Rechnung prüfen | `EInvoice.Validate` prüft nur die Struktur („XSD and Schematron conformance have not been evaluated“). Die volle Prüfung (`PvadEInvoiceConformanceValidator`) braucht Prüfartefakte; `PvadEInvoiceValidation:ManifestPaths` ist leer. | D7-Bedingung **nicht erfüllt**: nicht in Version 1, mit „E-Rechnung erstellen“ in Welle 2, sobald Prüfartefakte eingerichtet sind. |
| Viewer | Designer nutzt `react-pdf` (pdf.js). Die Demo ist ohne React; pdf.js (`pdfjs-dist`) kann direkt und erst bei Bedarf geladen werden; Formularfelder rendert pdf.js selbst. | Machbar; neue direkte Abhängigkeit braucht Eintrag in der Abhängigkeitsprüfung (**E2**). |
| Vorschaubilder | Lokal vorhanden: `pdftoppm` 26.04, ImageMagick 7.1. Die visuellen Werkzeuge nutzen ImageMagick. | Machbar beim Erzeugen der Musterdateien. |
| Designer-Übergabe | `auth/designer-handoff` im Account vorhanden. | Erst Welle 3 („Vorlage gestalten“). |
| Beispielpakete | `public/examples/<id>/` mit `input.json`, `output.json`, `source.js` vorhanden; acht Ordner. | Werden um Vorlage, PDF, C#-Projekt und README ergänzt. |

### Offene Entscheidungen aus Schritt 1

- [x] E1 → **a)** (freigegeben 2026-12-13: „ja, E1 a) und E2 ja, du hast meine Freigabe“). Lizenz für die Musterdateien:
  a) in einer signierten Test-Sitzung erzeugen (vorhandener Weg; erzeugt nur PDF-Dateien, keine veröffentlichten Binärdateien;
     braucht eine ausdrückliche Ausnahme von „Publish für synthetische Sitzungen gesperrt“) /
  b) mit einer echten Lizenz erzeugen, sobald Produktionsschlüssel eingerichtet sind (derzeit zurückgestellt); bis dahin keine
     Musterdatei, nur Vorschau und Code-Paket.
- [x] E2 → **ja** (freigegeben 2026-12-13). `pdfjs-dist` als direkte Abhängigkeit der Demo-Seite (wie im Designer über `react-pdf`), erst bei Bedarf geladen.

## Schritt 3 – Echte Musterdateien (2026-12-13)

- [x] `tools/demo-samples/PVAD.DemoSamples` – Konsolenprogramm mit der öffentlichen `PVAD.Pdf`-API; zugleich das Code-Paket (Code, Eingabe und Ausgabe gehören nachweisbar zusammen).
- [x] Eingaben `tools/demo-samples/input/`: Rechnung EN/DE/AR, Bericht (140 Zeilen, fester Seed), Formular. Alle Daten fiktiv, jede Datei trägt den Hinweis „Musterdatei“.
- [x] `generate.mjs`: baut in einer synthetischen nativen Testsitzung (E1 a), erzeugt PDFs, erste Seite als PNG (`pdftoppm`), Code-Paket-ZIP und `manifest.json` (SHA-256, Seitenzahl, `VERSION`, Commit). `--check` rendert neu und vergleicht Byte für Byte.
- [x] Ausgabe `websites/PVAD.Demo/public/examples/try/`: `invoice.{en,de,ar}.pdf` (je 1 Seite), `report.pdf` (5 Seiten, Kopfzeile wiederholt, „(continued)“, „Page x of y“), `form.pdf` (4 Textfelder, 2 Kontrollkästchen).
- [x] Code-Paket `pvade-demo-samples-code.zip`: `Program.cs`, Projektvorlage, README, alle Eingaben. Paket-ID und Version bleiben `[PACKAGE ID]`/`[VERSION]`, weil keine dokumentierte Paket-ID existiert.
- [x] `samples.test.mjs` (7 Tests): Manifest ↔ Dateien, Eingaben/Programm unverändert, Summen aus den Eingaben neu berechnet und im PDF-Text gefunden, ZIP-Inhalt, keine fremden Dateien.
- [x] Reproduzierbar: zwei Läufe liefern byte-identische PDFs, PNGs und ZIP. Gegenprobe: geänderte Eingabe → Test schlägt fehl.
- [x] Arabisch: Formung und Spiegelung funktionieren. Die Schrift Noto Sans Arabic enthält außer Arabisch nur Leerzeichen, Ziffern und `! , - . :`; das Programm bricht daher bei nicht darstellbaren Zeichen ab (statt leere Kästchen zu zeichnen). Arabische Daten nutzen `٪` und „من“.
- [x] Sprachwahl nur EN/DE/AR: keine CJK-Schrift im Repo, daher kein 中文.
- Lokal: `global.json` verlangt SDK 10.0.405, installiert ist 10.0.300 → Lauf über einen `dotnet`-Wrapper im Scratchpad; `global.json` unverändert.

### Befund für später

- [x] Engine: Arabischer Text wird in Anzeigereihenfolge gespeichert. Kopieren/Suchen im PDF liefert ihn rückwärts (`pdftotext`: „ةروتاف“ statt „فاتورة“). Betrifft Barrierefreiheit und Textsuche im Viewer. Engine-Änderung nur nach Freigabe.
  Behoben 2026-12-13 nach Freigabe, siehe `checklists/Try-PVADE-Fertigstellung.md`, C.
- [ ] Code-Paket: echte Paket-ID/Version eintragen, sobald dokumentiert.

## Schritt 4 – Rechnungs-Arbeitsbereich (2026-12-13)

Route `#try/invoice` (Teilen-Link `#try/invoice?s=…`); erreichbar über „Open the invoice workspace“ im Demo
„Invoice / Booking Receipt“. Galerie, Startseite und alte Links folgen in Schritt 6.

- [x] Daten wie im Entwurf: Northwind Travel Desk, BR-2026-0713, drei Positionen; dieselben JSON-Dateien
  (`tools/demo-samples/input/`) speisen Vorschau, Daten-Tab, Code-Paket und Musterdateien.
- [x] Live-Vorschau (HTML, Seitenumbruch näherungsweise, als solche gekennzeichnet), Zoom 50–150 %, Seitenzahl.
- [x] Musterdatei je Sprache (`invoice.{en,de,ar}.pdf`) mit „Sample file“ und Hinweis „Your changes are not in it.“; Code-Paket-Download.
- [x] Sprachen EN/DE/AR; Arabisch RTL, lateinische Teile per `<bdi>` isoliert; Seite selbst bleibt Englisch (D5).
- [x] Akzentfarbe (4 Farben), Belastungsproben (langer Text, 150 Positionen, leere optionale Felder).
- [x] Teilen-Link: Eingaben im URL-Fragment (nicht an den Server), geprüft auf Grenzen; kaputter Link → Standarddaten mit Hinweis.
  Alle Eingaben werden HTML-escaped.
- [x] Details: Guide, Code (C# echt aus dem Code-Paket; JavaScript/curl mit `[SDK CALL]`/`[API ENDPOINT]`), Data (JSON-Download
  im Eingabeformat des Code-Pakets, Warnung bei Zeichen außerhalb der arabischen Schrift), Limits (inkl. SHA-256 aus dem Manifest).
- [x] „Try this“-Fortschritt, Telefon: Umschalter Input/Result/Guide.
- [x] Code-Paket erweitert: Zeilenumbruch in der Beschreibung, Seitenumbruch mit wiederholtem Tabellenkopf, „Seite x von y“,
  leere optionale Felder. `generate.mjs` rendert die Belastungsdaten der Website zusätzlich durch das Programm
  (EN/DE/AR, ≥ 3 Seiten, Seitenzähler, Position 149).
- [x] `demoData.js` unverändert gelassen (Fingerabdruck der Doku-Pflege); der Verweis steht in `renderers.js`.
- Prüfungen: Demo-Unit 16, Musterdateien 7, `--check` byte-gleich, Browser (Demo/Doku/Arbeitsbereich) 62 bestanden,
  Doku-Prüfung 147, Company 93, Documentation 79, Build ok, `git diff --check` sauber.
  `websites/shared/statusPages.test.js` braucht `--experimental-strip-types` (vorbestehend, nicht Teil dieser Änderung).

### Offen aus Schritt 4

- [x] Schritt 6: Doku-Pflege für `demoData.js` – nicht nötig, `demoData.js` blieb unverändert (Startseiten-Daten in `src/try/startPage.js`); Doku-Prüfung 153 bestanden.
- [ ] Datumsfeld zeigt das Format der Browser-Sprache (z. B. 07/13/2026); die Vorschau nutzt das Format der Dokumentsprache.

## Schritt 5 – Bericht und PDF-Viewer (2026-12-13)

- [x] Bericht `#try/report?d=<orders|grouped|chart>&s=<short|long>`: drei Datensätze (alle Aufträge; nach Region gruppiert
  mit Zwischensummen = Master-Detail; Diagramm mit Übersicht) × zwei Größen (40/400 Aufträge). Alle sechs sind echte
  Musterdateien; „What to check“ je Datensatz; Code-Reiter zeigt die Methode aus `Program.cs` (Ausschnitt im Manifest).
- [x] Diagramm: mit Seitenzeichenbefehlen (Rechtecke, Text) gezeichnet – PVAD.Pdf hat kein Diagramm-Element; so auch beschriftet.
- [x] Viewer `#try/viewer?f=<form|report|invoice>`: pdf.js mit Seitenwechsel, Zoom, Suche (Treffer markiert), Formularfeldern;
  „Form data“ liest die Werte live; „Download filled PDF“ speichert per pdf.js im Browser; „Reset fields“.
- [x] Galerie: „Master-detail report“, „Chart report“ und „PDF viewer annotations/forms“ verlinken auf die neuen Demos
  (Verweise in `renderers.js`, `demoData.js` unverändert).
- [x] E2 umgesetzt: pdf.js = die gesperrte Designer-Installation (`pvad-designer/package-lock.json`, pdfjs-dist 5.4.296,
  Apache-2.0) per Vite-Alias; erst bei Bedarf geladen. Keine zweite Installation, keine CI-Änderung; ein Test sichert das ab.
- [x] Musterdateien jetzt 10 (3 Rechnungen, 6 Berichte, Formular), komprimierte Inhaltsströme, zusammen 2,7 MB.
- [x] Fehlerfall: PDF nicht ladbar → Hinweis mit Download-Link statt leerem Viewer.
- Prüfungen: Demo-Unit 20, Musterdateien 8, `--check` byte-gleich (10 Dateien), Browser 73 bestanden (Demo, Doku,
  Rechnung, Bericht/Viewer; Desktop und Telefon), Doku-Prüfung 151, Company/Documentation ohne Fehler, Build ok,
  Viewer im Produktions-Build geprüft (6 Formularfelder, keine Fehler).
- Die 502-Meldungen im Browser kommen von der Telemetrie (`/api/pvad/v1/telemetry/browser`), wenn die API lokal nicht läuft –
  auch in der unveränderten Galerie; nicht Teil dieses Schritts.

## Schritt 6 – Startseite und alte Links (2026-12-13)

- [x] Neue Startseite „Try PVADE“ (`src/try/startPage.js`) nach Tafel *Startseite*: Hero mit Versprechen (D1), echtes
  Vorschaubild der Musterrechnung mit „Sample file“; „How do you want to start?“ (drei Wege); „Examples“ mit Aufgaben-Filter
  (All, Create a PDF, Check a PDF, Compare a migration, Spreadsheet – mit Anzahl) und Suche („Search tasks and formats“,
  mehrere Wörter), leeres Ergebnis mit „Show all examples“.
- [x] Karten: drei „Interactive“ (Rechnung, Bericht, PDF prüfen/ausfüllen; Bilder = echte Vorschaubilder der Musterdateien) und
  zwei „View example“ (Spreadsheet, Provider-Migration, Texte aus `demoData.js`). Keine Karte „E-Rechnung prüfen“ (Schritt 1: Welle 2).
- [x] „Coming next“: fünf Demos der Welle 2, ohne Termine und Links (D7).
- [x] Entwickler-Abschnitt: Inhalt des Code-Pakets wie im ZIP (`Program.cs`, `PVAD.DemoSamples.csproj`, `README.md`,
  `input/*.json`; kein „invoice.template“ wie im Entwurf, weil es keine gibt), Download, Link zur Integrationsanleitung
  (`#code-path`). Ein Test gleicht die Liste mit dem ZIP-Verzeichnis ab.
- [x] Übergang zu Trial: gemeinsamer Abschluss `renderTrialCallout()` wie auf Company/Doku (Texte unverändert).
- [x] Alte Links: `#demo/booking-receipt` → `#try/invoice`, `master-detail-report` → `#try/report?d=grouped&s=short`,
  `chart-report` → `#try/report?d=chart&s=short`, `pdf-viewer-annotations-forms` → `#try/viewer` (per `replaceState`,
  Zurück bleibt nutzbar). `#demo/spreadsheet-import-export` und `#demo/provider-migration-examples` sind eigene
  „View example“-Seiten mit Hinweis „not connected to the live runtime“. Geplante/unbekannte → „Example not found“.
  Doku (`PVAD.Documentation/src/main.js`) und Company verlinken weiter `#demo/<id>` und funktionieren dadurch unverändert.
- [x] Name (D1): Seitentitel „PVADE | Try PVADE“ (Markenregel: Titel beginnt mit PVADE), Unterseiten „<Titel> | Try PVADE“,
  Meta-Beschreibung neu, Fehlerseiten „Try PVADE“. Navigation heißt weiter „Demos“.
- [x] Alte Galerie, Buchungsformular, `state.js` und deren CSS entfernt; Feather-Icon `edit` ergänzt.
- [x] Code-Paket-README korrigiert (nannte noch `report.pdf` statt der sechs Berichtsdateien); ZIP und Manifest neu erzeugt,
  PDFs byte-gleich.
- [x] `websites/shared/brand.test.js` überspringt im Arbeitsbaum gelöschte, noch versionierte Dateien (sonst Fehler bis zum Commit).
- Prüfungen: Demo-Unit 22, Musterdateien 8, `--check` byte-gleich, Browser 73 bestanden (Startseite, alte Links,
  View-example-Seite, Filter/Suche, Telefon), Doku-Prüfung 153, Company 93, Documentation 79, Shared 41
  (mit `--experimental-strip-types`), Build ok (Hauptbundle 117 KB), `git diff --check` sauber.

### Offen aus Schritt 6

- [x] Doku und Company auf die neuen Adressen umgestellt (2026-12-13), siehe „Nach Schritt 7 – Links in Doku und Company“.

## Schritt 7 – Gesamtprüfung und Re-Review-Handoff (2026-12-13)

Handoff: `checklists/Try-PVADE-Review-AI-Handoff.md` (Umfang, Prüfschwerpunkte, Messwerte, Grenzen, offene Entscheidungen).

- [x] Barrierefreiheit: axe WCAG 2.1 A/AA auf allen Seiten (Desktop + Telefon). Zwei Befunde behoben:
  PDF-Formularfelder ohne Namen (`aria-label` aus `/TU`; `form.pdf` trägt jetzt die sichtbaren Beschriftungen als `/TU`) und
  Link im Fließtext nur farblich erkennbar (unterstrichen). Als e2e-Test aufgenommen.
- [x] Tastatur: Reihenfolge der Startseite logisch, Fokus überall sichtbar; Fokus auf `h1` nach Seitenwechsel.
- [x] Telefon (iPhone 13): kein seitlicher Überlauf auf allen Seiten.
- [x] Fehler/Ausfall: fehlendes Manifest (Code-Reiter meldete endlos „Loading the code…“ → behoben, Test), pdf.js gesperrt,
  offline, Bilder fehlen, ohne JavaScript (leere Seite → `<noscript>` mit Musterdateien, Test).
- [x] Ladezeit gemessen (Tabelle im Handoff): Start/Rechnung < 1 s erste Darstellung unter Slow 4G; Bericht/Viewer ca. 5 s
  bis zur ersten PDF-Seite.
- Prüfungen: Browser 77 bestanden, Demo-Unit 23, Musterdateien 9 (`--check` byte-gleich), Doku-Prüfung 154,
  Company 93, Documentation 79, Shared 41, Build ok, `git diff --check` sauber.

## Nach Schritt 7 – Tests in CI (2026-12-13)

Auftrag: „ja, nimm die Demo- und Musterdatei-Tests in die CI auf“.

- [x] `.github/workflows/ci.yml`, Job `frontend`, neuer Schritt „Test Demo and its sample files“ nach den Website-Tests:
  installiert `poppler-utils` und `unzip`, führt `npm --prefix websites/PVAD.Demo test` und
  `tools/demo-samples/samples.test.mjs` aus; wird ein Test übersprungen (fehlendes Werkzeug), schlägt der Schritt fehl.
- [x] Lokal nachgestellt mit `bash -eo pipefail`: mit Poppler grün, ohne Poppler rot („skip detected“). YAML mit js-yaml geparst.
- [x] Doku-Pflege: `ci.yml` steht im Umfang von `migrate-documentation-map`, `INV-08`, `INV-09`. Inhaltlich keine Doku betroffen
  (der Doku-Schritt ist unverändert); neuer Nachweis mit Befehlen, Datum, Umgebung und Umfang, alte Nachweise erhalten.
- Bleibt lokal: `generate.mjs --check` (braucht .NET-SDK und native Testsitzung) und die Sites-Browser-Suite.
- Prüfungen: Konfigurations-/Workflow-Tests 213, Doku-Prüfung 154, Abhängigkeitsprüfung gültig (vorbestehend 1 Blocker).

## Nach Schritt 7 – Links in Doku und Company (2026-12-13)

Auftrag: „ja, stelle Doku und Company auf die neuen Adressen um“.

- [x] Gemeinsame Zuordnung `websites/shared/demoRoutes.js` (alte Beispiel-ID → neue Adresse); Demo (`legacyRoutes`),
  Company (vier „Open demo“-Stellen) und die Doku-Beispielkarten nutzen sie.
- [x] Doku: feste Links als Literale auf `#try/invoice`, `#try/report?d=grouped|chart&s=short`, `#try/viewer`;
  Spreadsheet und Provider-Migration bleiben `#demo/<id>` („View example“). „Booking receipt demo“ heißt „Invoice demo“.
- [x] Vorbestehend kaputt behoben: zwei Doku-Links auf die geplante, nicht öffentliche Importer-Demo endeten auf
  „Example not found“. Verweis „Importer demo“ entfernt; Kochbuch „Import/export“ öffnet die Importer-Produktseite
  (wie Company „Import“ nach Entscheidung L).
- [x] Test `websites/PVAD.Demo/tests/demo-links.test.js` (läuft in CI): jede Demo-Adresse in Doku und Company öffnet eine
  echte Demo (Datensatz/Größe/Datei geprüft); Gegenprobe mit falschem Datensatz schlägt fehl.
- [x] Doku-Pflege nach Skill: `inventory-current.mjs` stellt `demoRoute` in der Sandbox bereit und erfasst `demoRoutes.js`
  als Quelle; Inventar und Zuordnung neu erzeugt (Diff: nur Demo-Links, Beschriftung, Zeilennummern). Katalog-IDs der
  Beispiele (`demo:<id>`) bleiben stabil. 28 Aufgaben mit `PVAD.Documentation/src/main.js` im Umfang: neuer Fingerabdruck
  und neuer Nachweis, Status und alte Nachweise unverändert.
- Prüfungen: Doku-Prüfung 156, Browser Sites 77 + Company 48 bestanden, Demo-Unit 25, Company 93, Documentation 79,
  Shared 41, Builds Demo/Company/Documentation ok, `git diff --check` sauber.

