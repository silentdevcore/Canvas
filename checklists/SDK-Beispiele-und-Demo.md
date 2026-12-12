# SDK-Beispiele und Demo-Projekt

## Ziel

Ein durchgehender Beispielkatalog für PVAD: dieselben Szenarien als lauffähiges .NET-Demo-Projekt
(eingebettete Engine) und als SDK-Beispiele für die REST-Clients. Das Demo-Projekt `samples/PVAD.Demo` deckt
jeden Bereich von PVAD einzeln und ausführlich ab; Doku, Demo-Website und SDK-Beispiele verweisen auf denselben Code.

## Ausgangslage (Stand 2026-12-01)

- `samples/PVAD.Demo` ist ein einzelnes `Program.cs` (922 Zeilen, Top-Level-Code) und nutzt nur `PVAD.Pdf` /
  `PVAD.Generator`: Zeichnen, Text, Seiten, Viewer-Einstellungen. Am Ende steht ein auskommentierter „Generated sample“-Block.
  `config/renderer.{pdf,word,sheet}.json` liegen bei, werden aber nicht gezeigt.
- Die Demo-Website `websites/PVAD.Demo` hat 8 statische Demo-Karten mit Beispieldateien unter `public/examples/<id>/`;
  sie verweist nicht auf das Demo-Projekt.
- SDKs: alle Sprach-Checklisten (`PVAD.Java-SDK.md`, `PVAD.TypeScript-JavaScript-SDK.md`, `PVAD.Python-SDK.md`,
  `PVAD.CSharp-REST-SDK.md`, `PVAD.Go-SDK.md`, `PVAD.PHP-SDK.md`, `PVAD.PowerShell-SDK.md`) und die
  `PVAD.SDK-Roadmap.md` sind noch komplett offen. Es gibt noch kein veröffentlichtes SDK-Paket.
- `docs/schema/openapi.json`: `TemplateRenderRequest` kennt `languages` noch nicht; `diagnostics.dataIssues` und der Header
  `X-Pvad-Data-Issues` fehlen ebenfalls (Datenbindung Phase 3).
- `tools/PVAD.Mcp` ruft noch `/api/templates/render-design` statt der kanonischen Route unter `/api/pvad/v1` auf.

## Entscheidungen (offen, vor Phase 1 klären)

- [ ] Form des Demo-Projekts: eine Konsolen-App mit Bereichsauswahl (`dotnet run -- pdf/forms`) **oder** ein Projekt je Bereich
      unter `samples/`. Vorschlag: eine App, je Bereich ein Ordner und eine Klasse, gemeinsame Beispieldaten.
- [ ] Reihenfolge der SDK-Sprachen für Beispiele: laut Roadmap Java → TypeScript/JavaScript → Python, dann C# REST, Go, PHP, PowerShell.
- [ ] Beispiele vor den SDK-Paketen: zunächst als reine HTTP-Beispiele (curl + jeweilige Standard-HTTP-Bibliothek) oder erst
      nach dem ersten generierten Client.
- [ ] Lizenz im Demo-Projekt: wie die native Lizenz lokal und in CI aktiviert wird (Testlizenz, Umgebungsvariable).

## Phase 1 – Vertrag und Grundlage

- [ ] OpenAPI ergänzen: `TemplateRenderRequest.languages`, `diagnostics.dataIssues` (`language`, `kind`, `path`, `elementId`),
      Header `X-Pvad-Data-Issues`, Antwort ZIP bei mehreren Sprachen.
- [ ] MCP-Server auf `/api/pvad/v1/templates/render(/async)` umstellen.
- [ ] Gemeinsamer Beispieldaten-Ordner `samples/data/`: Rechnung, Angebot (mehrsprachig de/en/ar), Bestellliste, Bericht mit
      Gruppen, Tabelle für Spreadsheet, Beispiel-Dateien für Importer, Quellcode für Code-Migrationen, Berichte für Report-Migrationen.
- [ ] Einheitlicher Ausgabeordner `samples/PVAD.Demo/output/<bereich>/` (in `.gitignore`).
- [ ] Szenario-Katalog `samples/catalog.json`: id, Bereich, Titel, Beschreibung, Demo-Klasse, SDK-Beispiele je Sprache,
      Doku-Anker, Demo-Website-Karte. Eine Quelle für Doku, Website und Tests.

## Phase 2 – Demo-Projekt umbauen

- [ ] `Program.cs` auf Bereichsauswahl umstellen: `dotnet run` listet die Bereiche, `dotnet run -- <bereich>` oder `all`.
- [ ] Vorhandenen Code nach Themen in Bereichsklassen aufteilen; nichts geht verloren.
- [ ] Auskommentierten „Generated sample“-Block entfernen oder als eigenes Beispiel „Designer-Code-Export“ aufnehmen.
- [ ] Jede Bereichsklasse: kurze Erklärung im Kopf, Konsolenausgabe mit Pfad der erzeugten Datei, Code-Regionen
      (`#region snippet:<id>`), die die Doku direkt übernimmt.
- [ ] README im Demo-Projekt: Voraussetzungen, Lizenz, Aufruf, Übersicht aller Bereiche.

## Phase 3 – Bereiche im Demo-Projekt

### PVADP – PDF erzeugen
- [ ] Grundlagen: Dokument, Seiten, Formate, Drehung, Seitenränder (Crop/Bleed/Trim), Dokument-Infos, Viewer-Einstellungen.
- [ ] Grafik: Linien, Formen, Farben (RGB/CMYK/Grau), Transformationen, Linienenden und -verbindungen.
- [ ] Text und Fluss: Absätze, Ausrichtung, Fließtext über Seiten, Listen, Kopf-/Fußzeilen, Seitenzahlen, gerade/ungerade Seiten.
- [ ] Bilder: Einpassen, Skalieren, Formate.
- [ ] Schriften und Sprachen: eingebettete Noto-Schriften, Arabisch/Hebräisch (RTL), CJK, gemischte Richtungen.
- [ ] Navigation: Lesezeichen, benannte Ziele, Links, Abschnitte.
- [ ] Formulare: Textfeld, mehrzeilig, Checkbox, Radiogruppe, Liste, Combobox, Button.
- [ ] Sicherheit: Passwort-Verschlüsselung, Zertifikats-Verschlüsselung, Berechtigungen.
- [ ] Barrierefreiheit und Compliance: Tags, Alternativtexte, PDF/UA- und PDF/A-Profile, Preflight-Bericht ausgeben,
      eingebettete Dateien (Associated Files).
- [ ] Diagnose: `PdfGenerationDiagnostics` lesen und ausgeben.

### Designer-Vorlagen und Datenbindung
- [ ] Gespeicherte Designer-Vorlage (Design-JSON) laden und als PDF ausgeben.
- [ ] Platzhalter, `doc.`-Werte, Formate (`date`, `number`, `currency`, `upper`, `lower`).
- [ ] Mehrsprachig: übersetzte Werte, Fallback auf Standardsprache, `dataOverrides`, ein PDF je Sprache.
- [ ] Wiederholung: Elemente je Listeneintrag, Tabellenzeilen aus Liste (`rowTemplateMode`), Gruppen und Summen.
- [ ] Bedingungen und Ausdrücke (`visibleExpression`, `expression`, `$iif`, `$sum`).
- [ ] Datenprüfung: `ValidateData` ausgeben (`missing`, `untranslated`, `type`, `list`) inkl. Prüfung gegen die Feldtypen.
- [ ] JSON-Schema aus dem Designer exportieren und die Nutzdaten dagegen prüfen.

### Weitere Ausgabeformate
- [ ] Dieselbe Vorlage als Word, ODT, HTML, SVG und Markdown; `config/renderer.*.json` erklären und nutzen.

### E-Rechnung
- [ ] ZUGFeRD/Factur-X (PDF/A-3 mit XML) und XRechnung erzeugen, Ergebnis prüfen.

### PVADS – Spreadsheet
- [ ] `CanvasWorkbook` Fluent API: Blätter, Zellen, Formeln, Formate, Zusammenführen, Bedingte Formatierung.
- [ ] Serverseitige Berechnung, Rendern als PDF/HTML/PNG.
- [ ] `.xlsx`, `.xls` (NPOI), CSV lesen und schreiben; Canvas Workbook JSON.
- [ ] Datenbefüllung über Vorlage.

### Import
- [ ] DOCX, DOC, ODT, PPTX, PDF, Markdown, SVG, Bild (inkl. OCR) in ein Design importieren und als PDF ausgeben.
- [ ] Importdiagnosen anzeigen; Diagrammerkennung im PDF.

### Migration
- [ ] Code-Migration PDF: je Anbieter ein Vorher-/Nachher-Beispiel (17 Anbieter unter `src/Migrations/PDF`).
- [ ] Code-Migration Spreadsheet: je Anbieter ein Vorher-/Nachher-Beispiel (8 Anbieter).
- [ ] Report-Designer-Migration: je Format ein Beispielbericht → Designer-Vorlage → PDF (8 Formate).
- [ ] Viewer-Migration (Nutrient).

### Server, Lizenz und Integration
- [ ] Native Lizenz aktivieren und Status ausgeben; verständliche Meldung ohne Lizenz.
- [ ] REST-Aufrufe gegen einen laufenden Server: Vorlage rendern (sync/async), Job abfragen, Webhook empfangen.
- [ ] Code-Workspace-API: laden, prüfen, ausführen.

## Phase 4 – SDK-Beispiele je Sprache

Für jede Sprache dieselben Szenarien aus dem Katalog, jeweils lauffähig mit README und Testlauf gegen einen lokalen Server.

- [ ] Gemeinsame Basis: Konfiguration (`baseUrl`, Token), Fehlerbehandlung (Problem Details, 401/403/503 Lizenz),
      Zeitlimits, Download von Binärdaten.
- [ ] Szenario „Vorlage mit Daten rendern“: sync mit `X-Pvad-Data-Issues`, async mit Job-Abfrage und `diagnostics.dataIssues`,
      mehrere Sprachen als ZIP entpacken.
- [ ] Szenario „Daten gegen das exportierte JSON-Schema prüfen“ vor dem Rendern.
- [ ] Szenario „Design-JSON direkt rendern“ (PDF, Word, weitere Formate).
- [ ] Szenario Spreadsheet: Workbook JSON senden, berechnen, als XLSX/PDF laden.
- [ ] Szenario Import: Datei hochladen, Design zurückbekommen.
- [ ] Szenario Migration: Quellcode oder Bericht senden, Ergebnis und Hinweise lesen.
- [ ] Szenario Webhook: Job-Ende empfangen und Signatur prüfen.
- [ ] Sprachen: [ ] Java [ ] TypeScript/JavaScript [ ] Python [ ] C# REST [ ] Go [ ] PHP [ ] PowerShell [ ] curl.
- [ ] Jede Sprach-Checkliste (`PVAD.<Sprache>-SDK.md`) verweist auf ihre Beispiele.

## Phase 5 – Doku und Demo-Website

- [ ] Doku-Snippets aus den Code-Regionen des Demo-Projekts und der SDK-Beispiele erzeugen, nicht von Hand pflegen.
- [ ] Designer-Doku (`DocsPage`) und Doku-Website: je Bereich Link auf Demo-Klasse und SDK-Beispiele.
- [ ] Demo-Website: Karten aus `samples/catalog.json`; neue Karten für Datenbindung/Mehrsprachigkeit, E-Rechnung,
      Compliance/Sicherheit, Formulare, Ausgabeformate, Import je Format.
- [ ] Jede Karte: „Code ansehen“ (Demo-Projekt), SDK-Tabs je Sprache, erzeugte Beispieldatei zum Herunterladen.

## Phase 6 – Qualität

- [ ] CI baut das Demo-Projekt und führt `dotnet run -- all` aus (mit Testlizenz).
- [ ] Jede erzeugte PDF wird geprüft (öffnet, Preflight für PDF/A/UA-Beispiele, Seitenzahl, erwarteter Text).
- [ ] SDK-Beispiele laufen in CI gegen einen Test-Server.
- [ ] Test prüft, dass jeder Katalogeintrag Demo-Klasse, Doku-Anker und mindestens ein SDK-Beispiel hat.
- [ ] Keine alten Namen (Canvas/Former-Name-Allowlist) in Beispielen.
