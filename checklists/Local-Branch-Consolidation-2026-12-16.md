# Lokale Arbeitsbranches auf develop zusammenführen

Stand: 2026-12-16. Nutzerauftrag: alle lokalen Arbeitsbranches zusammenführen und
schließen; `main`, `archive/develop-before-validation-20261115` und
`test/develop-required-checks-negative-20261030` ausdrücklich erhalten. Kein Push,
keine Remote-Branch-Löschung, keine Veröffentlichung.

## Zusammengeführte Arbeitsstände

| Branch | Gesicherter letzter Stand | Übernahme |
| --- | --- | --- |
| integration/create-pdf-workspace | f6317645 | Fast-forward nach develop; Hauptintegration 773fc354 und Demo-Provenienz f6317645 |
| fix/image-converter-beta | 2eaac759 | Regulärer Merge; Beta-Bezeichnung und Qualitätsanalyse erhalten |
| feature/create-pdf-workspace-redesign | f9e8b8e9 | Uncommittete Review-Arbeit zuerst committed; anschließend Historie mit ours verbunden, abgenommene Integration erhalten |
| feature/designer-create-pdf-ui | f129ec25 | Vorfahr des übernommenen Create-PDF-Branches |
| feature/pvad-native-licensing-and-protection | b00700be | Vorfahr des übernommenen Create-PDF-Branches |
| feature/designer-react-router-7 | 91544b0f | Regulärer Merge 7f6cc07d; damalige Sicherheitsnotiz datiert in heutiger Checkliste erhalten |
| feature/image-import-compare-local | 8fc762a6 | Release-Vorbereitung bereits enthalten; neun uncommittete Utility-Dateien gesichert und als angepasstes Werkzeug mit 651c8296 übernommen |

Belege für bereits übernommene Squash-Stände: Bäume von `784ca963` und `9cbaade9`
sind identisch; ebenso `fd390877` und `930c3898`. Die älteren Lizenzierungs- und
Designer-Branches sind Vorfahren von `784ca963`. Produkt-/Testdateien der alten
Review-Arbeit wurden mit der Integration verglichen: Unterschiede beschränkten
sich auf spätere UI-/Beta-Ergänzungen, Versions- und Dokumentationsstände.
Die ursprünglichen Commitstände bleiben über die Merge-Eltern erreichbar.

Ein geplanter ours-Merge des Router-Experiments wurde von der automatischen
Freigabe abgelehnt, weil die sicherheitsbezogene Notiz sonst nicht übernommen
würde und eine Erledigung des damaligen Blockers nicht ausreichend belegt war.
Stattdessen wurde regulär gemergt: der Modify/Delete-Konflikt des alten Dateinamens
wurde durch vollständiges Erhalten der drei Änderungshinweise als historischen
Nachtrag in `PVAD.Dependency-Security-And-Compliance.md` gelöst. Keine aktuelle
Advisory-Entwarnung und keine Umgehung einer Sicherheitsprüfung daraus ableiten.

## Anpassung des lokalen Vergleichswerkzeugs

- Entwicklungseinstieg `pvad-designer/image-import-compare.html`, im Produktionsbuild
  nicht enthalten; zusätzlich Laufzeitschutz für Development.
- Vergleich zwischen Originalbild-Einbettung über `/api/pvad/document/import-image`
  und Tesseract OCR über `/api/pvad/document/convert-image-to-pdf?debug=true`.
- Native Bildgröße beim Einbetten, A4-Zielparameter nur bei OCR. Identische
  Datei-Bytes; der entfernte Bildanalyse-Endpunkt wird nicht aufgerufen.
- OCR benötigt zusätzlich `image.ocr` und `designer.pdf.convert`. Bei gesperrter
  OCR bleibt erlaubtes Einbetten verfügbar. Bestehende Auth-/CSRF-/Serverprüfungen
  bleiben aktiv; kein Backend oder Importer wiederhergestellt.
- README und internes Release-Fragment aktualisiert. Keine öffentliche neue Route,
  kein geänderter DTO-/Dateivertrag und keine geänderte OCR-Qualität.

## Prüfungen des gemeinsamen Stands

- Designer TypeScript und Produktionsbuild bestanden. Development-HTML-Einstieg
  fehlt wie vorgesehen im Produktionsverzeichnis.
- Vollständige Designer-Jest-Suite: 142 Suites, 1.582 Tests, 1 Snapshot bestanden.
- Bildkonvertierung: 4 Browserfälle bestanden (Desktop und Mobil).
- Lokales Vergleichswerkzeug: 11 Browser-Szenarien bestanden, keine Page-Errors;
  identische Uploads, Header, Vorschauen, Fehler-/Retest-Zustände, Mobil, Lizenz-
  und Capability-Sperren geprüft. HTTP-Antworten synthetisch, keine OCR-Qualitätsmessung.
- Dokumentationscheck 176/176, Versions-/Fragmentprüfung sowie Versioning-Tests
  bestanden; `validate-change --base-ref origin/develop` bestanden.
- Audit gegen origin/develop: sechs nicht zugeordnete Pfade. Fünf sind das lokale
  Vergleichswerkzeug (Nicht-Auswirkung in dessen README und oben begründet); der
  sechste ist die zuvor dokumentierte Router-Umstellung in `src/main.tsx`.
  Audit-Exit 1 bleibt sichtbar; keine erfundene Zuordnung für eine grüne Anzeige.
- Keine vollständige neue native/API-/OCR-Suite. Bekannte drei OCR-API-Fehler unter
  macOS arm64, SDK-Lücken und Prüfung aller Beispieldatensätze bleiben offen.
- Vorherige Create-PDF-Abnahme: 108 Account-Browserfälle bestanden / 50 übersprungen,
  verbundener Privat-/Organisationslauf mit echter lokaler API/PostgreSQL bestanden.
  Dieser vollständige Lauf wurde bei der Branch-Konsolidierung nicht erneut ausgeführt.

## Verlustfreies Schließen

Die sieben Arbeitsbranch-Refs dürfen nach erfolgreicher Ancestor-Prüfung gegen
`develop` gelöscht werden. Die vier zugehörigen abgeschlossenen Worktrees werden
entfernt; der Haupt-Checkout wechselt auf `develop`. Der separate detached
CI-Vertrags-Worktree bleibt unberührt.

Ignorierte Prüfarbelege, lokale App-Daten und andere nicht rekonstruierbare Dateien
werden vor dem Entfernen privat unter
`.git/local-branch-archives/2026-12-16/<worktree>/` gesichert. Pro Worktree enthält
`closure-manifest.json` den Commit und die verschobenen Pfade. Installierbare
`node_modules`, `bin`, `obj`, `dist` und andere Build-Caches werden nicht gesichert.
Quellstände und ursprünglich uncommittete Dateien sind vollständig in Git erhalten.
Der frühere Feature-Demo-Server auf 5175 wurde für das Schließen beendet.

Das Demo-Manifest identifiziert weiterhin den sauberen Quellencommit `773fc354`,
aus dem seine Dateien erzeugt wurden. Es behauptet nicht, die späteren lokalen
Merge-Commits abzubilden. Bei Änderungen an Demo-/Engine-Quellen erneut generieren;
keinen selbstreferenziellen Commit-Hash erfinden.


## Abschluss

- Alle sieben oben aufgeführten Arbeitsbranch-Refs lokal gelöscht, nachdem für
  jeden `git merge-base --is-ancestor <branch> develop` erfolgreich war.
- Vier abgeschlossene Worktrees entfernt. Haupt-Checkout steht auf `develop`;
  separater detached CI-Vertrags-Worktree erhalten.
- `main`, Archiv- und Negativtest-Branch sowie sämtliche Remote-Refs unverändert.
  Kein Push. Der letzte Feature-Branch hatte einen unveränderten Remote-Upstream;
  nach erneuter lokaler Ancestor-Prüfung wurde nur dessen lokale Tracking-Zuordnung
  entfernt und die normale `git branch -d`-Prüfung erfolgreich ausgeführt.
- Dokumentationscheck auch im Haupt-Checkout: 176 bestanden. Versionsprüfung und
  validate-change gegen origin/develop erfolgreich (27 Release-Fragmente).
- Sicherungen einschließlich Commit-Tips stehen privat unter dem oben angegebenen
  Archivpfad. Keine uncommitteten Änderungen verworfen.


## Nachtrag: temporäre Vergleichsseite entfernt

Auf Nutzerwunsch wurde die nur zum Testen angelegte Seite „Welcher Bildimport
passt besser?“ anschließend wieder entfernt: Development-HTML-Einstieg,
Vergleichskomponenten, Styles, README und zugehöriger Browser-Test. Der reguläre
Bildimport und die produktive Bildkonvertierung bleiben bestehen. Die obigen
Merge- und Prüfangaben dokumentieren den damaligen Stand; Git-Historie und private
Prüfarchive bleiben erhalten. Das interne Release-Fragment beschreibt nun die
Entfernung des Experiments (Impact none).
