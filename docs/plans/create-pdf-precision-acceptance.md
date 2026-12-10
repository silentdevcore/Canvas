# Create PDF: Abnahme von Präzisionswerkzeugen und Ebenenbaum

Stand: 2026-11-29. Status: vereinbarter Umfang umgesetzt und lokal abgenommen.

## Referenz und geprüfter Umfang

Referenz: `docs/design/create-pdf-precision-concept.png`, ergänzt um den
vereinbarten Ebenenbaum aus `create-pdf-precision-and-layers.md`. Geprüft werden
Funktionen, Erreichbarkeit, Datenhaltung und tatsächliche Ausgabe. Das generierte
Beispieldokument wird nicht als Standarddokument übernommen.

| Bereich | Umsetzung und Nachweis |
| --- | --- |
| Elemente, Seiten, Ebenen, Eigenschaften | Persönliches Ein-/Ausblenden, aktiver Dock, Wiederherstellung und Konto-/Organisationstrennung. Suche und Favoriten bleiben erreichbar. |
| Echter Ebenenbaum | Dokument, gemeinsame Elemente, Seiten, verschachtelte Gruppen und Blätter. Auf-/Zuklappen, Suche mit Vorfahren, Tastatur, Umbenennen und seitenübergreifende Auswahl. |
| Gruppierung | Gruppieren/Auflösen, Verschachteln/Umordnen, Duplizieren, Zwischenablage, Löschen, Sperren/Ausblenden und geerbte Zustände. |
| Gruppen-Geometrie | Gemeinsame Bewegung, Skalierung und Rotation erhalten Blattdaten und Ausgabematrizen. Seiten- und gemeinsame Elemente behalten getrennte Scopes. |
| Hilfslinien | Aus dem Lineal ziehen, numerisch bearbeiten, sperren, ausblenden, speichern und wieder öffnen. Sie erzeugen keine PDF-Druckpixel. |
| Intelligentes Einrasten | Guides, Seitenränder/Mitten, Objektanker und gleiche Abstände mit definierter Priorität; sechs Bildschirmpixel Fangradius, Alt zum Übergehen. |
| Mehrfachbearbeitung | Gemeinsame kompatible Eigenschaften, unterschiedliche Werte und Anzahl tatsächlich bearbeitbarer Elemente. Sperren, Sprachbezug, Auswahl-/Seitenreferenz und Ein-Schritt-Undo. |
| Fokusmodus | Vorübergehendes Ausblenden von Docks und Produktnavigation, sichtbarer Ausstieg, Tastatur und Wiederherstellung ohne Präferenz-/Dokumentänderung. |
| Benannter Verlauf | Bis zu 50 lokale Änderungen, direkte Rücksprünge, Undo/Redo, kontrolliertes Verwerfen von Redo, aktuelle Serverrevision beim Autosave. Gespeicherte Versionen bleiben unabhängig. |
| Zoom und Sprachen | Sechs Sprachen, arabische RTL-Oberfläche, lange Namen und 1280/1440 px. Fokuswechsel prüft die tatsächliche sichtbare Seite zusätzlich zum Skalierungsrahmen. |
| Große Dokumente | 150 Seiten mit 6000 Blättern: geschlossene Seiten erzeugen keine Blattzeilen im DOM; die Suche erreicht auch Blätter auf der letzten Seite. |
| Rechte und mobile Nutzung | Rollen-/Kontorechte für Code, Export und Import bleiben geprüft. Die bestehende Einschränkung des visuellen Editors auf Desktop bleibt sichtbar. |

## Beispiel des Nutzers: Area → Circle → Text

Fixture: `test-assets/visual-parity/nested-area-circles.json`.

```text
Area [Gruppe]
├── Circle 1 [Gruppe]
│   ├── Kreisform 1
│   └── Textfeld 1
├── Circle 2 [Gruppe]
│   ├── Kreisform 2
│   └── Textfeld 2
└── Circle 3 [Gruppe]
    ├── Kreisform 3
    └── Textfeld 3
```

Der Browser prüft die tatsächlichen Baumebenen 3/4/5, Auswahl und Auf-/Zuklappen.
Die gleiche Fixture wird authentifiziert durch die API als PDF ausgegeben und
mit Design und Vorschau verglichen. Die Textfelder des Beispiels sind normale
Text-Elemente. Layoutgruppen haben gemeinsame Operationen; ihre Blätter behalten
Dokumentkoordinaten.

## Unterschiede zum Referenzbild und Ausbaugrenzen

- Die globale Navigation und die vorhandene Produktstruktur bleiben außerhalb
  des Fokusmodus erhalten. Aktionen dürfen bei wenig Platz auf weitere Zeilen
  umbrechen. Lange Dokument- und Ebenennamen haben weiterhin ihre vollständigen
  zugänglichen Namen bzw. Tooltips.
- Ebenen haben einen eigenen linken Reiter; Inhalte bleiben unter Elemente
  erreichbar. Die Miniaturen befinden sich im Seitenreiter. Panelbreiten sind
  derzeit fest vorgegeben; veränderbare Baumbreiten werden nicht als gespeicherte
  Präferenz behauptet.
- Fokus ist ein eigener Button. Der Verlauf ist eine lokal begrenzte Liste mit
  aktuellem Schritt und direktem Rücksprung; Uhrzeiten und eine grafische
  Zeitleiste des Bildes gehören nicht zur Umsetzung.
- Gemeinsame Eigenschaften zeigen passende Teilmengen explizit an. Numerische
  gemeinsame Breitenänderung aus der Illustration ist kein zusätzlicher
  Sammelregler. Einzelgrößen und Gruppen-Skalierung bleiben verfügbar.
- Gruppen werden über Prozent-/Winkelwerte skaliert/gedreht. Direkte
  Größen-/Rotationsgriffe für ganze Gruppen sind nicht Bestandteil dieser
  Ausbaustufe. Intelligentes Einrasten gilt beim Verschieben.
- Layoutgruppen sind keine neuen Container-Elementtypen. Automatisches
  Zentrieren/Umfließen, relative Kinderkoordinaten, Clipping oder eigene
  Containerregeln für Area/Circle erfordern eine gesonderte Erweiterung.
- Transformationen unterstützter druckbarer Blätter sind für PDF/PVADP geprüft.
  Interaktive Formularfelder mit Annotationen und andere bereits dokumentierte
  Spezialtypen werden nicht stillschweigend transformiert. Andere Exportadapter
  weisen nicht unterstützte affine Dokumente ausdrücklich zurück.
- Schriftmetriken und Rasterung unterscheiden sich zwischen Browser und PDF.
  Die Vergleichsbilder werden zusätzlich zur numerischen Toleranz visuell
  geprüft; es wird keine Pixelidentität versprochen.
- Produktion, Cloud-Anbieter, produktive Signierschlüssel und die spätere
  kostenpflichtige Lizenzprüfung bleiben gemäß den bestehenden Entscheidungen
  außerhalb dieses lokalen Designer-Plans.

## Korrigierte Befunde aus der Abnahme

1. Der Account-Diagnosetest hatte den bereits vorhandenen Initialwert
   `organizationLicenses: true` in seiner synthetischen Fixture ausgelassen.
   Die Fixture entspricht nun dem echten Initialzustand; die vollständige
   Unverändertheitsprüfung von IDs, Diagnosen und Downloadlinks bleibt erhalten.
   Die produktive Account-Lizenzlogik wurde hierfür nicht geändert.
2. Der Abstands-Test verwendete bei kleinem Fit-Zoom eine Position innerhalb des
   höher priorisierten Objektankers. Er steuert jetzt die gewünschte Position
   für exakt gleiche Abstände an und prüft zusätzlich die gespeicherte Geometrie.
3. Bei Zoom über 100 % wurde die unskalierte Seite innerhalb ihres skalierten
   Rahmens durch automatische Ränder nochmals zentriert. Dadurch konnte sie
   rechts abgeschnitten werden. Die Seite hat im Skalierungsrahmen nun keine
   automatischen Ränder. Die gesamte Sprach-/Größenmatrix prüft sichtbare Seite
   und Rahmen nach dem Fokuswechsel auf vollständiges Einpassen.

## Prüfnachweise

- Frontend: **1180 Tests in 114 Suites bestanden**, ein Snapshot bestanden.
- TypeScript-Prüfung und Produktionsbuild bestanden.
- Browser: **51 bestanden, 27 planmäßig übersprungen, keine Fehler**. Davon
  39 Desktop- und 12 mobile Fälle bestanden. Visuelle Desktop-Fälle werden im
  mobilen Projekt bewusst übersprungen; dessen Konten-/Rechte-/Overlayfälle
  wurden ausgeführt. Geprüft mit Chromium Desktop und Pixel-7-Emulation.
  Bericht: `artifacts/account-policy-review/browser-results.json`.
- Alle zwölf Kombinationen aus sechs Sprachen und 1280/1440 px bestanden,
  einschließlich RTL und vollständig eingepasster sichtbarer Seite nach Fokus.
- **31 Versions-/Release-/Workflowtests** bestanden; Fragment- und
  Versionskonsistenzprüfung sowie `git diff --check` bestanden.
- Echter API-/PostgreSQL-/C#-Worker-Lauf:
  `artifacts/connected-account-browser/1795941962379-f36396eb/`.
  Privatkonto: **24 Prüfpunkte**; Firmenkonto: **28 Prüfpunkte**.
  Keine ersetzten API-Antworten. Beide Konten speichern echte verschachtelte
  Gruppen, laden deren Struktur erneut und prüfen den übrigen Designer-,
  Versions-, PDF-, Code- und Lizenzablauf.
- Vier Transformations- und drei Guide-Prüfmethoden bestanden im isolierten
  Workflow-Host, ohne übersprungene Methoden. Der native Projektrundlauf prüft
  zusätzlich die verschachtelte Struktur der gemischten Fixture. Dies ist kein
  separater VSTest-Lauf.
- Canvas/PDF und Vorschau/PDF: gemischte verschachtelte Gruppe RMSE
  **0,0331568 / 0,0331681**; Area/Circle/Text RMSE **0,0464213 / 0,0464213**.
  Vereinbarte Obergrenze **0,08**. Nachweise: `group-transform-visual.json`,
  `nested-area-visual.json` und Vergleichsbilder.
- Nicht druckende Guides: **RMSE 0**, `guides-nonprinting.json`.
- `cleanup.json`: Lauf erfolgreich, temporäre Schlüssel/Builds und eigene
  Container entfernt; Quell-Truststore und regulärer Lizenz-Build unverändert.

Die Bilder der Hauptoberfläche, des Fokusmodus, des Verlaufs, der Verschachtelung
sowie der deutschen und arabischen Größenvarianten wurden gesichtet. Die
aktualisierten Bilder nach der Zoomkorrektur zeigen die vollständige Seite.

## Abschluss

Alle acht vereinbarten Schritte sind umgesetzt und lokal abgenommen. Es bleiben
keine offenen Fehler aus diesen Prüfläufen. Die oben genannten Ausbaugrenzen
sind gesonderte Erweiterungen. Release-Impact der Zoomkorrektur: `patch`,
Komponente Designer (`create-pdf-precision-acceptance.json`). Die reine
Account-Testkorrektur erhält `none`
(`account-license-diagnostic-test-state.json`). Produktversion **1.1.0** bleibt
unverändert. Kein Commit, Push, PR oder Deployment ausgeführt.


## Vorgemerkte spätere Erweiterung

Der [Vorschlagsplan für echte Container und Kinder](create-pdf-container-tree-proposal.md)
sammelt den anschließenden Nutzerwunsch: Elemente als mögliche Eltern,
Kindeskinder, Zuordnung durch Mausziehen und Prüfung von Backend sowie
Migration. Er ist unverbindlich und wird später verfeinert. Der hier abgenommene
Gruppen-/Präzisionsumfang wird dadurch nicht wieder geöffnet.

## Nachlauf: CI-Verträge vor dem Merge

- Die Namensprüfung fand im unveränderten Referenz-PNG eine zufällige Folge
  innerhalb komprimierter IDAT-Daten (Byteoffset 628682). Das Bild ist nun als
  komprimierte Bilddaten mit exakter SHA-256-Prüfsumme in der bestehenden
  überprüften Ausnahmeliste erfasst. Weder Bildbytes noch Prüfregeln wurden
  verändert; sichtbare Gestaltung und Referenz bleiben erhalten.
- Der isolierte WebAPI-Schutztest verwendete einen impliziten Kontotyp und
  erwartete eine Designer-Migration mit einer reinen Editionsvorgabe. Er verwendet
  jetzt ausdrücklich ein synthetisches Firmenkonto, prüft zunächst die Ablehnung
  ohne Admin-Freigabe und gewährt anschließend ausschließlich
  `migration.pdf.designer` als `NegotiatedOverride` für den positiven Fall.
  Produktionsberechtigungen und native Lizenzanforderungen werden nicht gelockert.
- Release-Fragment: `designer-precision-ci-contracts.json`, Impact `none`.
  Der vollständige lokale Schutzlauf bestand am 2026-11-29:
  `artifacts/native-webapi-protection/1795959516597-2c5a4129/`.
  Baseline und gemeinsam geschützter Host/Worker liefen mit übereinstimmendem
  Verhalten einschließlich der neuen Ablehnung ohne Migrationsfreigabe.
  `cleanup.json` bestätigt entfernte temporäre Artefakte sowie unveränderten
  Quell-Truststore und reguläre Produktbuilds.
- Die lokalen Versions-/Konfigurations-/Deployment-Vertragstests bestanden mit
  244 Tests; die fokussierten Namens-/Schutz-/Releaseprüfungen mit 36 Tests.
  Am 2026-12-03 bestanden im isolierten CI-Worktree zusätzlich alle 248
  kombinierten Konfigurations-, Versions-, Deployment- und Schutzvertragstests.
  Spätere lokale Migrations-/UI-Arbeiten sind nicht Teil dieser CI-Korrektur.

### Verbleibender Merge-Blocker (Stand 2026-12-03)

Der abgeschlossene GitHub-Lauf `46267411799` meldet außerdem Fehler in der
unveränderten Suite `PVAD.FileImporter.ImageAnalysis.Tests`: macOS 2 von 181,
Linux 40 von 181, Windows 27 von 181 fehlgeschlagen. Es handelt sich um
bereits dokumentierte Snapshot-/Raster-/Glyphen-/Qualitätsunterschiede;
die lokalen Designer-Prüfungen sind keine Freigabe dieser nativen Suite.
Die allgemeinen Folgejobs wurden durch den fehlgeschlagenen Versionsjob zuvor
übersprungen und sind ebenfalls nicht als bestanden zu werten.

[Die aktuelle native Completion-Übergabe](../../checklists/PVAD.Native-Licensing-Completion-Handoff.md)
verlangt für neue ImageAnalysis-Referenzen eine deterministische Umgebung und
menschliche Abnahme der exakten Kandidaten vor deren Übernahme (Workstream B,
Punkte 1–8). Keine OCR-Algorithmen, Fonts, Fixtures, Vergleichswerte,
Schwellenwerte oder CI-Schutzregeln wurden für diese beiden Korrekturen geändert.
Der PR ist bis zur Klärung und erfolgreicher CI weiterhin nicht mergebereit.


### Weitere CI-Korrekturen am 2026-12-03

Nach dem erfolgreichen Versionsjob liefen zuvor übersprungene Folgejobs an.
Die zusätzlich gefundenen Fehler wurden isoliert vom späteren lokalen
Migrations-/UI-Arbeitsstand bearbeitet:

- Das Browser-Speicherinventar erfasst nun die bestehenden, nach Nutzer und
  Organisation getrennten Workspace-Präferenzen und die zusätzlich nach
  Dokument getrennten eingeklappten Ebenenäste. Dokumentinhalte werden darin
  nicht gespeichert. Optionale Speicherung bleibt ausgeschaltet.
- Das Verarbeitungsinventar erfasst `NativeLicenseRegistrationJob` einschließlich
  Eigentümer-/Quellbezügen, Ausstellungsvertrag, Retry-/Lease-Status und
  Fehlercodes. Aufbewahrungsfreigaben und Produktionsfreigabe bleiben offen.
- Die gemeinsamen Transporttypen `Affine` und `LayerNode` liegen nun in
  `types.ts`; die bisherigen Utility-Module exportieren sie kompatibel weiter.
  Der reduzierte MCP-Docker-Build benötigt dadurch keine UI-Implementierungen.
  Laufzeitverhalten und serialisierte Formate ändern sich nicht.
- Die MCP-Lockdatei aktualisiert ausschließlich `@hono/node-server` auf 2.1.11,
  `hono` auf 4.13.23 und `cross-spawn` auf 7.1.0. Der produktive npm-Audit meldet
  danach null Schwachstellen; diese Aussage gilt nur für das MCP-Paket.
- Der vollständige native PDF-Projektdatensatz enthält jetzt eine nichttriviale
  affine Transformation, verschachtelte Gruppen, gemeinsame Ebenen und eine
  gesperrte Hilfslinie. Der bestehende JSON-Roundtrip prüft deren Erhaltung;
  zusätzliche Vollständigkeitsprüfungen erfassen Dokument-, Seiten- und
  Hilfslinienfelder. Es werden keine Assertions entfernt oder ausgenommen.

Lokal bestanden: Designer-Typprüfung, 31 Ebenen-/Transformationstests,
MCP-Typprüfung, 35 MCP-Tests, neun Toolchain-Verträge, Build und
Distribution-Smoke sowie der tatsächliche MCP-Docker-Build. Speicher- und
Verarbeitungsinventare sowie Legal-/Commerce-Strukturprüfungen bestanden;
sieben bekannte Produktionsfreigabe-Blocker bleiben ausdrücklich offen.
Release-Impact der MCP-Korrekturen ist `patch`, Inventar-/Testarbeit `none`.
`VERSION` bleibt 1.1.0. Native OCR-Referenzen wurden nicht verändert.

Zusätzlich bestanden alle 152 Core-Tests mit isolierten synthetischen Lizenzen
(`artifacts/native-engine-tests/1796325023876-74ca54e3/`), 15 Inventar-/Commerce-
Verträge und 29 Version-/Releaseverträge. Die vorhandene Hashbindung der
MCP-Lockdatei in der Namensausnahmeliste wurde nach Prüfung des ausschließlich
drei Paketstände betreffenden Diffs auf die neuen Drittanbieterbytes aktualisiert.
