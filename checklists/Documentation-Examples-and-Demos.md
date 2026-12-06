# Beispiele und Demos: Ausführung und Nachweisgrenzen

Stand: 2026-12-05. Schritt 6 abgeschlossen; weitergehende Integrations-/Konformitätsbelege bleiben ausdrücklich offen.

## Ergänzungen

Ein vollständiges natives PDF-Beispiel liegt unter `docs/examples/first-pdf/`:
Projekt, CLI-Einstieg, Implementierung und englische Anleitung. Voraussetzungen
sind Repository, .NET 10 und eine native Lizenz für `pdf`. Ein Web-Konto ersetzt
diese Lizenz nicht. Das Beispiel erstellt synthetische Inhalte und verwendet
`CreateNew`, um vorhandene Dateien zu erhalten. Die Implementierung wird direkt
in den gezielten Generator-Test eingebunden; es gibt keine getrennte Testkopie.

Die Anleitung und genau drei überprüfte Quelldateien werden über explizite
Positivlisten veröffentlicht. Interne Register, Testlizenzen, Vertrauensanker,
Buildartefakte und private Schlüssel werden nicht veröffentlicht. Der Einstieg
ist im vorhandenen Quickstart-Kapitel verlinkt; kein neues Menü ist nötig.

Die sechs verlinkten Demo-Quellfunktionen werden mit ihren veröffentlichten Eingaben
in Node ausgeführt. Neue `source-result.json`-Dateien enthalten ihre tatsächlichen
Ergebnisse. Die vorhandenen `output.json` bleiben als illustrative Ausgaben
gekennzeichnet und erhalten; beide Dateien werden im Handbuch unterscheidbar
verlinkt. Die Demo-Beschreibungen benennen HTML-Vorschau, Viewer-Platzhalter
und fehlendes Workbook-Datei-IO ebenfalls ausdrücklich. Der lesende
Reproduktionslauf lautet:

```sh
node tools/documentation/run-demo-examples.mjs
```

Dieser Lauf vergleicht alle Ergebnisse und prüft unveränderte Eingaben. Nur ein
bewusstes `--write` aktualisiert die Ergebnisdateien nach einer Quelländerung.
Die Funktionen bilden Daten ab: Sie erzeugen keine PDFs, lesen keine echten
Workbooks ein, migrieren keine Provider-APIs und öffnen keinen PDF-Viewer.

Alle 22 C#-Playgrounds heißen nun ausdrücklich Parser-Vorschau. Der bestehende
Button heißt „Update preview“; er kompiliert oder startet kein SDK. Java und
Python bleiben geplant. Bei einer deaktivierten Sprachvariante ändert der
Vorschaubutton das Ergebnis nicht. Gestaltung, Klassen und Anordnung bleiben gleich.

`product-metadata/documentation-examples.json` klassifiziert alle 141 eindeutigen
Beispiele: 32 Referenz-Snippets, 38 Elementfamilien, 64 öffentliche Beispiele,
sechs Demo-Funktionen und das neue vollständige PDF-Beispiel. Voraussetzungen,
passender Prüfweg und nicht belegte Aussagen werden pro Eintrag getrennt erfasst.
Diese Zuordnung ersetzt keine SDK-Konformitätsfreigabe.

## Geprüfte Szenarien und Grenzen

| Szenario | Nachweis in diesem Schritt | Grenzen |
| --- | --- | --- |
| Erstes PDF | Echtes PDF-Beispiel mit Header, Endmarker, einer Seite und Überschreibschutz; zusätzliche native Zulassungsprüfung | Kein PDF/A-, PDF/UA-, Signatur- oder visueller Konformitätsnachweis |
| Gruppen und Hilfslinien | Bestehende Store-, Baum-, Drag- und Guide-Tests mit synthetischen Daten | Kein neuer Backend-Rendernachweis für verschachtelte Container; Shape-Kinder bleiben kein zugesagtes Feature |
| Mehrsprachige Datenbindung | Beispiel-/Sprachvollständigkeit und technische Vertragstests | Vollständiger authentifizierter mehrsprachiger Rechnungs-Renderlauf wird hier nicht behauptet |
| Codeübernahme | Bestehende Workspace-Tests; aktuelle DTO-Beispiele real kompiliert und Roundtrip ausgeführt | HTTP-Komposition nutzt einen Testhandler; dieser gibt keine echte PDF-Datei zurück |
| Native Projekte | Bestehende Launch-/Consumer-Tests mit synthetischen Eingaben | Keine generelle Verlustfreiheitszusage für alle Formate; XLS-Entscheidung bleibt zurückgestellt |
| Migration | Verlinkte JavaScript-Quelle wirklich ausgeführt, Diagnosen und Resultat reproduziert | Keine tatsächliche Provider-Migration durch die Galeriequelle; Freigabe und Implementierung bleiben getrennt |
| PDF Trust und E-Rechnung | Prüfarten und Grenzen bleiben in den bestehenden Anleitungen und Beispielklassifikationen getrennt | Keine neue externe Validator-, Signatur- oder manuelle Accessibility-Freigabe |

Die Galerie wird dadurch fachlich nachvollziehbar, aber nicht pauschal zu einer
Live-Integration erklärt. Ausstehende End-to-End-/Konformitätsbelege bleiben im
Register sichtbar und werden nicht durch Parser- oder UI-Erfolge ersetzt.

## Prüfungen

- 151 Node-Tests für Dokumentation, Demo, Verträge, Versions-/Release-Werkzeuge bestanden.
- 60 gezielte Designer-Tests für Gruppen, Hilfslinien, Code-Workspace und native
  Projektübergabe bestanden.
- Alle sechs Demo-Quellfunktionen reproduzieren das herunterladbare echte JSON-Ergebnis.
- Alle 22 Parser-Beispiele laufen ohne Änderung ihrer Ausgangsdaten; dies ist
  kein C#-Ausführungsnachweis.
- Dokumentations-C# kompiliert; DTO-Roundtrip und HTTP-Komposition bestehen.
- Native PDF-Zulassung: 22 Kontrollen bestanden. Synthetische Schlüssel und
  Testbinaries wurden entfernt; Quellvertrauen und reguläre Lizenzbuilds blieben unverändert.
- Handbuch und Demo-Produktionsbuild bestehen. Chromium prüft sechs Sprachrouten,
  alle 22 Parser-Vorschauen, Java-Platzhalter und den Beispiel-Download ohne Seitenfehler.

Der erste gezielte .NET-Testversuch wurde nach einem wartenden NuGet-Auditlauf
beendet. Ein zweiter Lauf konnte wegen des lokalen Test-Sockets in der Sandbox
nicht starten. Beide wurden als fehlgeschlagen erfasst und räumten ihre
synthetischen Artefakte auf. Der abschließende Lauf verwendet nur für diesen
lokalen Test `NuGetAudit=false` und benötigt den lokalen Test-Socket. Das ist
keine Paket-Sicherheitsprüfung. Bestehende NPOI-/Compilerhinweise wurden nicht als
Lizenzannahme oder neue Produktfreigabe behandelt.

Company-Seiten und Design bleiben unverändert. Kein Commit, Push, PR oder Publish.

Der abschließende gezielte PDF-Test besteht: 1 erfolgreich, 0 fehlgeschlagen,
0 übersprungen. Der Runner bestätigt entfernte Testschlüssel/-binaries und
unveränderte Quellvertrauens-/reguläre Lizenzbuilds. Nachweis:
`artifacts/native-engine-tests/1796493460566-a7e91c2c/`.

Drei gesonderte Folgeaufgaben halten fehlende vollständige Binding-/Migration-/
Konformitätsbelege sichtbar. Das Register enthält jetzt 28 Aufgaben; kein
Parser-Erfolg setzt eine solche Aufgabe auf fachlich verifiziert.
Release-Auswirkung `patch` für Dokumentation und Demo; VERSION bleibt 1.1.0.
Als Nächstes folgt Schritt 7: Pflege-Skill, gemeinsame Prüfungen und passende CI.
