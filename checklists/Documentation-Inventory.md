# Bestandsaufnahme der Designer Referenz und öffentlichen Dokumentation

Stand: 2026-12-05. Ergebnis von Schritt 1 der inhaltlichen Neuaufteilung.
Es wurden keine Produkttexte verschoben, keine Oberfläche umgebaut und keine
Company-Seite oder CSS-Datei verändert. Die folgende Zuordnung ist der belegte
Ausgangsbestand mit einer vorläufigen Einordnung; die endgültige Inhaltszuordnung
und die Zieladressen werden in Schritt 2 festgelegt.

## Ergebnis und Umfang

| Bereich | Erfasster Bestand |
| --- | --- |
| Designer | 16 Artikel in sechs Sprachen, je drei Hauptabschnitte |
| Ausführliche Anweisungen | 58 nummerierte Schritte je Sprache, bereits vorhanden |
| Elementkatalog | 38 Typen; alle auch in der öffentlichen Elementreferenz vertreten |
| Technische Referenz | 112 DOM-IDs, davon 96 durch den aktuellen Hashresolver adressierbar; 55 Ziele im technischen Suchindex |
| Element-/Eigenschaftsziele | 76 Element-/Überschriftsaliase und 1.123 Eigenschaftsziele |
| Technische Codeblöcke | 32 Blöcke der englischen Langreferenz; zusätzliche Katalogbeispiele separat erfasst |
| Öffentliche Fachinhalte | 16 Editor-Fachdatensätze, 38 Elementreferenzen und weitere Collections unten |
| Öffentliche Code-Playgrounds | 22 C#-Vorschau-Beispiele; Java/Python dort derzeit Platzhalter |
| Öffentliche Inline-Beispiele | 42 Einträge in Editor-Fachartikeln und Export-SDK-Kapiteln; kein additiver Gesamtwert aller Beispielarten |
| Demo-Verweise | Sechs Demos mit je Input, Output und Source; alle 18 Dateien vorhanden |
| Öffentliche Inhaltsziele | 117 eindeutige IDs im lokal aus dem Quellcode erzeugten Inhalt |
| Links | 292 Links erfasst; im erfassten Inhalt keine verwaisten lokalen Sprunglinks |
| Veröffentlichte Guide-/Schema-/Fixturedateien | 26 Dateien laut bestehendem Public-Guide-Plugin; alle vorhanden |
| Statische öffentliche Dateien | 98 Dateien im Public-Verzeichnis; sechs Bilder im erzeugten Hauptinhalt referenziert |
| Nachvollziehbarkeit | 171 Eingabedateien mit SHA-256; Digest `d517402790e2177e8e70b21984475a9ee04957ffea7837b33c606be3ba528e63` |

Die Mengen sind unterschiedliche Sichten und nicht addierbar. Ein SDK-Beispiel kann
in einer Gruppe und Untergruppe referenziert sein. Public-Guide-Dateien und statische
Public-Dateien sind unterschiedliche Veröffentlichungswege. Referenz-DOM-IDs sind
nicht automatisch gültige Designer-URLs: insbesondere die 16 internen Titel-IDs
werden deshalb nicht als bestehende aufrufbare Fachziele verkauft.

## Erfassung und reproduzierbarer Nachweis

Die vollständige maschinenlesbare Bestandsaufnahme liegt in
[documentation-inventory/current.json](documentation-inventory/current.json).
Sie enthält Artikel-/Sprachabschnitte, Anweisungszahlen, technische IDs,
Eigenschaftsziele, Codeblock-Fingerabdrücke, öffentliche Collections, Beispiele,
Sprungziele, Links, Bilder, Dateien und Quellen-Fingerabdrücke.

```bash
node tools/documentation/inventory-current.mjs --write
node tools/documentation/inventory-current.mjs --check
node --test tools/documentation/inventory-current.test.mjs
```

`--write` aktualisiert ausschließlich die interne Inventardatei. Ohne Flag liefert
das Werkzeug JSON auf stdout; `--check` vergleicht den erfassten Zustand mit den
aktuellen Quellen. Vor einer Neugenerierung ist Drift zu prüfen. Das Inventar ist
noch kein gemeinsames Runtime-Inhaltsmodell, keine Pflege-Skill und kein dauerhaftes
Aufgabenregister. Das folgt in späteren Schritten.

Die Designer-Langreferenz wird mit React auf Basis der bestehenden Komponenten
statisch aufgebaut; der Router und Übersetzungszugriff werden lokal ersetzt.
Die öffentliche Seite wird aus ihren vorhandenen Datendeklarationen und
Renderfunktionen als HTML aufgebaut. Telemetrie, gemeinsamer Footer, Event-
Initialisierung, Netz und Demo-Ausführung gehören nicht zu diesem Lauf.
Release-Texte werden nicht durch den gemeinsamen Präsentationsformatter ausgewertet;
Release-IDs und Quellmetadaten bleiben erfasst. Site-Ursprünge erscheinen symbolisch
als konfigurierbare Ziele, nicht als vermeintlich getestete Produktivdomains.

Diese Prüfung beweist Bestandsvollständigkeit der beschriebenen Erfassung,
keine fachliche API-Korrektheit, Live-Verfügbarkeit, visuelle Browserqualität,
Konformität oder professionelle Übersetzungsqualität. Statuswörter wie Ready,
Preview oder Beta werden als bestehende Quellenangaben übernommen.

## 1. Vorläufige Zuordnung der 16 Designer-Artikel

Die Kennungen für Zielthemen sind Vorschläge, noch keine bereitgestellten URLs.
Bei „aufteilen“ bleibt ein kompakter technischer Bezug im Designer; ausführliche
Erklärungen werden später übertragen. Ein alter Artikel wird nicht einfach gelöscht.

| Bestehende ID | Deutscher Titel | Vorläufige Behandlung | Technischer Zielbezug | Handbuch-Zielthema |
| --- | --- | --- | --- | --- |
| `quick-start` | Schnellstart | aufteilen | `minimal-design` | `first-pdf` |
| `documentation-map` | Dokumentationsübersicht | aufteilen | `reference-sources` | `orientation-and-licenses` |
| `editor-overview` | Editor-Überblick | aufteilen | `layout-layer-guide-contracts` | `designer-workspace` |
| `elements` | Elementreferenz | aufteilen | `element-catalog` | `choose-and-combine-elements` |
| `document-ops` | Dokumentvorgänge | aufteilen | `document-operation-contracts` | `saving-versions-and-pdf-workflows` |
| `word-features` | Word-/DOCX-Funktionen | aufteilen | `docx-contracts` | `docx-workflows` |
| `data-binding` | Datenbindung & Ausdrücke | aufteilen | `binding-expression-contracts` | `data-binding-workflows` |
| `import-export` | Import und Export | aufteilen | `format-contracts-and-capabilities` | `formats-account-rights` |
| `spreadsheets` | Tabellenkalkulationen | aufteilen | `workbook-contracts` | `spreadsheet-workflows` |
| `migrations` | Migrationen | aufteilen | `migration-contracts` | `migration-approval-and-workflows` |
| `json-schema` | JSON-Schema | technisch behalten | `design-schema` | `schema-walkthrough` |
| `csharp-models` | C#-Modelle | technisch behalten | `canonical-dtos` | `csharp-roundtrip` |
| `csharp-examples` | C#-Codebeispiele | aufteilen | `compact-csharp-examples` | `complete-csharp-examples` |
| `json-to-csharp` | Code-Workspace: JSON und C# | aufteilen | `code-workspace-contracts` | `code-workspace-workflow` |
| `rest-api` | REST-API | aufteilen | `api-reference` | `authenticated-integration` |
| `ai-codegen` | KI & Codegenerierung | aufteilen | `machine-readable-resources` | `ai-mcp-walkthrough` |

Alle de/en/fr/es/it/ar-Fassungen sind vorhanden. Die öffentliche Oberfläche ist
aktuell mit Englisch ausgezeichnet. Übertragene Übersetzungen dürfen nicht
verloren gehen; ihre Nutzung in der bestehenden Oberfläche ist ohne Designumbau
zu planen. Neue Menüs, Sprachwähler oder Navigationselemente sind dafür in dieser
Phase nicht freigegeben.

## 2. Bestehende öffentliche Fachartikel

| Fachdatensatz | Quellstatus | Eingebettete Beispiele | Vorläufige Behandlung |
| --- | --- | --- | --- |
| Designer | Ready | 0 | Erhalten und mit passender Anleitung abgleichen |
| Project Files | Ready | 3 | Erhalten und mit passender Anleitung abgleichen |
| PDF/A compliance | Preview | 2 | Erhalten und mit passender Anleitung abgleichen |
| PDF/UA accessibility | Preview | 2 | Erhalten und mit passender Anleitung abgleichen |
| Templates | Preview | 0 | Erhalten und mit passender Anleitung abgleichen |
| Page Layout | Ready | 2 | Erhalten und mit passender Anleitung abgleichen |
| Elements | Preview | 0 | Erhalten und mit passender Anleitung abgleichen |
| Element Library | Ready | 0 | Erhalten und mit passender Anleitung abgleichen |
| Localization | Ready | 2 | Erhalten und mit passender Anleitung abgleichen |
| Data Binding | Ready | 2 | Erhalten und mit passender Anleitung abgleichen |
| PDF Viewer | Preview | 8 | Erhalten und mit passender Anleitung abgleichen |
| PDF Trust | Ready | 5 | Erhalten und mit passender Anleitung abgleichen |
| Electronic invoicing | Preview | 8 | Erhalten und mit passender Anleitung abgleichen |
| Spreadsheet | Preview | 0 | Erhalten und mit passender Anleitung abgleichen |
| Importer | Preview | 2 | Erhalten und mit passender Anleitung abgleichen |
| Export | Preview | 0 | Erhalten und mit passender Anleitung abgleichen |

15 Editor-Übersichtskarten stehen 16 detaillierten Editor-Datensätzen gegenüber.
Das ist eine Bestandsbeobachtung, noch kein Nachweis eines Navigationsfehlers.
Die englischen Erklärungen und Spezialthemen werden beim Abgleich erhalten;
die vorhandenen Texte werden nicht pauschal durch kürzere Designertexte ersetzt.

## 3. Weitere Inhaltsgruppen der öffentlichen Seite

| Collection im aktuellen Quellcode | Einträge | Vorläufige Behandlung |
| --- | --- | --- |
| `editorSections` | 15 | keep-public-and-reconcile-handbook-content |
| `editorDocs` | 16 | keep-public-and-reconcile-handbook-content |
| `designerWorkflowSteps` | 7 | keep-public-and-reconcile-handbook-content |
| `designerPanelReference` | 6 | keep-public-and-reconcile-handbook-content |
| `elementLibraryGroups` | 8 | keep-public-and-reconcile-handbook-content |
| `contentLibraryReference` | 6 | keep-public-and-reconcile-handbook-content |
| `commonElementAttributes` | 11 | share-technical-data-keep-public-explanations |
| `commonStyleAttributes` | 13 | share-technical-data-keep-public-explanations |
| `elementReferenceDocs` | 38 | share-technical-data-keep-public-explanations |
| `codeSdkExamples` | 22 | retain-public-examples-add-compact-designer-reference-as-needed |
| `pdfSdkSubgroups` | 4 | keep-public-and-reconcile-handbook-content |
| `spreadsheetSdkSubgroups` | 6 | keep-public-and-reconcile-handbook-content |
| `templateSdkSubgroups` | 1 | keep-public-and-reconcile-handbook-content |
| `codeSdkGroups` | 3 | keep-public-and-reconcile-handbook-content |
| `exportSdkDocs` | 2 | retain-public-examples-add-compact-designer-reference-as-needed |
| `migrationGuides` | 6 | keep-public-and-reconcile-handbook-content |
| `migrationWorkflowSteps` | 6 | keep-public-and-reconcile-handbook-content |
| `pdfCodeMigrationProviders` | 16 | keep-public-and-reconcile-handbook-content |
| `reportDesignerProviders` | 8 | keep-public-and-reconcile-handbook-content |
| `spreadsheetCodeMigrationProviders` | 8 | keep-public-and-reconcile-handbook-content |
| `taxonomyRows` | 7 | keep-public-and-reconcile-handbook-content |
| `migrationApiRows` | 5 | keep-public-and-reconcile-handbook-content |
| `nutrientViewerConfigurationMappings` | 9 | keep-public-and-reconcile-handbook-content |
| `nutrientCodeMappings` | 12 | keep-public-and-reconcile-handbook-content |
| `nutrientAnnotationMappings` | 7 | keep-public-and-reconcile-handbook-content |
| `nutrientFormMappings` | 6 | keep-public-and-reconcile-handbook-content |
| `nutrientDiagnosticRows` | 5 | keep-public-and-reconcile-handbook-content |
| `diagnosticRows` | 5 | keep-public-and-reconcile-handbook-content |
| `cookbook` | 6 | keep-public-and-reconcile-handbook-content |
| `trackGuides` | 3 | keep-public-and-reconcile-handbook-content |
| `docEntryPoints` | 4 | keep-public-and-reconcile-handbook-content |
| `demoExamples` | 6 | keep-public-and-reconcile-handbook-content |
| `quickstarts` | 3 | keep-public-and-reconcile-handbook-content |
| `referenceLinks` | 3 | keep-public-and-reconcile-handbook-content |
| `checklistLinks` | 6 | preserve-historical-records-not-current-instructions |

Die komplette Auflistung je Collection steht im JSON-Inventar mit Quelldateibezug,
Deklarationszeile, vorhandenem Feldaufbau und erkennbaren Beispieltypen. Die Zeile
bezeichnet den Beginn der Collection, nicht die einzelne Tabellenzeile im Quellcode.
Auch Inline-Kapitel und Release-/Feature-Inhalte sind über ihre gerenderten IDs
und die produktbezogenen Quelldateien erfasst. Historische Releaseeinträge und
Checklisten werden nicht als aktuelle Produktzusagen interpretiert.

## 4. Code-Playgrounds und Demos

### Code-Playgrounds

| Thema | Bestehendes Ziel | Beobachtete Art |
| --- | --- | --- |
| Text | `#text` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Image | `#image` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Table | `#table` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Chart | `#chart` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Barcode and QR | `#barcode-and-qr` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Form Field | `#form-field` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Line and Shape | `#line-and-shape` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Watermark | `#watermark` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Document Setup and Save | `#document-setup-and-save` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Colors Fonts and Strokes | `#colors-fonts-and-strokes` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Analysis and Diagnostics | `#analysis-and-diagnostics` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Page Settings and Metadata | `#page-settings-and-metadata` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Document Encryption and Protection | `#document-encryption-and-protection` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Localized Template Properties | `#localized-template-properties` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| RTL and LTR Text Direction | `#rtl-and-ltr-text-direction` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Bound Elements and Repeated Rows | `#bound-elements-and-repeated-rows` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Workbook and Cells | `#workbook-and-cells` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Cell Styling and Columns | `#cell-styling-and-columns` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Formula and Layout | `#formula-and-layout` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Import Export and Save | `#import-export-and-save` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Validate Calculate and Sort | `#validate-calculate-and-sort` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |
| Rows Fill and Design Conversion | `#rows-fill-and-design-conversion` | Browser-Parser/Vorschau; keine SDK-Ausführung nachgewiesen |

Der aktuelle Run-Handler ruft `parseCodeExample` auf und aktualisiert eine
Browser-Vorschau. Das ist kein Compiler-/Backendnachweis. Die Java-/Python-Tabs
zeigen derzeit Coming-soon-Platzhalter. Sie werden nicht als verfügbare SDK-Demos
gezählt. Kompakte Referenzausschnitte und vollständige Beispiele müssen bei der
späteren Zuordnung daher getrennte Prüfzustände bekommen.

### Verlinkte Demos

| Demo | Ziel in der Demo-Anwendung | Erfassung |
| --- | --- | --- |
| Invoice / Booking Receipt | `#demo/booking-receipt` | 3/3 Quelldateien vorhanden; nicht ausgeführt |
| Master-detail report | `#demo/master-detail-report` | 3/3 Quelldateien vorhanden; nicht ausgeführt |
| Chart report | `#demo/chart-report` | 3/3 Quelldateien vorhanden; nicht ausgeführt |
| PDF viewer annotations/forms | `#demo/pdf-viewer-annotations-forms` | 3/3 Quelldateien vorhanden; nicht ausgeführt |
| Spreadsheet import/export | `#demo/spreadsheet-import-export` | 3/3 Quelldateien vorhanden; nicht ausgeführt |
| Provider migration examples | `#demo/provider-migration-examples` | 3/3 Quelldateien vorhanden; nicht ausgeführt |

Die jeweilige Existenz von Source/Input/Output ist kein Beweis, dass eine Demo heute
korrekt läuft oder dass ihr JSON-Output ein tatsächlich neu gerendertes Dokument ist.
Schritt 6 der neuen Reihenfolge prüft Beispiele und Demos inhaltlich und funktional.

## 5. Direktlinks, Assets und Schutz des bestehenden Designs

- Die 117 öffentlichen IDs sind im erfassten Inhalt eindeutig; alle erfassten
  lokalen Hashlinks zeigen auf vorhandene IDs. Footer-/Fremdseitenlinks sind nicht
  Bestandteil dieses Nachweises. Externe Links wurden nur inventarisiert.
- Alle 55 Ziele des bestehenden technischen Designer-Suchindexes kommen im
  Artikel-/Referenzinventar vor. Die Designer-Artikel-, Abschnitts-, Katalog-,
  Element- und Eigenschaftsziele bleiben für die spätere Migration nachvollziehbar.
- Öffentlich veröffentlichte Guides, Schemas und Projektfixtures sind nach der
  bestehenden Positivliste erfasst. Das Public-Verzeichnis wurde separat aufgenommen;
  keine Betreiberanleitung wurde neu veröffentlicht oder in Public kopiert.
- Company-Seiten werden lediglich als bestehende Linkziele aufgeführt. Keine
  Company-Datei, kein CSS, Layout, Menü oder Komponenten-Design wird hier angepasst.
- Die Bestandsaufnahme verlangt keine neue Navigation. Zuordnung, Inhalte und
  später notwendige Linktexte sind von einer separaten Designphase getrennt.

## 6. Offene Aufgaben für die nächsten Schritte

| ID | Befund oder offene Entscheidung | Nächster Schritt | Status |
| --- | --- | --- | --- |
| INV-01 | Endgültige Inhaltsgrenze pro Abschnitt, Beispiel und öffentlichem Gegenstück festlegen | 2 | offen |
| INV-02 | Unterschiedliche technische Angaben aus Designer-Katalog und öffentlicher, separat gepflegter Elementreferenz abgleichen | 2–3 | offen; kein automatischer Konfliktnachweis allein aus Doppelpflege |
| INV-03 | Sechs bestehende Sprachfassungen erhalten; öffentliche Inhaltsausgabe ohne neue UI-Elemente planen | 2–4 | offen |
| INV-04 | Vollständige Beispiele von Ausschnitten und Browser-Parser-Vorschauen trennen | 2 und 6 | offen |
| INV-05 | Echte Ausführung der sechs verlinkten Demos und benötigte Voraussetzungen prüfen | 6 | offen |
| INV-06 | Layer-/Guide-Abdeckung des externen Design-Schemas prüfen und den alten Code-Workspace-Hinweis in der Projektformat-Anleitung korrigieren | 2–4 | bekannter externer Folgebedarf, hier nicht umgesetzt |
| INV-07 | Öffentliche Quellstatus Ready/Preview/Beta gegen tatsächliche Nachweise einordnen | 2 und 8 | offen |
| INV-08 | Historische Quellen als Geschichte erhalten und aktuelle Fachinformationen gezielt zuordnen | 2 | offen |
| INV-09 | Beispiel-/Belegstatus und Quellenzuordnung in ein gemeinsames Inhalts-/Aufgabenmodell überführen | 3 und 7 | geplant |
| INV-10 | Bestehende Artikel und Sprungziele beim späteren Kürzen erhalten beziehungsweise sinnvoll zuordnen | 5 und 8 | offen |

Die Regeln zu XLS, offenen Privatrechten, native Lizenzlaufzeit und geplanter
Containerfunktion werden nicht neu entschieden. Produktionsschlüssel, Cloud und
produktive Ausstellung bleiben zurückgestellt. Produktänderungen sind kein Teil
dieser Inventarisierung.

## 7. Abschluss von Schritt 1

- [x] Designer-Artikel, Sprachen, Referenzen, Element-/Eigenschaftsziele und Beispiele erfasst.
- [x] Bestehende öffentliche Collections, Kapitelziele, Beispiele, Demos, Bild-/Dateiassets erfasst.
- [x] Vorläufige Behandlung für alle erfassten Inhaltsgruppen angegeben.
- [x] Herkunft und Grenzen der Erfassung im maschinenlesbaren Snapshot festgehalten.
- [x] Offene Inhalte und Entscheidungen für die verbindliche Zuordnung in Schritt 2 erfasst.
- [x] Sechs Inventartests und Snapshot-Abgleich bestanden.

Der Nachweis gilt für die inventarisierten Quellen-Fingerabdrücke. Bestehende
Produktdateien wurden in Schritt 1 nicht geändert. Die neuen allgemeinen Pflege-
prüfungen, die Skill und die eigentliche Inhaltsmigration sind noch nicht implementiert.
Kein Commit, Push, PR oder Publish ausgeführt.

Zusätzliche Abschlusschecks: 29 Versions-/Releaseprüfungen, Versions-/Fragment-
prüfung und Whitespaceprüfung bestanden. Zusammen mit den sechs Inventartests
sind 35 Prüfungen grün. Frontend-/Website-Builds wurden in diesem unveränderten
Produktstand nicht erneut ausgeführt.

## Fortschreibung nach Schritt 2

Die vorläufigen Zuordnungen dieses Bestandsberichts werden durch die
[verbindliche Inhaltszuordnung](Documentation-Content-Allocation.md) konkretisiert.
Das Inventar bleibt der unveränderte Quellstand vor der Inhaltsmigration.
