# Gesamtabnahme der Dokumentation

Stand: 2026-12-05. Ergebnis: Die acht Schritte der lokalen Inhalts- und
Pflegeumsetzung sind abgeschlossen. Die Abnahme gilt für diese Umsetzung und
die unten benannten Prüfungen. Weitergehende Renderer-/Verfügbarkeits- und
Integrations-/Konformitätsbelege bleiben als fünf Aufgaben ausdrücklich offen.
Es ist keine globale Produkt-, Übersetzungs-, Release- oder Produktionsfreigabe.

## Ergebnis nach Abnahmekriterium

| Kriterium | Ergebnis und Nachweisgrenze |
| --- | --- |
| Vorhandene Inhalte haben ein Ziel | Alle 16 Artikel und 48 Abschnitte zugeordnet. 29 ausführliche Abschnitte werden im Handbuch gezeigt, 19 bleiben technische Referenz. Nutzungserklärungen und verschachtelte Werteformen bleiben erhalten. |
| Technische Referenz und Handbuch getrennt | Designer zeigt technische Kurztexte und explizite Handbuchlinks; keine automatische externe Weiterleitung. Die vollständigen Anleitungen sind im vorhandenen Handbuch erreichbar. |
| Gemeinsame technische Tabellen | Alle 38 Elementtypen und gemeinsame Eigenschaften/Styles stammen für beide Oberflächen aus dem Designer-Katalog. `element-facts.json` wird generiert und auf Drift geprüft. Ausführliche Nutzungsnotizen bleiben redaktioneller Handbuchinhalt. Das ersetzt keine vollständige Prüfung aller Rendererpfade. |
| Alte Ziele und Navigation erhalten | 1363 bisherige Designer-Ziele und 117 bisherige öffentliche IDs bleiben erfasst. 29 zusätzliche Handbuch-IDs ermöglichen direkte Anleitungslinks. Browserfälle prüfen Suche, Navigation, Rückwege und Recovery. |
| Sechs Sprachen erhalten | 78 Handbuchdateien erhalten alle bestehenden Anleitungstexte und 58 Schritte je Sprache. `lang`/`dir`, C#-Isolation und markierte englische Fallbacks sind geprüft. Die bestehende englische Website-Navigation wird damit nicht als vollständig übersetzt ausgegeben. |
| Beispielarten getrennt | 141 eindeutige Beispiele klassifiziert. 22 Parser-Vorschauen, sechs echte JavaScript-Quellergebnisse und ein vollständiges natives PDF-Beispiel sind klar unterschieden. Fragmente werden nicht pauschal als vollständige SDK-Programme ausgegeben. |
| Kontopolitik, Rollen und Implementation getrennt | Anleitungen unterscheiden Rechte, Rollen, tatsächliche Verfügbarkeit, Migration-Freigaben, native Drei-Monats-Lizenz ohne Kulanz und Web-Zugriff. HTML/XML erlaubt bedeutet nicht implementiert; XLS und offene Privatrechte bleiben unentschieden/zurückgestellt. |
| Skill verfügbar und geprüft | Projekt-Skill mit vier Modi, offizieller Syntaxprüfung und funktionalen Werkzeugtests. Keine unbeauftragten Schreib-, Commit-, Kommunikations- oder Veröffentlichungsaktionen. |
| Register und Belege nachvollziehbar | 23 Inhalts-/Pflegeaufgaben mit lokalen Nachweisen geschlossen. Zwei Fachreviews und drei Integrations-/Konformitätsbelege bleiben offen. Historische Nachweise werden nicht überschrieben; aktuelle Belege, fehlende Artefakte und veraltete Quellen bleiben getrennt. |
| CI kontrolliert lesend | Gemeinsamer Check, Impact-Audit und Statusberichte sind konfiguriert und lokal geprüft. Der tatsächliche entfernte CI-Lauf bleibt bis zu einem späteren autorisierten Push ungeprüft. |
| Lokale Tests und Builds | Siehe Prüfliste. Mock-/Parser-/Browser-/Native-Nachweise haben jeweils nur ihren benannten Umfang. |
| Passende Release-Einordnung | Die in dieser Abnahme korrigierten öffentlichen Inhalte und gemeinsamen Tabellen erhalten `patch`. Reines Pflege-Tooling bleibt `none`. VERSION bleibt 1.1.0; keine veröffentlichten Releasemanifeste geändert. |

## Bei der Abnahme korrigierte Befunde

1. Die technischen Handbuchtabellen waren weiterhin separat gepflegt. Sie beziehen
   Namen, Typen, Enumwerte und deklarierte Defaults nun aus
   `pvad-designer/src/docs/elementCatalog.ts`, derselben Quelle wie der Designer.
   Der Generator `tools/documentation/build-element-facts.mjs --check` ist im
   gemeinsamen Check enthalten. Der Browser vergleicht alle 38 Tabellen mit der
   Quelle. Ausführliche Erklärungen und zusätzliche verschachtelte Werteformen
   sind als Nutzungshinweise erhalten; sie werden nicht zu einer neuen Schemaquelle.
2. Das veröffentlichte Design-Schema beschrieb die vorhandenen Ebenen-/Hilfslinien-
   DTO-Felder nicht ausdrücklich. Es enthält nun `sharedLayerTree`, `layerTree`,
   `guides` sowie rekursive Strukturdefinitionen. Eigentümerschaft, Gruppenkonsistenz,
   Zyklen und eindeutige Guide-IDs bleiben zusätzliche Anwendungsprüfungen.
   Formen werden dadurch nicht zu Elterncontainern. Backend und Persistenz wurden
   nicht verändert und benötigen durch diese Dokumentationskorrektur keine Migration.
3. Die Projektformat-Anleitung schloss Code-Workspace-Komponenten im Abschnitt
   „Current boundaries“ irrtümlich aus. Sie beschreibt dort jetzt den bereits
   vorhandenen optionalen PVADP-Baustein; PVADS bleibt davon getrennt. Öffnen führt
   die enthaltenen Entwürfe nicht aus.

## Prüfungen am finalen lokalen Stand

- **Designer:** 131 Suites, 1434 Tests, ein Snapshot bestanden; keine Tests übersprungen.
- **Dokumentation/Demo/Pflegewerkzeuge:** gemeinsamer `pvad-docs.mjs check` mit
  136 Tests bestanden; Inventar, Zuordnung, Importlisten, Suchindex, gemeinsame
  Elementdaten, Register, veröffentlichte Assets und Demo-Quellergebnisse stimmen.
- **Version/Release:** 29 Tests, Synchronisierung und Fragmentprüfung bestanden.
- **Typprüfung und Builds:** Designer-Typprüfung und beide Produktionsbuilds
  bestanden. Website-Build verwendet wie zuvor `--configLoader runner`.
- **Designer-Browser:** 18 Fälle, sechs Sprachen bei 1440/1024/390 Pixeln bestanden.
  API und Anmeldung sind dabei synthetisch; dies ist kein echter Backendnachweis.
- **Handbuch-Browser:** sechs Sprachrouten mit 29 Abschnitten und 58 Schritten,
  bisherige Ziele, alle 38 gemeinsamen Tabellen einschließlich Typen/Defaults,
  22 Parser-Vorschauen, Java-Platzhalter und Beispiel-Download bestanden.
  Externe Requests wurden für diesen lokalen Lauf blockiert.
- **Skill/Audit:** offizieller Skill-Validator bestanden. Audit gegen `develop`
  meldet keine unzugeordnete Produktquelle. Der Statusbericht bleibt lesend.
- **Sauberkeit:** `git diff --check` bestanden; Company-Seiten, CSS und Navigation
  wurden in diesem Schritt nicht geändert. Bestehende fremde Änderungen bleiben erhalten.

Die echten nativen PDF-Nachweise aus Schritt 6 werden beibehalten, nicht als neue
Ausführung ausgegeben: ein gezielter Test der veröffentlichten Implementierung
mit echter einseitiger PDF-Datei und Überschreibschutz sowie 22 native
Zulassungskontrollen. Die drei Quelldateien des vollständigen Beispiels sind seit
dem erfolgreichen Lauf unverändert; dies wurde per SHA-256 abgeglichen. Der
C#-Kompilierungs-/DTO-Nachweis bleibt ebenfalls auf seinen ursprünglichen Umfang
beschränkt. Es wurde hier kein vollständiger Backend- oder externer Validatorlauf
neu ausgeführt.

## Weiterhin offene Arbeit

- **INV-02:** Die Tabellen-Doppelpflege ist behoben. Die weitergehende Prüfung
  deklarierter Element-/Formatangaben gegen sämtliche DTO-/Rendererpfade bleibt
  ein eigener Fachreview; die gemeinsame Quelle beweist keine vollständige Fidelity.
- **INV-07:** Öffentliche Ready/Preview/Beta-Einstufungen benötigen weiterhin
  eine vollständige Zuordnung zu tatsächlichen Implementierungs-/Ausführungsbelegen.
- **example-binding-integration:** vollständiger authentifizierter mehrsprachiger
  Rechnungs-Renderlauf mit Daten-/Fehlernachweisen.
- **example-migration-integration:** tatsächliche freigegebene Provider-Migration
  statt des JavaScript-Datenabbildungsbeispiels in der Galerie.
- **example-trust-conformance:** passende externe/manuelle PDF/A-, PDF/UA-,
  Signatur- oder E-Rechnungsbelege vor einer solchen fachlichen Zusage.

Cloudanbieter, Produktionsschlüssel und Produktivbereitstellung bleiben wie
vereinbart zurückgestellt. Externe Linkverfügbarkeit, professionelle Übersetzungs-
und Konformitätsfreigaben sind nicht aus diesen lokalen Checks ableitbar.

Kein Projektcommit, Push, PR oder Publish. Die Änderungen bleiben zur Review bereit.

## Nachtrag 2026-12-15 – Abgleich mit dem aktuellen Stand

Die Aussagen oben gelten für den Stand vom 2026-12-05 und bleiben unverändert. Seitdem gilt:

- Register (`pvad-docs report`): auf dem Feature-Branch 18 verified, 7 review-required, 3 open; im
  Integrationsentwurf auf `develop` 19 / 8 / 3. Mehrere früher geschlossene Aufgaben stehen wegen geänderter Quellen
  nach dem Zusammenführen wieder auf review-required; sie werden nur mit neuem fachlichem Review geschlossen.
- Handbuch: 60 Schritte je Sprache im Integrationsentwurf (Hinweise zur Bildanalyse und zum Verlassen mit
  ungespeicherten Änderungen kamen hinzu).
- VERSION ist auf `develop` 2.0.0; veröffentlichte Releasemanifeste wurden nicht geändert.
- Die fünf offenen Integrations-/Fachaufgaben oben sind weiterhin offen.

Details: `checklists/Create-PDF-Branch-Review-Fixes.md`.
