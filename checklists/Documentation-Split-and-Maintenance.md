# Designer Referenz und öffentliches Handbuch mit gemeinsamer Pflege

Stand: 2026-12-05. Status: Schritte 1–8 lokal abgeschlossen und geprüft.
Die technische Inhalts-/Pflegeumsetzung ist abgenommen; fünf weitergehende
Fachreviews beziehungsweise Integrations-/Konformitätsbelege bleiben ausdrücklich
offen. Der entfernte CI-Lauf ist erst nach einem späteren autorisierten Push prüfbar.

Die Designer-Dokumentation wird zur kompakten technischen Referenz. Die öffentliche
Dokumentationsseite wird das ausführliche Handbuch mit Erklärungen, Beispielen und
Demos. Bereits erarbeitete Inhalte werden wiederverwendet. Eine projektbezogene
Skill soll Änderungen an beiden Oberflächen koordinieren; ein Aufgabenregister
und gezielte CI-Prüfungen sollen ihren Zustand dauerhaft nachvollziehbar machen.

## 1. Entscheidung und Grenzen

Die vom Nutzer gewünschte Aufgabenverteilung ist Grundlage dieses Plans:

| Designer unter `/docs` | Öffentliche Dokumentationsseite |
| --- | --- |
| Technische Begriffe, Elementtypen, Eigenschaften, Datentypen, Standardwerte, Wertebereiche | Konzepte, Einordnung, Voraussetzungen und zusammenhängende Bedienabläufe |
| Datenverträge und kompakte JSON-/C#-Ausschnitte | Vollständige Beispiele mit Eingaben, Schritten und erwarteten Ergebnissen |
| API-Signaturen, Authentifizierungsvoraussetzungen, Diagnosecodes und technische Grenzen | Anleitungen zu Anmeldung, Konten, Rechten, Speicherung, Lizenzverlängerung und Problemlösung |
| Kleine isolierte Prüf-/Renderbeispiele für eine konkrete technische Eigenschaft | Geführte Demos, Vorher-/Nachher-Vergleiche, Screenshots und vollständige Szenarien |
| Kontextbezug zum gewählten Element und Link zur ausführlichen Erklärung | Links zurück zum passenden technischen Thema und bei Bedarf zum Designer |

Kurze technische Kontexttexte bleiben im Designer. Lange Schrittfolgen, Schulungen,
Lizenzabläufe und ausführliche Bedienerklärungen gehören ins Handbuch. Eine kleine
Element-PDF-Vorschau darf als technische Probe bleiben; ein mehrstufiges Demo-Szenario
gehört zur öffentlichen Dokumentation beziehungsweise zur vorhandenen Demo-Anwendung.

Dieser Auftrag plant die Umstellung und die Pflege-Skill. Er implementiert weder
die Skill noch neue Renderer, Kontorechte, Elementcontainer, Hosting oder produktive
Lizenzausstellung. Vorherige fachliche Entscheidungen bleiben bestehen. Commit,
Push, PR, Veröffentlichung und externe Nachrichten gehören nicht zu diesem Plan.

### Verbindliche Einschränkung für diese Phase

Der Nutzer hat anschließend festgelegt: ausschließlich Dokumentationsinhalte und
die dafür erforderliche Pflege-/Prüflogik bearbeiten. Keine Designänderungen an
Company-Seiten oder anderen Oberflächen. Layout, Farben, CSS, Menüs, Navigation
und Komponenten-Design bleiben außerhalb dieser Phase. Company-Produkttexte
werden nicht nebenbei angepasst. Neue Design- oder Sprachwahloberflächen werden
separat geplant; vorhandene Sprachfassungen bleiben bei Inhaltsänderungen erhalten.

Die folgende achtteilige Reihenfolge ist entsprechend dieser Präzisierung verbindlich.
Technische Inhalts- und Linkanpassungen nutzen die vorhandenen Oberflächen.

## 2. Verifizierter Ausgangspunkt

- Arbeitsstand: Worktree `create-pdf-workspace-redesign`, Branch
  `feature/create-pdf-workspace-redesign`. Viele Designänderungen sind uncommittet;
  sie werden bei der späteren Migration erhalten und nach ihrem eigenen Scope geprüft.
- `pvad-designer/src/features/docs/navigation.ts` ordnet 16 Artikel sechs Gruppen zu.
  `GuideArticle.tsx` zeigt die bisherigen langen Anleitungen; `ElementReference.tsx`
  liefert technische Beispiele. Die sechs `src/locales/*/docs.json` enthalten
  de/en/fr/es/it/ar einschließlich der neuen ausführlichen Texte.
- `DocumentationReference.tsx` enthält die englische Langreferenz.
  `reference-search.json` wird aus ihr erzeugt; aktuell sind 55 technische
  Referenzabschnitte erfasst. Artikel-, Guide-, Element- und Eigenschaftsziele
  haben bereits Navigations- und Regressionstests.
- `websites/PVAD.Documentation/src/main.js` enthält die öffentliche Oberfläche und
  umfangreiche Fachinhalte. `index.html` ist derzeit englisch ausgezeichnet;
  eine gleichwertige sechs-sprachige Handbuchoberfläche ist noch kein bestätigter Iststand.
- `publicGuides.js` veröffentlicht eine explizite Auswahl bestehender Repository-
  Guides und zusätzlich Schema-/Projektbeispiel-Dateien. Öffentliche Inhalte dürfen
  nicht durch ein pauschales Kopieren ganzer Verzeichnisse erweitert werden.
- `docs/` enthält Fachanleitungen, Schema-/OpenAPI-Snapshots und DocFX-Konfiguration.
  Checklisten dokumentieren Planung und Prüfgeschichte; sie sind keine Runtime-Referenz.
- `tools/documentation/` besitzt bereits Indexgenerator, API-/Beispielprüfungen und
  C#-Verifikation. Die öffentliche Website besitzt eigene Vertragstests; ihre Tests
  und Builds werden bereits in `.github/workflows/ci.yml` ausgeführt.
- `.agents/skills/pvad-release-author/` ist die bestehende Projekt-Skill. Eine
  Dokumentationspflege-Skill existiert dort aktuell nicht.

Der bisherige Redesign-/Inhaltspflegeplan bleibt als abgeschlossene Vorgeschichte
in [Documentation-Redesign.md](Documentation-Redesign.md) erhalten. Die neue
Zuständigkeitsaufteilung ersetzt seine damalige Inhaltsplatzierung, nicht die
Prüfnachweise oder die vorhandene technische Implementierung.

## 3. Inhaltszuordnung für alle bisherigen Artikel

Die IDs unten bleiben stabile Themenidentitäten. Zielbezeichnungen sind fachliche
Planung, noch keine Zusage bereits existierender öffentlicher URLs.

| Bisherige Artikel-ID | Kompakter technischer Inhalt im Designer | Ausführlicher Inhalt und Beispiel im Handbuch |
| --- | --- | --- |
| `quick-start` | Minimales gültiges Design, benötigte Felder, Link zum Einstieg | Erstes PDF, Speichern und Ausgabe; vollständiges kleines Beispieldokument |
| `documentation-map` | Quellen, technische Version, Schema-/API-Verweise, Link zum Handbuch | Orientierung nach Aufgabe/Zielgruppe, Lernpfade, Lizenzverlängerungsanleitung |
| `editor-overview` | Koordinaten, Einheiten, Layer-/Guide-Datenmodell, unterstützte Transformationen | Panels, Ebenenbaum, Gruppierung, Lineale, Einrasten; geführtes Layoutbeispiel |
| `elements` | Katalog, Typen, Eigenschaften, tatsächliche Formatunterstützung, kurze technische Proben | Elementauswahl, Gestaltung, Screenshots, Beispiele und vollständige Kombinationen |
| `document-ops` | Operationsverträge, Revisionsfelder, Fehlercodes und Einschränkungen | Autosave, manuelles Speichern, Konflikte, Versionen, Veröffentlichung, PDF-Fachabläufe |
| `word-features` | DOCX-Felder, Styles, Grenzen und Formatunterschiede | Dokumentaufbau und vollständiges DOCX-Beispiel mit Ergebnisprüfung |
| `data-binding` | Binding-/Expression-/Repeat-Vertrag, Funktionen und Diagnostik | Datenquelle anbinden, lokalisierte Rechnung, Datenfehler schrittweise beheben |
| `import-export` | Formatschlüssel, Eingabe-/Ausgabeverträge, Capability-IDs und Status | Formatwahl, Importdiagnosen, Rechteübersicht, Projekt versus Ausgabe; Dateivergleich |
| `spreadsheets` | Workbook-Vertrag, Zelltypen, Formeln, Backend-Endpunkte und Grenzen | Importieren, Bearbeiten, Berechnen, Projekt speichern, Export prüfen; Workbook-Demo |
| `migrations` | Fähigkeit-/Anbieter-IDs, API-Verträge, Status und Diagnostik | Freigabe anfragen, Anbieter auswählen, Ergebnis mit Quelle vergleichen; Migrationsdemo |
| `json-schema` | Schema-Referenz, Version, Pflichtfelder, Erweiterungsdaten | Schema lesen und validieren; gutes und fehlerhaftes Beispieldokument |
| `csharp-models` | Aktuelle DTOs, Typzuordnung, Serialisierung und kurze Ausschnitte | Einstieg und vollständiger JSON-/C#-Roundtrip |
| `csharp-examples` | Kleine, isolierte und geprüfte Codebeispiele mit Voraussetzungen | Komplette Szenarien mit Setup, Dateien, Aufruf, Ergebnis und Fehlerbehandlung |
| `json-to-csharp` | Vier Sprachvarianten, Konvertierungsvertrag, Fidelity-/Revisionsfelder | Codeansicht versus Workspace, Validieren/Ausführen, Konvertieren, Vergleich, Übernahme |
| `rest-api` | Methode, Pfad, Authentifizierung, Body, Status und technische Beispiele | Integrationsanleitung, vollständiger authentifizierter Ablauf und Fehlerszenarien |
| `ai-codegen` | Schema-/MCP-Ressourcen, generierte Formate und technische Grenzen | Geführte KI-/MCP-Beispiele mit Prüfung des Ergebnisses |

Zusätzliche Handbuchthemen wie Kontoarten, Rechte und native Lizenzen erhalten eigene
stabile Themen-IDs; sie müssen nicht unter allgemeinen Quellenartikeln versteckt
bleiben. Fachliche Details werden nicht aus alten Planungen als verfügbar übernommen.

## 4. Inhaltsmodell und maßgebliche Quellen

### 4.1 Geplante Struktur

Schritt 3 legt die Register und den ersten gestagten Inhalt unter den folgenden
Pfaden an. Frontend-Anbindung und weitere Inhaltsübernahme folgen ab Schritt 4:

```text
product-metadata/documentation-topics.json             Themen, Zielzuordnung und Quellen
product-metadata/documentation-topics.schema.json      Validierung dieser Zuordnung
product-metadata/documentation-maintenance.json        Offene Aufgaben und letzte Prüfungen
product-metadata/documentation-maintenance.schema.json Validierung des Aufgabenregisters
docs/content/topics/<topic-id>/<locale>.json           Freigegebene Referenz-/Handbuchblöcke
docs/examples/<example-id>/                            Synthetische Eingaben und Sollmerkmale
tools/documentation/                                   Gemeinsame Prüfung und Generierung
.agents/skills/pvad-documentation-maintainer/           Später zu erstellende Projekt-Skill
```

Das interne Aufgabenregister wird nicht in öffentliche Frontend-Bundles übernommen.
Geschützte Betreiberanleitungen bleiben außerhalb des öffentlichen Inhaltsmodells.
Das bestehende `publicGuides.js` bleibt eine kontrollierte Veröffentlichungsgrenze;
neue Verzeichnisse werden dort erst nach Prüfung gezielt eingebunden.

Ein Thema erhält eine sprachunabhängige ID, technische Quellbezüge, zugeordnete
Designer-/Handbuchziele, einen verantwortlichen Bereich, Lokalisierungsstatus und
Beispiel-IDs. Ein Status beschreibt getrennt Implementation, Kontopolitik und
Dokumentationsprüfung. Fachtexte und erzeugte Suchdaten erhalten getrennte Felder.

### 4.2 Nicht alles kommt aus dem Elementkatalog

| Information | Maßgebliche Quelle | Darstellung und Prüfung |
| --- | --- | --- |
| Elementtypen und Eigenschaften | Gemeinsamer Katalog plus tatsächliche DTO-/Rendererverträge | Designer-Referenz und technische Handbuchtabellen aus gemeinsamer Grundlage |
| APIs und Body-/Antwortverträge | Controller, DTOs und daraus geprüfter OpenAPI-Stand | Kompakte Referenz; Handbuchbeispiele dagegen prüfen |
| Konto- und Formatentscheidungen | `PvadAccountLicensePolicy` und aktuelle Freigabe-/Capability-Prüfung | Erlaubt, gesperrt, unentschieden, zurückgestellt und nicht implementiert trennen |
| Rollen | Tatsächlich verwendete Permission-Definitionen und Routenschranken | Rolle erklärt Zugriff; sie überschreibt keine Kontopolitik |
| Native Lizenzlaufzeit und Verlängerung | Lizenzvertrag, Ausstellungs-/Verlängerungsdienste | Freie native Drei-Monats-Lizenz, null Kulanz, Online-Ausstellung/Offline-Prüfung getrennt |
| Bedienung und Speicherabläufe | Aktuelle Komponenten, Hooks, Store und API-Integration | Ausführliches Handbuch, kurze technische Zusammenfassung |
| Format-/Demoergebnis | Passender ausführbarer Prüflauf | Keine Konformitäts- oder Verlustfreiheitszusage allein aus einem Screenshot |
| Öffentliche URLs | Vorhandene Site-Link-Konfiguration plus stabile Themenzuordnung | Keine neu fest eingetragenen Produktionshosts oder lokalen Ports |

Geteilte technische Daten werden generiert oder importiert; ihre Bedeutung wird
nicht in beiden Frontends unabhängig per Hand nachgebaut. Erklärtexte dürfen je
Zielgruppe unterschiedlich sein. Ein technischer Fachwert darf dadurch nicht
zwei widersprüchliche Fassungen bekommen.

## 5. Migration, Direktlinks und Lokalisierung

1. Vor dem Verschieben alle Artikel, englischen Referenzziele, Elemente,
   Eigenschaftsziele, Suchtreffer und vorhandenen öffentlichen Hash-IDs inventarisieren.
2. Lange Anleitungen zunächst in die neue gemeinsame Quelle übernehmen, ohne die
   funktionierende Designeransicht zu entfernen. Herkunft und Sprachabdeckung sichern.
3. Handbuchinhalte, Beispiele und vorhandene Such-/Linkwege fertigstellen und prüfen;
   eine neue Sprachwahloberfläche gehört zur separaten Designphase.
4. Erst danach die Designeransicht auf technische Blöcke umstellen. Alle alten
   `/docs#...`-Ziele behalten ein sinnvolles technisches Ziel oder eine sichtbare
   Weiterleitung mit Kontext; keine Weiterleitungsschleife und kein stummer Inhaltsverlust.
5. Frühere Guide-Ziele können eine technische Kurzseite mit Link zur ausführlichen
   Anleitung öffnen. Element-/Eigenschaftsziele bleiben direkt technisch adressierbar.
6. Handbuch-Links verwenden die konfigurierte Dokumentationsbasis, Themen-ID und
   Sprache. Rücklinks in den Designer hängen vom vorhandenen Ziel ab, nicht von
   ungeprüften Dateipfaden. Das Handbuch bleibt ohne Designer-Anmeldung lesbar.
7. Bei nicht erreichbarer Handbuchseite bleibt die technische Designerreferenz nutzbar;
   der Wechsel bleibt eine bewusste Linkaktion. Externe Links gelten nicht als Offline-Kopie.
8. Die derzeit englische öffentliche Oberfläche braucht die Darstellung der bereits
   vorhandenen de/en/fr/es/it/ar-Inhalte einschließlich RTL. Fehlende Übersetzungen
   erscheinen als ausdrücklich englischer Fallback; keine falsche Fertigmeldung.
9. Technische Kennungen und Codes bleiben sprachstabil; C# wird in RTL isoliert.
   Screenshots dürfen eine andere Sprache zeigen, wenn das ausdrücklich bezeichnet wird.

Die bisherigen 55 technischen Referenzziele und 16 Artikel sind der Ausgangsbestand,
kein dauerhaft hart codiertes Limit für neue Handbuchthemen.

## 6. Beispiele und Demos

Jedes vollständige Handbuchbeispiel hat eine stabile ID, den benötigten Kontokontext,
Rollen-/Produktvoraussetzungen, synthetische Eingaben, Schritte, erwartete Merkmale,
einen passenden Prüfweg und seinen tatsächlichen Prüfstatus.

| Beispiel | Ziel | Sinnvolle Nachweise |
| --- | --- | --- |
| Erstes Angebot/PDF | Vollständiger einfacher Einstieg | Gültiger Export, tatsächliche PDF-Bytes, kein unbeabsichtigtes Überschreiben |
| Verschachtelte Gruppen und Hilfslinien | Präzises Layout | Bestehende Gruppierung, Undo/Redo, gespeicherte Guides; keine behaupteten Elementcontainer |
| Datengebundene mehrsprachige Rechnung | Binding und Fehlerdiagnostik | Vollständige Eingabe, Sprach-/Datenbefunde, geprüftes Rendering |
| Code in Designer übernehmen | Vier Entwürfe und bewusste Ersetzung | Vergleich, Abbrechen, Revisionenkonflikt, Quellerhalt und geprüftes Ergebnis |
| Import/Export und native Projekte | Unterschied zwischen Quelle, Projekt und Ausgabe | Geeignete Dateien, Diagnosen, PVADP/PVADS-Trennung und tatsächliches Kontoergebnis |
| Migration | Anbieter-/Fähigkeitsgrenzen | Freigabevoraussetzung, aktueller Anbieter, Quelle und Ergebnis mit Diagnosen |
| PDF Trust und E-Rechnung | Grenzen fachlicher Prüfungen | Vorprüfung/Verifikation getrennt; externe oder manuelle Nachweise kenntlich machen |

Demos verwenden nach Möglichkeit die vorhandene Demo-Anwendung oder eine explizite
Aktion im Designer. Öffnen allein startet keine Mutation, Codeausführung,
Lizenzausstellung oder kostenpflichtige externe Verarbeitung. Vollständige
abspielbare Demos und statische Erklärbeispiele werden erkennbar unterschieden.
Im öffentlichen Browser liegen keine privaten Signierschlüssel, Benutzerzugänge
oder nutzbaren vertraulichen Lizenzartefakte. Lokale Prüfungen bleiben mit
synthetischen Schlüsseln möglich; Produktionsbereitstellung bleibt zurückgestellt.

## 7. Dauerhaftes Aufgabenregister

Der Registerentwurf soll Arbeit nachvollziehbar machen, ohne Prozentzahlen aus
bloßen Checkboxen als Produktqualität auszugeben.

### 7.1 Vorgesehene Felder

- Thema/Aufgaben-ID, betroffene Oberfläche(n), Locale und verantwortlicher Bereich.
- Konkreter Befund mit Priorität und fachlicher Quelle; gewünschter Zielzustand.
- Erkannter Änderungskontext: Merge-Base, geprüfte Revision und Digest relevanter
  Arbeitsdateien einschließlich uncommitteter Änderungen.
- Relevante Quellpfade beziehungsweise stabile Symbole, Quell-Fingerabdruck und
  betroffene Artikel-/Beispiel-/Link-IDs.
- Status, Abhängigkeiten und begründete Nichtbetroffenheit einer Oberfläche.
- Prüfungen getrennt nach Inhalt, Schema, Kompilierung, simuliertem Ablauf,
  echter Integration, visueller Prüfung und externer/manueller Prüfung.
- Pro Nachweis: Befehl, Ergebnis/Exitstatus, Zeit, Umgebung, Quelle-Digest und
  Artefaktbezug; bei Bedarf Artefakt-Checksumme und Kurzbefund.
- Bekannte Grenzen; bewusste Ausnahme mit Begründung und Rückkehrbedingung.

Beispielhafte Statusfolge:

```text
open → in-progress → review-required → verified
          └──────────────→ blocked
open / review-required → deferred (mit Grund und Rückkehrbedingung)
```

`verified` gilt ausschließlich für die benannte Fassung und den angegebenen
Prüfumfang. Eine neue relevante Quelländerung setzt den Reviewbedarf erneut.
Ein geänderter Pfad allein beweist noch keine fachliche Auswirkung: technische
Metadaten ermöglichen präzise Zuordnung, Grenzfälle verlangen begründete Einordnung.
Ein neuer Commit oder ein neuer Testlauf macht ältere Befunde nicht automatisch fertig.

Artefakte dürfen lokal liegen; das versionierte Register muss trotzdem die
wesentlichen Nachweise behalten. Ein nicht erreichbares Artefakt ist als solches
zu kennzeichnen. Ein simulierter HTTP-Erfolg ist kein echter Backend-Rendernachweis.
Eine bestandene Kompilierung ist kein Ende-zu-Ende-Erfolg und ein übersprungener
Test kein bestandener Test. Wiederholte echte Blockaden erhalten einen sichtbaren
Blockiergrund statt einer endlosen Wiederholungsschleife.

## 8. Skill zur Dokumentationspflege

### 8.1 Name, Ort und Auslöser

Implementierter Name: `pvad-documentation-maintainer`.
Projektort: `.agents/skills/pvad-documentation-maintainer/`.
Siehe [Pflegewerkzeuge](Documentation-Maintenance-Tooling.md).
Die Auswahl richtet sich nach der tatsächlichen Dokumentationsaufgabe und einer
konkreten Auswirkung von Produktänderungen; sie soll nicht jede Textdatei bearbeiten.
Normale automatische Skill-Auswahl bleibt erlaubt. Dauerhaftes Hintergrundmonitoring
entsteht erst durch CI beziehungsweise separat eingerichtete Automation.

Die Skill unterstützt beispielsweise:

- „Prüfe, welche Dokumentation von diesen Änderungen betroffen ist.“
- „Aktualisiere technische Referenz und Handbuch für die neue Eigenschaft.“
- „Verfolge die offenen Dokumentationsaufgaben und zeige ihren Nachweisstand.“
- „Prüfe die Dokumentation vor diesem PR gegen develop.“

### 8.2 Betriebsarten und Grenzen

| Modus | Aufgabe | Änderungen |
| --- | --- | --- |
| `audit` | Produktdiff und bestehende Inhalte abgleichen, Befunde und fehlende Zuordnung melden | Lesen; keine Produkttexte oder Registereinträge still ändern |
| `update` | Beauftragte Inhalte, Zuordnung und Aufgabenstatus nachführen | Autorisierte lokale Änderungen, mit passenden Prüfungen |
| `check` | Deterministische Prüfungen auf dem vorliegenden Stand ausführen | Keine Quelländerungen; Berichte/temporäre Testartefakte wie angefordert |
| `report` | Offene Aufgaben, letzte geprüfte Fassung, Blockaden und Nachweise zusammenfassen | Lesen; kein Statuswechsel allein durch Berichterstellung |

„Review“ ist Befundarbeit; „Aktualisieren“ erlaubt Umsetzung im benannten Scope.
Der bestehende Auftrag entscheidet über Commit/Push/PR, nicht die Skill.
Die Skill löst weder Kommunikation noch Veröffentlichung noch neue Produktionstests
mit fremden Daten aus. Bereits vorhandene Autorisierung wird nicht erneut abgefragt.

### 8.3 Implementierter Aufbau

```text
pvad-documentation-maintainer/
  SKILL.md
  agents/openai.yaml
  references/content-routing.md
  references/verification-and-tracking.md
```

Der Einstieg enthält nur Ziel, Moduswahl, maßgebliche Quellen, benötigte Prüfschritte
und echte Grenzen. Detaillierte Inhaltszuordnung und Registerschema bleiben in
verlinkten Quellen statt mehrfach kopierter Listen. Prüfprogramme liegen möglichst
in `tools/documentation/`, damit CI und Skill dieselbe Logik verwenden. Keine
unnötigen Skill-Assets oder Beispieldateien ohne konkreten Nutzen.

Historischer Frontmatter-Entwurf; die aktuelle Fassung steht in der implementierten Skill:

```yaml
name: pvad-documentation-maintainer
description: >-
  Prüft und aktualisiert die technische Designer-Referenz und das öffentliche
  PVADE-Handbuch anhand relevanter Produktänderungen und verfolgt Aufgaben und
  Prüfnachweise. Für konkrete Dokumentationspflege und PR-Dokumentationsreviews.
```

### 8.4 Fachlicher Arbeitsablauf der Skill

1. Auftrag und Modus erfassen, aktuelle Dateien und lokale Regeln lesen.
2. Bei Änderungsbezug den vom Auftrag vorgegebenen Vergleich verwenden;
   sonst Merge-Base zum aktuellen Zielbranch bestimmen. Committete Branchänderungen,
   gestagte/ungestagte Änderungen und relevante untracked Dateien berücksichtigen.
   Umbenennungen/Löschungen ebenso erfassen; keine sensiblen Verzeichnisse pauschal indexieren.
3. Betroffene technische Quellen auf Themen, beide Oberflächen, Sprachen und
   Beispiele abbilden. Neue, unzugeordnete Funktionsflächen als offene Arbeit melden.
4. Im Auditmodus Befunde liefern. Im Updatemodus gemeinsame Daten und getrennte
   Erklär-/Referenzblöcke ändern; notwendige gemeinsame Migrationen in einem
   konsistenten Arbeitsstand vorbereiten. Bestehende korrekte Inhalte erhalten.
5. Passende Prüftiefe wählen und echte Resultate erfassen. Native/Server-/externe
   Voraussetzungen nicht durch Attrappen verschleiern. Offline-Signaturprüfung
   ist kein Nachweis einer Cloud-Integration oder eines offlinefähigen Web-Designers.
6. Nur den tatsächlich erfüllten Aufgabenanteil schließen; bei Quelländerung oder
   Konflikt betroffene Nachweise als veraltet markieren. Keine Fertigmeldung bei
   unvollständiger Übersetzung, ungültigem Beispiel oder unerfülltem Linkziel.
7. Releasefragment mit der vorhandenen `pvad-release-author`-Skill abstimmen,
   ohne VERSION selbständig zu erhöhen oder reale Releases vorzubereiten.
8. Ergebnis mit getrennten Befunden, Änderungen, Prüfungen und offenen Punkten
   berichten. Bei externen Blockaden unabhängige lokale Arbeit fortsetzen und
   betroffene Nachweise offen lassen; keine wiederholten identischen Versuche ohne
   neue Grundlage.

### 8.5 Verhaltenstests vor Einführung

| Realistische Änderung/Anfrage | Erwartetes Ergebnis |
| --- | --- |
| Neuer Elementparameter mit Default | Referenz, gemeinsame Metadaten, technische Beispiele und betroffene Erklärung identifizieren; keine erfundene Rendererunterstützung |
| Nur Workflow verändert, DTO gleich | Handbuch ändern; Designer nur bei verändertem technischen Einstieg oder Link |
| API-Body oder Route geändert | Referenz und vollständige Beispiele abgleichen; alte Links/Kompatibilität prüfen |
| Kontorecht unentschieden oder HTML/XML noch nicht implementiert | Offen/nicht verfügbar erhalten, keine Freigabe aus Rollen oder Wunschtext ableiten |
| XLS-Entscheidung zurückgestellt | Rückstellung erhalten; vorhandenen Backendpfad nicht als Produktfreigabe verkaufen |
| Nur Audit beauftragt | Befunde liefern, keine Inhalte/Status still korrigieren |
| Diagramm-/CSS-Korrektur ohne fachlichen Effekt | Verhältnismäßig prüfen, keine neue Fachkapitelpflicht erfinden |
| Nur arabischer Text geändert | RTL/Techniknamen und Abdeckung prüfen; keine behauptete professionelle Übersetzungsfreigabe |
| Alter Nachweis und neuer uncommitteter Produktstand | Betroffenen Nachweis als veraltet behandeln, nicht weiter grün berichten |
| Backend oder Produktionsschlüssel fehlen | Lokale Prüfungen fortsetzen; echte Integration offen lassen, keine neue Cloudentscheidung erzwingen |
| Operator-Anleitung oder vertrauliche Datei im Diff | Zuständigkeit melden; keinen Inhalt in öffentliche Assets übernehmen |
| Nutzer möchte Status | Fertige, offene und zurückgestellte Arbeit mit Nachweisen statt unbelegter Prozentzahl zeigen |

Skill-Syntaxvalidierung allein genügt nicht. Die Einführung benötigt beobachtbare
Verhaltenstests mit passenden temporären Fixtures; es werden keine echten externen
Aktionen dafür ausgeführt. Eine unabhängige Evaluation ist optional, wenn für diesen
konkreten Test autorisiert und verfügbar; Delegation ist keine Voraussetzung.

## 9. Gemeinsame Prüfprogramme und CI

Seit Schritt 7 implementierte Befehle:

```text
node tools/documentation/pvad-docs.mjs audit --base <ref>
node tools/documentation/pvad-docs.mjs check
node tools/documentation/pvad-docs.mjs report
```

Sie sollen dieselbe Zuordnung und dieselben Quellen verwenden wie die Skill.
`check` verändert keine Quellen; generierte Daten werden nur durch eine ausdrücklich
gewählte Generierung aktualisiert. Tests können wie bisher isolierte Artefakte erzeugen.

Prüfbereiche:

- Schema, eindeutige Themen-/Beispiel-IDs, Quellen-/Zielzuordnung und vorhandene Dateien.
- Referenzwerte gegen DTOs/Katalog/Policy; veraltete generierte Suche und Snapshots.
- Tiefe Links, Umbenennungen, alte Designer-Hashes und öffentliche Navigation.
- Sprachvollständigkeit, erkennbare Fallbacks, RTL und technische Namensdarstellung.
- JSON-/C#-Beispiele, Anfrageformate und passende Ergebnismerkmale.
- Öffentliche Assetliste gegen geschützte Inhalte und vertrauliche Artefakte.
- Register-/Nachweisstand bezogen auf tatsächlich geänderte Produktquellen.

Ein aktueller Widerspruch bei Rechten/Verträgen, kaputtes verpflichtendes Ziel,
fehlerhaft veröffentlichtes Beispiel oder unzugeordnete relevante Quelländerung
führt zu einem sichtbaren Fehlerstatus. Eine nicht betroffene Oberfläche benötigt
eine überprüfbare Begründung, keine Platzhalteränderung. Bei manuell zu prüfenden
Fachfragen ist ein sichtbarer Reviewbedarf der richtige Zustand.

CI führt auf PRs Prüfungen aus, schreibt aber keine Quellen, stellt keine Lizenzen
aus, postet keine Kommentare und veröffentlicht nichts allein wegen der Skill.
Automatische PR-Kommentare oder Zeitpläne wären ein eigener späterer Auftrag.
Bestehende CI-Sicherheitsgrenzen und die öffentlichen Website-Vertragstests bleiben
wirksam. Alte Text-Snapshottests werden auf fachliche Ergebnisse umgestellt, nicht
pauschal gelöscht, um eine neue Ansicht grün zu bekommen.

## 10. Acht Umsetzungsschritte ohne Designänderungen

| Schritt | Arbeitspaket und konkrete Ergebnisse | Abschlusskriterium | Status |
| --- | --- | --- | --- |
| 1 | Inhalte beider Dokumentationen, Sprachen, Beispiele und bestehende Ziele vollständig erfassen | Belegtes Inventar mit vorläufiger Behandlung und offenen Punkten | abgeschlossen; siehe Inventar |
| 2 | Verbindliche Zuordnung: technische Designer-Referenz oder ausführliches Handbuch, je Abschnitt und Beispiel | Beide Ziele und mögliche Doppelpflege sind geklärt; keine ungeprüften endgültigen URLs | abgeschlossen; siehe Inhaltszuordnung |
| 3 | Gemeinsame Inhaltsquellen, Themenidentitäten und Aufgabenverfolgung vorbereiten; Pilot ohne Designumbau | Referenz, Erklärung, Quellen und Nachweise sind sauber getrennt | abgeschlossen; siehe gemeinsame Grundlage |
| 4 | Ausführliche Anleitungen ins Handbuch übertragen, vorhandene Übersetzungen erhalten | Inhalte sind über bestehende Wege erreichbar und keine Sprachfassung geht verloren | abgeschlossen; siehe Handbuchübertragung |
| 5 | Designer-Inhalte technisch kürzen und mit ausführlichen Anleitungen verknüpfen | Technische Beispiele und bisherige Direktziele funktionieren; bestehendes Design bleibt erhalten | abgeschlossen; siehe Designer-Referenz |
| 6 | Beispiele und Demos inhaltlich ergänzen und passend prüfen | Ausschnitt, vollständiges Beispiel und echte Demo sind getrennt; Voraussetzungen und Ergebnisse sind belegt | abgeschlossen mit dokumentierten Nachweisgrenzen |
| 7 | Pflege-Skill, gemeinsame Prüfungen und passende CI-Kontrolle implementieren | Audit/Update/Check/Report sowie dauerhaftes Aufgabenregister arbeiten wie spezifiziert | abgeschlossen; entfernten CI-Lauf erst nach späterem Push prüfen |
| 8 | Beide Dokumentationen auf Inhalte, Links, Sprachen und Beispiele abschließend prüfen | Abnahmekriterien im lokalen Scope erfüllt, fünf weitergehende Fachaufgaben offen und dokumentiert | abgeschlossen; siehe Gesamtabnahme |

Schritt 1 ist in [Documentation-Inventory.md](Documentation-Inventory.md) und
[documentation-inventory/current.json](documentation-inventory/current.json)
nachgewiesen. Die verbindliche Zuordnung von Schritt 2 steht in
[Documentation-Content-Allocation.md](Documentation-Content-Allocation.md). Vorhandene Fachinhalte werden erhalten und abgeglichen; neue
Frontend-, Demo- oder Designplattformen sind keine Voraussetzung dieser Reihenfolge.
Die Skill folgt dem Inhalts-/Prüfpilot und wird nicht schon durch diesen Plan aktiviert.

## 11. Technische Abnahmekriterien

- [x] Alle bisherigen Inhalte haben ein Ziel oder einen ausdrücklich begründeten Status.
- [x] Designer enthält die kompakte technische Referenz; Handbuch enthält ausführliche Erklärungen.
- [x] Gemeinsame Fachwerte werden nicht unabhängig auf zwei Oberflächen gepflegt.
- [x] Bestehende technische Direktlinks und Rück-/Weiterwege sind sinnvoll und geprüft.
- [x] Sechs bestehende Sprachfassungen sind erhalten; öffentliche Fallbacks werden kenntlich gemacht.
- [x] Beispiele sind nach Fragment, vollständigem Beispiel und ausführbarer Demo unterschieden.
- [x] Konto-/Rollen-/Implementationszustände sowie freie native Lizenz und Web-Zugriff bleiben getrennt.
- [x] Skill ist implementiert, validiert und anhand realistischer Aufgaben geprüft.
- [x] Aufgabenregister trennt offen, erledigt, zurückgestellt und veraltete Nachweise.
- [x] CI kontrolliert Änderungen ohne unerlaubte Schreib-, Kommunikations- oder Veröffentlichungsaktionen.
- [x] Frontend-/Website-Tests, Typprüfung, Builds, passende Beispiele und Browserfälle bestehen.
- [x] Releasefragment entspricht tatsächlichem Umfang; keine globale Freigabe aus reinen Mocks abgeleitet.

Die Haken gelten für die lokale Inhalts- und Pflegeumsetzung mit den
[Abnahmegrenzen und fünf offenen Fachaufgaben](Documentation-Final-Acceptance.md).
Sie sind keine pauschale Renderer-, Übersetzungs-, Produktions- oder Konformitätsfreigabe.

Vorhandene Prüfungen bleiben der Ausgangspunkt:

```bash
npm --prefix pvad-designer test -- --runInBand
npm --prefix pvad-designer run type-check
npm --prefix pvad-designer run build
npm --prefix websites/PVAD.Documentation test
npm --prefix websites/PVAD.Documentation run build
(cd pvad-designer && npx playwright test --config playwright.docs-workspace.config.ts)
node --test tools/documentation/designer-api-examples.test.mjs
node tools/documentation/verify-designer-csharp.mjs
node tools/documentation/build-designer-search.mjs --check
```

Neue Prüfwege und Demo-Kommandos werden erst mit ihrer Implementierung konkret
registriert. Mock-, Kompilier-, echte Integrations- und visuelle Ergebnisse bleiben
getrennt; ein grüner Website-Build beweist keine fachliche Konformität.

## 12. Bewusst offener Folgeumfang

- Vollständige Schemaabdeckung von layerTree/sharedLayerTree/guides und der
  widersprüchliche Code-Workspace-Hinweis in der externen Projektformat-Anleitung
  werden beim Themeninventar als eigene Aufgaben aufgenommen. Öffentliche Handbuchtexte
  dürfen diese bekannten Abweichungen nicht als erledigt darstellen.
- Elementcontainer mit automatischem Elternwechsel auf der Zeichenfläche bleiben
  eine vorgemerkte Produktidee; dokumentiert werden vorhandene verschachtelte Gruppen.
- XLS bleibt zurückgestellt; private unentschiedene Rechte bleiben unentschieden.
- Cloud-Anbieter, Produktionsschlüssel und produktive Ausstellungsautomatik bleiben
  zurückgestellt. Sie blockieren keine unabhängige lokale Inhalts-/Skillarbeit.
- Bereits korrekte öffentliche Fachinhalte werden nicht pauschal durch kürzere
  Designertexte ersetzt. Echte neue Demos werden nach belegbarem Nutzen priorisiert.

## 13. Ergebnis dieses Planungsauftrags

Erstellt: dieser Plan mit Inhaltszuordnung, acht Arbeitspaketen, Skill-Spezifikation,
Register-/Prüfkonzept und Abnahmekriterien. Die bestehende Redesign-Checkliste erhält
einen Verweis auf die neue Entscheidung. Das interne Releasefragment verwendet
Impact `none`; Produktversion und öffentliche Releasehistorie bleiben unverändert.
Die neue Skill, Registerdateien, neue Befehle und die Umstellung beider Oberflächen
sind ausdrücklich noch nicht implementiert. Keine bestehenden Produkttexte oder
Demos wurden dafür verschoben, kein Commit/Push/PR ausgeführt.


## 14. Abschluss von Schritt 1 am 2026-12-05

Die Bestandsaufnahme ist erstellt. Sie erfasst 16 Designer-Artikel in sechs
Sprachen, 38 Elementtypen, technische Ziele/Beispiele und die öffentlichen
Inhaltsgruppen einschließlich 117 eindeutiger IDs, 22 Code-Playgrounds und sechs
Demo-Verweisen. 171 Quelldateien haben nachvollziehbare Fingerabdrücke. Ausführliche
Zahlen, vorläufige Behandlung und offene Aufgaben stehen im Inventarbericht.

Die Erfassung verwendet lokale statische React-/HTML-Ausgabe. Sie startet keine
Demos, keine Website- oder Backendserver, keine Netzwerkabfragen und keine
Produktverarbeitung. Der aktuelle Code-Playground aktualisiert eine Browser-
Parser-Vorschau; Java/Python dort sind Platzhalter. Diese Unterschiede bleiben
für die spätere Beispielprüfung sichtbar.

Sechs Inventartests, reproduzierbarer Snapshot-Abgleich, 29 Versions-/Release-
prüfungen sowie Fragment-/Versions- und Whitespaceprüfung haben bestanden.
Damit sind die Abschlusschecks dieses reinen Inventarschritts erfüllt. Die Produktoberflächen werden
hierfür nicht erneut gebaut; ihre Dateien wurden in diesem Schritt nicht geändert.
Zum Abschluss von Schritt 1 war Schritt 2 als Nächstes offen. Kein Commit, Push, PR oder Publish.

## 15. Abschluss von Schritt 2 am 2026-12-05

Die [verbindliche Inhaltszuordnung](Documentation-Content-Allocation.md) und
[maschinenlesbare Zuordnung](documentation-inventory/allocation.json) erfassen
alle 16 Artikel mit 48 Abschnitten, sämtliche öffentlichen Inhaltssammlungen,
Beispiele, Demos, Sprachquellen und bisherigen Ziele. 19 Abschnitte bleiben
primär technische Referenz, 29 werden ausführliche Handbuchinhalte. Alle 58
Anleitungsschritte je Sprache sind zugeordnet. Dies ist eine redaktionelle
Festlegung; Produkttexte wurden noch nicht übertragen.

Inventar- und Zuordnungsprüfung bestehen. Gemeinsam mit den Versions- und
Release-Prüfungen bestehen 41 Tests ohne Fehler oder übersprungene Tests.
Versionssynchronisierung, Fragmentprüfung und `git diff --check` bestehen.
Frontend-Build und Browserprüfungen wurden nicht erneut ausgeführt, weil dieser
Schritt ausschließlich interne Zuordnungen und Prüfwerkzeuge ergänzt.
Release-Auswirkung: `none`; VERSION bleibt 1.1.0. Company-Seiten, Gestaltung
und Navigation wurden nicht verändert. Schritt 3 ist als Nächstes offen.
Kein Commit, Push, PR oder Publish.

## 16. Abschluss von Schritt 3 am 2026-12-05

Die [gemeinsame Grundlage](Documentation-Shared-Foundation.md) ist angelegt:
Themenregister für alle 16 Artikel, separate Zustandsfelder und validierte
Zuordnung zu bestehenden Zielen. Der Schnellstart liegt als unveränderter,
noch nicht veröffentlichter Pilot in allen sechs Sprachen unter
`docs/content/topics/first-pdf/` vor. Das interne Aufgabenregister enthält
16 Migrationsaufgaben und neun Folgeaufgaben aus der Bestandsaufnahme.
Keine Aufgabe wird durch diese Vorbereitung als fachlich fertig ausgegeben.

Der lesende Prüfer validiert die Modelle, vollständige Pilottexte und Sprachen,
Quellfrische, Nachweisscope, begründete Zurückstellungen und Abhängigkeiten.
Quelländerungen erzeugen Reviewbedarf; Register und Fingerabdrücke werden nicht
automatisch aktualisiert. Der initiale Pilot bereitet die Inhaltsnutzung vor;
eine gemeinsame Frontend-Runtime ist ausdrücklich noch nicht angeschlossen.

Nachweise auf dem aktuellen Arbeitsstand:

- `node tools/documentation/inventory-current.mjs --check`: bestanden.
- `node tools/documentation/allocate-content.mjs --check`: bestanden.
- `node tools/documentation/check-foundation.mjs`: 16 Themen, sechs Pilotsprachen,
  25 offene Aufgaben, keine veralteten erfassten Quellen; Exitstatus 0.
- `node --test tools/documentation/*.test.mjs tools/versioning/pvad-version.test.mjs tools/versioning/pvad-release-author.test.mjs`:
  58 Tests bestanden, keine Fehler oder übersprungenen Tests. Darunter sind
  negative Fälle für Inhalts-/Sprachverlust, veraltete Quellen, fehlende oder
  fehlgeschlagene Nachweise und ungültige Abhängigkeiten.
- Versionssynchronisierung, Fragmentprüfung und `git diff --check`: bestanden.

Kein Frontend-Build, Browser- oder SDK-Ausführungslauf: Produktquellen und
öffentliche Inhaltsausgabe wurden in diesem Schritt nicht geändert.
Release-Auswirkung `none`; VERSION bleibt 1.1.0. Company-Seiten, Gestaltung
und Navigation bleiben unverändert. Kein Commit, Push, PR oder Publish.
Schritt 4 ist als Nächstes offen; Pflege-Skill und CI bleiben Schritt 7.

## 17. Abschluss von Schritt 4 am 2026-12-05

Die [Handbuchübertragung](Documentation-Handbook-Transfer.md) verbindet alle
29 zugeordneten Anleitungsabschnitte aus 13 Artikeln mit den vorhandenen
Handbuchkapiteln. 78 gemeinsame Inhaltsdateien erhalten alle sechs Sprachfassungen
und 58 Schritte pro Sprache. Explizite Inhaltsimporte verhindern die unbeabsichtigte
Veröffentlichung anderer Entwürfe oder interner Register. Alle bisherigen
öffentlichen und Designer-Ziele bleiben berücksichtigt.

138 Tests, Produktionsbuild mit Configloader Runner, sechs Chromium-Sprachrouten,
Inventar-, Zuordnungs-, Import-, Grundlagen-, Versions- und Fragmentprüfung bestehen.
`git diff --check` besteht. Der Browserlauf prüft auch alte öffentliche Ziele und
den Sprung zu einer neuen Anleitung. Es wurde keine SDK-Demo ausgeführt und keine
semantische Übersetzungsfreigabe behauptet.

Company-Seiten, Gestaltung und Navigation sind unverändert. Designertexte wurden
noch nicht gekürzt. Release-Auswirkung `patch`; VERSION bleibt 1.1.0.
Schritt 5 ist als Nächstes offen. Kein Commit, Push, PR oder Publish.

## 18. Abschluss von Schritt 5 am 2026-12-05

Die [Designer-Referenz](Documentation-Designer-Reference.md) zeigt für 29
Anleitungsabschnitte kurze technische Hinweise und sprachgerechte Links zu den
bereits veröffentlichten Handbuchabschnitten. Die 19 technischen Abschnitte,
bestehende Direktziele und alle 32 technischen Codesnippets bleiben erhalten.
Die Suche verwendet die sichtbaren Kurztexte statt ausgeblendeter Anleitungsschritte.
Die vollständigen Texte und Schritte bleiben in sechs Sprachen erhalten.

169 Designer-Tests und 139 Dokumentations-/Website-/Versions-/Release-Tests
bestehen. 18 Browserfälle prüfen sechs Sprachen und drei Bildschirmgrößen mit
synthetischer Anmeldung. Typprüfung, beide Produktionsbuilds und alle
Inhalts-/Versionsprüfungen bestehen; `git diff --check` ist sauber.
Kein echter Backend-Renderlauf und keine SDK-Demo wurden ausgeführt.

Design und Company-Seiten bleiben unverändert. Das Register hält den offenen
Reviewbedarf und die begrenzten Nachweise fest. Release-Auswirkung `patch` für
Designer und Dokumentation; VERSION bleibt 1.1.0. Schritt 6 ist als Nächstes offen.
Kein Commit, Push, PR oder Publish.

## 19. Abschluss von Schritt 6 am 2026-12-05

[Beispiele und Demos](Documentation-Examples-and-Demos.md) trennt Ausschnitte,
Parser-Vorschauen, JavaScript-Datenabbildungen und ein vollständiges natives
PDF-Beispiel. 141 eindeutige Beispiele besitzen Voraussetzungen, Prüfweg und
Nachweisgrenzen. Sechs Demo-Quellen reproduzieren ihre echten JSON-Ergebnisse;
die bisherigen illustrativen Ausgaben bleiben getrennt erhalten. Alle 22
Playgrounds sind ausdrücklich Parser-Vorschauen; Java/Python bleiben geplant.

151 Node-Tests, 60 Designer-Szenariotests, C#-Kompilierung/DTO-Roundtrip und
22 native PDF-Zulassungskontrollen bestehen. Das neue vollständige PDF-Beispiel
besteht den gezielten Test seiner veröffentlichten Implementierung: echte
PDF-Bytes, eine Seite, Überschreibschutz; 1 erfolgreich, 0 übersprungen.
Handbuch- und Demo-Builds sowie der Chromium-Lauf für sechs Sprachen und alle
22 Parser-Vorschauen bestehen. Die abgebrochenen .NET-Vorläufe und ihre Ursachen
stehen im Bericht; nur der abschließende erfolgreiche Lauf zählt als Nachweis.

Weitergehende Binding-/Migration-/Konformitätsnachweise bleiben als eigene
Aufgaben offen. Company-Seiten und Design sind unverändert. Release-Auswirkung
`patch`; VERSION bleibt 1.1.0. Schritt 7 ist als Nächstes offen.
Kein Commit, Push, PR oder Publish.

## 20. Abschluss von Schritt 7 am 2026-12-05

Der projektbezogene Skill und die [gemeinsamen Pflegewerkzeuge](Documentation-Maintenance-Tooling.md)
sind implementiert. `audit`, `check` und `report` arbeiten lesend; autorisierte
Aktualisierungen bleiben bewusste Änderungen des Bearbeiters. Das Audit behandelt
Branch-/Arbeitsdateien einschließlich Rename/Delete und markiert unbekannte
Produktbereiche. Der Bericht trennt aktuelle Quellen, historische Nachweise und
fehlende Artefakte. Erfolgreicher aktueller Beleg darf alte Fehler ablösen, ohne
deren Historie zu verfälschen; partielle Belege verifizieren keine ganze Aufgabe.

Die Frontend-CI verwendet dieselben Befehle und bewahrt Reviewberichte auch bei
Fehlern. Sie ändert keine Quellen und stellt keine Lizenzen aus. Ihr entfernter
Lauf ist erst nach einem späteren autorisierten Push überprüfbar.

134 Dokumentations-/Demo-/Tooling-Tests und 29 Versions-/Release-Tests bestehen,
keine sind übersprungen. Der offizielle Skill-Validator, Audit gegen `develop`,
lesender Aufgabenbericht, Versions-/Fragmentprüfung und `git diff --check` bestehen.
Die Verhaltenstests arbeiten mit temporären Git-Fixtures und synthetischen Belegen;
Produkt-Builds, Browser-/Native-/externe Prüfungen wurden hier nicht wiederholt.

Design und Company-Seiten bleiben unverändert. Release-Auswirkung `none`;
VERSION bleibt 1.1.0. Schritt 8 (Gesamtabnahme) ist als Nächstes offen.
Kein Projektcommit, Push, PR oder Publish.

## 21. Abschluss von Schritt 8 am 2026-12-05

Die [Gesamtabnahme](Documentation-Final-Acceptance.md) dokumentiert Kriterien,
Korrekturen und Nachweise. Dabei wurde die noch fehlende gemeinsame Quelle der
38 technischen Elementtabellen umgesetzt, die Ebenen-/Hilfslinien-Abdeckung des
veröffentlichten Schemas ergänzt und der veraltete Code-Workspace-Ausschluss in
der Projektformat-Anleitung korrigiert. Ausführliche Nutzungsnotizen und
bestehende Inhalte bleiben erhalten. Keine Runtime-/Backendmigration war nötig.

1434 Designer-Tests in 131 Suites, ein Snapshot, 136 Dokumentations-/Tooling-Tests,
29 Versions-/Release-Tests, Typprüfung und beide Produktionsbuilds bestehen.
18 Designer-Browserfälle sowie der Handbuch-Browserlauf mit sechs Sprachen,
38 gemeinsamen Tabellen, Beispielen, Downloads und bisherigen Zielen bestehen.
Der Skill-Validator, Audit, Quellen-/Assetprüfungen und `git diff --check` bestehen.
Native Nachweise aus Schritt 6 werden mit unveränderten Beispielquellen beibehalten,
nicht als neu ausgeführte Backend-/Konformitätsprüfung ausgegeben.

Das Register schließt 23 lokal erfüllte Aufgaben mit aktuellen Nachweisen.
INV-02 und INV-07 bleiben für weitergehenden Renderer-/Statusreview offen;
drei zusätzliche Integrations-/Konformitätsaufgaben bleiben ebenfalls offen.
Alle acht Umsetzungsschritte sind damit im dokumentierten lokalen Scope
abgeschlossen. Diese fünf Fachaufgaben und der spätere entfernte CI-Lauf bleiben
sichtbar; es wird keine globale Produktfreigabe daraus abgeleitet.

Release-Auswirkung der öffentlichen Korrekturen `patch`; VERSION bleibt 1.1.0.
Design und Company-Seiten bleiben unverändert. Kein Projektcommit, Push, PR oder Publish.
