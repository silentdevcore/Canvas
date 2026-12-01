# Migration – Hinweis → Quellzeile

## Ziel

Jeder Hinweis einer Umwandlung, der sich auf eine Stelle im Quellcode bezieht, trägt Zeile (und Endzeile). Im Arbeitsbereich
zeigt der Hinweis „Zeile N“; ein Klick markiert die Stelle im Quell-Editor. Hinweise ohne Ort bleiben allgemeine Hinweise.

## Ansatz

- `MigrationDiagnostic` erhält `Line`/`EndLine`. Sie werden beim Erzeugen aus einem umgebenden Quellort übernommen
  (`MigrationSourceScope`), sodass die rund 370 Erzeugungsstellen unverändert bleiben.
- C#-Konverter (16 PDF, 8 Tabellen): gemeinsame Basis `LocatingCSharpSyntaxRewriter` setzt den Ort der gerade besuchten
  Anweisung (nur Knoten aus dem Original-Syntaxbaum).
- Berichtskonverter (8 Formate, XML/JSON): Ort des gerade verarbeiteten Elements, soweit der Parser Zeileninformationen liefert.

## Umfang

- [x] Abstractions: `MigrationSourceScope`, `MigrationDiagnostic.Line/EndLine`.
- [x] Roslyn: `LocatingCSharpSyntaxRewriter`; alle 24 C#-Konverter darauf umgestellt.
- [x] Berichtskonverter mit Zeileninformation.
- [x] WebApi: Zeilen in `MigrationDiagnostic`-Record, allen Umwandlungen und `MigrationDiagnosticResponse`; OpenAPI.
- [x] Designer: „Zeile N“ an Hinweisen, Klick markiert die Stelle im Quell-Editor, Markierungen im Editor nach dem Umwandeln,
      deaktiviert bei geänderter Quelle.
- [x] Tests: Abstractions/Roslyn (Zeilen stimmen), API-Antwort, Jest, Playwright.

## Stand (2026-12-01)

- Abstractions: `MigrationSourceScope` (nicht `MigrationSourceLocation` – der Name ist für PDF-Trust-Evidenz belegt),
  `MigrationDiagnostic.Line/EndLine` übernehmen den aktiven Ort beim Erzeugen.
- Roslyn: `LocatingCSharpSyntaxRewriter`; alle 24 C#-Konverter erben davon. 10 Konverter, die Anweisungen in einer eigenen
  Schleife umwandeln, rufen dort `LocateAt(member)` auf. PDF-Trust-Hinweise nutzen die Evidenz-Position bzw. die erste
  Zeile mit dem gemeldeten API-Namen.
- Berichte: `ReportDiagnosticLocator` sucht die eindeutige Deklaration des im Hinweis genannten Elementnamens
  (`Name="…"`, `<Name>…</Name>`, `"name": "…"`, `key="…"`, C#: `class …`, `this.… = new`); mehrdeutige Namen bleiben ohne Zeile.
- Abdeckung mit den Designer-Beispielen: PDF-Code 128/138 Hinweise mit Zeile, Tabellen alle ortsbezogenen,
  Berichte 49/51; ohne Zeile bleiben echte Gesamthinweise (z. B. Paket-/Index-Hinweise, mehrdeutiger Berichtsname).
- WebApi: `MigrationDiagnostic`/`MigrationDiagnosticResponse` mit `line`/`endLine`; OpenAPI ergänzt.
  Nutrient-Viewer-Hinweise (JS/Instant JSON) haben weiterhin keine Zeilen.
- Designer: Hinweise sortiert (Gesamthinweise zuerst, dann Quellreihenfolge), Knopf „Zeile N“/„Zeilen N–M“ springt in den
  Quell-Editor und markiert die Stelle; farbige Randmarken im Editor; bei geänderter Quelle oder Binärpaket deaktiviert.
- Tests (mit `node tools/native-licensing/test-session.mjs exec -- dotnet test …`): alle 36 Migrations-Testprojekte grün
  (neu: `MigrationDiagnosticLineTests`, `ReportDiagnosticLineTests`), Api-Tests Migration/OpenAPI 181 bestanden;
  Jest 1246/1246, Playwright 69 bestanden / 39 übersprungen.
- Ohne Testlizenz-Sitzung schlagen die Konverter-Tests in dieser Umgebung grundsätzlich fehl (keine native Lizenz) –
  das war schon vorher so.

## Später

- [x] Nutrient-Viewer-Hinweise mit Zeilen (2026-12-01):
      - JavaScript: Zeilen aus den Esprima-Knoten (Eigenschaft, Array-Eintrag, Event-Registrierung); Normalisierungs-Hinweise
        (Dokument, Lizenzschlüssel, Server-Authentifizierung, Toolbar, Prüf-Schlüssel) zeigen auf den betreffenden
        Konfigurationsschlüssel; Trust-Hinweise auf die erste Zeile mit dem erkannten Stichwort.
      - Instant JSON: `InstantJsonLineMap` (Utf8JsonReader) liefert Zeilenbereiche je Eintrag in `annotations`, `formFields`,
        `formFieldValues` und je oberster Eigenschaft (`comments`, `attachments`).
      - TypeScript bewusst ohne Zeilen: Der Konverter parst die Compiler-Ausgabe, deren Zeilen nicht verlässlich zum Original passen.
      - `NutrientViewerDiagnostic` hat optional `Line`/`EndLine`; alle Viewer-Antworten der API reichen sie durch.
      - Tests: `NutrientViewerDiagnosticLineTests` (3), Viewer-Tests 27/27, Api-Tests Nutrient/Viewer/Migration 199 bestanden.
- [ ] Spaltenangaben, falls Hinweise innerhalb langer Zeilen genauer zeigen sollen.
