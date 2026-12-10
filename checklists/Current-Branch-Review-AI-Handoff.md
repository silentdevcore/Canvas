# AI-Handoff: Anpassungen nach dem aktuellen Branch-Review

Stand: 2026-12-06. Status: F-01 bis F-04 und U-01 bis U-03 umgesetzt (siehe Abschnitt 7); V-02/V-03 nicht umgesetzt.
Dieser Handoff überträgt den Reviewauftrag in konkrete Anpassungen und Tests.
Er ist keine Merge-, Release- oder Produktionsfreigabe.

## 1. Arbeitsstand und Grenzen

Im folgenden Worktree arbeiten:

```text
/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign
Branch: feature/create-pdf-workspace-redesign
HEAD bei Review: fbf7eac5fccf11c651fbdcc40c74a8671ea22c46
Lokale Vergleichsbasis develop / origin/develop:
b84921bda15833b900a9f8e9bed9f792bfc5c417
```

Vor diesem Handoff lagen 192 uncommittete Dateieinträge vor. Der committete
Branchdiff zur lokal vorhandenen develop-Basis umfasst 1035 Dateien. Dies sind
unterschiedliche, teilweise überlappende Mengen; nicht zu einer Dateisumme addieren.
Die Remotebasis wurde im Review nicht neu gefetcht. Vor weiterer Arbeit Branch,
Worktree und Status neu prüfen. Der Hauptcheckout `Canvas` ist nicht automatisch
der hier geprüfte Worktree.

Der letzte Auftrag erlaubte Review und anschließend das Schreiben dieses Handoffs.
Die nachfolgende AI soll bei einem Auftrag zur Umsetzung die unten beschriebenen
Befunde bearbeiten. Keine bereits erfolgten Korrekturen unterstellen.

- Bestehende Änderungen anderer Arbeiten erhalten; kein Reset, Clean oder pauschales Revert.
- Keine Projektcommits, Pushes, PRs oder Merges ohne entsprechenden Nutzerauftrag.
- `.vscode`- und `PVAD.sln`-Änderungen nicht beiläufig übernehmen oder verändern.
- Company-Seiten bleiben außerhalb der Designanpassung. Die Handbuch-Karten wurden
  später ausdrücklich als begrenzte Designänderung beauftragt.
- Cloudanbieter und Produktionsschlüssel bleiben zurückgestellt. Keine Schlüssel
  erzeugen/publizieren und keine Entscheidung dazu erneut erzwingen.
- XLS bleibt zurückgestellt; keine EULA-Annahme oder Produktfreigabe aus einem
  vorhandenen technischen Import-/Exportpfad ableiten.
- Kontorechte, Rollenrechte und tatsächliche Implementation getrennt behandeln.
  Für Privatnutzer ist CSV-Export gesperrt; JSON-Export ist unentschieden und
  stellt damit keine Freigabe dar.

Die Prüfung war risikobasiert. Vertieft wurden aktuelle Designer-, Spreadsheet-,
Import-/Konvertierungs- und Dokumentations-/Pflegeabläufe geprüft. Die über 1000
committeten Branchdateien wurden nicht als vollständiger unabhängiger
Backend-/Native-Audit freigegeben. Diese Grenze bleibt auch nach den folgenden
Korrekturen bestehen.

## 2. Fehler: zuerst bearbeiten

### F-01 — P1: Alte Serverantwort ersetzt neuere Spreadsheet-Arbeit

Fundstellen:

- `pvad-designer/src/pages/SpreadsheetEditorPage.tsx:252`: Sortierergebnis anwenden.
- Dieselbe Datei, `replaceAll` um Zeile 258: Find/Replace-Ergebnis anwenden.
- Dieselbe Datei, `SpreadsheetGrid` um Zeile 449: Grid bleibt währenddessen bedienbar.
- Dieselbe Datei, Dateimenü um Zeile 322: Neues Workbook bleibt aufrufbar.
- `pvad-designer/src/spreadsheet/store.ts:472`: `applyServerWorkbook` ersetzt Sheets
  ohne Vergleich von Projekt-ID oder aktuellem Bearbeitungsstand.

Reproduzierter Ablauf mit echtem Store und synthetischen Daten:

```text
Workbook A anlegen; A1 = "old A".
Request-Snapshot über toWire() erfassen.
A1 während des Requests auf "new edit during request" ändern.
Den alten Snapshot als Serverantwort an applyServerWorkbook übergeben.
Ergebnis: A1 ist wieder "old A".

Weiterer Fall:
Request für A gestartet; anschließend Workbook B anlegen und bearbeiten.
Antwort für A anwenden.
Ergebnis: Projekt-ID bleibt B, aber die Sheets/Inhalte stammen von A.
```

Die Page schützt einzelne Aktionen über `exportLock`/`busy`, nicht aber sämtliche
Bearbeitung und Workbookwechsel. Ein Undo-Schritt ersetzt keine Antwort-Zuordnung.

Anpassung:

- Anfrage an Workbook-Identität und einen geeigneten Bearbeitungs-/Revisionsstand binden.
- Vor jeder Anwendung prüfen, ob der angefragte Zustand noch aktuell ist.
- Veraltete Antworten verwerfen beziehungsweise einen expliziten Konflikt anzeigen.
- Identitätswechsel und zwischenzeitliche Änderungen separat berücksichtigen.
  Nur die ID zu prüfen schützt Änderungen innerhalb desselben Workbooks nicht.
- Sortieren und Find/Replace mit derselben Schutzlogik absichern.

Abnahme/Regressionstests:

- Unverändertes Workbook nimmt aktuelle Antwort an; ein sinnvoller Undo-Schritt bleibt erhalten.
- Zelländerung während des Requests wird nicht durch dessen Antwort überschrieben.
- Wechsel A → B lässt weder Daten noch Identität von B durch A überschreiben.
- Undo/Redo, Import oder erneute Bearbeitung dürfen keinen ungültigen Revisionsvergleich erzeugen.
- Fehler und verworfene Antworten geben Busy/Locks zuverlässig frei.

### F-02 — P1: Lokaler CSV-/JSON-Export umgeht Kontoregeln

Fundstellen:

- `pvad-designer/src/spreadsheet/workspace/ExportMenu.tsx:29` bis 33:
  `allowed()` gibt für CSV und JSON immer `true` zurück.
- `pvad-designer/src/pages/SpreadsheetEditorPage.tsx:185` bis 186:
  direkte lokale Exporte ohne ergänzende Prüfung im Handler.
- `src/Licensing/PVAD.Licensing/PvadAccountLicensePolicy.cs`:
  `export.csv = Deny`, `export.json = Undecided` für Privatnutzer.

Reproduziert am tatsächlichen Exportmenü mit simuliertem Auth-Kontext ohne
Export-Capabilities: CSV und JSON sind aktiv; CSV löst `onExport('csv')` aus.
XLSX wird im selben Kontext korrekt deaktiviert. Dies ist ein reproduzierter
UI-/Kontopolicy-Fehler, kein Nachweis einer serverseitigen Sicherheitsumgehung.

Anpassung:

- Lokale Exporte anhand derselben relevanten Konto- und Rollenregeln prüfen.
- Die Browser-Erzeugung ist kein Grund für eine Freigabe.
- Auch den ausführenden Handler schützen; deaktivierte Menüeinträge allein reichen nicht.
- JSON nicht stillschweigend neu erlauben. Die ausstehende Produktentscheidung erhalten.
- Berechtigung und tatsächliche Formatverfügbarkeit auseinanderhalten.

Abnahme/Regressionstests:

- Privatnutzer können CSV nicht auslösen; unentschiedenes JSON ist nicht pauschal aktiv.
- Fehlende Rolle blockiert einen Export auch bei vorhandener Konto-Capability.
- Tatsächlich freigegebene Exporte funktionieren weiterhin.
- Direkter Handleraufruf umgeht die Prüfung nicht und erzeugt keinen Download.
- Derselbe Kontext ergibt im Menü und im Handler dieselbe Entscheidung.

### F-03 — P2: Abbrechen während Speichern führt trotzdem zur Ersetzung

Fundstelle: `pvad-designer/src/spreadsheet/useReplaceGuard.tsx:51` bis 60.

`onCancel` leert nur den State. Die laufende asynchrone `onSave`-Closure behält
jedoch ihren alten `pending`-Callback und führt ihn nach dem Await aus.

Reproduziert mit dem tatsächlichen Hook, React/jsdom und verzögertem Speicherstub:

```text
Guard für eine Ersetzung öffnen.
"Speichern" klicken; Speichern bleibt zunächst pending.
"Abbrechen" klicken; Dialog ist geschlossen.
Speicherpromise auflösen.
Beobachtet: Ersetzungs-Callback wird trotzdem genau einmal ausgeführt.
```

Anpassung:

- Die beauftragte Ersetzung beim Abbrechen tatsächlich ungültig machen.
- Nach Await nur den weiterhin gültigen Vorgang ausführen; Unmount und neuere
  Dialogvorgänge berücksichtigen.
- Schutz muss für Cancel-Button, Escape und Backdrop konsistent sein.
- Alternativ wäre ein bewusst nicht abbrechbarer Abschnitt zu definieren und
  entsprechend darzustellen; der derzeit funktionierende Cancel-Eindruck darf
  dann nicht bestehen bleiben. Echte Abbruchsemantik ist die bevorzugte Lösung.

Abnahme/Regressionstests:

- Speichern → Abbrechen → Speichererfolg führt keine Ersetzung aus.
- Speicherfehler führt keine Ersetzung aus und erlaubt einen sinnvollen erneuten Versuch.
- Ein alter Vorgang führt nach Öffnen eines neuen Dialogs keinen alten Callback aus.
- Reguläres erfolgreiches Speichern und anschließendes Ersetzen funktioniert einmalig.

### F-04 — P2: TIFF-PDF-Pfad ignoriert angebotene Ausgabeoptionen

Fundstellen:

- `pvad-designer/src/features/convert/imagePdf.ts:134` bis 143:
  TIFF ohne OCR wird importiert und gerendert, ohne die Ausgabeoptionen weiterzugeben.
- `pvad-designer/src/features/convert/ImagesToPdf.tsx:421` bis 444:
  Seitengröße, Ausrichtung, Rand und Qualität sind für diesen Fall auswählbar.

Der Befund wurde durch Verfolgung der tatsächlichen Aufrufkette bestätigt;
eine echte TIFF-End-to-End-Ausgabedatei wurde im Review nicht neu erzeugt.

Anpassung:

- Die Einstellungen auch für diesen Pfad implementieren oder die nicht unterstützten
  Optionen gezielt deaktivieren und verständlich erklären.
- Bei gemischten Bildlisten die Behandlung pro Datei und die gemeinsame Ausgabe beachten.
- Die bereits deaktivierte TIFF-Rotation nicht als neuen Fehler behandeln.
- OCR-Rand-/Qualitätsoptionen sind bereits deaktiviert; den Befund nicht pauschal
  auf alle OCR-Einstellungen ausweiten.

Abnahme/Regressionstests:

- TIFF ohne OCR übernimmt angebotene Einstellungen nachweislich oder bietet sie nicht an.
- Insbesondere A5/Querformat nicht stillschweigend als Import-Standard ausgeben.
- Browserdekodierbare Bilder behalten die funktionierenden Einstellungen.
- Gemischte JPEG/TIFF-Ausgabe hat nachvollziehbare Regeln und keine falsche Erfolgsaussage.

## 3. Unstimmigkeiten: vereinheitlichen

### U-01 — Unterschiedliche Bewertung fehlender Nachweisartefakte

Fundstellen:

- `tools/documentation/check-foundation.mjs:76` bis 78.
- `tools/documentation/maintenance-impact.mjs:61` bis 65.

Reproduzierter Grenzfall ausschließlich auf einer In-Memory-Kopie des Registers:
Bei einer verifizierten Aufgabe alle für den aktuellen Source-Scope passenden
Belege auf einen nicht existierenden Artefaktpfad verweisen lassen. Sonst nichts ändern.

```text
checkFoundation({ maintenance }): effectiveStatus = verified
reportMaintenance({ maintenance }): effectiveStatus = review-required
```

Im echten Register wurden dafür keine Artefakte gelöscht oder Pfade geändert.

Anpassung: Eine gemeinsame Bewertungslogik für erforderliche Nachweise verwenden.
Explizit definieren, wie optionale Artefakte, tatsächlich benötigte Artefakte,
Inline-Nachweise und historische Belege behandelt werden. Fehlende alte Artefakte
sollen aktuelle gültige Nachweise nicht pauschal entwerten; ein fehlender benötigter
aktueller Nachweis darf keine widersprüchlichen Freigabestatus erzeugen.

Test: Check und Report liefern bei identischem Register dieselbe fachliche
Bewertung für fehlende aktuelle Artefakte, vorhandene aktuelle Artefakte,
veraltete Belege und erfolgreichen aktuellen Ersatz eines alten Fehlschlags.

### U-02 — TSV je nach Import-Einstieg unterschiedlich angeboten

- `pvad-designer/src/pages/SpreadsheetImportPage.tsx:38`: TSV ist bei passender
  Capability im separaten Import verfügbar.
- `pvad-designer/src/pages/SpreadsheetEditorPage.tsx:337` und `importFile`:
  Editor-Dateiauswahl/Dispatcher berücksichtigen XLSX, CSV und JSON, aber kein TSV.

Die Einstiege vereinheitlichen oder den abweichenden Umfang ausdrücklich erklären.
Dafür möglichst dieselbe Format-/Berechtigungsdefinition verwenden. XLS-Rückstellung
unverändert erhalten; nicht alle technisch vorhandenen Formate freischalten.

### U-03 — Veraltete Phasenformulierung im Pflege-Skill

`.agents/skills/pvad-documentation-maintainer/SKILL.md:10` bezeichnet die aktuelle
Phase als rein inhaltlich und schließt Designänderungen aus. Inzwischen wurde
die Karten-Gestaltung ausdrücklich vom Nutzer beauftragt; das steht separat in
`checklists/Documentation-Handbook-Cards.md`.

Die Phasenbeschreibung aktualisieren beziehungsweise auf den aktuellen Auftrag
beziehen. Die ausdrückliche Nutzeranweisung hat bereits Vorrang. Daraus keine
neue Genehmigungspflicht oder Freigabe für allgemeine Company-Designänderungen ableiten.

## 4. Änderungsvorschläge: nach den Fehlern priorisieren

### V-01 — Fehlende Grenzfalltests ergänzen

Die grüne Bestandssuite erfasst F-01 bis F-03 nicht ausreichend. Zuerst kleine,
gezielte Tests der beschriebenen realen Abläufe ergänzen und ihren Fehler vor
der Korrektur beobachten. F-04 passend auf Service- und, bei implementierter
Unterstützung, tatsächlicher Ausgabedatei-Ebene prüfen. Keine Testerfolge aus
Attrappen als echte TIFF-/SDK-Ausgabe ausgeben.

### V-02 — Nachweisregister normalisieren

`product-metadata/documentation-maintenance.json` war beim Review etwa 1,4 MB groß.
Quellfingerabdrücke werden in Aufgaben und Belegen vielfach dupliziert. Ganze
Sprachdateien und gemeinsame Quellen lösen außerdem breiten Reviewbedarf aus.

Vorschlag: unveränderliche Quellstände einmal pro Digest speichern und über IDs
referenzieren; gegebenenfalls fachlich passende JSON-Pointer-/Themenscopes nutzen.
Historie, Vergleichbarkeit und fehlende Artefakte müssen nachvollziehbar bleiben.
Das ist eine optionale Refaktorierung nach den Fehlerbehebungen, keine Voraussetzung,
um die vier Fehler separat zu korrigieren. Keine blinde Bulk-Neuverifizierung.

### V-03 — Review-/Merge-Pakete begrenzen

Der Branch enthält Backend-/Lizenzierungsarbeit und zahlreiche neue UI-/Dokubereiche.
Anpassungen und Nachweise pro Thema nachvollziehbar halten. Kleine getrennte
Korrekturcommits/PRs sind erst bei entsprechendem Nutzerauftrag sinnvoll.
Keine Historie umschreiben oder Arbeit in andere Branches verschieben, nur um
diesen Vorschlag automatisch umzusetzen.

## 5. Prüfstand und Reproduktion

Im Review neu ausgeführt:

```sh
npm test --prefix pvad-designer -- --runInBand
# 131 Suites; 1435 Tests und ein Snapshot bestanden.

node tools/documentation/pvad-docs.mjs check
# 136 Tests und die gemeinsamen Quell-/Assetprüfungen bestanden.

git diff --check
# bestanden
```

Die Reproduktionen von F-01/F-03/F-02 verwenden echte Store-/Hook-/Menümodule,
synthetische Eingaben und gezielte Stubs für Speicherung/Auth. Sie sind keine
Backend-/Berechtigungsintegrationstests. Temporäre Hilfsskripte lagen unter:

```text
/tmp/pvad-review-repro.cjs     F-01 und F-03
/tmp/pvad-review-menu.cjs      F-02
/tmp/pvad-review-all-tests.log
/tmp/pvad-review-doc-check.log
```

Diese Dateien sind nicht versioniert und können fehlen. Die obigen Abläufe sind
daher die dauerhafte Reproduktionsbeschreibung; die AI soll daraus passende
Regressionstests im Repository erstellen. U-01 wurde über eine In-Memory-Kopie
und die exportierten Prüffunktionen reproduziert. F-04 ist ein statisch bestätigter
Pfadbefund; U-02/U-03 sind Quell-/Dokumentationsabgleiche.

Nach den Änderungen passende Tests, Typprüfung und Build ausführen. Für größere
Änderungen an bestehenden Abläufen die vorhandenen passenden Browserfälle ergänzen.
Für geänderte Dokuquellen den Pflege-Skill lesen und Inventar, generierte Dateien,
Register und Releasefragment konsistent nachführen. Fingerabdrücke nur nach
inhaltlichem Abgleich aktualisieren; alte Belege nicht umdatieren.

Das Testen eines reparierten Grenzfalls ersetzt keine vollständige unabhängige
Backend-/Native-Prüfung aller früheren Branchänderungen. Die fünf schon vor diesem
Review offenen Fachaufgaben der Gesamtabnahme bleiben separat bestehen:
`INV-02`, `INV-07`, `example-binding-integration`,
`example-migration-integration`, `example-trust-conformance`.

## 6. Empfohlene Bearbeitungsreihenfolge und Abschlussbericht

1. F-01: Workbook-Identität und Revisionsschutz für Serverantworten.
2. F-02: Einheitliche Exportberechtigungen im Menü und Handler.
3. F-03: Echte Abbruchsemantik während des Speicherns.
4. F-04: TIFF-Ausgabeoptionen und UI konsistent behandeln.
5. U-01 bis U-03 nachziehen; V-02/V-03 nur als bewusste zusätzliche Arbeit.
6. Erneut prüfen und Ergebnisse getrennt ausgeben: behobene Fehler,
   verbleibende Unstimmigkeiten, nicht umgesetzte Vorschläge und tatsächlich
   ausgeführte Prüfungen einschließlich Grenzen.

Bei neuen Befunden den Scope und Priorität begründen. Fehlende Produktionsschlüssel
oder Cloudentscheidungen sind kein Anlass, unabhängige lokale Fehlerbehebung
liegenzulassen. Es werden keine Geheimnisse oder Zugangsdaten benötigt.

## 7. Umsetzung (2026-12-06)

Jeder Fehler wurde zuerst mit einem Regressionstest nachgewiesen (Test schlug mit dem alten Code fehl), dann behoben.

| Befund | Korrektur | Test |
|---|---|---|
| F-01 | `workbookBasis()` hält Projekt-ID und Bearbeitungsstand (Identität des `sheets`-Arrays, das jede Bearbeitung neu erzeugt). `applyServerWorkbook(w, basis)` wendet nur an, wenn beides unverändert ist, sonst `false`. Sortieren und Suchen/Ersetzen melden eine verworfene Antwort; `run()` gibt Busy/Lock im `finally` frei. | `spreadsheetWorkspace.test.ts`: unverändert + Undo, Änderung während Request, Wechsel A → B, Undo und Import während Request. |
| F-02 | Eine Entscheidung `exportAllowed()` (Rolle `designer.spreadsheet.export` + Konto-Capability je Format, auch CSV/JSON; „In PDF-Dokument übernehmen“ braucht `designer.pdf.create`) für Menü und Handler; der Handler läuft über `runAllowedExport()`. JSON bleibt nur mit Capability aktiv (unentschieden = nicht freigegeben). | `spreadsheetExportRights.test.tsx`: Privatkonto, fehlende Rolle, freigegebene Exporte, Handler ohne Download, Menü = Handler. |
| F-03 | Jede Ersetzungsanfrage hat eine Kennung; Abbrechen (Knopf, Escape, Hintergrund), eine neue Anfrage oder Unmount machen sie ungültig; nach dem Speichern läuft nur die noch gültige Anfrage. | `spreadsheetReplaceGuard.test.tsx`: Speichern → Abbrechen/Escape/Hintergrund → Erfolg, Fehler + erneuter Versuch, alte Anfrage, regulärer Ablauf genau einmal. |
| F-04 | TIFF ohne Texterkennung: Die vom Server gerenderten Seiten werden mit `fitPdfPages()` auf Seitengröße, Ausrichtung und Rand gelegt („Bildgröße“ unverändert). Qualität gilt hier nicht; die Oberfläche sagt das, sobald ein TIFF in der Liste ist. | `imagePdfTiffOptions.test.ts` (Service-Ebene mit Server-Attrappe, echtes pdf-lib): A5 quer, automatische Ausrichtung je Seite, Rand, Bildgröße. Keine echte TIFF-/SDK-Ausgabedatei erzeugt. |
| U-01 | Gemeinsame Regel `tools/documentation/maintenance-evidence.mjs` für `checkFoundation` und `reportMaintenance`; die harten Integritätsprüfungen der Foundation bleiben. Das neue Modul ist Quelle von `documentation-map`; Fingerabdrücke der drei Aufgaben nachgeführt und je ein neuer Beleg ergänzt, alte Belege unverändert. | `check-foundation.test.mjs`: fehlendes, vorhandenes, altes fehlendes Artefakt, Inline-Beleg, Ersatz eines alten Fehlschlags. |
| U-02 | Eine Formatdefinition `spreadsheet/importFormats.ts` für Import-Seite und Editor-Dateimenü; TSV jetzt auch im Editor. Nebenbefund: Der Editor las CSV bisher ohne Prüfung von `import.csv` im Browser; jetzt gleiche Prüfung und Server-Import wie die Import-Seite. XLS bleibt zurückgestellt. | `spreadsheetWorkspace.test.ts` (U-02). |
| U-03 | Phasenbeschreibung im Pflege-Skill auf den aktuellen Auftrag bezogen (Design nur auf ausdrücklichen Wunsch; Company-Seiten unverändert außerhalb). Fingerabdrücke und Beleg wie bei U-01. | `maintenance-skill.test.mjs`, `pvad-docs.mjs check`. |

Nicht umgesetzt: V-02 (Register normalisieren), V-03 (Pakete trennen). Release-Fragment: `documentation-evidence-assessment-consistency` (impact none) für U-01/U-03.

Ausgeführt: `tsc --noEmit`, `npx jest` (134 Suiten, 1456 Tests), `npm run build`, `node tools/documentation/pvad-docs.mjs check` (137 Tests, Exitcode 0), Versions-Checks, `git diff --check`, Browser-Suite `playwright.account-policy.config.ts`. Grenzen aus Abschnitt 1 und 5 bleiben bestehen; keine Backend-/Native-Integration geprüft.


## 8. Zweiter Review nach den AI-Anpassungen (2026-12-06)

### Aktuelles Ergebnis und nächste Arbeit

Im geprüften Anpassungsumfang wurde kein weiterer blockierender Produktfehler
bestätigt. Die ursprünglichen Kernbefunde sind im Code adressiert. Die nächsten
Arbeiten sind **R-01 und R-02**, nicht eine erneute pauschale Umsetzung der alten
Fehlerliste. Abschnitte 2 bis 6 bleiben als ursprüngliche Befunde und Kontext
stehen; dieser Abschnitt beschreibt den aktuellen Nachprüfstand.

Die beiden offenen Punkte sind Lücken in der Aussagekraft der Regressionstests.
Sie sind kein Nachweis dafür, dass der korrigierte Produktcode derzeit falsch läuft.

### R-01 — Offen: TIFF-Rand tatsächlich prüfen

Fundstelle: `pvad-designer/src/__tests__/imagePdfTiffOptions.test.ts:37` bis 39.
Der Test „a margin keeps the content inside the page“ wählt `margin: 'wide'`,
prüft danach aber nur die Seitengrößen `612 × 792`. Dieselben Größen entstehen
auch dann, wenn der Inhalt ganz ohne Rand platziert wird. Damit ist der im
Testnamen behauptete Randschutz nicht abgesichert.

Anpassungsauftrag:

- Den Test um eine tatsächliche Prüfung der Inhaltsplatzierung ergänzen, etwa
  anhand der PDF-Platzierungsmatrix des eingebetteten Seiteninhalts oder anhand
  gerenderter Inhaltsgrenzen.
- Die vorhandene Server-Attrappe und das echte `pdf-lib` dürfen für einen
  gezielten Layouttest weiterverwendet werden. Dies als simulierten Importpfad
  kennzeichnen; daraus keinen echten TIFF-Decoder-/SDK-Nachweis ableiten.
- Sinnvoll sind unterschiedliche erwartete Platzierung/Skalierung für `none`
  und `wide` bei identischem Seitenformat. Nur unterschiedliche Dateibytes
  zu vergleichen genügt wegen möglicher Metadaten-/Serialisierungsunterschiede nicht.
- Nicht unnötig die funktionierende Produktionsimplementierung ändern, nur um
  einen bequemen Testzugriff einzuführen.

Abnahme:

1. Der Test besteht mit der aktuellen korrekten Randberechnung.
2. Wird der Rand in einer kontrollierten temporären Mutation ignoriert, muss
   der Test scheitern, obwohl die Seitengröße weiterhin stimmt.
3. Die Tests für A5 quer, automatische Ausrichtung und Bildgröße bleiben grün.

### R-02 — Offen: Neue Ersetzungsanfrage in derselben Hook-Instanz prüfen

Fundstelle: `pvad-designer/src/__tests__/spreadsheetReplaceGuard.test.tsx:79`
bis 93.
Der Test „an old save does not run its callback after a new request was opened“
öffnet die zweite Anfrage über ein zweites `render(<Harness ... />)`. Das erzeugt
auch eine zweite `useReplaceGuard`-Instanz mit eigenen Refs. Die erste Instanz
wird bereits durch Cancel ungültig. Damit ist zwar Cancel erneut abgedeckt,
aber nicht das Ablösen einer Anfrage durch eine neue Anfrage in derselben Instanz.

Anpassungsauftrag:

- Einen Harness mit genau einer `useReplaceGuard`-Instanz verwenden, der zwei
  verschiedene Ersetzungs-Callbacks über diese eine Instanz anfordern kann.
- Erste Anfrage öffnen, Speichern verzögern, dann die zweite Anfrage über
  dieselbe Instanz öffnen. Das alte Speicherpromise auflösen.
- Prüfen, dass weder der alte Callback ausgeführt noch der neue Vorgang durch
  das alte Ergebnis geschlossen/freigegeben wird. Die zweite Anfrage muss
  anschließend unabhängig bestätigt oder abgebrochen werden können.
- Zusätzlich einen expliziten Unmount-Fall ergänzen: Speichern beginnen,
  Komponente unmounten, Promise auflösen; keine Ersetzung und kein verspäteter
  Erfolgs-/Fehlerhinweis aus dem aufgegebenen Vorgang.
- Die vorhandenen Cancel-/Escape-/Backdrop- und Fehler-/Retry-Tests erhalten.

Abnahme:

1. Eine neuere Anfrage derselben Hook-Instanz bleibt vom alten Speicherergebnis unberührt.
2. Der alte Callback läuft nicht, der regulär bestätigte neue Callback läuft genau einmal.
3. Unmount macht den laufenden Ersetzungsauftrag wirkungslos.
4. Kein offenes Promise und kein nicht bereinigter Harness beeinflusst andere Tests.

### Bestätigte Korrekturen

- **F-01:** Serverantworten werden an Projekt-ID und Identität des zugrunde
  liegenden Sheet-Zustands gebunden; veraltete Antworten werden verworfen.
- **F-02:** Menü und ausführender Handler verwenden gemeinsame Konto-/Rollenregeln,
  einschließlich lokaler CSV-/JSON-Exporte.
- **F-03:** Abbrechen, eine neue Anfrage und Unmount entwerten die aktive
  Ersetzungskennung; die alte Save-Closure kann nicht mehr pauschal ersetzen.
- **F-04:** Der TIFF-Pfad legt gerenderte Seiten auf Größe/Ausrichtung/Rand um;
  die Qualitätsgrenze wird in der Oberfläche erklärt. Der Randtest bleibt R-01.
- **U-01:** Foundation und Report verwenden dieselbe Nachweisbewertung.
- **U-02:** Die Import-Einstiege verwenden eine gemeinsame Formatdefinition;
  TSV wird auch im Editor berücksichtigt, XLS bleibt zurückgestellt.
- **U-03:** Die Skill-Phasenbeschreibung berücksichtigt ausdrücklich beauftragte
  Designänderungen und erweitert nicht den Company-Scope.

### Im zweiten Review selbst ausgeführte Prüfungen

```sh
npm test --prefix pvad-designer -- --runInBand
# 134 Suites, 1456 Tests und ein Snapshot bestanden.

npm run type-check --prefix pvad-designer
# bestanden, Exitcode 0

node tools/documentation/pvad-docs.mjs check
# 137 Tests und gemeinsame Dokumentationsprüfungen bestanden, Exitcode 0

git diff --check
# bestanden
```

Die in Abschnitt 7 aufgeführten früheren Build-/Browserläufe wurden in diesem
zweiten Review nicht als eigene neue Ausführung bestätigt. Eine echte TIFF-/
Backend-/Native-Integration wurde nicht erneut ausgeführt. Die Behauptung, alle
Tests seien vor dem jeweiligen Fix rot gewesen, wurde nicht rückwirkend für
sämtliche Fälle unabhängig reproduziert. Der grüne aktuelle Stand ist nachgeprüft.

V-02/V-03 und die fünf schon zuvor offenen Fachaufgaben bleiben eigenständige
Folgearbeit. R-01/R-02 sollen diese Aufgaben nicht stillschweigend erweitern oder
schließen. Im zweiten Review wurden keine Produktdateien geändert und keine
Projektcommits erstellt. Dieser Nachtrag ergänzt ausschließlich den Handoff.

## 9. Umsetzung R-01 und R-02 (2026-12-06)

Nur Tests geändert; `imagePdf.ts` und `useReplaceGuard.tsx` sind unverändert (nach jeder Gegenprobe wiederhergestellt, keine Mutationsreste).

### R-01 — erledigt

`imagePdfTiffOptions.test.ts`: Der Randtest liest jetzt die Platzierung des eingebetteten Seiteninhalts aus dem erzeugten PDF. Dazu verknüpft er alle `cm`-Matrizen vor dem `Do` der eingebetteten Seite und bildet die Quellseite (600 × 400 pt) ab. Er vergleicht `none` und `wide` bei identischem Letter-Hochformat:

- `none`: Inhalt [0, 192, 612, 600].
- `wide`: Inhalt [56, 229,33, 556, 562,67], also mindestens 56 pt Abstand zu allen Rändern.

Der Importpfad ist im Test ausdrücklich als simuliert gekennzeichnet (Server-Attrappe, echtes `pdf-lib`); er ist kein TIFF-Decoder- oder SDK-Nachweis.

Abnahme:

1. Der Test besteht mit dem aktuellen Code.
2. Gegenprobe mit `const margin = 0` in `fitPdfPages`: Der Randtest scheitert, während die Seitengrößen stimmen.
3. A5 quer, automatische Ausrichtung und Bildgröße blieben dabei grün.

### R-02 — erledigt

`spreadsheetReplaceGuard.test.tsx`:

- **Eine Hook-Instanz, zwei Callbacks (`TwoRequests`):**
  - Erste Anfrage, Speichern verzögert, zweite Anfrage über dieselbe Instanz, altes Speichern auflösen.
  - Ergebnis: Kein Callback läuft. Der neue Dialog bleibt offen und bedienbar, und es kommt kein Erfolgshinweis.
  - Danach läuft der bestätigte neue Callback genau einmal, der alte nie.
- **Die neuere Anfrage einzeln abbrechen:** Abbrechen und anschließendes Auflösen des alten Speicherns lösen nichts aus.
- **Unmount während des Speicherns, mit Erfolg und mit Fehler:** keine Ersetzung und kein verspäteter Erfolgs- oder Fehlerhinweis.
- **Bereinigung:** `afterEach` löst offene Speicher-Promises auf und räumt den Harness ab; `beforeEach` setzt die Hinweis-Mocks zurück.
- **Bestehende Tests erhalten:** Die Tests für Abbrechen, Escape, Hintergrund und Fehler mit erneutem Versuch sind unverändert.

Gegenprobe ohne die Gültigkeitsprüfung nach dem Speichern: 7 von 9 Tests scheitern, darunter alle neuen.

### Ausgeführt

```sh
npm run type-check --prefix pvad-designer   # Exitcode 0
npx jest (pvad-designer)                    # 134 Suiten, 1459 Tests bestanden
node tools/documentation/pvad-docs.mjs check  # 137 Tests, Exitcode 0
git diff --check                            # bestanden
```

Build und Browser-Suite wurden für diese reinen Teständerungen nicht erneut ausgeführt. V-02/V-03 und die fünf zuvor offenen Fachaufgaben bleiben unverändert offen.

## Merge verification — 2026-12-06

Integrated remote feature commits `90f6692e` and `c7b37961` after committing the reviewed local work as `303732ed`. `origin/develop` was already an ancestor. Conflict resolution retains both Migration approval and native registration-job processing inventory entries and the remote precision acceptance evidence.

The remote relocation of the unchanged `LayerNode` type changes the `layerTree.ts` source hash. Current task fingerprints were updated after inspecting this type-only change; historical evidence was preserved. Five formerly verified tasks are now `review-required` pending renewed scope evidence, alongside the two existing review tasks. No pending integration/conformance tasks were closed.

Merge checks: 1,459 Designer tests and one snapshot passed; 137 documentation tests passed; Designer TypeScript check, data-processing inventory validation, version synchronization and whitespace checks passed. Browser/native integration checks were not repeated.

Remaining verification limits:
- Browser storage validator fails: seven unregistered sources (`CodeView.tsx`, `ContentLibraryPanel.tsx`, `LivePreview.tsx`, `PdfViewer.tsx`, `useTemplateFavorites.ts`, `useAutosavePreference.ts`, `useCollapsibleSections.ts`), plus `pvad-designer-recent-content-v1` missing from its registered source. Inventory/source mappings require follow-up.
- MCP toolchain test cannot execute: local `tools/PVAD.Mcp/node_modules/typescript/package.json` is absent. This is not a passing MCP packaging check.

## 10. Review E-Rechnungen und Code-Workspace — 2026-12-06

**Status: vier offene Befunde; Korrekturen und dauerhafte Regressionstests ausstehend.**

### Umfang und Arbeitsauftrag

Geprüft wurden der neue Commit `1e55fd77` (E-Rechnungsbereich, gegenüber
`f0557300`) und die darauf aufbauenden uncommitteten Code-Workspace-Änderungen,
einschließlich Tests, sechs Sprachdateien, neuer CSS-Datei und Planungsdatei.
Die folgenden Befunde korrigieren keine früheren Abnahmeergebnisse rückwirkend.
Vorherige offene Inventar-, MCP-, Dokumentations- und Fachaufgaben bleiben offen.

Die nachfolgende AI soll die vier Befunde beheben und ihre Regressionstests
ergänzen. Keine allgemeinen Company-Designänderungen, keine neuen Cloud- oder
Lizenzentscheidungen. Commit oder Push nur auf gesonderten Auftrag des Nutzers.

### Fehler

#### N-F-01 — P1: XML-Prüfergebnis bleibt nach Standard-/Profilwechsel gültig sichtbar

**Datei:** `pvad-designer/src/features/e-invoice/EInvoiceCheckPage.tsx`,
`StandardChoice` mit `onChange={setSettings}` sowie `validateXml`.

**Ablauf:** XML auswählen, erfolgreich prüfen, anschließend Standard oder Profil
ändern. Das alte Ergebnis bleibt stehen. Ein Einstellungswechsel während einer
laufenden Prüfung entwertet außerdem deren Anfragekennung nicht; die alte Antwort
kann unter den inzwischen geänderten Einstellungen angezeigt werden.

**Auswirkung:** Ein positives Konformitäts-/Prüfergebnis kann als Ergebnis für eine
andere Standard-/Profilkombination verstanden werden.

**Korrekturvorschlag:** Jede Änderung relevanter Eingaben entwertet Bericht und
laufende Anfrage. Ergebnisse gehören zu einem exakten Snapshot aus Datei und
Prüfeinstellungen. Alte Antworten dürfen diesen Zustand nicht wiederherstellen.

**Abnahme:**

- [ ] Nach erfolgreicher Prüfung Standard ändern: alter Bericht verschwindet.
- [ ] Dasselbe separat für den Profilwechsel prüfen.
- [ ] Verzögerte Prüfung starten, Einstellungen ändern, alte Antwort auflösen:
      kein alter Bericht erscheint; erneute Prüfung mit aktuellen Einstellungen möglich.
- [ ] Ein unveränderter Eingabesnapshot zeigt sein Ergebnis weiterhin korrekt an.

**Nachweis:** Temporäre unabhängige React/Jest-Gegenprobe reproduzierte den Fehler:
Der Bericht blieb nach einem Wechsel von ZUGFeRD zu XRechnung im DOM.

#### N-F-02 — P2: Verspätete XML-Erkennung überschreibt neuere Eingaben

**Dateien:**

- `pvad-designer/src/features/e-invoice/EInvoiceAttachPage.tsx`, `chooseXml`.
- `pvad-designer/src/features/e-invoice/EInvoiceCheckPage.tsx`, `chooseFile`.

**Ablauf:** XML A auswählen und dessen `text()` verzögern. XML B auswählen und
vollständig erkennen lassen. Danach A auflösen. Nach dem `await` fehlt eine
Gültigkeitsprüfung; A kann Erkennung und Standardeinstellungen von B überschreiben.
Eine inzwischen manuell gewählte Einstellung kann ebenfalls überschrieben werden.
In „Anhängen“ umgeht `setSettingsState` dabei die normale Preflight-Invalidierung.

**Auswirkung:** Die sichtbare Datei und die verwendeten Standardeinstellungen
passen nicht mehr zusammen; ein vorhandener Preflight kann andere Einstellungen
beschreiben als der anschließende Attach-Aufruf.

**Korrekturvorschlag:** Dateierkennung mit einer gültigen Auswahl-/Anfragekennung
absichern. Entfernen, Ersetzen und manuelle Einstellungsänderungen müssen alte
Erkennungsantworten entwerten. Während noch keine endgültigen Einstellungen
feststehen, keinen dazu inkonsistenten Preflight zulassen oder behalten.

**Abnahme:**

- [ ] Auf beiden Seiten: A langsam, B schnell, A zuletzt auflösen; Datei, Erkennung
      und Einstellungen bleiben bei B.
- [ ] Datei entfernen und danach deren alte Erkennung auflösen: keine Wiederherstellung.
- [ ] Während der Erkennung Einstellungen manuell ändern: spätere Erkennung
      überschreibt diese Entscheidung nicht unbemerkt.
- [ ] Preflight und Freigaben gelten nur für die tatsächlich beim Anhängen verwendeten Eingaben.

**Nachweis:** Temporäre React/Jest-Gegenprobe auf der Attach-Seite reproduzierte:
Die neue Datei war XRechnung, nach Auflösen der alten Erkennung stand ZUGFeRD im
Standardfeld. Derselbe fehlende Schutz nach `await` wurde auf der Check-Seite im
Quellcode festgestellt; dort wurde die Dateierkennungs-Gegenprobe nicht separat ausgeführt.

### Unstimmigkeiten

#### N-U-01 — P2: Neuer Reset-Dialog verspricht Rückkehr zum Design, Handler behält Änderungen

**Datei:** `pvad-designer/src/components/CodeEditor/LiveCodeEditor.tsx`, `restore`;
Texte `restoreReview.json` in den sechs `codeEditor.json`-Sprachdateien.

**Ablauf:** Gültiges JSON ändern, „Zurücksetzen“ öffnen und bestätigen. Der Handler
liest `previewDesign`, das durch die Live-Vorschau bereits den geänderten Entwurf
enthält. Der geänderte Inhalt bleibt erhalten und wird als `Saved` markiert.

**Einordnung:** Die Handler-Logik bestand bereits vor dem neuen Redesign; der neue
Bestätigungsdialog verspricht nun ausdrücklich, Änderungen zu verwerfen und zum
aktuellen Design zurückzukehren. Das ist keine neu eingeführte Handler-Regression,
aber ein bestätigter Widerspruch im geprüften neuen Bedienablauf.

**Korrekturvorschlag:** Fachlich passende kanonische Designbasis verwenden und
Dokumentrevision sowie serverseitigen Speicherzustand berücksichtigen. `Saved`
nur anzeigen, wenn der zurückgesetzte Inhalt tatsächlich entsprechend gespeichert
ist. Lokale Änderungen nicht als kanonische Basis behandeln.

**Abnahme:**

- [ ] Gültige JSON-Änderung zurücksetzen: Inhalt entspricht der festgelegten
      kanonischen Basis, nicht der bearbeiteten Live-Vorschau.
- [ ] Ungültiges JSON und Zurücksetzen nach einem C#-Lauf separat prüfen.
- [ ] Abbrechen erhält den Entwurf.
- [ ] Status und serverseitiger Entwurf stimmen nach dem Reset überein.
- [ ] Bestehenden Test korrigieren, der nach dem Reset weiterhin `Changed` erwartet.

**Nachweis:** Temporäre React/Jest-Gegenprobe erwartete `initialDesign`; tatsächlich
blieben Name `Changed` und das neu hinzugefügte Linienelement erhalten.

#### N-U-02 — P2: Beispieleinfügung verspricht Undo, ersetzt aber die Editorinstanz

**Dateien:** `LiveCodeEditor.tsx`, `insertStarter` und `JsonEditorPane`-Schlüssel;
`JsonEditorPane.tsx`; Texte `examples.replaces` in den sechs Sprachdateien.

**Befund:** Der Dialog verspricht Wiederherstellung des bisherigen Entwurfs mit
⌘Z. `insertStarter` erhöht jedoch `editorKey`; dadurch wird der Monaco-Wrapper neu
montiert. Eine Übernahme der bisherigen Modell-/Undo-Historie ist nicht implementiert.
Die vorhandenen Workspace-Tests ersetzen `JsonEditorPane` durch eine Attrappe und
können dieses Undo-Versprechen nicht belegen.

**Auswirkung:** Der Nutzer bestätigt das Überschreiben im Vertrauen auf eine
Wiederherstellungsmöglichkeit, die dieser Ablauf nicht zuverlässig bietet.

**Korrekturvorschlag:** Beispiel als rückgängig machbare Monaco-Editoperation in
das bestehende Modell einfügen, mit definierten Undo-Grenzen. Alternativ eine
explizite Wiederherstellungsfunktion bereitstellen und alle Sprachtexte entsprechend
anpassen; keine unbelegte Undo-Zusage stehen lassen.

**Abnahme:**

- [ ] Mit echtem Monaco: eigenen Entwurf ändern, Beispiel bestätigen, Undo ausführen;
      der vollständige vorherige Entwurf kehrt zurück.
- [ ] Redo stellt das Beispiel wieder her.
- [ ] Abbrechen verändert weder Inhalt noch Undo-Historie.
- [ ] Alle sechs Sprachtexte entsprechen dem tatsächlich unterstützten Ablauf.

**Nachweisgrenze:** Quellcodebefund zum Remount und zur fehlenden Undo-Übernahme;
kein eigener Browser-/Monaco-Undo-Lauf in diesem Review.

### Ausgeführte Prüfungen und Grenzen

```sh
npm test --prefix pvad-designer -- --runInBand
# 135 Suiten, 1482 Tests und ein Snapshot bestanden.

npm run type-check --prefix pvad-designer
# bestanden

node tools/documentation/pvad-docs.mjs check
# gemeinsame Prüfungen und 137 Tests bestanden

git diff --check
# bestanden
```

Zusätzliche temporäre Gegenproben, ohne dauerhafte Änderung der Testdateien:

- E-Rechnungs-Harness: 17 bestehende Tests bestanden; die zwei ergänzten
  Sollverhaltensprüfungen für N-F-01 und N-F-02 scheiterten reproduzierbar.
- Code-Workspace-Harness: 15 bestehende Tests bestanden; die ergänzte
  Sollverhaltensprüfung für N-U-01 scheiterte reproduzierbar.
- Die temporären Testkopien wurden danach entfernt. Die korrigierende AI muss
  dauerhafte Regressionstests hinzufügen; die Gegenproben sind kein grüner Fix-Nachweis.

Browser-, Backend-, Native- und externe Konformitätsprüfungen wurden in diesem
Review nicht erneut ausgeführt. Die grünen vorhandenen Tests widerlegen die vier
Befunde nicht. Der Review änderte keine Produktdateien und erstellte keinen Commit.
Dieser Nachtrag dokumentiert nur die Ergebnisse und die nächste Abnahme.

## 11. Umsetzung N-F-01, N-F-02, N-U-01 und N-U-02 — 2026-12-06

**Status: alle vier Befunde aus Abschnitt 10 behoben, mit dauerhaften Regressionstests. Nicht committet.**

### N-F-01 — Prüfergebnis gehört zu genau einem Eingabesnapshot

`EInvoiceCheckPage.tsx`: Neues `changeSettings` ersetzt `setSettings` an `StandardChoice`. Jede Standard- oder Profiländerung erhöht die Anfragekennung (`request`), entwertet eine laufende Erkennung (`selection`) und entfernt das bisherige Ergebnis. Verspätete Antworten für ältere Einstellungen werden verworfen.

- [x] Nach erfolgreicher Prüfung Standard ändern: alter Bericht verschwindet (`eInvoiceArea.test.tsx`, „changing the standard …“).
- [x] Dasselbe separat für den Profilwechsel („changing the profile …“).
- [x] Verzögerte Prüfung, Einstellungen ändern, alte Antwort auflösen: kein alter Bericht; erneute Prüfung sendet die aktuellen Einstellungen und zeigt deren Ergebnis.
- [x] Ein unveränderter Snapshot zeigt sein Ergebnis weiterhin an.

### N-F-02 — Verspätete XML-Erkennung überschreibt keine neueren Eingaben

`EInvoiceCheckPage.tsx` (`chooseFile`) und `EInvoiceAttachPage.tsx` (`chooseXml`): Die Erkennung trägt eine Auswahlkennung und prüft sie nach dem `await`. Eine neue Datei, das Entfernen oder eine manuelle Einstellungsänderung entwertet sie. Während der Erkennung sind „Prüfen“ bzw. „Prüfen, was sich ändert“ (Preflight) gesperrt. Übernimmt die Erkennung Einstellungen, verwirft „Anhängen“ zuvor Preflight und Freigaben über `invalidate()`; das umgeht diese Invalidierung nicht mehr.

- [x] Auf beiden Seiten: A langsam, B schnell, A zuletzt: Datei, Erkennung und Standard bleiben bei B.
- [x] Datei entfernen, danach alte Erkennung auflösen: keine Wiederherstellung (Attach).
- [x] Manuelle Einstellung während der Erkennung bleibt erhalten (Check).
- [x] Preflight und Freigaben gelten nur für die beim Anhängen verwendeten Eingaben: Ein Profilwechsel verwirft Preflight und Freigabe, und der Attach-Aufruf sendet das neue Profil ohne die alte Freigabe.

### N-U-01 — „Zurücksetzen“ kehrt zum kanonischen Design zurück

`LiveCodeEditor.tsx`, `restore`: Bei einem gespeicherten Workspace wird der vorhandene Server-Endpunkt `POST …/code-workspace/restore` genutzt (neu im Client: `restoreCodeDraft`). JSON kehrt zu `CanonicalDesignJson` zurück, eine C#-Quelle wird geleert. Angezeigt wird genau die Quelle, die der Server zurückgibt. „Aktuell“ bzw. „Veraltet“ wird erst nach erfolgreicher Antwort gesetzt; ein 409 zeigt „Konflikt“ und behält den Entwurf. Ohne gespeicherten Workspace wird lokal auf die kanonische Basis zurückgesetzt (`baseline` = `canonicalDesign` des Workspace, nach Übernehmen das übernommene Design), nie auf die bearbeitete Live-Vorschau.

- [x] Gültige JSON-Änderung zurücksetzen: Inhalt entspricht der kanonischen Basis, das neue Linienelement ist weg (`codeWorkspace.test.tsx`, „reset returns the JSON design …“).
- [x] Zurücksetzen nach einem C#-Lauf geprüft (C#: leer, „veraltet“, Server-Restore mit `csharpPdf`).
  Korrektur laut R-04 (Abschnitt 12): ungültiges JSON war hier entgegen der ursprünglichen Abhakung
  nicht geprüft; der Nachweis folgt in Abschnitt 13.
- [x] Abbrechen erhält den Entwurf, kein Server-Aufruf.
- [x] Status und Server stimmen überein: nach dem Reset kein weiterer Autosave, Status „aktuell“ nur nach Server-Antwort. Fehlerfall (409) getestet.
- [x] Bestehenden Test korrigiert: Nach „Übernehmen“ ist das übernommene Design die Basis, ein späterer Reset verwirft die Folgeänderung „Newer edit“.

Gegenprobe: Mit der alten Logik (Reset auf die Live-Vorschau, ohne Server) schlagen 4 der 18 Workspace-Tests fehl.

### N-U-02 — „Beispiel einfügen“ ist wirklich rückgängig zu machen

`JsonEditorPane.tsx`: Neue Handle-Methode `replaceContent` fügt das Beispiel als eine Monaco-Bearbeitung mit Undo-Grenzen ein (`pushUndoStop`/`executeEdits`). Der Editor wird nicht mehr neu montiert. `LiveCodeEditor.tsx` gibt den Fokus dem Editor zurück, sobald der Dialog geschlossen ist, damit Rückgängig direkt im Editor wirkt. Nur wenn Monaco noch nicht bereit ist, gilt der alte Weg. Der Dialogtext nennt jetzt „⌘Z bzw. Strg+Z“, in allen sechs Sprachen.

- [x] Mit echtem Monaco (Playwright „PDF with Code …“): Beispiel bestätigen, Rückgängig bringt den vollständigen vorherigen Entwurf zurück.
- [x] Wiederherstellen stellt das Beispiel wieder her; erneutes Rückgängig geht wieder zurück.
- [x] Abbrechen verändert weder Inhalt noch Undo-Historie (Rückgängig danach lässt den Inhalt unverändert).
- [x] Sprachtexte entsprechen dem Ablauf.

Hinweis zur Prüfumgebung: Der emulierte Desktop-Browser ist kein Mac, Monaco nutzt dort Strg+Z/Strg+Y. Der Test verwendet diese Tasten; auf dem Mac gelten ⌘Z/⇧⌘Z. Gegenprobe: Mit dem alten Einfügen per Neumontage schlägt der Browser-Test bei Rückgängig fehl.

### Prüfungen

```sh
npm run type-check --prefix pvad-designer            # bestanden
npm test --prefix pvad-designer                      # 135 Suiten, 1494 Tests bestanden
node tools/documentation/pvad-docs.mjs check         # 137 Tests bestanden
git diff --check                                     # bestanden
npx playwright test -c playwright.account-policy.config.ts -g "PDF with Code" --repeat-each 3   # 6/6
```

E-Rechnungs-Gegenprobe: Mit den Seiten aus `1e55fd77` schlagen 6 der 9 neuen Snapshot-Tests fehl. Die übrigen drei sichern Verhalten ab, das schon vorher stimmte: unveränderter Snapshot (Check), Entfernen der XML (Attach; das Standardfeld war bereits ausgeblendet) sowie Preflight und Freigaben nach einem Profilwechsel (Attach).

Nicht ausgeführt: Tests gegen den echten Server (`e2e/account-designer-flow.spec.ts`, `e2e/code-workspace-authenticated.spec.ts`), Backend- und Native-Prüfungen. Die offenen Punkte aus „Merge verification“ (Browser-Storage-Inventar, MCP-Toolchain) bleiben offen.

## 12. Unabhängiger Nachreview der Korrekturen aus Abschnitt 11 — 2026-12-06

**Status: bisherige vier Befunde grundsätzlich adressiert; neuer Fehler R-03 und
Nachweislücke R-04 offen. Keine vollständige Freigabe des neuen Restore-Ablaufs.**

Geprüft wurden die uncommitteten Korrekturen für N-F-01, N-F-02, N-U-01 und
N-U-02 einschließlich Client-/Serververtrag des bestehenden Restore-Endpunkts,
Regressionstests und Handoff-Angaben. Frühere offene Inventar-, MCP-, Dokumentations-
und Fachaufgaben werden dadurch nicht geschlossen. Die nächste AI soll R-03
beheben und R-04 mit einem tatsächlichen Test abdecken. Commit/Push nur auf
separaten Nutzerauftrag.

### Fehler

#### R-03 — P1: Verzögerte Restore-Antwort überschreibt nachträglich eingegebenen Code

**Datei:** `pvad-designer/src/components/CodeEditor/LiveCodeEditor.tsx`, `restore`,
insbesondere `show(sourceOf(workspace, source))` nach `await restoreCodeDraft(...)`
und der anschließende Statuswechsel. `JsonEditorPane` erhält weiterhin nur
`readOnly={readOnlyViewport}`; die laufende Restore-Anfrage sperrt die Bearbeitung nicht.

**Reproduktion:**

1. Einen gespeicherten Workspace öffnen und den JSON-Entwurf ändern.
2. Zurücksetzen bestätigen, die Serverantwort aber noch nicht auflösen.
3. Während die Anfrage läuft, neuen Code eingeben, etwa den Namen `Newer edit`.
4. Die erfolgreiche Restore-Antwort mit der kanonischen Quelle auflösen.
5. Die Antwort ersetzt die inzwischen neu eingegebene Quelle durch `Original`
   und markiert diese als gespeichert. Die neueren Eingaben gehen verloren.

**Ursache:** Die neue asynchrone Restore-Logik übernimmt die Antwort ohne Vergleich
mit der inzwischen bearbeiteten Quellversion. Deaktivierte Tabs und Aktionen
verhindern das Tippen im Monaco-Editor nicht.

**Korrekturvorschlag:** Entweder die Bearbeitung für die gesamte Restore-Operation
wirksam sperren oder Änderungen anhand einer Quell-/Änderungskennung schützen.
Bei weiterhin erlaubter Bearbeitung muss die neue Serverrevision übernommen werden,
ohne die späteren lokalen Eingaben zu verwerfen oder fälschlich als gespeichert
zu markieren. Auch noch ausstehende Editor-Debounce-Callbacks berücksichtigen.

**Abnahme:**

- [ ] Erfolgreiches Zurücksetzen ohne nachträgliche Eingabe funktioniert weiterhin.
- [ ] Verzögerte Restore-Antwort plus nachträgliche Eingabe: Die Eingabe wird entweder
      tatsächlich verhindert oder bleibt nach der Antwort vollständig erhalten.
- [ ] Bei erlaubter Eingabe: Status bleibt für die neueren Eingaben ungespeichert;
      ein nachfolgendes Speichern verwendet die neue Serverrevision.
- [ ] Noch ausstehende Editor-Debounce-Callbacks können den geschützten Zustand
      nicht nachträglich überschreiben oder falsch markieren.
- [ ] Fehler-/409-Pfad erhält den lokalen Entwurf und bleibt bedienbar.
- [ ] Dauerhaften Regressionstest mit verzögerter Antwort ergänzen; bei einer
      Editor-Sperre deren tatsächliche Monaco-Wirkung prüfen, nicht nur den Buttonstatus.

**Unabhängiger Nachweis:** Temporäre Kopie des Workspace-Testharness mit einer
zusätzlichen Sollverhaltensprüfung: 18 bestehende Tests bestanden; der neue Test
scheiterte reproduzierbar. Vor Auflösen der Antwort enthielt die Quelle `Newer edit`,
danach `Original`. Die temporäre Testdatei wurde entfernt; dies ist kein dauerhafter
Regressionstest und kein Fix-Nachweis.

### Unstimmigkeiten / Nachweislücke

#### R-04 — Ungültiges JSON ist entgegen Testname und Handoff nicht geprüft

**Datei:** `pvad-designer/src/__tests__/codeWorkspace.test.tsx`, Test
`reset also works for invalid JSON and after a C# run`.

Der JSON-Teil betätigt lediglich `edit draft`. Diese Testattrappe übergibt
`JSON.stringify(changedDesign)` und damit gültiges JSON. Die in Abschnitt 11
abgehakte Prüfung „Ungültiges JSON … separat geprüft“ ist durch diesen Test
nicht belegt. Daraus folgt kein bewiesener Produktfehler bei ungültigem JSON,
sondern eine konkrete Lücke im Nachweis.

**Abnahme:**

- [ ] Tatsächlich syntaktisch ungültigen Quelltext in den JSON-Editor geben.
- [ ] Vor dem Reset den ungültigen Zustand belegen.
- [ ] Reset bestätigen: kanonische gültige Quelle und passender Status erscheinen;
      veraltete Syntaxdiagnostik verschwindet.
- [ ] Abbrechen erhält den ungültigen Entwurf.
- [ ] Testbezeichnung und Handoff-Abhakung entsprechen dem tatsächlich geprüften Fall.

### Selbst ausgeführte Prüfungen

```sh
npm test --prefix pvad-designer -- --runInBand
# 135 Suiten, 1494 Tests und ein Snapshot bestanden.

npm run type-check --prefix pvad-designer
# bestanden

node tools/documentation/pvad-docs.mjs check
# gemeinsame Prüfungen und 137 Tests bestanden

# Im Verzeichnis pvad-designer:
./node_modules/.bin/playwright test -c playwright.account-policy.config.ts \
  -g 'PDF with Code' --reporter=list --output=/tmp/pvad-rereview-browser
# 2/2 bestanden: Chromium Desktop und Mobil.

git diff --check
# bestanden
```

Der Desktop-Browserfall bestätigt mit echtem Monaco Beispieleinfügung sowie
Undo/Redo; der mobile Fall prüft die mobile Oberfläche. Die Browserfälle verwenden
synthetische API-Antworten und belegen keine echte Backendintegration. Der erste
Browserstart scheiterte an der Sandbox-Portfreigabe (`EPERM`); der anschließende
Lauf mit freigegebenen lokalen Testservern bestand. Die in Abschnitt 11 genannten
sechs Wiederholungsläufe wurden hier nicht erneut ausgeführt.

Tests gegen den echten Server, Native- und externe Konformitätsprüfungen wurden
nicht ausgeführt. Der Nachreview änderte keine Produktdateien und erstellte keinen
Commit. Dieser Nachtrag ergänzt ausschließlich den Handoff; er ersetzt weder die
historischen Nachweise noch schließt er R-03/R-04.

## 13. Umsetzung R-03 und R-04 — 2026-12-06

**Status: R-03 behoben, R-04 mit tatsächlichem Test geschlossen. Nicht committet.**

### R-03 — Verzögerte Restore-Antwort überschreibt nachträglich eingegebenen Code

**Entscheidung:** Bearbeitung bleibt während des Zurücksetzens erlaubt; spätere Eingaben haben Vorrang.
Eine reine Button-Sperre hätte Monaco nicht gesperrt, und eine Editor-Sperre hätte bei langsamer
Antwort das Tippen ohne Erklärung blockiert.

**Umsetzung** (`LiveCodeEditor.tsx`, `restore`):

- Beim Start wird die Quelle gemerkt, die zurückgesetzt werden soll (`requested`).
- Nach der Serverantwort werden Workspace-Revision, Basisversion und kanonische Vergleichsbasis
  immer übernommen.
- Danach wird verglichen mit dem aktuellen Entwurf **und** dem Editorinhalt
  (`editorRef.getValue()`), damit auch Tastenanschläge zählen, deren 400-ms-Debounce noch nicht
  gefeuert hat.
- Unterscheidet sich eines davon: Die neuere Eingabe bleibt stehen, Status „Geändert“, bei JSON
  werden Vorschau und lokale Diagnose neu berechnet. Das automatische Speichern läuft danach mit der
  **neuen** Serverrevision.
- Sonst wie bisher: kanonische Quelle, Status „Aktuell“ (JSON) bzw. „Veraltet“ (C#).
- Ein später feuernder Debounce-Callback setzt nur den ohnehin gezeigten Text und „Geändert“; er kann
  nichts fälschlich als gespeichert markieren. Beim erfolgreichen Zurücksetzen ohne Eingabe wird der
  Editor neu aufgebaut, dessen Unmount verwirft den Timer.
- Fehler-/409-Pfad unverändert: Entwurf bleibt, Status „Konflikt“, Fehlermeldung, bedienbar.
- Quell-Tabs sind während `busy` gesperrt, die Quelle kann also nicht mitten in der Anfrage wechseln.

**Abnahme:**

- [x] Erfolgreiches Zurücksetzen ohne nachträgliche Eingabe funktioniert weiterhin (bestehende Tests).
- [x] Verzögerte Antwort plus nachträgliche Eingabe: Eingabe bleibt vollständig erhalten.
- [x] Status bleibt „Geändert“; das folgende Speichern verwendet die neue Serverrevision (2), danach „Aktuell“.
- [x] Noch ausstehende Debounce-Eingabe wird nicht überschrieben (eigener Test).
- [x] Fehler-/409-Pfad erhält den Entwurf (bestehender Test `a failed reset keeps the draft …`).
- [x] Dauerhafte Regressionstests mit verzögerter Antwort (keine Editor-Sperre, daher keine Monaco-Sperrprüfung nötig).

### R-04 — Ungültiges JSON tatsächlich prüfen

- [x] Die Testattrappe hat einen Knopf `type invalid json`, der syntaktisch ungültigen Text liefert.
- [x] Vor dem Reset belegt: Entwurf ist der ungültige Text, Problems zeigt den Syntaxfehler, Vorschau leer.
- [x] Abbrechen: kein Serveraufruf, ungültiger Entwurf und Syntaxfehler bleiben.
- [x] Bestätigen: kanonische gültige Quelle, Status „Aktuell“, Syntaxfehler weg („Keine Probleme“), Vorschau wieder `Original`.
- [x] Der alte Test heißt jetzt `reset also works after a C# run`; der neue `reset replaces syntactically
      invalid JSON with the canonical design; cancel keeps it`. Abschnitt 11 ist korrigiert.

### Tests und Gegenprobe

`src/__tests__/codeWorkspace.test.tsx`, jetzt 21 Tests. Die Attrappe von `JsonEditorPane` ist ein
`forwardRef` mit `getValue`, der noch nicht gemeldeten Text simulieren kann. Neu:

- `reset replaces syntactically invalid JSON with the canonical design; cancel keeps it`
- `code typed while a reset is pending survives the late answer and is saved on the new revision`
- `keystrokes still waiting in the editor debounce are not overwritten by a late reset`

Gegenprobe: Mit deaktivierter Schutzbedingung scheitern genau die beiden R-03-Tests (19/21); Datei danach
wiederhergestellt.

```sh
npm run type-check --prefix pvad-designer            # bestanden
npx jest --runInBand   (pvad-designer)               # 135 Suiten, 1497 Tests bestanden
playwright test -c playwright.account-policy.config.ts -g 'PDF with Code'   # 2/2 (Desktop, Mobil)
git diff --check                                     # bestanden
```

Nicht ausgeführt: Tests gegen den echten Server, Native- und externe Konformitätsprüfungen. Kein Commit.

## 14. Unabhängiger Nachreview zu Abschnitt 13 — 2026-12-06

**Status: R-03 und R-04 behoben; neuer Reset-Randfall R-05 offen (P2).**

Die Korrekturen schützen während einer laufenden Restore-Anfrage neu eingegebenen
Code und prüfen jetzt tatsächlich syntaktisch ungültiges JSON. Die Prüfung dieses
Korrekturumfangs ergab folgenden weiteren Randfall. Frühere offene Aufgaben bleiben
unverändert offen; dies ist keine vollständige Branch-Freigabe.

### R-05 — P2: Noch nicht gemeldete Eingabe vor der Bestätigung wird fälschlich geschützt

**Datei:** `pvad-designer/src/components/CodeEditor/LiveCodeEditor.tsx`, `restore`,
insbesondere `const requested = latestDrafts.current[source]` und der Vergleich
nach `await restoreCodeDraft(...)` mit `editorRef.current?.getValue()`.

**Reproduktion:**

1. Einen gespeicherten Workspace mit kanonischer Quelle `Original` öffnen.
2. Im Editor Änderungen eingeben, etwa `Changed` und ein zusätzliches Linienelement.
3. Zurücksetzen bestätigen, bevor der 400-ms-Debounce die Eingabe an den
   React-Zustand gemeldet hat. Nach der Bestätigung nichts mehr eingeben.
4. Die erfolgreiche Serverantwort mit der kanonischen Quelle auflösen.
5. Der geänderte Text bleibt erhalten und wird als `Modified` behandelt, statt
   durch die bestätigte kanonische Quelle ersetzt zu werden. Der Autosave kann
   diese eigentlich zum Verwerfen bestätigten Änderungen anschließend wieder speichern.

**Ursache:** `requested` erfasst den älteren React-Entwurf, nicht den tatsächlichen
Editorinhalt zum Zeitpunkt der Bestätigung. Beim Eingang der Antwort unterscheidet
sich der Editorinhalt deshalb von `requested`, obwohl seit der Bestätigung keine
neue Eingabe erfolgte. Die R-03-Schutzbedingung verwechselt vor der Bestätigung
vorhandene, noch nicht gemeldete Änderungen mit nachträglichen Eingaben.

**Korrekturvorschlag:** Bei Bestätigung den tatsächlichen Editorinhalt und eine
geeignete Änderungskennung erfassen. Nur Eingaben nach dieser Bestätigung dürfen
den Reset überholen. Dabei berücksichtigen, dass ein später ausgelöster
Debounce-Callback älteren Text in den React-Zustand melden kann; dieser Callback
allein ist kein Beleg für eine neue Benutzereingabe. Die R-03-Sicherung darf nicht
entfernt werden.

**Abnahme:**

- [ ] Noch ausstehende Debounce-Eingabe existiert bereits vor der Bestätigung,
      danach keine Eingabe: Reset zeigt die kanonische Quelle mit korrektem Status.
- [ ] Ein Debounce-Callback, der nur diese frühere Eingabe meldet, verhindert den
      Reset nicht und stellt den verworfenen Text auch nach der Antwort nicht wieder her.
- [ ] Kein nachfolgender Autosave speichert die bewusst verworfene Quelle erneut.
- [ ] Tatsächlich nach der Bestätigung eingegebener Code bleibt weiterhin erhalten,
      auch wenn dessen Debounce noch aussteht (R-03).
- [ ] Bei erhaltenen neueren Eingaben verwendet das anschließende Speichern die
      neue Serverrevision; Fehler-/409-Pfade bleiben unverändert korrekt.
- [ ] Dauerhaften Regressionstest für die zeitliche Trennung vor/nach Bestätigung
      ergänzen, nicht nur einen weiteren Test mit Eingabe während der Anfrage.

**Unabhängiger Nachweis:** Temporäre Kopie des aktuellen Workspace-Testharness.
`unflushedTyping` wurde bereits vor der Reset-Bestätigung auf den geänderten
Quelltext gesetzt; nach der Bestätigung erfolgte keine weitere Eingabe. Erwartet
war nach der Antwort `Original`, tatsächlich blieben `Changed` und das zusätzliche
Linienelement erhalten. 21 bestehende Tests bestanden, die ergänzte
Sollverhaltensprüfung scheiterte reproduzierbar. Die temporäre Testdatei wurde
anschließend entfernt; die korrigierende AI muss den dauerhaften Test ergänzen.

### Im Nachreview selbst ausgeführte Prüfungen

```sh
npm test --prefix pvad-designer -- --runInBand
# 135 Suiten, 1497 Tests und ein Snapshot bestanden.

npm run type-check --prefix pvad-designer
# bestanden

node tools/documentation/pvad-docs.mjs check
# gemeinsame Prüfungen und 137 Tests bestanden

git diff --check
# bestanden
```

Browser-, echte Backend-, Native- und externe Konformitätsprüfungen wurden diesmal
nicht erneut ausgeführt. Die Browserangaben in Abschnitt 13 sind historische
Umsetzungsnachweise und kein neuer Lauf dieses Nachreviews. Keine Produktdateien
wurden dauerhaft geändert, kein Commit erstellt. Dieser Nachtrag ergänzt nur den
Handoff; R-05 bleibt bis zur Korrektur und erneuten Prüfung offen. Commit/Push nur
auf separaten Nutzerauftrag.

## 15. Umsetzung R-05 — 2026-12-06

**Status: R-05 behoben, R-03-Schutz bleibt erhalten. Nicht committet.**

**Umsetzung** (`LiveCodeEditor.tsx`, `restore`):

- Bei der Bestätigung werden zwei Stände erfasst: `reported` (der zuletzt an React gemeldete Entwurf)
  und `requested` (der tatsächliche Editorinhalt via `editorRef.getValue()`, also inklusive noch nicht
  gemeldeter Debounce-Eingabe). `requested` ist das, was die Person verwerfen wollte.
- Nach der Antwort gilt eine Eingabe nur dann als neuer, wenn
  - der Editorinhalt von `requested` abweicht (Eingabe nach der Bestätigung, auch mit ausstehendem
    Debounce — R-03), oder
  - der React-Entwurf weder `requested` noch `reported` ist. Ein später Debounce-Callback, der nur den
    Text von vor der Bestätigung meldet, erfüllt das nicht und verhindert den Reset daher nicht.
- Sonst: kanonische Quelle, Status „Aktuell“ (JSON) bzw. „Veraltet“ (C#); der Editor wird neu
  aufgebaut, ausstehende Timer werden verworfen, der Autosave hat nichts zu speichern.
- Neuere Eingaben, Speichern mit neuer Serverrevision und Fehler-/409-Pfad unverändert.

**Abnahme:**

- [x] Ausstehende Debounce-Eingabe vor der Bestätigung, danach keine Eingabe: kanonische Quelle, „Aktuell“.
- [x] Ein Debounce-Callback, der nur diese frühere Eingabe meldet, verhindert den Reset nicht und stellt
      den verworfenen Text nach der Antwort nicht wieder her.
- [x] Kein nachfolgender Autosave (5 s vorgespult, `saveCodeDraft` nicht aufgerufen).
- [x] Nach der Bestätigung eingegebener Code bleibt erhalten, auch mit ausstehendem Debounce (R-03-Tests unverändert grün).
- [x] Erhaltene neuere Eingaben speichern mit der neuen Serverrevision; 409-Pfad unverändert (bestehende Tests).
- [x] Dauerhafte Regressionstests mit zeitlicher Trennung vor/nach Bestätigung.

**Tests** (`src/__tests__/codeWorkspace.test.tsx`, jetzt 23). Die Attrappe hat zusätzlich den Knopf
`debounce fires`, der den noch nicht gemeldeten Text nachträglich meldet. Neu:

- `typing not yet reported before the confirmation is discarded by the reset, also when its debounce fires late`
- `typing not yet reported before the confirmation is discarded when no debounce fires`

Gegenprobe: Mit der Logik aus Abschnitt 13 (`requested = reported`, Vergleich nur gegen `requested`)
scheitern genau diese beiden Tests (21/23); Datei danach wiederhergestellt.

```sh
npm run type-check --prefix pvad-designer            # bestanden
npx jest --runInBand   (pvad-designer)               # 135 Suiten, 1499 Tests bestanden
playwright test -c playwright.account-policy.config.ts -g 'PDF with Code'   # 2/2 (Desktop, Mobil)
git diff --check                                     # bestanden
```

Nicht ausgeführt: Tests gegen den echten Server, Native- und externe Konformitätsprüfungen. Kein Commit.

## 16. Unabhängiger Nachreview zu Abschnitt 15 — 2026-12-06

**Status: R-05 behoben; weiterer Undo-Randfall R-06 offen (P2).**

Geprüft wurde die neue Unterscheidung zwischen `reported`, `requested`, aktuellem
Editorinhalt und React-Entwurf beim asynchronen Zurücksetzen. Die bisherigen
R-03-/R-04-/R-05-Regressionstests bestehen. Frühere offene Aufgaben bleiben offen;
dies ist keine vollständige Branch-Freigabe.

### R-06 — P2: Undo während Restore lässt einen verworfenen Zwischenstand wieder auftauchen

**Datei:** `pvad-designer/src/components/CodeEditor/LiveCodeEditor.tsx`, `restore`,
insbesondere `draftIsNewer` und `const newer = typed !== requested ? typed : draft`
(zum Reviewzeitpunkt Zeilen 532–534).

**Reproduktion:**

1. Gespeicherten Workspace öffnen, Quelle auf `Changed` bearbeiten und diese
   Änderung an React melden lassen.
2. Zurücksetzen bestätigen und die Serverantwort verzögern.
3. Während der Anfrage den Text auf `Newer edit` ändern; der Debounce meldet
   diesen Zwischenstand an React.
4. Mit Undo zum Text bei der Bestätigung (`Changed`) zurückkehren. Dieser Undo
   steht bereits im Editor, sein Debounce ist aber noch nicht ausgelöst.
5. Die erfolgreiche Restore-Antwort auflösen.
6. `typed` entspricht nun `requested`; `draft` enthält noch `Newer edit`.
   `draftIsNewer` wird wahr und die Logik übernimmt gerade diesen bereits
   rückgängig gemachten Zwischenstand wieder als React-Entwurf und Vorschau.

**Auswirkung und Nachweisgrenze:** Der gespeicherte lokale Entwurfszustand und
seine Vorschau folgen dem veralteten React-Zwischenstand statt dem tatsächlichen
Editorinhalt. Der Befund belegt nicht, dass die sichtbare Monaco-Quelle im selben
Moment ersetzt wird: Der Wrapper arbeitet mit `defaultValue`. Die Zustände laufen
jedoch auseinander. Ein späterer Undo-Debounce kann sie wieder angleichen; das
macht die falsche Übernahme bei Eingang der Antwort nicht korrekt.

**Ursache:** Ungleichheit von Textwerten wird als zeitlicher Nachweis verwendet.
Nach Undo kann der aktuelle Editortext wieder dem Bestätigungstext entsprechen,
obwohl ein älterer Zwischenstand im React-Zustand noch davon abweicht. In diesem
Fall erhält der veraltete React-Wert fälschlich Vorrang.

**Korrekturvorschlag:** Die zeitliche Reihenfolge über eine passende
Editor-Änderungskennung verfolgen und den tatsächlichen Editorinhalt als maßgeblich
behandeln. Ausstehende Meldungen dürfen weder eine neue Eingabe vortäuschen noch
einen rückgängig gemachten Zwischenstand wiederherstellen. Die bisherige
Absicherung für Eingaben vor/nach der Bestätigung (R-03 und R-05) erhalten.

**Abnahme:**

- [ ] Verzögerter Restore, neue Eingabe an React gemeldet, Undo zum Bestätigungstext
      noch nicht gemeldet, Antwort trifft ein: Der verworfene Zwischenstand taucht
      weder im React-Entwurf noch in der Vorschau wieder auf.
- [ ] Festlegen, ob Undo zum Bestätigungstext als nachträgliche Bearbeitung den
      Reset überholt oder der Reset kanonisch abgeschlossen wird. In beiden Fällen
      darf der rückgängig gemachte Zwischenstand nicht das Ergebnis sein.
- [ ] Spätere Debounce-Callbacks können den gewählten konsistenten Zustand nicht
      durch ältere Zwischenstände ersetzen; ein Autosave speichert keinen solchen Zwischenstand.
- [ ] Entwurf, tatsächlicher Editorinhalt, Vorschau und Speicherstatus stimmen überein.
- [ ] Bestehende R-03-/R-04-/R-05-Tests bleiben grün, einschließlich neuer
      Serverrevision beim Speichern erhaltener späterer Eingaben.
- [ ] Dauerhaften Regressionstest für Undo während der Anfrage ergänzen.

**Unabhängiger Nachweis:** Temporäre Kopie des aktuellen Workspace-Testharness.
Nach Start der Anfrage wurde `edit again` an React gemeldet; anschließend
simulierte `unflushedTyping = JSON.stringify(changedDesign)` den noch nicht
weitergemeldeten Undo im Editor. Nach Auflösen der Antwort enthielt der
React-Entwurf wieder `Newer edit`. 23 bestehende Tests bestanden, die ergänzte
Sollverhaltensprüfung scheiterte reproduzierbar. Die temporäre Testdatei wurde
entfernt. Dies ersetzt keinen dauerhaften Regressionstest oder Browsernachweis.

### Im Nachreview selbst ausgeführte Prüfungen

```sh
npm test --prefix pvad-designer -- --runInBand
# 135 Suiten, 1499 Tests und ein Snapshot bestanden.

npm run type-check --prefix pvad-designer
# bestanden

node tools/documentation/pvad-docs.mjs check
# gemeinsame Prüfungen und 137 Tests bestanden

git diff --check
# bestanden
```

Browser-, echte Backend-, Native- und externe Konformitätsprüfungen wurden diesmal
nicht wiederholt. Browserangaben aus Abschnitt 15 sind keine neuen Läufe dieses
Nachreviews. Keine Produktdateien wurden dauerhaft geändert, kein Commit erstellt.
Dieser Nachtrag ergänzt nur den Handoff; R-06 bleibt bis zur Korrektur und erneuten
Prüfung offen. Commit/Push nur auf separaten Nutzerauftrag.

## 17. Umsetzung R-06 — 2026-12-06

**Status: R-06 behoben; R-03/R-05-Schutz bleibt. Nicht committet.**

**Entscheidung (Abnahmepunkt 2):** Kehrt die Person per Undo genau zum bestätigten Stand zurück, wird der
Reset kanonisch abgeschlossen — sie hat den Editor in den Zustand gebracht, dessen Verwerfen sie bestätigt
hat. Der rückgängig gemachte Zwischenstand ist in keinem Fall das Ergebnis.

**Umsetzung:**

- `JsonEditorPane`: `CodeEditorHandle.getVersion()` liefert Monacos `getAlternativeVersionId()`. Jede
  Bearbeitung ändert sie; Undo zu einem früheren Stand liefert wieder dessen Kennung. `null`, solange Monaco
  nicht bereit ist.
- `LiveCodeEditor.restore`: Bei der Bestätigung wird die Editorversion erfasst. Nach der Antwort entscheidet
  allein die Editorversion über die Reihenfolge, keine Textvergleiche mehr:
  - Version unverändert (auch nach Bearbeitung + Undo zurück): kanonische Quelle, Status „Aktuell“/„Veraltet“;
    der Editor wird neu aufgebaut, ein ausstehender Debounce damit verworfen.
  - Version geändert: der **tatsächliche Editorinhalt** bleibt (nicht der zuletzt an React gemeldete Text),
    Status „Geändert“, Vorschau/Diagnose daraus; Speichern mit der neuen Serverrevision.
  - Ohne bereiten Editor (niemand konnte tippen): nur eine neuere React-Meldung zählt.
- Ein später Debounce-Callback trägt immer den aktuellen Editortext (Monaco setzt den Timer bei jeder Änderung
  neu), kann also keinen älteren Zwischenstand zurückbringen.

**Abnahme:**

- [x] Neue Eingabe gemeldet, Undo zum Bestätigungstext nicht gemeldet, Antwort trifft ein: Zwischenstand
      erscheint weder im Entwurf noch in der Vorschau.
- [x] Festgelegt: Undo zum Bestätigungstext schließt den Reset kanonisch ab.
- [x] Spätere Debounce-Callbacks bringen keinen Zwischenstand zurück; kein Autosave (Unit: 5 s vorgespult;
      Browser: 2,5 s gewartet, keine Speicheranfrage).
- [x] Entwurf, Editorinhalt, Vorschau und Status stimmen überein (Unit und echter Monaco).
- [x] R-03-/R-04-/R-05-Tests grün, inkl. neuer Serverrevision beim Speichern erhaltener Eingaben.
- [x] Dauerhafte Regressionstests für Undo während der Anfrage (Unit und Browser).

**Tests:**

- `codeWorkspace.test.tsx` (jetzt 25): Die Attrappe vergibt Versionskennungen wie Monaco (gleicher
  Editorzustand → gleiche Kennung). Neu:
  - `undo back to the confirmed text during a reset does not bring back the undone intermediate edit`
  - `an edit after the confirmation that is still unreported wins over an older reported intermediate`
    (Schutz, damit die R-03-Garantie mit der neuen Logik erhalten bleibt)
- `e2e/account-policy-review.spec.ts`: `PDF with Code: undo during a pending reset does not bring back the
  undone edit (real Monaco)` — Restore-Antwort zurückgehalten, Bearbeitung gemeldet, `Control+z`, Antwort
  freigegeben; prüft Monaco-Inhalt, Status und dass nichts gespeichert wird. Nur Desktop.

**Gegenproben** mit der Logik aus Abschnitt 15: Unit 24/25 (der Undo-Test scheitert), Browsertest scheitert
ebenfalls. Damit ist auch belegt, dass Undo in echtem Monaco die Versionskennung zurückgibt. Datei jeweils
wiederhergestellt.

```sh
npm run type-check --prefix pvad-designer            # bestanden
npx jest --runInBand   (pvad-designer)               # 135 Suiten, 1501 Tests bestanden
playwright test -c playwright.account-policy.config.ts   # 96 bestanden, 40 übersprungen
git diff --check                                     # bestanden
```

**Beobachtung außerhalb des Umfangs:** Im Vite-Log aller Läufe erscheint
`TypeError: Cannot read properties of null (reading 'clientWidth')` aus
`src/components/Preview/LivePreview.tsx` Zeile 129 (`previewPagesRef.current!` nach dem Unmount). Die Datei ist
seit `01c10a89` unverändert; kein Test scheitert daran. Nicht behoben, nur festgehalten.

Nicht ausgeführt: Tests gegen den echten Server, Native- und externe Konformitätsprüfungen. Kein Commit.

## 18. Review der Header- und Zurück-Navigation nach `3f449776` — 2026-12-06

**Status: zwei offene Befunde R-07 (P1) und R-08 (P2). Nicht behoben.**

Geprüft wurden die neuen uncommitteten Änderungen an Code-Header, Zurück-Navigation,
Layout, sechs `editor.json`-Sprachdateien, Planung und Browsertests. Die nächste
AI soll die folgenden Befunde korrigieren und dauerhaft absichern. Frühere offene
Aufgaben bleiben offen. Commit/Push nur auf separaten Nutzerauftrag.

### Fehler

#### R-07 — P1: Zurück zur Galerie verwirft noch ungespeicherten Code

**Dateien:** `pvad-designer/src/pages/CreatePage.tsx`, `codeHeaderStart` und
`handleBack` (zum Reviewzeitpunkt Zeile 510 bzw. 229); außerdem die
Editor-Debounce-/Autosave-Logik in `LiveCodeEditor.tsx` und `JsonEditorPane.tsx`.

**Reproduktion mit echtem Monaco:**

1. Gespeicherten Code-Workspace bei 720 × 900 Pixeln öffnen.
2. JSON ändern und warten, bis der Quell-Tab „Changed“ anzeigt (Editor-Debounce
   erfolgt, Zwei-Sekunden-Autosave noch ausstehend).
3. „Back to gallery“ betätigen.
4. Die Navigation führt zur Galerie. Auch nach 2,5 Sekunden erfolgte keine
   Code-Speicheranfrage für die Änderung.

**Ursache:** Code ist oberhalb von 680 Pixeln bearbeitbar. Der neue Zurück-Pfad
führt jedoch bis einschließlich 768 Pixeln direkt über `handleBack` zur Galerie.
Dieser löscht `currentTemplate` und navigiert weg, ohne den Code-Draft zu sichern.
Beim Unmount wird der ausstehende Autosave-Timer abgeräumt. Nutzer ohne
Design-Berechtigung verwenden unabhängig von der Breite denselben ungesicherten
Galeriepfad; dieser Berechtigungsfall wurde im Quellcode festgestellt, nicht als
zusätzlicher Browserfall reproduziert.

**Auswirkung:** Bereits eingegebener Code geht beim neu vorgesehenen regulären
Zurück-Schritt verloren. Die neuen vorhandenen Mobiltests decken diesen Fall
nicht ab, weil ihr schmalerer Code-Editor schreibgeschützt ist.

**Korrekturvorschlag:** Verlassen des Workspace an eine zuverlässige Sicherung der
aktuellen Editorquelle und der noch ausstehenden Code-Drafts binden. Der tatsächliche
Editorinhalt zählt auch vor Ablauf des 400-ms-Debounce. Nicht nur das Template
über dessen separaten Autosave speichern. Erst nach erfolgreicher Sicherung den
Workspace beenden; bei Fehler/409 im Workspace bleiben, Entwurf erhalten und eine
verständliche Rückmeldung anzeigen. Gleichzeitige Speicher-/Restore-Anfragen und
spätere Eingaben während des Speicherns berücksichtigen.

**Abnahme:**

- [ ] Bei 720 Pixeln: JSON ändern, „Changed“ abwarten, sofort zur Galerie zurück;
      die aktuelle Quelle wird vor dem Verlassen gespeichert.
- [ ] Direkt nach einem Tastenanschlag zurück, bevor der Editor-Debounce feuert:
      auch diese Eingabe wird gesichert.
- [ ] Desktop ohne Design-Berechtigung: gleicher Schutz beim Galeriepfad.
- [ ] Speicherfehler/409: keine Navigation, keine Löschung des Entwurfs;
      verständliche Rückmeldung und erneuter Versuch möglich.
- [ ] Laufende Speicherung und wiederholtes Klicken erzeugen keine konkurrierenden
      Speicheraufrufe mit veralteten Revisionen und keinen doppelten Navigationsabschluss.
- [ ] Neuere Eingaben während des Speicherns gehen nicht durch den Abschluss verloren.
- [ ] Der bestehende Rückweg zum selben Dokument in Design und die schreibgeschützte
      mobile Galerie-Navigation funktionieren weiterhin.
- [ ] Dauerhaften Browser-Regressionstest für den editierbaren Zwischenbereich
      681–768 Pixel ergänzen; reine Sichtbarkeits-/URL-Prüfungen reichen nicht.

**Unabhängiger Nachweis:** Temporäre Playwright-Gegenprobe mit echten
Monaco-Eingaben und synthetischen API-Antworten bei 720 Pixeln. Erwartet wurde
eine Code-Speicheranfrage mit `Unsaved review edit`; tatsächlich blieb die Liste
der Code-Schreibanfragen leer. Die Sollverhaltensprüfung scheiterte reproduzierbar.
Temporäre Spec und Konfiguration wurden entfernt. Dies ist kein Nachweis echter
Backend-/Datenbankpersistenz und kein dauerhafter Regressionstest.

### Unstimmigkeiten

#### R-08 — P2: Dokumentationsinventar nach Sprachänderungen veraltet

**Dateien:** `checklists/documentation-inventory/current.json` und die daraus
abgeleitete Zuordnung; geändert wurden `pvad-designer/src/locales/{ar,de,en,es,fr,it}/editor.json`.

**Befund:** Der neue Schlüssel `topbar.backToDesign` ändert die Fingerprints aller
sechs Sprachdateien. Das gespeicherte Inventar enthält noch die alten Werte.
`pvad-docs.mjs check` scheitert an `inventory-current.mjs --check`,
`allocate-content.mjs --check` sowie zwei Testeinträgen. Der Vergleich mit einem
nur nach `/tmp` ausgegebenen aktuellen Inventar zeigt die sechs abweichenden
Sprachdatei-Hashes und den geänderten `sourceDigest`.

**Nachweis:** Nach Entfernen sämtlicher temporärer Browser-Testdateien erneut
geprüft; derselbe Fehler bleibt bestehen. Kein durch die Gegenprobe erzeugter
Inventarunterschied.

**Korrekturvorschlag:** Auswirkungen des neuen Navigationstextes auf beide
Dokumentationsflächen prüfen. Anschließend das Inventar und die abhängige Zuordnung
kontrolliert mit den vorhandenen Generatoren aktualisieren. Nur tatsächlich
betroffene Wartungsnachweise prüfen; historische Evidenz nicht umschreiben und
keine offenen Fachaufgaben pauschal schließen.

**Abnahme:**

- [ ] Inventardiff nachvollziehbar auf die geprüften Quellen zurückgeführt.
- [ ] `node tools/documentation/inventory-current.mjs --write` und danach
      `node tools/documentation/allocate-content.mjs --write` bei Bedarf ausgeführt;
      erzeugte Änderungen geprüft.
- [ ] `node tools/documentation/pvad-docs.mjs check` vollständig grün.
- [ ] Wartungsstatus und historische Nachweise bleiben sachlich korrekt.

### Im Review selbst ausgeführte Prüfungen

- Designer: 135 Suiten, **1501 Tests und ein Snapshot bestanden**.
- `npm run type-check --prefix pvad-designer`: bestanden.
- `git diff --check`: bestanden.
- Gezielte vorhandene Browserfälle für „PDF with Code“ und
  „Workspace toolbar preserves“: **4 bestanden, 2 erwartungsgemäß übersprungen**
  (Desktop-/Mobilprojekte, synthetische API-Antworten).
- Zusätzliche Browser-Gegenprobe für R-07: reproduzierbar fehlgeschlagen.
- Dokumentationsprüfung nach Bereinigung der temporären Dateien:
  **130 Testeinträge bestanden, 2 fehlgeschlagen**; außerdem Inventar- und
  Zuordnungschecks fehlgeschlagen. Wegen des fehlgeschlagenen Zuordnungsimports
  ist diese Testanzahl nicht direkt mit den früheren 137 vergleichbar.

Die bereits bekannte `LivePreview.tsx`-Meldung zu `clientWidth` nach Unmount trat
auch in diesem Browserlauf auf; die vorhandenen Browserfälle bestanden trotzdem.
Sie wurde hier nicht behoben. Echte Backend-, Native- und externe
Konformitätsprüfungen wurden nicht ausgeführt. Keine Produktdateien dauerhaft
geändert, kein Commit erstellt. Dieser Nachtrag ergänzt nur den Handoff;
R-07/R-08 bleiben bis zur Korrektur und erneuten Prüfung offen.

## 19. Umsetzung R-07 und R-08 — 2026-12-06

**Status: R-07 und R-08 behoben. Nicht committet.**

### R-07 — Zurück zur Galerie sichert den Code vorher

**Umsetzung:**

- `LiveCodeEditor` stellt über die neue Prop `flushRef` eine Funktion `flushDrafts` bereit:
  - Sie merkt sich pro Quelle den zuletzt vom Server bestätigten Text (`serverSources`: Laden, Autosave,
    Restore). Gespeichert wird jede Quelle, deren aktueller Text davon abweicht, unabhängig vom
    Statusetikett (also auch „Generated“ oder „Errors“).
  - Die aktive Quelle wird direkt aus dem Editor gelesen; Eingaben vor Ablauf des 400-ms-Debounce zählen.
  - Sie wartet auf laufendes Speichern/Zurücksetzen/Anwenden/Laden und speichert dann nacheinander mit
    der jeweils neuesten Revision (`revisionRef`). Der Autosave-Timer bricht ab, wenn gerade gesichert wird.
  - Kommen während des Speicherns neue Eingaben hinzu, wird erneut gesichert (bis 5 Runden; danach
    Fehler „Der Code hat sich beim Speichern weiter geändert“).
  - Fehler/409: Status „Konflikt“, Fehlerhinweis im Workspace, Entwurf bleibt; die Funktion lehnt mit
    „Der Code konnte nicht gespeichert werden. Du bleibst hier …“ ab (neuer Block `leave` in `codeEditor.json`, 6 Sprachen).
- `CreatePage`: Der Galerie-Pfad (≤ 768 px oder ohne Design-Recht) ruft erst `flushDrafts`, navigiert
  nur bei Erfolg, zeigt sonst eine Toast-Meldung und bleibt. Während des Verlassens ist ← gesperrt; ein
  Ref verhindert doppelte Abschlüsse.
- Der Rückweg ins Design bleibt unverändert (Workspace bleibt eingehängt, Autosave läuft weiter).

**Abnahme:**

- [x] 720 px: JSON ändern, „Changed“ abwarten, zurück → Quelle vorher gespeichert (Browser, echter Monaco).
- [x] Direkt nach Tastenanschlag zurück → auch diese Eingabe gespeichert (Browser und Unit).
- [x] Desktop ohne Design-Recht: gleicher Schutz (Browser, alle drei Fälle).
- [x] Fehler/409: keine Navigation, Entwurf bleibt, Meldung, zweiter Versuch speichert und verlässt (Browser und Unit).
- [x] Laufender Autosave wird abgewartet; keine parallelen Aufrufe mit veralteter Revision (Unit:
      Revisionen 1 → 2); kein doppelter Abschluss (Sperre + Ref).
- [x] Eingaben während des Speicherns werden in einer weiteren Runde mit neuer Revision gesichert (Unit).
- [x] Rückweg ins Design und schreibgeschützte mobile Galerie-Navigation unverändert grün.
- [x] Dauerhafter Browsertest für 681–768 px (720 px) plus Variante ohne Design-Recht; prüft die
      tatsächlich gesendeten Speicheranfragen, nicht nur URL/Sichtbarkeit.

**Tests:**

- `codeWorkspace.test.tsx` (jetzt 31), Gruppe `leaving the workspace stores unsaved code first`: gemeldete
  Änderung mit ausstehendem Autosave (genau ein Aufruf), Debounce-Eingabe, nichts ungespeichert (kein Aufruf),
  409 + erneuter Versuch, Eingabe während des Speicherns, laufender Autosave wird abgewartet.
- `e2e/account-policy-review.spec.ts`: `PDF with Code: back to the gallery stores unsaved code first (720 px)`
  und `(no design right)`, je drei Fälle (gemeldet, nicht gemeldet, Fehler + erneuter Versuch). 12/12 bei
  6 Wiederholungen. Die Eingabehilfe wartet auf den fokussierten Editor nach dem Neuaufbau beim Laden
  (vorher sporadisch ins Leere getippt).

**Gegenproben** (Datei jeweils wiederhergestellt): `flushDrafts` kurzgeschlossen → Unit 5 von 6 neuen Tests
scheitern (der Fall „nichts ungespeichert“ besteht naturgemäß); Speicherfunktion nicht übergeben → beide
Browservarianten scheitern.

**Hinweis:** Andere Wege aus dem Workspace (Seitenleiste, Browser-Zurück, Tab schließen) sichern weiterhin
nur über den regulären Autosave; das ist nicht Teil von R-07 und bleibt offen.

### R-08 — Dokumentationsinventar

- [x] `inventory-current.mjs --write`: genau die sechs `editor.json`-Hashes und `sourceDigest` geändert
      (`codeEditor.json` ist nicht inventarisiert).
- [x] `allocate-content.mjs --write`: nur `inventorySourceDigest` geändert.
- [x] Thementexte geprüft (`docs/content/topics/code-workspace-workflow`, `docs/code-designer-workspace.md`):
      keine Aussage zur Ansichtsumschaltung oder zum Rückweg; kein Textänderungsbedarf, keine historische
      Evidenz umgeschrieben.
- [x] `node tools/documentation/pvad-docs.mjs check`: 137 bestanden, 0 fehlgeschlagen.

### Prüfungen

```sh
npm run type-check --prefix pvad-designer            # bestanden
npx jest --runInBand   (pvad-designer)               # 135 Suiten, 1507 Tests bestanden
playwright test -c playwright.account-policy.config.ts   # 98 bestanden, 42 übersprungen
node tools/documentation/pvad-docs.mjs check         # 137 bestanden
git diff --check                                     # bestanden
```

Nicht ausgeführt: Tests gegen den echten Server, Native- und externe Konformitätsprüfungen. Kein Commit.

## 20. Unabhängiger Nachreview zu Abschnitt 19 — 2026-12-06

**Status: R-08 behoben; R-07 für gespeicherte Workspaces korrigiert, aber
verbleibende Datenverlustlücke R-09 (P1) bei fehlender Vorlagen-ID offen.**

Geprüft wurden der neue `flushDrafts`-Pfad, seine Galerie-Anbindung,
Regressionstests und die aktualisierten Dokumentationsinventare. Die nächste AI
soll die folgende Lücke schließen. Frühere offene Aufgaben bleiben bestehen;
Commit/Push nur auf separaten Nutzerauftrag.

### R-09 — P1: Fehlende Vorlagen-ID wird als erfolgreiches Sichern behandelt

**Dateien:** `pvad-designer/src/components/CodeEditor/LiveCodeEditor.tsx`,
`flushDrafts` (zum Reviewzeitpunkt Zeile 580: `if (!templateId) return;`);
`pvad-designer/src/pages/CreatePage.tsx`, `leaveCodeToGallery` / `handleBack`.

**Ablauf:**

1. Einen neuen Code-Workspace ohne persistierte Vorlagen-ID öffnen, etwa vor
   erfolgreicher Erstsave oder bei ausgeschaltetem automatischen Speichern.
2. Code bearbeiten. Dieser Modus ist bearbeitbar; gesperrt sind nur die
   Serveraktionen, und die Oberfläche bietet separat „Save template“ an.
3. Den Galerie-Rückweg verwenden (681–768 Pixel oder ohne Design-Berechtigung).
4. `flushDrafts()` erfüllt sein Promise sofort, ohne Vorlage oder Code zu speichern
   und ohne eine Fehlermeldung zu liefern.
5. Der Aufrufer behandelt das als Erfolg, löscht `currentTemplate` und navigiert
   weg. Der lokale Code-Entwurf wird beendet, ohne gesichert zu sein.

**Auswirkung:** Der neue Sicherungsschutz von R-07 greift für diesen zulässigen
Anfangszustand nicht. Fehlende Persistenz darf nicht als erfolgreiche Persistenz
behandelt werden.

**Unabhängiger Nachweis:** Temporäre Kopie des Workspace-Testharness mit
`LiveCodeEditor` ohne `templateId`, aber mit `flushRef`. Nach `edit draft` wurde
`flushRef.current()` aufgerufen. Erwartet wurde entweder eine tatsächliche
Sicherung oder ein abgelehntes Promise, damit der Galerie-Aufrufer nicht verlässt.
Tatsächlich wurde ohne Speicheraufruf erfolgreich aufgelöst. Die ergänzte
Sollverhaltensprüfung scheiterte, 31 bestehende Tests bestanden. Die temporäre
Testdatei wurde entfernt. Der fehlende Schutz ist damit im Komponenten-/Clientpfad
reproduziert; für diesen Fall wurde kein zusätzlicher Browserlauf ohne ID und
keine echte Backendpersistenz ausgeführt.

**Korrekturvorschlag:** Bei ungesichertem Code ohne Vorlagen-ID zuerst eine
Vorlage anlegen und anschließend die aktuelle Codequelle unter der neuen ID
speichern. Dabei neue Props/Revisionen und die noch ausstehende Editor-Debounce
berücksichtigen; ein alter Closure-Wert darf den zweiten Schritt nicht überspringen.
Alternativ das Verlassen mit verständlicher Meldung blockieren und den lokalen
Entwurf erhalten, bis der Nutzer die Vorlage erfolgreich gespeichert hat.
Keine erfolgreiche Rückkehr aus `flushDrafts` bei noch ungesichertem Entwurf.

**Abnahme:**

- [ ] Neue Vorlage ohne ID, gemeldete Codeänderung, Galerie-Rückweg: Entwurf wird
      vor dem Verlassen vollständig gespeichert oder das Verlassen wird klar blockiert.
- [ ] Dasselbe direkt nach einer Eingabe vor Ablauf des Editor-Debounce.
- [ ] Bei automatischer Erstsave: auf deren Ergebnis warten und die neue ID sowie
      Revision für die anschließende Code-Sicherung verwenden.
- [ ] Fehler bei Vorlagenerstellung oder Code-Speicherung: keine Navigation,
      keine Löschung; Entwurf bleibt, erneuter Versuch möglich.
- [ ] Falls blockiert: Nach erfolgreichem „Save template“ kann derselbe Entwurf
      über den regulären Sicherungspfad sicher verlassen werden.
- [ ] Dauerhaften Regressionstest für `templateId === undefined` mit bearbeitetem
      Code ergänzen; auch den Galerie-Aufrufer prüfen.
- [ ] Bestehende Sicherungsfälle für persistierte Workspaces, neue Eingaben während
      des Speicherns, 409 und Wiederholungsversuche bleiben grün.

### Bestätigte Korrekturen und selbst ausgeführte Prüfungen

- Die gezielten Browserfälle bestätigen den Galerie-Schutz für persistierte
  Workspaces bei 720 Pixeln und ohne Design-Berechtigung, einschließlich
  Speicherfehler und erneutem Versuch (synthetische API-Antworten, echter Monaco).
- R-08: Inventar-/Zuordnungsprüfung und die gemeinsame Dokumentationsprüfung sind
  wieder grün. Es wurden im Nachreview keine Nachweise oder Inventare umgeschrieben.

```sh
npm test --prefix pvad-designer -- --runInBand
# 135 Suiten, 1507 Tests und ein Snapshot bestanden.

npm run type-check --prefix pvad-designer
# bestanden

node tools/documentation/pvad-docs.mjs check
# gemeinsame Prüfungen und 137 Tests bestanden

# Im Verzeichnis pvad-designer:
./node_modules/.bin/playwright test -c playwright.account-policy.config.ts \
  -g 'PDF with Code|Workspace toolbar preserves' --reporter=list \
  --output=/tmp/pvad-review7-browser
# 6 bestanden, 4 erwartungsgemäß übersprungen (mobile Bearbeitungsfälle).

git diff --check
# bestanden
```

Die zusätzliche R-09-Gegenprobe ist absichtlich rot und kein Fix-Nachweis.
Echte Backend-, Native- und externe Konformitätsprüfungen wurden nicht ausgeführt.
Keine Produktdateien dauerhaft geändert, kein Commit erstellt. Dieser Nachtrag
ändert ausschließlich den Handoff; R-09 bleibt bis zur Korrektur und erneuten
Prüfung offen.

## 21. Umsetzung R-09 — 2026-12-06

**Status: R-09 behoben. Nicht committet.**

**Entscheidung:** Ohne Vorlagen-ID gibt es auf dem Server keinen Ort für den Code. Das Verlassen wird deshalb
klar blockiert, statt im Hintergrund eine Vorlage anzulegen. Die Oberfläche bietet „Save template“ bereits an.
Danach greift der reguläre Sicherungspfad aus Abschnitt 19.

**Umsetzung** (`LiveCodeEditor.tsx`):

- `flushDrafts` ohne `templateId`: Weicht eine Quelle vom Startstand des Workspace ab (die aktive aus dem
  Editor gelesen, also inklusive noch nicht gemeldeter Eingaben), lehnt die Funktion mit
  `leave.saveTemplateFirst` ab („Speichere zuerst die Vorlage, damit dein Code gesichert werden kann. Du
  bleibst hier, nichts geht verloren.“, 6 Sprachen). Ohne Änderung darf man gehen.
- `CreatePage.leaveCodeToGallery` zeigt diese Meldung als Toast und bleibt im Workspace.
- **Mitbehoben (beim Gegentest gefunden, vorher unentdeckt):** Bekam der Workspace durch „Save template“ erstmals
  eine ID, überschrieb das anschließende Laden des Server-Workspace den vorher geschriebenen Code. Jetzt werden
  beim ersten Laden alle Quellen, die vom Startstand abweichen, übernommen und als „Geändert“ markiert (Vorschau
  aus dem lokalen JSON). Autosave bzw. `flushDrafts` speichern sie dann mit der Revision des neuen Workspace.
  Ein Wechsel zwischen zwei bestehenden Vorlagen übernimmt nichts (`hadServerWorkspace`).

**Abnahme:**

- [x] Neue Vorlage ohne ID, gemeldete Änderung, Galerie-Rückweg: Verlassen klar blockiert, Entwurf bleibt (Unit und Browser).
- [x] Dasselbe direkt nach einer Eingabe vor Ablauf des Debounce (Unit; im Browser wird ohne Wartezeit zurückgeklickt).
- [x] Automatische Erstsave: keine Hintergrund-Erstsave im Leave-Pfad. Nach einer Erstsave (automatisch oder per
      Knopf) lädt der Workspace mit der neuen ID, behält den Entwurf und speichert ihn mit der neuen Revision
      (Unit: Revision 5 aus dem geladenen Workspace).
- [x] Fehler bei der Vorlagenerstellung (Browser: 503): keine Navigation, Entwurf bleibt; erneuter Versuch möglich.
      Fehler bei der Code-Speicherung: unverändert durch die Tests aus Abschnitt 19 abgedeckt.
- [x] Nach erfolgreichem „Save template“ lässt sich derselbe Entwurf sicher verlassen; die Speicheranfrage enthält
      ihn (Browser).
- [x] Dauerhafte Regressionstests für `templateId === undefined` inklusive Galerie-Aufrufer.
- [x] Bestehende Sicherungsfälle (persistiert, Eingabe während des Speicherns, 409, Wiederholung) grün.

**Tests:**

- `codeWorkspace.test.tsx` (jetzt 36), Gruppe `without a saved template`:
  - unverändert darf verlassen werden
  - Änderung → abgelehnt, kein Speicheraufruf, Entwurf bleibt
  - Debounce-Eingabe → abgelehnt
  - nach „Save template“: Entwurf bleibt, „Geändert“, wird mit Revision 5 gespeichert
  - ohne Änderung wird der Server-Workspace übernommen
- `e2e/account-policy-review.spec.ts`: `PDF with Code: without a saved template, back to the gallery keeps the code
  until the template is saved` (720 px, echter Monaco). Ablauf: Erstellen schlägt fehl → zurück → Meldung, URL bleibt,
  Code bleibt, keine Speicheranfrage. Danach „Save template“ → Entwurf bleibt → zurück speichert ihn und verlässt.
  6/6 bei Wiederholung.

**Gegenproben** (Datei jeweils wiederhergestellt):

- Sperre abgeschaltet: Unit 2 Tests rot, Browsertest rot.
- Übernahme abgeschaltet: der Unit-Test „after Save template the same draft stays …“ rot.

```sh
npm run type-check --prefix pvad-designer            # bestanden
npx jest --runInBand   (pvad-designer)               # 135 Suiten, 1512 Tests bestanden
playwright test -c playwright.account-policy.config.ts   # 99 bestanden, 43 übersprungen
node tools/documentation/pvad-docs.mjs check         # 137 bestanden (codeEditor.json ist nicht inventarisiert)
git diff --check                                     # bestanden
```

Nicht ausgeführt: Tests gegen den echten Server, Native- und externe Konformitätsprüfungen. Kein Commit.

## 22. Review Hintergrundspeicherung und erweiterte Logo-Integration — 2026-12-07

**Status: R-10 (P1) und R-11 (P2) offen. Der Schutz beim Verlassen über andere
Navigationswege ist nicht vollständig abgeschlossen.**

### Umfang

Aktueller Ausgangscommit: `5fe5e32e`. Geprüft wurden die uncommittete
Hintergrundspeicherung beim Unmount des Code-Workspace, BeforeUnload-Warnung,
zugehörige Tests, Maskable-Icon-Prüfungen, Branding-Helfer und Logo-Einbau in
Account/Admin/Documentation sowie Dokumentationsnachweise. Die normalen
Menü-Icons sind weiterhin vorhanden; PVADP/PVADS sind im oberen Menü wieder
als lesbare Textkürzel vorhanden. Kein neuer bestätigter Logo-Produktfehler in
diesem Review; eine neue Browser-/Installationsabnahme wurde nicht ausgeführt.

Die nächste AI soll die folgenden Probleme korrigieren und dauerhaft absichern.
Keine pauschale Rücknahme der Logoarbeit und keine Umbenennung technischer
Identitäten. Frühere offene Aufgaben bleiben bestehen. Commit/Push nur auf
separaten Nutzerauftrag.

### R-10 — P1: Fehlgeschlagene Hintergrundspeicherung lässt keinen wiederherstellbaren Entwurf zurück

**Datei:** `pvad-designer/src/components/CodeEditor/LiveCodeEditor.tsx`,
`leaveRef.current`, asynchroner Speicherpfad und `useLayoutEffect`-Cleanup
(zum Reviewzeitpunkt Zeilen 657–683).

**Ablauf:**

1. Persistierten Workspace öffnen und Code ändern, bevor der Autosave abgeschlossen ist.
2. Über Sidebar, internen Link oder Browser-Zurück innerhalb der App navigieren.
3. Der Workspace wird bereits beendet; seine Quelle wird zwar im Cleanup gelesen,
   aber erst anschließend asynchron an den Server geschickt.
4. Speicheranfrage scheitert, beispielsweise mit 503, Netzwerkfehler oder 409.
5. Es erscheint nur `leave.backgroundSaveFailed`. Beim erneuten Öffnen wird die
   alte Serverquelle geladen, nicht der zuvor bearbeitete Entwurf. Es gibt keinen
   sichtbaren Wiederherstellungs-/Wiederholungsweg für diesen verlorenen Stand.

**Zusätzlicher Quellcodebefund:** Ohne `templateId` oder ohne geladenen
Server-Workspace führt derselbe Navigationspfad lediglich `notify.warning(...)`
aus und kehrt zurück. Die Navigation ist bereits erfolgt; eine Warnung verhindert
keinen Verlust. Das ist nicht der geschützte Galerie-Pfeil aus R-09, sondern der
neu hinzugefügte allgemeine Unmount-Pfad. Für diese Variante wurde im Nachreview
keine zusätzliche eigenständige Gegenprobe ausgeführt; ein vorhandener Test
bestätigt ausdrücklich nur Warnung und ausbleibende Speicherung.

**Ursache:** Der einzige vollständige lokale Stand verbleibt in der bereits
beendeten Instanz bzw. ihrer Promise-Closure. Beim Fehler wird er weder in einen
wiederherstellbaren Workspace-Zustand übernommen noch dem Nutzer zur Rettung
angeboten. Die BeforeUnload-Warnung betrifft Schließen/Neuladen und schützt
solche internen Navigationswechsel nicht.

**Korrekturvorschlag:** Den aktuellen Entwurf vor dessen Verlust durch Navigation
in einem wiederherstellbaren, passend nach Nutzer/Organisation/Vorlage getrennten
Zustand halten und/oder Navigation bis zu einer bewussten Entscheidung sichern.
Bei fehlgeschlagener Persistenz müssen Wiederöffnen, Wiederholen oder lokales
Retten möglich sein. Die Wahl der Speicherung muss die vorhandenen Datenschutz-
und Tenant-Regeln beachten; nicht ungeprüft Kundencode dauerhaft in ungetrenntes
Browser-Storage schreiben. Eine Toast-Meldung allein ist kein Entwurfsschutz.

**Abnahme:**

- [ ] Interne Navigation bei ausstehendem Autosave, Serverfehler: vollständiger
      aktueller Entwurf bleibt wiederherstellbar, auch nach erneutem Öffnen.
- [ ] 409 separat: keinen fremden Serverstand unkontrolliert überschreiben;
      beide relevanten Stände bzw. eine bewusste Konfliktentscheidung ermöglichen.
- [ ] Fehlende Vorlagen-ID: kein endgültiger Verlust allein mit nachträglicher Warnung.
- [ ] Tastenanschläge vor Ablauf des Editor-Debounce sind eingeschlossen.
- [ ] Fehler bleibt verständlich sichtbar; Wiederholungs-/Rettungsweg funktioniert.
- [ ] Erfolgreicher Speicherpfad, Galerie-Sicherung und BeforeUnload-Verhalten bleiben korrekt.
- [ ] Dauerhaften Test auf Wiederherstellbarkeit ergänzen, nicht nur auf Aufruf von `notify.error`.

### R-11 — P2: Wiederöffnen vor Speicherabschluss bleibt auf veralteter Quelle stehen

**Datei:** `LiveCodeEditor.tsx`, dieselbe instanzlokale Hintergrundspeicherung
sowie initiales `getCodeWorkspace` der neu geöffneten Instanz.

**Ablauf:**

1. Workspace bearbeiten, intern verlassen und die Hintergrundspeicherung verzögern.
2. Dieselbe Vorlage wieder öffnen, während der Server noch die alte Quelle liefert.
3. Die neue Workspace-Instanz zeigt den alten Code und die alte Workspace-Revision.
4. Die Hintergrundspeicherung der vorherigen Instanz erfolgreich abschließen.
5. Die neue Instanz wird weder aktualisiert noch an diese Speicherung angebunden.
   Sie bleibt beim veralteten Stand. Spätere Änderungen können einen Revisionskonflikt auslösen.

**Ursache:** Speicherzustand und Revisionsreferenz gehören zur beendeten Instanz.
Es gibt keine gemeinsame Koordination, die das neue Laden abwartet, mit dem
aktuellen Entwurf verbindet oder nach Abschluss konsistent aktualisiert.

**Korrekturvorschlag:** Ausstehende Speicherung und Wiederöffnen pro
Nutzer/Organisation/Vorlage koordinieren. Die neue Instanz darf weder den alten
Serverstand als aktuell ausgeben noch bereits neu eingegebenen Code durch eine
spätere Antwort überschreiben. Nicht einfach pauschal nachladen, wenn inzwischen
erneut editiert wurde. Mit R-10 zusammen lösen, da beide den Lebenszyklus des
Entwurfs außerhalb einer einzelnen Komponenteninstanz betreffen.

**Abnahme:**

- [ ] Verzögerte Speicherung, sofortiges Wiederöffnen: aktueller Stand wird
      erhalten/übernommen oder Laden wartet nachvollziehbar auf die Speicherung.
- [ ] Nach erfolgreichem Abschluss stimmen Quelle und Workspace-Revision.
- [ ] Nachfolgender Autosave verwendet die neue Revision, ohne vermeidbaren 409.
- [ ] Eingabe in der neu geöffneten Instanz während des alten Requests bleibt erhalten.
- [ ] Zwei unterschiedliche Vorlagen/Organisationen beeinflussen einander nicht.
- [ ] Dauerhaften Regressionstest für zwei zeitlich überlappende Instanzen ergänzen.

### Unstimmigkeit in der Abschlusskennzeichnung

`checklists/Code-Workspace-Redesign.md` markiert „Other ways out of the workspace“
als erledigt. Die dort aufgeführten Einschränkungen nennen zwar Warnung bei
fehlender Vorlage und den schnellen Wiederöffnungsfall, lösen sie aber nicht.
Bis R-10/R-11 abgesichert sind, den Punkt als teilweise umgesetzt/offen kennzeichnen.
Dokumentierte Datenverlustmöglichkeiten sind keine abgeschlossene Schutzfunktion.

### Unabhängige Gegenproben und ausgeführte Prüfungen

Temporäre Kopie des aktuellen React/Jest-Workspace-Testharness mit zwei zusätzlichen
Sollverhaltensprüfungen:

- Fehler der Hintergrundspeicherung, dann erneutes Rendern derselben Vorlage:
  erwartet `Changed` einschließlich zusätzlichem Linienelement, tatsächlich `Original`.
- Erste Instanz speichert verzögert, zweite lädt noch `Original`, erste Antwort
  erfolgreich auflösen: zweite Instanz bleibt `Original` statt des gespeicherten `Changed`.

Beide Zusatztests scheiterten reproduzierbar; 43 bestehende Tests im Harness
bestanden. Die temporäre Testdatei wurde danach entfernt. Die Gegenproben prüfen
Client-/Komponentenverhalten mit API-Attrappen, keine echte Backendpersistenz.

Weitere selbst ausgeführte Prüfungen:

| Prüfung | Ergebnis |
| --- | --- |
| Designer Jest vollständig | 137 Suiten, 1528 Tests und ein Snapshot bestanden |
| Designer TypeScript | bestanden |
| Gemeinsame Dokumentationsprüfung | 137 Tests und alle gemeinsamen Checks bestanden |
| Account-Tests | 63 bestanden |
| Admin-Tests | 51 bestanden |
| Gemeinsame Branding-Tests | 10 bestanden |
| Produktionsbuild Account, Admin, Documentation | alle bestanden |
| `git diff --check` | bestanden |

Die drei Website-Builds belegen Kompilierung/Bündelung, keine vollständige visuelle
oder zugängliche Abnahme. Keine neue Browser-, echte Backend-, Native- oder
Betriebssystem-Installationsprüfung in diesem Nachreview. Die früheren Browser-
und Gegenprobenbehauptungen der umsetzenden AI wurden nicht pauschal als eigene
Ausführung übernommen.

Keine Produktdateien dauerhaft geändert, kein Commit erstellt. Dieser Nachtrag
ändert ausschließlich den Handoff; R-10/R-11 bleiben bis zur Korrektur und erneuten
Prüfung offen.

## 23. Umsetzung R-10 und R-11 — 2026-12-07

**Status: R-10 und R-11 behoben und abgesichert; Nachreview offen. Nicht committet.**
Ausgangsstand: `5fe5e32e` plus die uncommitteten Änderungen aus Abschnitt 22.

### Ursache und Lösung (gemeinsam, wie in Abschnitt 22 empfohlen)

Der ungespeicherte Stand lag nur in der beendeten Komponenteninstanz. Neu ist ein
instanzübergreifender Zwischenspeicher `pvad-designer/src/components/CodeEditor/leftCodeDrafts.ts`:

- **Nur im Speicher dieses Tabs**, kein `localStorage`/`sessionStorage`. Kundencode wird nicht
  dauerhaft im Browser abgelegt; er verschwindet beim Schließen oder Neuladen des Tabs, und davor
  fragt der Browser (`beforeunload`).
- **Getrennt nach Nutzer, Organisation und Vorlage**: Schlüssel `<userId>:<orgId>|<templateId | unsaved>`.
  `CreatePage` übergibt `draftScope` aus dem angemeldeten Nutzer und der aktiven Organisation.
- **Abmelden leert ihn** (`signOutDesigner` ruft vor der Anfrage `leftCodeDrafts.clear()` auf,
  also auch bei Netzfehler). *Nachtrag: falsch, siehe R-13 in Abschnitt 24; korrigiert in Abschnitt 25.*
- Ein Eintrag hält die nicht gespeicherten Quellen, die Basis-Revision, eine Konfliktmarke,
  den laufenden Speicherzustand und dessen Promise.

**Verlassen** (`LiveCodeEditor.tsx`, `leaveRef.current`, Z. 712 ff.):
- Die Texte werden im Layout-Cleanup gelesen, also einschließlich der Tastenanschläge, die der
  Debounce noch nicht gemeldet hat.
- Erst danach kommen sie in den Zwischenspeicher und werden im Hintergrund gespeichert.
- Nur erfolgreich gespeicherte Quellen werden entfernt; der Eintrag verschwindet erst, wenn alles
  gespeichert ist.
- Bei einem Fehler bleibt er erhalten (409 mit Konfliktmarke), und die Meldung nennt den Rettungsweg.
- Ohne Vorlage oder ohne geladenen Workspace wird nichts gesendet; der Code bleibt erhalten.
- Besteht ein Konflikt, wird nichts gesendet.

**Öffnen** (Ladeeffekt, Z. 382 ff.):
- Läuft für dieselbe Vorlage noch eine Speicherung, wartet das Laden darauf. Angezeigt wird
  „Saving the changes from your last visit …“, und erst danach folgt `getCodeWorkspace`.
- Der Editor zeigt solange den letzten lokalen Stand. Eingaben in dieser Zeit bleiben erhalten.
- Ist nach dem Laden noch ein Eintrag da (Speichern gescheitert), kommt sein Code zurück:
  - Gleiche Server-Revision und kein Konflikt: Der Code wird automatisch erneut gespeichert, für
    alle wiederhergestellten Quellen über `flushDrafts`.
  - Sonst (409 oder eine fremde Speicherung seither): Status „Conflict“ mit Hinweis und den Knöpfen
    „Keep my code“ bzw. „Use the saved version“.
- Bis zu dieser Entscheidung speichern weder Autosave noch der ←-Pfeil (`restore.decideFirst`),
  also nichts über die andere Fassung hinweg.

**Ohne Vorlage:**
- Der Code kommt im nächsten neuen Code-Dokument desselben Nutzers bzw. derselben Organisation
  zurück, mit „Discard restored code“.
- Nach „Save template“ wird er wie bisher gespeichert.

### Abnahme R-10

- [x] Interne Navigation bei ausstehendem Autosave und Serverfehler: Beim Wiederöffnen ist der
      vollständige Entwurf da (Linienelement, Vorschau „Changed“) und wird auf Revision 1
      erneut gespeichert.
- [x] 409 separat: Nichts wird überschrieben, auch nicht nach 5 s oder über den ←-Pfeil.
      „Keep my code“ speichert bewusst auf der aktuellen Revision 7, „Use the saved version“
      zeigt die fremde Fassung und sendet nichts. Ebenso bei 503 und anschließender
      fremder Speicherung (Revision 3 ≠ 1).
- [x] Fehlende Vorlagen-ID: kein Verlust; Wiederherstellung im nächsten neuen Code-Dokument, verwerfbar.
- [x] Nicht gemeldete Tastenanschläge vor Ablauf des Debounce gehören zum wiederhergestellten Entwurf.
- [x] Fehlermeldung nennt den Rettungsweg; die Wiederherstellung beim erneuten Öffnen funktioniert
      (auch im Browser mit echtem Monaco und 503).
- [x] Erfolgreicher Speicherpfad, Galerie-Sicherung (R-09) und `beforeunload` unverändert grün.
- [x] Dauerhafte Tests prüfen die Wiederherstellbarkeit selbst, nicht nur `notify.error`.

### Abnahme R-11

- [x] Verzögerte Speicherung und sofortiges Wiederöffnen: Kein Laden während der Speicherung
      (`getCodeWorkspace` wird nicht aufgerufen), danach genau einmal. Der Editor zeigt den gespeicherten Stand.
- [x] Danach passen Quelle und Revision zusammen (Status „Saved“).
- [x] Der nächste Autosave verwendet die neue Revision 2, ohne 409.
- [x] Eingaben in der neuen Instanz während des alten Requests bleiben erhalten.
- [x] Andere Vorlagen, Nutzer und Organisationen erhalten den Entwurf nicht (drei Gegenfälle).
- [x] Dauerhafter Regressionstest für zwei zeitlich überlappende Instanzen.

### Abschlusskennzeichnung

`checklists/Code-Workspace-Redesign.md` ist berichtigt: Er nennt den zu frühen Haken aus Abschnitt 22
und die jetzige Lösung samt Grenzen.

### Tests und Gegenproben

- `codeWorkspace.test.tsx`: 10 neue Wiederherstellungstests (53 insgesamt), darunter „Abmelden
  leert alles“ (Gegenprobe ohne `clear()`: rot). Der Test „ohne Vorlage“
  erwartet jetzt die Behalten-Meldung statt der Verlustwarnung.
- Gegenprobe 1, Zwischenspeicher abgeschaltet (`drafts.set` entfernt): 8 der 9 Tests rot. Der neunte
  („Eingaben während des Wartens“) gilt auch ohne Speicher und sichert genau das ab.
- Gegenprobe 2, ohne Revisionsvergleich und ohne `decideFirst`-Sperre: die beiden Konflikttests rot.
- Browser mit echtem Monaco (`account-policy-review.spec.ts`, „browser Back and closing the tab …“):
  Zurück nach Tastendruck speichert. Bei einem Fehler 503 ist der Entwurf beim Wiederöffnen da und
  wird gespeichert; danach fragt das Schließen des Tabs nach. Gegenprobe ohne Zwischenspeicher: rot.

| Prüfung | Ergebnis |
| --- | --- |
| Designer TypeScript | bestanden |
| Designer Jest vollständig | 137 Suiten, 1538 Tests bestanden |
| Playwright mit Testdaten | 102 bestanden, 44 übersprungen |
| Dokumentationsprüfung | 137 bestanden |
| `git diff --check` | bestanden |

### Grenzen

- Der Code bleibt nur erhalten, solange der Tab offen ist. Beim Schließen oder Neuladen fragt der Browser.
  Eine dauerhafte Ablage im Browser ist bewusst nicht gebaut, wegen der Datenschutz- und Mandantenregeln.
- Interne Navigation wird weiterhin nicht aufgehalten (BrowserRouter ohne Blocker); sie ist jetzt wiederherstellbar.
- Bei mehreren Tabs oder Geräten gilt der Schutz pro Tab; fremde Speicherungen werden über die
  Revision erkannt und führen zur Entscheidung.
- Keine Prüfung gegen echtes Backend oder Live-Server (die Live-Tests hat die Umgebung gesperrt;
  siehe Gesprächsverlauf).

Commit oder Push nur auf gesonderten Auftrag des Nutzers.

## 24. Unabhängiger Nachreview zu Abschnitt 23 — 2026-12-07

**Status: R-10/R-11 in den bisherigen Abläufen behoben; neue Datenverlustfälle
R-12 (P1) und R-13 (P1) offen.**

Geprüft wurden der neue tablokale Wiederherstellungsspeicher `leftCodeDrafts`,
Warten auf frühere Speicherungen, Wiederherstellung und Konfliktentscheidung,
BeforeUnload-Schutz und dessen Anbindung an die Abmeldung. Die bisherigen
Wiederherstellungs-/Wiederöffnungsfälle bestehen. Die folgenden Grenzen sind
jedoch noch nicht abgesichert. Frühere offene Aufgaben bleiben bestehen;
Commit/Push nur auf separaten Nutzerauftrag.

### R-12 — P1: Nach Verlassen des Editors schützt keine Warnung die verbliebenen Entwürfe

**Dateien:** `pvad-designer/src/components/CodeEditor/LiveCodeEditor.tsx`,
BeforeUnload-Effect (zum Reviewzeitpunkt Zeilen 695–703), und
`pvad-designer/src/components/CodeEditor/leftCodeDrafts.ts`.

**Ablauf:**

1. Persistierten Code-Workspace bearbeiten und vor dem Autosave intern verlassen.
2. Die Hintergrundspeicherung scheitert, beispielsweise mit einem Netzwerkfehler.
3. Der vollständige Entwurf bleibt korrekt in `leftCodeDrafts` erhalten (R-10).
4. Auf der inzwischen geöffneten Galerie oder einer anderen App-Seite den Tab
   schließen oder die Seite neu laden.
5. Der Editor hat seinen `beforeunload`-Handler beim Unmount entfernt. Es gibt
   keine Warnung für den Entwurf außerhalb der aktiven Editorinstanz. Der nur im
   Arbeitsspeicher gehaltene Code geht verloren.

**Ursache:** Die Warnung lebt ausschließlich in der Editor-Komponente und fragt
nur deren `unsavedSources()` ab. Die Lebensdauer des neuen Wiederherstellungs-
speichers reicht darüber hinaus; dessen ungesicherte Einträge werden außerhalb
des Editors nicht durch einen entsprechenden globalen Schutz berücksichtigt.
Das gilt auch für aufbewahrte Entwürfe ohne Vorlagen-ID oder mit ungelöstem Konflikt.

**Korrekturvorschlag:** Den Schutz vor Schließen/Neuladen an den gesamten
ungesicherten Zustand des Tabs binden, einschließlich aufbewahrter Entwürfe und
noch laufender Hintergrundspeicherungen. Ein geeigneter dauerhaft eingehängter
App-/Session-Verantwortlicher oder ein sauber verwalteter Handler im
Wiederherstellungsmodul muss diesen Zustand verfolgen. Keine dauerhafte Ablage
von Kundencode im Browser ohne gesondert geprüfte Datenschutz-/Tenant-Regeln
als beiläufigen Ersatz einführen.

**Abnahme:**

- [ ] Hintergrundspeicherung fehlgeschlagen, Editor verlassen, Galerie aktiv:
      Schließen/Neuladen löst weiterhin die Browserwarnung aus.
- [ ] Dasselbe für einen aufbewahrten Entwurf ohne ID und einen ungelösten Konflikt.
- [ ] Noch laufende Hintergrundspeicherung ist bis zum bestätigten Erfolg geschützt.
- [ ] Erfolgreich gespeicherte oder bewusst verworfene Einträge halten keine
      unnötige Warnung zurück; auch der letzte Eintrag wird korrekt berücksichtigt.
- [ ] Mehrere aufbewahrte Vorlagen: Das Speichern einer Vorlage hebt den Schutz
      für die anderen nicht auf.
- [ ] Aktive Editor-Eingaben vor Ablauf des Debounce bleiben geschützt.
- [ ] Dauerhaften Test über den Unmount hinaus ergänzen; nach Möglichkeit echter
      Browserfall mit Navigation weg vom Editor und anschließendem Schließen.

**Unabhängiger Nachweis:** Temporäre Kopie des aktuellen Workspace-Testharness.
Bearbeiten, Unmount und fehlgeschlagene Speicherung wurden ausgeführt. Danach
wurde zuerst geprüft, dass `leftCodeDrafts.get('local|template-1').texts.json`
wirklich den geänderten Entwurf enthält. Ein anschließend ausgelöstes abbrechbares
`beforeunload`-Event wurde nicht verhindert (`defaultPrevented === false` statt
`true`). Damit ist die fehlende Handler-Wirkung im Client bestätigt; kein neuer
Browser-Dialoglauf in diesem Nachreview.

### R-13 — P1: Fehlgeschlagene Abmeldung löscht bereits die Wiederherstellungsdaten

**Datei:** `pvad-designer/src/auth/designerAuth.ts`, `signOutDesigner`
(zum Reviewzeitpunkt `leftCodeDrafts.clear()` in Zeile 358, vor der Logout-Anfrage).

**Ablauf:**

1. Ein nicht gespeicherter Code-Entwurf liegt im Wiederherstellungsspeicher.
2. Abmelden betätigen.
3. Die Funktion leert den Speicher sofort und fordert erst danach CSRF/Logout an.
4. CSRF-/Logout-Anfrage scheitert, beispielsweise wegen Netzwerkausfall oder 503.
5. Der Aufrufer zeigt einen Abmeldefehler und bleibt in der angemeldeten Anwendung;
   der vorher aufbewahrte Code ist trotzdem bereits unwiederbringlich gelöscht.

**Ursache:** Die irreversible lokale Bereinigung erfolgt vor Bestätigung des
Session-Endes. Ein erfolgloser Abmeldeversuch wird damit wie eine erfolgreiche
Abmeldung behandelt, obwohl die Sitzung weiterbestehen kann.

**Korrekturvorschlag:** Aufbewahrte Entwürfe erst bei bestätigtem Session-Ende bzw.
explizitem Verwerfen bereinigen. Bei fehlgeschlagener Abmeldung den Entwurf und
seinen Schutz erhalten. Erfolgreiche Abmeldung muss weiterhin verhindern, dass
Daten aus dieser Sitzung in eine spätere Sitzung gelangen. Laufende Requests,
aktive Editorinstanzen und deren Cleanup dürfen nach der Bereinigung keine
alten Einträge wieder einstellen; diesen Lebenszyklus bei der Korrektur mitprüfen.

**Abnahme:**

- [ ] Netzwerkfehler bei CSRF oder Logout: Abmeldung schlägt fehl, aufbewahrter
      vollständiger Code bleibt wiederherstellbar und geschützt.
- [ ] HTTP-Fehler der Logout-Anfrage separat prüfen.
- [ ] Erfolgreiche Abmeldung bereinigt die Daten zuverlässig.
- [ ] Laufende Hintergrundspeicherung und späterer Editor-Cleanup stellen nach
      erfolgreicher Abmeldung keine alten Sitzungseinträge wieder her.
- [ ] Wiederanmeldung bzw. Nutzer-/Organisationswechsel übernimmt keine fremden
      Entwürfe. Bestehende Scope-Trennung bleibt erhalten.
- [ ] Vorhandenen positiven Clear-Test erhalten und negative Abmeldefälle ergänzen.

**Unabhängiger Nachweis:** Temporäre Gegenprobe hält einen geänderten Entwurf
unter `user-1:org-1|template-1`, führt die tatsächliche `signOutDesigner`-Funktion
mit abgewiesenem Fetch (`offline`) aus und fängt den Fehler ab. Anschließend
liefert der Speicher bereits `undefined` statt des aufbewahrten Entwurfs.

### Selbst ausgeführte Prüfungen und Grenzen

| Prüfung | Ergebnis |
| --- | --- |
| Designer Jest vollständig | 137 Suiten, 1538 Tests und ein Snapshot bestanden |
| Designer TypeScript | bestanden |
| Gemeinsame Dokumentationsprüfung | 137 Tests und alle gemeinsamen Checks bestanden |
| `git diff --check` | bestanden |
| Zusätzliche unabhängige Gegenproben | 2 fehlgeschlagen; 53 bestehende Harness-Tests bestanden |

Die zwei temporären Tests wurden danach entfernt. Die korrigierende AI muss
entsprechende dauerhafte Regressionstests ergänzen; die roten Gegenproben sind
kein Fix-Nachweis. Keine neue Browser-, echte Backend-, Native- oder
Betriebssystemprüfung in diesem Nachreview. Die früheren Browserbehauptungen
aus Abschnitt 23 wurden nicht als eigene neue Ausführung übernommen.

Keine Produktdateien dauerhaft geändert, kein Commit erstellt. Dieser Nachtrag
ändert ausschließlich den Handoff; R-12/R-13 bleiben bis zur Korrektur und erneuten
Prüfung offen.

## 25. Umsetzung R-12 und R-13 — 2026-12-07

**Status: R-12 und R-13 behoben und abgesichert; Nachreview offen. Nicht committet.**
Ausgangsstand wie Abschnitt 24. Korrektur zu Abschnitt 23: Dort stand, Abmelden leere den
Speicher „vor der Anfrage, also auch bei Netzfehler“. Genau das war der Fehler R-13.

### R-12 — Schutz beim Schließen und Neuladen über den Editor hinaus

`pvad-designer/src/components/CodeEditor/leftCodeDrafts.ts` hat jetzt einen eigenen
`beforeunload`-Handler:

- Er ist genau dann registriert, wenn Einträge existieren; das Register verwaltet `guard()` in
  `keep`, `release` und `endSession`.
- Beim Auslösen prüft er den tatsächlichen Zustand: Ein Eintrag mit noch nicht gespeicherten Quellen
  oder einer laufenden Speicherung lässt den Browser nachfragen. Das gilt auf jeder Seite, auch
  nachdem der Editor beendet ist.
- Ein erfolgreich gespeicherter Eintrag entfernt sich selbst (`release`); ein wiederhergestellter
  Eintrag gehört danach dem Editor, dessen eigener Handler bleibt.
- Ohne Einträge ist der Handler wieder abgemeldet.
- Der Editor-Handler für die aktive Eingabe, auch vor Ablauf des Debounce, bleibt unverändert.

### R-13 — Leeren erst nach bestätigter Abmeldung

`pvad-designer/src/auth/designerAuth.ts`, `signOutDesigner`:

- `leftCodeDrafts.endSession()` steht jetzt **nach** erfolgreicher CSRF- und Logout-Anfrage.
- Netzfehler oder HTTP-Fehler werfen vorher; die Einträge bleiben wiederherstellbar und geschützt.

`endSession()` leert und erhöht einen Sitzungszähler:

- Jeder Workspace merkt sich beim Öffnen seine Sitzung. Nach der Abmeldung legt sein Cleanup nichts
  mehr ab (`keep` liefert dann einen losgelösten Eintrag, `isKept` ist falsch).
- Eine noch laufende Hintergrundspeicherung sendet keine weiteren Quellen und stellt nichts wieder ein.
- Die Trennung nach Nutzer, Organisation und Vorlage im Schlüssel bleibt unverändert.

### Abnahme R-12

- [x] Hintergrundspeicherung gescheitert, Editor verlassen: Ein `beforeunload` wird verhindert.
      Vorher wurde geprüft, dass der Eintrag den vollständigen Entwurf enthält.
- [x] Dasselbe für einen Entwurf ohne Vorlagen-ID und für einen ungelösten Konflikt (409).
- [x] Laufende Hintergrundspeicherung ist geschützt bis zum Erfolg; danach gibt es keine Warnung mehr.
- [x] Gespeicherte und bewusst verworfene Einträge („Use the saved version“) halten den Tab nicht
      mehr auf; der letzte Eintrag hebt die Warnung auf.
- [x] Zwei aufbewahrte Vorlagen: Das Speichern von `template-1` hebt den Schutz für `template-2` nicht auf.
- [x] Aktive Editor-Eingaben vor Ablauf des Debounce: unverändert durch den bestehenden Test geschützt.
- [x] Dauerhafte Tests über den Unmount hinaus. Echter Browserfall mit echtem Monaco: Speichern
      scheitert (503), Zurück zur Galerie (kein Editor mehr), Tab schließen → Dialog `beforeunload`.

### Abnahme R-13

- [x] Netzwerkfehler (Fetch abgewiesen): Abmeldung scheitert, der Entwurf bleibt vollständig,
      geschützt und beim Wiederöffnen wiederhergestellt.
- [x] HTTP-Fehler der Logout-Anfrage (CSRF 200, Logout 503): der Entwurf bleibt.
- [x] Erfolgreiche Abmeldung (CSRF 200, Logout 204): alles geleert, keine Warnung, kein Wiederherstellen.
- [x] Nach erfolgreicher Abmeldung legt ein noch offener Editor beim Schließen nichts ab und sendet
      nichts; eine laufende Speicherung stellt nichts wieder ein.
- [x] Wiederanmeldung und Nutzer-/Organisationswechsel übernehmen nichts (bestehender Scope-Test
      plus leere Wiederanmeldung).
- [x] Der Positivtest bleibt; die Negativfälle sind ergänzt. Der frühere Test, der das Leeren auch
      bei Netzfehler als richtig festschrieb, ist ersetzt.

### Tests und Gegenproben

- `codeWorkspace.test.tsx`: 8 neue Tests, insgesamt 60. Die echte `signOutDesigner` läuft mit
  nachgebildeten Antworten.
- Gegenprobe 1, Handler-Registrierung abgeschaltet: 5 rot, nämlich die vier R-12-Tests und
  „failed sign-out keeps … protected“.
- Gegenprobe 2, `endSession()` wieder vor der Anfrage: beide Abmelde-Fehlertests rot.
- Gegenprobe 3, Sitzungsprüfung in `keep` entfernt: Zunächst blieb alles **grün**, weil eine
  erfolgreiche Speicherung den Eintrag selbst wegräumte. Den Test habe ich verschärft (danach ist
  keinerlei Speicherung erlaubt); jetzt ist er rot.
- Browser: Der Test „browser Back and closing the tab … also after leaving the editor (real Monaco)“
  besteht. In der Gegenprobe ohne Handler schließt sich der Tab ohne Dialog, der Test ist rot.

| Prüfung | Ergebnis |
| --- | --- |
| Designer TypeScript | bestanden |
| Designer Jest vollständig | 137 Suiten, 1545 Tests bestanden |
| Playwright mit Testdaten | 102 bestanden, 44 übersprungen |
| Dokumentationsprüfung | 137 bestanden |
| `git diff --check` | bestanden |

### Grenzen

- Aufbewahrter Code lebt weiterhin nur im Speicher des Tabs. Schließen und Neuladen fragen jetzt
  immer, wenn etwas aussteht; eine dauerhafte Browserablage ist bewusst nicht gebaut.
- `beforeunload` kann der Browser bei manchen Abläufen ignorieren (z. B. Absturz, Beenden über das
  Betriebssystem, mobile Tab-Verwerfung). Das ist eine Plattformgrenze und nicht abgesichert.
- Keine Prüfung gegen echtes Backend oder Live-Server.

Commit oder Push nur auf gesonderten Auftrag des Nutzers.
