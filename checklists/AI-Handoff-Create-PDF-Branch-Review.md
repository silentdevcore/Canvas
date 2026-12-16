# AI-Handoff: Create-PDF-Branch bereinigen und abschließen

Stand: 2026-12-15. Grundlage: unabhängiges Review des gesamten Änderungsumfangs auf
`feature/create-pdf-workspace-redesign`, HEAD `874c8f1973e8d6db0a06b98c32ccaab3c3e1d3c9`.

## Auftrag und Grenzen

Dieses Handoff bereitet die Behebung der Review-Befunde und die Prüfung offener Arbeiten vor.
Es ist keine Freigabe für Commit, Push, tatsächlichen Merge, Release oder Deployment.
Die nächste AI soll nach Beauftragung die Fehler korrigieren, sinnvoll testen und einen überprüfbaren
Integrationsstand vorbereiten. Nicht bei einem Maßnahmenvorschlag stehen bleiben.

- Repository: `/Users/mannheimer/Development/Codes/Canvas`.
- Worktree: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`.
- Vergleichsbasis des Reviews: lokaler `develop`, `48ebc511`; kein Fetch im Review.
- Worktree am Review-Ende sauber. Die zuvor uncommittete Demo-CSS-Änderung steckt in `874c8f19`.
- Vor Beginn HEAD, Status, Worktrees und Basis neu prüfen; parallel entstandene Änderungen erhalten.
- Kein Reset, Clean, Force-Push oder ungefragtes Stash. Keine pauschale Übernahme einer Konfliktseite.
- Repository-Anweisungen sowie `.agents/skills/pvad-release-author/SKILL.md` und bei Dokumentationsänderungen
  `.agents/skills/pvad-documentation-maintainer/SKILL.md` anwenden.
- Keine neuen OCR-Engines, Container-Elementtypen oder sonstigen Ausbauvorhaben aus Vorschlagsdokumenten ableiten.
- Cloudanbieter, Produktionsschlüssel und produktive Bereitstellung bleiben bewusst zurückgestellt.
- Nur synthetische Testdaten und temporäre Testlizenzen; keine bestehenden Kundendaten verändern.
- Benutzer-Ports 5173–5178 und 5086 freihalten; vorhandene Testkonfigurationen verwenden.

## Belege und Einstieg

Das ausführliche Review und Logs liegen lokal unter
`artifacts/reviews/full-branch/REVIEW.md`. Dort stehen R1–R7, Reproduktionen und Testgrenzen.
Der Ordner ist ein lokales, nicht mitgeliefertes Artefakt; dieses Handoff enthält deshalb alle wesentlichen Befunde.
Weitere lokale Dateien: `pvad-review-merge.txt`, `pvad-review-export-tests.txt`,
`pvad-review-shared-probe.txt`, `shared-element-probe.cs`, Dokumentations-Audit/-Status und Browserlogs.

Relevante Pläne:

- `checklists/Create-PDF-UI-Verbesserungen.md`
- `checklists/Datenbindung-Konzept.md`
- `checklists/Try-PVADE-Welle3-Review-Handoff.md`
- `checklists/Documentation-Final-Acceptance.md`
- `docs/plans/create-pdf-layout-acceptance.md`
- `docs/plans/create-pdf-precision-acceptance.md`
- `docs/plans/create-pdf-container-tree-proposal.md` — ausdrücklich nur späterer Vorschlag

## 1. Integrationslage vor Änderungen verstehen — R1 / P1

Die schreibfreie Branch-/Worktree-Simulation
`git merge-tree --write-tree --name-only HEAD develop` meldete **168 Konfliktdateien**.
Sie schreibt Git-Objekte, verändert aber weder Branch noch Index oder Arbeitsdateien.
Die Konfliktzahl ist historisch und muss bei neuer Basis erneut bestimmt werden.

`develop` enthält bereits:

- `9cbaade9`: integrierte Workspace-/Lizenzierungs-/Website-Arbeit (#218).
- `930c3898`: Vorbereitung PVADE 2.0 und Versionsbenachrichtigungen (#220).
- `48ebc511`: .NET-Servicing, Entfernung des eigenen ImageAnalysis-Importers und OCR-/PDF-Portabilität (#223).

Der Feature-Branch steht noch auf VERSION 1.1.0, `develop` auf 2.0.0. Wegen der integrierten/squash-basierten
Historie sind viele Unterschiede seit dem Merge-Base bereits in anderer Commitform auf develop vorhanden.
Die elf lokalen Folgecommits nach `784ca963` betreffen insbesondere Try PVADE und native Korrekturen.
Commitzahlen/Remote-Abstände nicht als Liste ausschließlich neuer Produktänderungen behandeln.

Vorgehen:

1. Aktuelle Referenzen lesen und noch fehlende Änderungen semantisch zuordnen.
2. Konfliktgruppen dokumentieren: Lizenzierung/Trust, PDF-Schriften/Schwärzung, Konverter/Importer,
   CI, Dokumentation/Übersetzungen, Release-Metadaten und Websites.
3. Einen isolierten Integrationsentwurf vorbereiten. Prüfen, ob eine Übertragung ausschließlich fehlender
   Änderungen auf die aktuelle develop-Basis übersichtlicher ist als ein großer historischer Merge.
4. Bereits integrierte Features nicht duplizieren. Den entfernten ImageAnalysis-Importer nicht wiederbeleben.
5. .NET-Servicing, native Admission-/Trust-Grenzen, veröffentlichte Release-Einträge, gemeinsame
   Versionsanzeige und Versionsbenachrichtigungen erhalten. VERSION nicht eigenmächtig zurücksetzen/erhöhen.
6. Erst nach konkretem überprüfbarem Ergebnis eine gegebenenfalls nötige Merge-/Commit-Freigabe einholen.

Abnahme: nachvollziehbare Zuordnung erhaltener Änderungen, keine ungelösten Konflikte im vorbereiteten
Integrationsstand, keine Wiederherstellung entfernter Komponenten, passende Versions-/Buildprüfungen.
Ein grüner Testlauf auf dem alten Feature-Branch beweist diese Integration nicht.

## 2. Datenverlust beim Verlassen verhindern — R2 / P1

Dateien: `pvad-designer/src/pages/CreatePage.tsx` (`handleBack`, beim Review Zeile 233),
`src/hooks/useDesignerTemplateAutosave.ts`, `src/hooks/useAutosavePreference.ts` unter `pvad-designer/`.

Bei ausgeschaltetem Autosave leert „Zurück zur Galerie“ sofort `currentTemplate` und navigiert.
Der `beforeunload`-Listener schützt nicht vor React-Router-Navigation. Die bestehenden Tests prüfen
das Browser-Unload-Ereignis, nicht diesen Verlustpfad. Das ist ein Codepfadbefund, noch keine neue Browser-Reproduktion.

- Zuerst Regression reproduzieren: gespeichertes Dokument öffnen, Autosave aus, ändern, Zurück, erneut öffnen.
- Gemeinsamen Schutz für Navigation und dokumentersetzende Aktionen verwenden: Speichern / Verwerfen / Abbrechen.
- Speicherfehler, Offline und Konflikt müssen Änderungen erhalten und das Verlassen beim Speicherversuch verhindern.
- Bestehende Code-Draft-Recovery und Konto-/Organisationstrennung erhalten; keine browserübergreifende
  Speicherung sensibler Entwürfe als beiläufige neue Produktentscheidung einführen.
- Neue Browser- und Hook-/Integrationstests müssen tatsächliche interne Navigation und fehlgeschlagenes Speichern abdecken.

Abnahme: Kein stiller Verlust; Abbrechen erhält Auswahl/Dokument; Verwerfen erfordert ausdrückliche Aktion;
Speichern verlässt den Editor erst nach nachgewiesenem Erfolg.

## 3. Word-Nullfall korrigieren — R7 / P2

`src/Core/PVAD.Core/Primitives/DesignDataLanguage.cs:45` dereferenziert `design.Pages`.
Der bestehende Word-Exporter akzeptiert null-Seiten und erzeugt eine Ersatzseite.

Unabhängig bestätigt: vollständige Suite `PVAD.Export.Tests`, **240 bestanden, 1 fehlgeschlagen**:
`ExporterTests.Word_Export_DoesNotThrow_WhenPagesAndElementsAreNull`.
Stack: `DesignDataLanguage.ForLanguage` → `DesignLayoutPlanner.BuildPages` → `WordDocumentExporter.Export`.

- Optionale Listen vor der neuen Lokalisierungs-/Planungslogik konsistent behandeln.
- Null/leer für Pages, Elements und SharedElements sowie Dokumente mit Sprach-Overrides prüfen.
- Bestehenden Regressionstest reparieren, nicht entfernen/abschwächen; vollständige Export-Suite erneut ausführen.

Abnahme: 241/241 bei unverändertem Testbestand; bei neuen Tests entsprechend höhere Gesamtzahl.
Der Fehler liegt vor der letzten Demo-Reihe, gehört aber zum gesamten Branchumfang.

## 4. Gemeinsame Elemente durch Datenpipeline führen — R3 / P2

`src/Core/PVAD.Core/Primitives/DesignLayoutPlanner.cs:119–120` verarbeitet Seitenelemente mit
`ExpandRepeats`/`ApplyStaticData`, hängt SharedElements aber unverarbeitet an.

Mit aktueller Core-Quelle reproduziert:

```text
Beispieldaten: { customer: "Alice" }
Seitenelement {{customer}}  -> Alice
Gemeinsames {{customer}}   -> {{customer}}
ValidateData: 0 Probleme
```

- Gemeinsame Elemente gleichwertig durch Daten-, Wiederholungs- und Bedingungsverarbeitung führen.
- Auf Mehrfachmutation, doppelte Wiederholungen und seitenübergreifende Zustandsübernahme achten.
- Mehrseitige Kopf-/Fußzeilen, übersetzte Werte, Fallbacks und mindestens einen Nicht-PDF-Exporter testen.
- Die Dokument-Eigenschaftsersetzung im PDF-Mapper ersetzt keine beliebigen Payload-Felder.

Abnahme: dieselben Datenregeln für Seiten- und gemeinsame Elemente, konsistente Diagnose und Ausgabe.

## 5. Kalenderdaten zeitzonenfest formatieren — R4 / P2

`pvad-designer/src/utils/dataBinding.ts:80`: `new Date('YYYY-MM-DD')` erzeugt UTC-Mitternacht,
anschließend wird lokal formatiert.

Bestätigte Reproduktion mit `TZ=America/Los_Angeles`:
`formatValue('2026-03-14', 'date', 'dd.MM.yyyy', 'de')` liefert `13.03.2026` statt `14.03.2026`.

- Reine Kalenderdaten ausdrücklich von Zeitpunkten mit Uhrzeit/Offset unterscheiden.
- Einheitliches Verhalten für Musterformat und Intl-Ausgabe; Server und Vorschau abgleichen.
- Tests mindestens für UTC, Europe/Berlin, America/Los_Angeles und Sommerzeitgrenzen.
- Für echte Date-Time-Werte die bestehende beabsichtigte Zeitzonensemantik klären und erhalten.

Abnahme: YYYY-MM-DD bleibt in allen getesteten Zeitzonen derselbe Kalendertag.

## 6. iText-7-Kontrollfluss erhalten — R5 / P2

`src/Migrations/PDF/PVAD.Migration.Pdf.Code.IText7/IText7Migration.cs:150` setzt `Save` nur ans
Blockende bzw. vor das letzte Return. Ein früheres bedingtes Return überspringt das Speichern;
ursprüngliches `using var document` hätte beim Verlassen trotzdem abgeschlossen.
Code-/Kontrollflussbefund; die bestehenden 23 Tests bestehen und erfassen nur ein abschließendes Return.

- Regression mit frühem Return erstellen; die erzeugte Quelle nicht nur textuell auf ein Save prüfen.
- Lebensdauer korrekt abbilden, z. B. mit geeigneter try/finally-Struktur. Falls ein Muster nicht sicher
  migrierbar ist, ausdrückliche Review-/Unsupported-Diagnose statt scheinbar vollständiger Migration.
- Verschachtelte Returns, Exceptions, mehrere Dokumente und gleiche Variablennamen in verschiedenen Methoden testen.
- Keine eigenmächtige Ausweitung auf bisher nicht unterstützte iText-Layoutfunktionen.

Abnahme: Jeder unterstützte Austritt speichert gemäß ursprünglicher Lebensdauer; erzeugter Code kompiliert,
und nicht unterstützte Fälle werden klar diagnostiziert.

## 7. Migration-Anträge atomar entscheiden — R6 / P2

Dateien:

- `PVAD.WebApi/Controllers/AdminMigrationApprovalsController.cs` (`Decide`, beim Review Zeile 78)
- `PVAD.WebApi/Controllers/DesignerMigrationApprovalsController.cs` (`Create`, `Cancel`)
- `src/Core/PVAD.Domain/Entities/MigrationApprovalRequest.cs`
- `src/Infrastructure/PVAD.Infrastructure.Persistence/Configurations/MigrationApprovalRequestConfiguration.cs`

Pending wird gelesen und später ohne Concurrency-Token/bedingtes Update gespeichert.
Approve/Decline bzw. Approve/Cancel können beide die Prüfung bestehen. Ergebnis: aktivierte Berechtigung,
aber abgelehnter/zurückgezogener Antrag. Gleichzeitige Create-Aufrufe können doppelte Pending-Anträge erzeugen.
Das ist ein statischer Befund; kein PostgreSQL-Race wurde im Review ausgeführt.

- Statusübergang, Entitlement, Audit und Notification als konsistente atomare Entscheidung absichern.
- Geeignete Concurrency-Kontrolle oder bedingten Statusübergang einsetzen; Verlierer erhält HTTP 409.
- Eindeutigkeit des offenen Antrags je Organisation/Capability/Provider auf Datenbankebene sicherstellen.
- Vor einer nötigen Migration vorhandene doppelte Pending-Daten berücksichtigen; nicht ungeprüft löschen.
- Mit zwei unabhängigen DbContexts auf echtem lokalem PostgreSQL konkurrierende Entscheidungen testen.
- Bestehende Mandantentrennung, Rechte, Provider-Scope und native Lizenzprüfung beibehalten.

Abnahme: genau ein gültiger Statusübergang; Entitlement, Audit und Benachrichtigung passen dazu;
keine doppelten offenen Anträge. InMemory-Tests allein sind dafür kein Nachweis.

## 8. Offene Arbeiten sachlich abschließen

Nicht jede alte offene Checkbox ist eine fehlende Funktion. Erst gegen spätere Umsetzung und Belege prüfen.

| Bereich | Nächster Schritt / Grenze |
| --- | --- |
| Verbundener Workspace-Lauf | Spätere UI-Änderungen mit aktueller echter lokaler API/PostgreSQL und synthetischen Konten prüfen. Frühere Abnahmeläufe nicht auf neue Quellen übertragen. |
| UI-Nacharbeiten | Ebenen-Kontextmenü, Einfügemarkierung für Seitenvorlagen und kompakte Spalten-Einstellungen gegen den freigegebenen Umfang abgleichen; bestätigte Restarbeiten gezielt umsetzen. |
| Datenbindung | SDK-Beispiele und Prüfung aller Beispieldatensätze fehlen; bestehende später erledigte Checkboxen bereinigen. |
| Dokumentation | Report: 18 verified, 7 review-required, 3 open. Historische Statuswidersprüche mit Final-Acceptance abgleichen; nur mit aktuellem Nachweis schließen. |
| Echte Nachweise | Authentifizierter mehrsprachiger Daten-Renderlauf, genehmigte native Provider-Migration und externe Konformität sind getrennte Aufgaben. |
| Firefox | Dokumentierter lokaler Startfehler; auf geeigneter Umgebung/CI prüfen. Keine CI-Veröffentlichung ohne Auftrag. |
| Demo-Codepakete | Echte Paket-/API-Angaben erst aus dokumentierter Quelle übernehmen; keine IDs, Versionen oder SDK-Aufrufe erfinden. |
| Grenzen | Breite Tabellen, PageSetup-Papierformat/Orientierung, eingeschränkte Zahlen-/Datumsformate und Import-Textboxbreiten bleiben benannte Grenzen, bis separat bearbeitet. |
| Spätere Vorschläge | Area/Circle als echte Container, Backend für eigene Inhaltsbausteine und andere ausdrücklich zurückgestellte Ausbauten nicht automatisch implementieren. |

## 9. Kleine Verbesserungen und Dokumentationspflege

- `FONT_FAMILIES` in `SimplePvadSurface.tsx` enthält `Arial Narrow` und `Source Code Pro` doppelt.
  Die Browserläufe bestätigen doppelte React-Keys. Katalog deduplizieren und gezielt Konsolenfehler prüfen.
- `SimplePvadSurface.tsx` (8.163 Zeilen), `MigrationsPage.tsx` (2.066), Admin `main.js` (3.550) sind Refactoring-Kandidaten.
  Große Aufteilung von Fehlerkorrekturen trennen; zuerst Zuständigkeiten/Lebensdauer stabilisieren.
- Restore meldete NU1902/NU1903, u. a. für Microsoft.Bcl.Cryptography und Identity. Entwickeltes Servicing
  bei der Integration erhalten und den finalen Abhängigkeitsgraphen neu prüfen. Das Review war kein Exploitability-Audit.
- Bestehendes NPOI-Rechtsprüfungs-Gate nicht als technisch erledigt markieren oder durch Lizenzannahme umgehen.
- Für tatsächliche Korrekturen passende neue Release-Fragmente erstellen. Bereits veröffentlichte Einträge nicht ändern.
  Den Handoff-Fragmenttext nicht als Release-Notiz für die noch nicht implementierten Fixes verwenden.
- Designer-Referenz und öffentliches Handbuch passend aktualisieren, sechs Sprachen und alte Ziele erhalten.

## 10. Prüfbefehle und Ausgangswerte

Vom oben genannten Worktree aus ausführen; nach Integration Testanzahlen und Erwartungen neu bestimmen.

```bash
git status --short
git log -1 --oneline
git worktree list
git log --oneline HEAD..develop
git merge-tree --write-tree --name-only HEAD develop
npm --prefix pvad-designer run type-check
npm --prefix pvad-designer test -- --runInBand
npm --prefix pvad-designer run build
npm --prefix websites/PVAD.Account test
npm --prefix websites/PVAD.Account run type-check
npm --prefix websites/PVAD.Admin test
npm --prefix websites/PVAD.Company test
npm --prefix websites/PVAD.Demo test
npm --prefix websites/PVAD.Documentation test
node tools/documentation/pvad-docs.mjs audit --base develop
node tools/documentation/pvad-docs.mjs check
node tools/documentation/pvad-docs.mjs report
node tools/versioning/pvad-version.mjs check
node tools/versioning/pvad-version.mjs validate-change --base-ref develop
node --test tools/versioning/pvad-version.test.mjs tools/versioning/pvad-release-author.test.mjs tools/versioning/pvad-build-consistency.test.mjs
```

Native Tests mit synthetischer Lizenz über den isolierten Runner:

```bash
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Export.Tests/PVAD.Export.Tests.csproj --verbosity minimal
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Importer.Tests/PVAD.Importer.Tests.csproj --verbosity minimal
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Migration.Pdf.Code.IText7.Tests/PVAD.Migration.Pdf.Code.IText7.Tests.csproj --verbosity minimal
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Infrastructure.Spreadsheet.Tests/PVAD.Infrastructure.Spreadsheet.Tests.csproj --verbosity minimal
```

Weitere betroffene Suites: `PVAD.Core.Tests`, `PVAD.Api.Tests`, `PVAD.FileImporter.Tests`,
`PVAD.Infrastructure.Pdf.Tests`. Core-Artefakte innerhalb des Repositorys ablegen:
die Fixture-Suche läuft von `AppContext.BaseDirectory` nach oben bis VERSION.

Browserbefehle aus `pvad-designer/`:

```bash
npx playwright test --config playwright.account-policy.config.ts
npx playwright test --config playwright.sites.config.ts
```

Für den verbundenen Lauf zuerst `tools/native-licensing/README.md` und die Optionen von
`connected-account-browser.mjs` lesen; nur isolierte API/Datenbank/Testkonten verwenden.
Lokale Server-/Testhost-Sockets können eine Sandbox-Freigabe benötigen. Port-/Sandboxfehler sind kein Produktfehler.
Der native Runner löscht temporäre Trust-Builds und Schlüssel; diese nicht als reguläre Builds wiederverwenden.
Gemeinsame Node-Tests mit TypeScript-Imports benötigen `--experimental-strip-types` oder die vorgesehenen npm-Skripte.

| Unabhängiger Review-Lauf | Ergebnis am alten HEAD |
| --- | --- |
| Designer Unit | 137 Suites, 1.545 Tests bestanden |
| Core / Importer / iText / Spreadsheet | 173 / 735 / 23 / 15 bestanden |
| Ausgewählte API / Dokumentimport / RTL | 43 / 16 / 17 bestanden |
| Export vollständig | 240 bestanden, 1 Fehler (R7), keine Skips |
| Websites/shared Node-Gruppe / Account / Admin | 163 / 63 / 51 bestanden |
| Dokumentation / Versionierung | 174 / 36 Tests bestanden |
| Designer-/Account-Browser synthetisch | 102 bestanden, 44 geräte-/umfangsbedingte Skips |
| Demo-/Doku-Browser | 113 bestanden, 5 gerätebedingte Skips |
| Typechecks und sechs Produktionsbuilds | bestanden |

Diese Werte sind historische Vergleichswerte. Mock-HTTP ist kein echter Backendnachweis; InMemory ist kein
PostgreSQL-Nachweis. Optionale externe Fidelity-Prüfungen können trotz grünem .NET-Test entfallen.
Kein professioneller Übersetzungs-, externer Konformitäts-, vollständiger Plattform- oder Produktionsnachweis.

## Ergebnis der nächsten AI

Zum Abschluss berichten:

1. Geprüfter Ausgangs- und Zielstand, Integrationsstrategie und konkret gelöste Konfliktgruppen.
2. Für R1–R7 jeweils: bestätigt/widerlegt, Änderung, Regressionstest und verbleibende Grenze.
3. Offene Arbeiten getrennt nach tatsächlich fehlend, schon umgesetzt aber veraltet dokumentiert,
   bewusst zurückgestellt und extern blockiert.
4. Tatsächliche Tests, Fehler, Skips, Artefaktpfade und fehlende Nachweise.
5. Sauberer Diff mit erhaltenem Fremdstand; keine eigenmächtigen Commits, Pushes, Merges oder Veröffentlichungen.

Nicht „alles abgeschlossen“ melden, solange ein Testfehler, ungeklärter Konflikt oder erforderlicher Nachweis offen ist.

## Startprompt für die nächste AI

> Lies `checklists/AI-Handoff-Create-PDF-Branch-Review.md` und die Repository-Anweisungen.
> Behebe die bestätigten Codefehler R2–R7 mit Regressionstests und bereite eine sichere Integration zu aktuellem
> develop gemäß R1 vor. Prüfe die offenen Arbeiten gegen Implementierung und Belege und bearbeite die bereits
> freigegebenen Restarbeiten. Erhalte bewusst zurückgestellte Produktentscheidungen und fremde Änderungen.
> Arbeite bis zu einem konkret überprüfbaren Ergebnis weiter. Noch nichts committen, pushen, tatsächlich mergen
> oder veröffentlichen. Berichte klar, was korrigiert wurde und was noch offen ist.
