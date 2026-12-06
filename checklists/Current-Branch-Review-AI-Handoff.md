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
