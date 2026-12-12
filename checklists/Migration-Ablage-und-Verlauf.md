# Migration – Ablagefläche und Verlauf

## Ziel

Auf der Migrationsübersicht eine Datei ablegen oder Code einfügen: PVAD erkennt Quelle und Framework und führt direkt in
den Arbeitsbereich oder zur Freigabe-Anfrage. Darunter die letzten Migrationen zum erneuten Öffnen.

## Entscheidungen

- [x] Verlauf nur im Browser (2026-12-01): Quellcode der Kunden bleibt auf dem Gerät, keine neue Servertabelle.
      Getrennt pro Nutzer und Organisation, höchstens 10 Einträge, Quelltext bis 200 KB; wird beim Abmelden bzw.
      Organisationswechsel gelöscht. Registriert in `product-metadata/browser-storage.json`.

## Umfang

- [x] Erkennung: C#-`using`-Namensräume je Framework (PDF, Tabellen, DevExpress-Berichte), Dateiendungen aus dem Katalog,
      JSON-Inhalt (Nutrient Instant JSON vs. ActiveReports JS). Mehrdeutig oder unbekannt → Auswahl.
- [x] Ablagefläche: Datei ablegen, Datei wählen, Code einfügen (Strg/Cmd+V).
- [x] Ergebnis: erkannte Quelle mit Bereich; freigegeben → „Im Arbeitsbereich öffnen“ (Quelle wird übergeben);
      nicht freigegeben → Freigabe für dieses Framework anfordern; ohne Rolle → Hinweis.
- [x] Übergabe an den Arbeitsbereich über `documentHandoff` (nutzergebunden, 5 Minuten).
- [x] Verlauf: nach jeder erfolgreichen Umwandlung; Liste mit Quelle, Framework, Ergebnis, Zeit; Öffnen, Entfernen, Leeren.
- [x] Texte in 6 Sprachen, Jest und Playwright.

## Stand (2026-12-01)

- Neu: `src/features/migrations/detectSource.ts`, `migrationHistory.ts`, `sourceHandoff.ts`,
  `src/components/Migrations/MigrationDropZone.tsx`, `MigrationHistoryList.tsx`; Arbeitsbereich übernimmt die Quelle
  und schreibt den Verlauf; Verlauf wird mit dem übrigen Mandantenzustand beim Abmelden gelöscht.
- Speicher registriert: `designer.migration-history` (localStorage) und `pvad_migration_source_handoff` (sessionStorage).
  Der Speicher-Validator meldet dieselben 8 Altfehler wie vorher (fremde Dateien), keinen neuen.
- Tests: Jest 1246/1246 (neu: Erkennung, Verlauf, Ablagefläche, Übergabe), Playwright 69 bestanden / 39 übersprungen.

## Später

- [ ] Serverseitiger Verlauf (z. B. für mehrere Geräte), falls gewünscht.
- [ ] Erkennung weiterer Inhalte ohne Endung (z. B. eingefügtes Bericht-XML) über den Server-Detektor `auto`.
