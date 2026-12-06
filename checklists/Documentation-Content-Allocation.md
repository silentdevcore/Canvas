# Verbindliche Inhaltszuordnung der Dokumentation

Stand: 2026-12-05. Schritt 2 abgeschlossen. Diese Zuordnung legt die spätere redaktionelle Aufteilung fest; sie veröffentlicht oder verschiebt noch keine Produkttexte.

## Grenzen und Quellen

Designer `/docs` enthält kompakte technische Verträge, Eigenschaften und kurze Beispiele. Das öffentliche Handbuch enthält ausführliche Erklärungen, Bedienabläufe, vollständige Beispiele und Demos. Bestehende Kapitel dienen als Zielcontainer; eine Zuordnung bedeutet nicht, dass der Zieltext dort bereits vorhanden ist. Company-Seiten, Gestaltung und Navigation werden in dieser Phase nicht verändert.

Grundlage: [Bestandsaufnahme](Documentation-Inventory.md). Die vollständige, prüfbare Zuordnung mit Quellen, Sprachfassungen und Kompatibilitätszielen steht in [allocation.json](documentation-inventory/allocation.json). Dieses interne Planungsformat ist kein Runtime-Schema.

## Artikel und Abschnitte

Alle 16 Artikel und 48 Abschnitte sind zugeordnet: 19 technische Abschnitte und 29 ausführliche Anleitungsabschnitte. Die Themenidentitäten aus dem Inventar sind damit für die weitere Inhaltsarbeit festgelegt; ihre technische Nutzung folgt in Schritt 3.

| Artikel | Technisches Thema | Handbuchthema |
| --- | --- | --- |
| Schnellstart | `minimal-design` | `first-pdf` |
| Dokumentationsübersicht | `reference-sources` | `orientation-and-licenses` |
| Editor-Überblick | `layout-layer-guide-contracts` | `designer-workspace` |
| Elementreferenz | `element-catalog` | `choose-and-combine-elements` |
| Dokumentvorgänge | `document-operation-contracts` | `saving-versions-and-pdf-workflows` |
| Word-/DOCX-Funktionen | `docx-contracts` | `docx-workflows` |
| Datenbindung & Ausdrücke | `binding-expression-contracts` | `data-binding-workflows` |
| Import und Export | `format-contracts-and-capabilities` | `formats-account-rights` |
| Tabellenkalkulationen | `workbook-contracts` | `spreadsheet-workflows` |
| Migrationen | `migration-contracts` | `migration-approval-and-workflows` |
| JSON-Schema | `design-schema` | `schema-walkthrough` |
| C#-Modelle | `canonical-dtos` | `csharp-roundtrip` |
| C#-Codebeispiele | `compact-csharp-examples` | `complete-csharp-examples` |
| Code-Workspace: JSON und C# | `code-workspace-contracts` | `code-workspace-workflow` |
| REST-API | `api-reference` | `authenticated-integration` |
| KI & Codegenerierung | `machine-readable-resources` | `ai-mcp-walkthrough` |

| Bestehender Abschnitt | Hauptinhalt künftig | Bestehendes Handbuchziel |
| --- | --- | --- |
| `quick-start--guide-1`: Dokument anlegen | Ausführliches Handbuch | `#quickstarts` |
| `quick-start--guide-2`: Inhalte gestalten | Ausführliches Handbuch | `#designer-details` |
| `quick-start--guide-3`: Speichern und exportieren | Ausführliches Handbuch | `#export-details` |
| `documentation-map--guide-1`: Bedienung nachlesen | Ausführliches Handbuch | `#overview` |
| `documentation-map--guide-2`: Technische Quellen nutzen | Technische Referenz | `#api-reference` |
| `documentation-map--guide-3`: Kostenlose Lizenz verlängern und offline nutzen | Ausführliches Handbuch | `#code-path` |
| `editor-overview--guide-1`: Ebenen auswählen und ordnen | Ausführliches Handbuch | `#designer-workflow` |
| `editor-overview--guide-2`: Gruppen, Sichtbarkeit und Sperren | Ausführliches Handbuch | `#designer-workflow` |
| `editor-overview--guide-3`: Lineale, Hilfslinien und Einrasten | Ausführliches Handbuch | `#designer-workflow` |
| `elements--guide-1`: Element auswählen | Ausführliches Handbuch | `#element-library-workflow` |
| `elements--guide-2`: Eigenschaften bearbeiten | Technische Referenz | `#element-reference` |
| `elements--guide-3`: Ausgabe prüfen | Technische Referenz | `#element-reference` |
| `document-ops--guide-1`: Entwurf speichern und Konflikte lösen | Ausführliches Handbuch | `#templates-details` |
| `document-ops--guide-2`: Version erstellen und veröffentlichen | Ausführliches Handbuch | `#templates-details` |
| `document-ops--guide-3`: PDF-Prüfung und E-Rechnungen | Ausführliches Handbuch | `#pdf-trust-details` |
| `word-features--guide-1`: Struktur und Format | Technische Referenz | `#word-export` |
| `word-features--guide-2`: Erweiterte Inhalte | Technische Referenz | `#word-export` |
| `word-features--guide-3`: Ergebnis kontrollieren | Ausführliches Handbuch | `#word-export` |
| `data-binding--guide-1`: Felder zuordnen | Technische Referenz | `#data-binding-details` |
| `data-binding--guide-2`: Ausdrücke und Wiederholungen | Technische Referenz | `#data-binding-details` |
| `data-binding--guide-3`: Mit Daten rendern | Ausführliches Handbuch | `#data-binding-details` |
| `import-export--guide-1`: Konto, Rolle und Verfügbarkeit | Ausführliches Handbuch | `#importer-details` |
| `import-export--guide-2`: Import- und Exportrechte prüfen | Ausführliches Handbuch | `#importer-details` |
| `import-export--guide-3`: Projekt und Ausgabe trennen | Ausführliches Handbuch | `#project-files-details` |
| `spreadsheets--guide-1`: Arbeitsmappe bearbeiten | Ausführliches Handbuch | `#spreadsheet-details` |
| `spreadsheets--guide-2`: Berechnung und Austausch | Technische Referenz | `#spreadsheet-details` |
| `spreadsheets--guide-3`: Projekt und Ausgabe prüfen | Ausführliches Handbuch | `#project-files-details` |
| `migrations--guide-1`: Quelle und Anbieter wählen | Ausführliches Handbuch | `#migration-workflow` |
| `migrations--guide-2`: Migrationsfreigabe anfragen | Ausführliches Handbuch | `#migration-workflow` |
| `migrations--guide-3`: Befunde nacharbeiten | Ausführliches Handbuch | `#migration-diagnostics` |
| `json-schema--guide-1`: Struktur verstehen | Technische Referenz | `#api-reference` |
| `json-schema--guide-2`: Schema verwenden | Technische Referenz | `#api-reference` |
| `json-schema--guide-3`: Dokument testen | Technische Referenz | `#api-reference` |
| `csharp-models--guide-1`: Modell auswählen | Technische Referenz | `#code-path` |
| `csharp-models--guide-2`: JSON zuordnen | Technische Referenz | `#code-path` |
| `csharp-models--guide-3`: Verhalten prüfen | Technische Referenz | `#code-path` |
| `csharp-examples--guide-1`: Beispiel vorbereiten | Ausführliches Handbuch | `#code-path` |
| `csharp-examples--guide-2`: Design verarbeiten | Technische Referenz | `#code-path` |
| `csharp-examples--guide-3`: Ausgabe kontrollieren | Ausführliches Handbuch | `#code-path` |
| `json-to-csharp--guide-1`: Code-Workspace und getrennte Entwürfe | Ausführliches Handbuch | `#code-designer-workspace` |
| `json-to-csharp--guide-2`: Konvertieren und Ergebnis prüfen | Ausführliches Handbuch | `#code-designer-workspace` |
| `json-to-csharp--guide-3`: Geprüften Code in den Designer übernehmen | Ausführliches Handbuch | `#code-designer-workspace` |
| `rest-api--guide-1`: Aufruf vorbereiten | Technische Referenz | `#api-reference` |
| `rest-api--guide-2`: Vertrag beachten | Technische Referenz | `#api-reference` |
| `rest-api--guide-3`: Fehler behandeln | Technische Referenz | `#api-reference` |
| `ai-codegen--guide-1`: Ziel festlegen | Technische Referenz | `#api-reference` |
| `ai-codegen--guide-2`: Ergebnis validieren | Ausführliches Handbuch | `#code-path` |
| `ai-codegen--guide-3`: Kontrolliert ausführen | Ausführliches Handbuch | `#code-path` |

Technische Abschnitte erhalten im Handbuch erklärenden Kontext. Für übertragene Anleitungen bleibt im Designer am bisherigen Ziel ein kurzer technischer Kontext mit Handbuchverweis. Es gibt keine automatische externe Weiterleitung. Interne `subsectionKey`-Werte sind Inhaltskennungen, keine neu veröffentlichten URLs.

PDF-Vertrauen, E-Rechnungen, Viewer und Archiv-/Barrierefreiheitsabläufe werden über die bestehenden Fachkapitel zugeordnet. DOCX-Signierbeispiele gehören zu `#word-export`. Lizenz- und Host-Voraussetzungen erhalten erklärenden Kontext unter dem bestehenden Code-Einstieg; dafür wird kein neues Menü eingeführt. Offene Produktentscheidungen werden dadurch nicht getroffen.

## Öffentliche Inhalte und gemeinsame Fakten

| Sammlung | Datensätze | Behandlung |
| --- | --- | --- |
| `editorSections` | 15 | `keep-handbook-content` |
| `editorDocs` | 16 | `keep-handbook-content` |
| `designerWorkflowSteps` | 7 | `keep-handbook-workflow` |
| `designerPanelReference` | 6 | `keep-handbook-explanation` |
| `elementLibraryGroups` | 8 | `keep-handbook-explanation` |
| `contentLibraryReference` | 6 | `keep-handbook-explanation` |
| `commonElementAttributes` | 11 | `shared-technical-facts` |
| `commonStyleAttributes` | 13 | `shared-technical-facts` |
| `elementReferenceDocs` | 38 | `split-shared-facts-and-handbook-explanation` |
| `codeSdkExamples` | 22 | `keep-handbook-parser-example` |
| `pdfSdkSubgroups` | 4 | `keep-existing-container` |
| `spreadsheetSdkSubgroups` | 6 | `keep-existing-container` |
| `templateSdkSubgroups` | 1 | `keep-existing-container` |
| `codeSdkGroups` | 3 | `keep-existing-container` |
| `exportSdkDocs` | 2 | `keep-handbook-example` |
| `migrationGuides` | 6 | `keep-handbook-content` |
| `migrationWorkflowSteps` | 6 | `keep-handbook-workflow` |
| `pdfCodeMigrationProviders` | 16 | `shared-provider-facts` |
| `reportDesignerProviders` | 8 | `shared-provider-facts` |
| `spreadsheetCodeMigrationProviders` | 8 | `shared-provider-facts` |
| `taxonomyRows` | 7 | `shared-provider-facts` |
| `migrationApiRows` | 5 | `shared-api-facts` |
| `nutrientViewerConfigurationMappings` | 9 | `shared-provider-facts` |
| `nutrientCodeMappings` | 12 | `shared-provider-facts` |
| `nutrientAnnotationMappings` | 7 | `shared-provider-facts` |
| `nutrientFormMappings` | 6 | `shared-provider-facts` |
| `nutrientDiagnosticRows` | 5 | `shared-provider-facts` |
| `diagnosticRows` | 5 | `shared-diagnostic-facts` |
| `cookbook` | 6 | `keep-handbook-example` |
| `trackGuides` | 3 | `keep-handbook-learning-path` |
| `docEntryPoints` | 4 | `keep-existing-container` |
| `demoExamples` | 6 | `keep-linked-demo` |
| `quickstarts` | 3 | `keep-handbook-workflow` |
| `referenceLinks` | 3 | `keep-reference-link` |
| `checklistLinks` | 6 | `preserve-history` |

Alle Quellfelder bleiben erhalten. Gemeinsame Eigenschaften und Elementbeispiele werden gegen Katalog, DTOs und Renderer abgeglichen. API-Angaben benötigen Controller-, DTO- und überprüfte OpenAPI-Belege. Provider- und Diagnoseangaben benötigen tatsächliche Implementierungs- und Freigabebelege. Ein Katalogstatus allein belegt keine vollständige Unterstützung.

Bei Elementen gehören Typ, Attribute und geprüfte kompakte Beispiele zur gemeinsamen technischen Quelle. Beschreibung, Hinzufügenschritte, Nutzung und illustrative Darstellung gehören ins Handbuch. Abweichende bestehende JSON-/C#-Varianten werden vor einer Zusammenführung geprüft; keine Variante wird stillschweigend entfernt. Der bestehende Code-Workspace-Kontext bleibt über `#code-designer-workspace` erhalten.

## Sprachen, Beispiele und Kompatibilität

- Alle sechs Designer-Sprachen bleiben erhalten. Sämtliche 58 Anleitungsschritte je Sprache sind mit Quellpfad und JSON-Zeiger dem Handbuch zugeordnet. Das englische öffentliche Layout rechtfertigt keinen Verlust anderer Sprachfassungen. Ein neuer Sprachumschalter ist nicht Teil dieser Phase.
- 1363 unterstützte Designer-Ziele und 117 öffentliche IDs bleiben erhalten. Die 16 nur intern verwendeten Titel-IDs werden nicht als bereits unterstützte URLs ausgegeben.
- 32 technische Referenz-Snippets behalten Quellkennung und Hash. Shell-/Setup- und ausführliche Baum-Erklärungen erhalten Handbuchkontext; kompakte technische Beispiele bleiben verfügbar.
- Die 86 eingebetteten Beispielverweise enthalten Wiederholungen: 42 Inline-Beispiele plus 22 kanonische SDK-Beispiele ergeben 64 unterschiedliche Kennungen. Die zusätzlichen 38 Element-Beispielfamilien werden als kompakte technische Beispiele abgeglichen.
- Die 22 C#-Playgrounds zeigen Browser-Parser-Vorschauen. Sie belegen keine echte SDK-Ausführung. Geplante Java-/Python-Beispiele bleiben als geplant gekennzeichnet.
- Alle 6 Demo-Routen samt Quelldateien, Eingaben und Ausgaben sowie 26 veröffentlichte Dateien und 98 öffentliche Assets sind berücksichtigt. Die Demos wurden in diesem Schritt nicht ausgeführt.

## Prüfung und Fortsetzung

Automatische Prüfungen vergleichen Inventar und Zuordnung, sichern Sprach- und Anleitungsvollständigkeit, bestehende Ziele, Snippet-Identitäten, Beispielverweise und Assets. Sie ersetzen keine semantische Übersetzungsprüfung oder spätere Ausführung vollständiger Beispiele.

Als Nächstes folgt Schritt 3: gemeinsame Inhaltsquellen, Themenidentitäten und Aufgabenverfolgung mit einem Pilot vorbereiten. Inhaltsübertragung, technisches Kürzen und Pflege-Skill bleiben nachfolgende Arbeitspakete. Kein Commit, Push oder Publish.
