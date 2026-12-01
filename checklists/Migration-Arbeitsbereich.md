# Migration – Arbeitsbereich

## Ziel

Der Arbeitsbereich der Code- und Report-Migration folgt dem Artboard `MigrationWorkspace` (Design-Artefakt, Version 32):
ein klarer Ablauf Quelle → Umwandeln → Prüfen & übernehmen, ein einziger Umwandeln-Schritt inklusive Vorschau,
eine Zusammenfassung des Ergebnisses und Ressourcen als Liste statt JSON.

## Umfang

- [x] Schrittleiste im Kopf (Quelle, Umwandeln, Prüfen & übernehmen) mit aktuellem Stand.
- [x] Framework-Auswahl als Dropdown im Quellbereich statt eigener Anbieter-Spalte; nur freigegebene Frameworks.
- [x] Quelle: Datei wählen und Datei ablegen (Drag & Drop) für alle Arten, Beispiel laden, leerer Zustand mit Hinweis,
      Fußzeile mit Dateiname bzw. Zeilenzahl.
- [x] Ein Knopf „Umwandeln“ (auch Strg/Cmd+Enter): wandelt um und erzeugt direkt die Vorschau; kein getrennter Vorschau-Knopf.
- [x] Ergebnis-Status: „Umgewandelt · Vorschau aktuell“ bzw. „Quelle geändert – erneut umwandeln“.
- [x] Zusammenfassung: übertragen, zu prüfen, nicht übernommen, Dauer.
- [x] Tabs Vorschau / PVAD-Code / Vergleich / Hinweise (Vergleich ersetzt den Diff-Schalter; nur bei Code).
- [x] Report-Migration: Bilder und Ressourcen als Liste (Schlüssel + Datei) statt JSON-Feld „Resource overrides“.
- [x] Aktionen: Kopieren, Herunterladen, Im PDF-Viewer öffnen, Im Designer öffnen (Report).
- [x] Texte in allen 6 Sprachen.
- [x] Tests: Jest (Provider-Rechte, Download, neuer Ablauf), Playwright-Ablauf, `account-designer-flow` auf neue Bedienung angepasst.

## Stand (2026-12-01)

- Umgesetzt in `pvad-designer/src/pages/MigrationsPage.tsx` und `src/styles/migrations.css`; Texte in 6 Sprachen
  (veraltete Schlüssel für Vorschau-Knopf, Diff-Schalter, Anbietersuche und Resource-JSON entfernt).
- Tests: Typprüfung sauber, Jest 1230/1230 (neu `migrationWorkspace.test.tsx`), Playwright 67 bestanden / 39 übersprungen
  (neu: Arbeitsbereich auf Desktop und Mobil).
- `e2e/account-designer-flow.spec.ts` (läuft gegen einen echten Server mit nativer Lizenz) ist auf Dropdown und
  „Umwandeln inkl. Vorschau“ umgestellt, hier aber nicht ausgeführt.

## Bewusst später

- [ ] Hinweis → Quellzeile: Die Konverter liefern Hinweise ohne Zeilennummer. Dafür braucht `MigrationDiagnostic`
      eine Zeilenangabe, die jeder Konverter (PDF 16, Tabellen 8, Berichte 8, Viewer) setzt.
- [ ] Erkennung fehlender Bilder im Bericht (Server muss Bildreferenzen melden).
- [ ] Verlauf der letzten Migrationen (Entscheidung Browser/Server offen).
