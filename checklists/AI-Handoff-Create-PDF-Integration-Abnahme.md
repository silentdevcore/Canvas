# AI-Handoff: Create-PDF-Integration abschließen und abnehmen

Stand: 2026-12-16. Dieser Auftrag folgt auf den sechsten Review und ersetzt die
älteren Reparaturaufträge. F1–F4 nicht erneut implementieren: Die konkreten
Reproduktionen sind korrigiert. Jetzt Demo, Beispiele und Integrationsnachweise
vervollständigen. Nicht bei einem neuen Plan stehen bleiben.

## Arbeitsstand und Schutz bestehender Arbeit

| Worktree | Letzter geprüfter Stand |
| --- | --- |
| `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign` | Feature HEAD `874c8f19`, VERSION 1.1.0, uncommittete Korrekturen |
| `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-integration` | detached HEAD `48ebc511` auf develop, VERSION 2.0.0, uncommittete Integration |

Vor Beginn HEAD, Branch, Status und Diff in beiden Worktrees erneut lesen.
Integration ist der führende Abnahmestand. Nicht im Root-Worktree arbeiten.
Keine fremden Änderungen überschreiben, kein Reset/Clean oder ungefragtes Stash.
Übertragungen zwischen den unterschiedlichen Basisständen gezielt durchführen.
Die Core-Korrekturen für gemeinsame Elemente und fehlende Seiten sind in der
Integrationsbasis bereits enthalten; dort nicht nochmals einbauen.

Repository-Anweisungen sowie `.agents/skills/pvad-documentation-maintainer/SKILL.md`
und `.agents/skills/pvad-release-author/SKILL.md` anwenden. Veröffentlichte
Release-Einträge, VERSION 2.0.0 und die Entfernung des ImageAnalysis-Importers
erhalten. Kein Commit, Push, tatsächlicher Merge, Release oder Deployment ohne
separaten Nutzerauftrag. PR-Titel und Beschreibung können lokal vorbereitet werden.

## 1. Demo und generierte Beispiele aktualisieren

Zuerst `tools/demo-samples/README.md`, Generator und Manifest-Prüfungen lesen.
Aktuell dokumentierte Lücke: Manifest
`websites/PVAD.Demo/public/examples/try/manifest.json` nennt noch Engine 1.1.0 und
Commit `5cafacd4`; `samples.test.mjs` zuletzt 11/12. iText-Beispiele müssen den
aktuellen Output mit try/finally und aktualisierten Diagnosen zeigen.

Im Integrationsworktree mit der gepinnten Toolchain arbeiten:

```bash
node tools/demo-samples/generate.mjs
node tools/demo-samples/generate.mjs --check
node --test tools/demo-samples/samples.test.mjs
```

Voraussetzungen laut README: .NET-SDK aus `global.json`, Poppler und `zip`.
Nur synthetische Daten und isolierte Testlizenzen verwenden. Generator-`--help`
führt tatsächlich die Generierung aus; nicht als unverbindliche Hilfe starten.

Alle generierten Unterschiede prüfen: PDFs, Vorschauen, Archive, Quellen,
Migrationsdiagnosen, Manifest-Version, Eingabe-Fingerabdrücke und Metadaten.
Seitenzahl, Texte und Darstellung der relevanten Beispiele kontrollieren.
Keine Secrets, Testlizenzen oder isolierten Testbinaries veröffentlichen.

**Kein Commit ist Voraussetzung für lokale Vorbereitung.** Der aktuelle HEAD
beschreibt aber nicht die uncommitteten Änderungen. Keine Commit-Metadaten
erfinden oder so umschreiben, als seien diese Änderungen bereits committed.
Erzeugungsstand und Dirty-Status ehrlich dokumentieren; falls das Manifest keinen
solchen Zustand darstellen kann, die endgültige Provenienz als offenen Schritt
nach einem separat autorisierten Commit ausweisen. Die übrige Generierung und
Prüfung trotzdem abschließen. Tests nicht abschwächen, um Metadaten grün zu bekommen.

## 2. SDK-Beispiele und Beispieldaten abnehmen

`checklists/Create-PDF-Branch-Review-Fixes.md` und `checklists/Datenbindung-Konzept.md`
auf die genaue offene Anforderung zu SDK-Beispielen und allen Beispieldatensätzen
prüfen. Betroffene Beispiele und Datensätze vollständig inventarisieren; nicht nur
den aktuell ausgewählten Datensatz prüfen.

Beispiele gegen die aktuellen APIs kompilieren und ausführen. Datenbindungen,
gemeinsame Kopf-/Fußelemente, Wiederholungen, Fallbacks und Datentypen anhand
passender vorhandener Beispiele prüfen. Ergebnisse je Beispiel/Datensatz mit
konkretem Fehler und Pfad erfassen. Fehlende Beispiele ergänzen, wenn für die
dokumentierte Abnahme erforderlich. Parser-/Schemaerfolg und tatsächlich korrekt
gerenderte Ausgabe getrennt dokumentieren.

Falls „alle Beispieldatensätze prüfen“ eine noch fehlende Produktfunktion meint,
diese nicht allein durch einen manuellen Test als umgesetzt abhaken. Umfang und
verbleibende Lücke ausdrücklich festhalten; keinen unaufgeforderten UI-Ausbau
mit der technischen Integrationsabnahme vermischen.

## 3. OCR-Plattformgrenze ehrlich klären

Zuletzt dokumentiert: drei fehlgeschlagene `ConvertImageToPdf_*`-API-Tests wegen
fehlender nativer OCR-Bibliotheken unter macOS arm64. Laut Umsetzungsprotokoll
auf unverändertem develop mit gleicher Toolchain reproduziert. Die verbesserte
Exception-Diagnose behebt diese Bibliothekslücke nicht.

Toolchain und native Abhängigkeiten aktuell prüfen. Wenn lokal oder in bereits
verfügbarer CI eine unterstützte Umgebung erreichbar ist, echte Bild-zu-PDF-OCR
ausführen und erkannten Text/Ausgabe prüfen. Kein Hosting-, Produktionsschlüssel-
oder Beschaffungsauftrag daraus ableiten. Wenn die benötigte Umgebung fehlt,
konkrete Plattform, fehlende Abhängigkeit, betroffene Tests und noch nötigen
Ausführungsnachweis festhalten. Ein Skip, früher Test-Return, Mock oder grüne
Diagnosetests gelten nicht als erfolgreiche OCR. Keine pauschale Freigabe erteilen.

## 4. Abschließende Integration prüfen

Nach den letzten Änderungen angemessene Prüfungen im Integrationsworktree
ausführen. SDK 10.0.405 / Runtime 10.0.16 waren zuletzt installiert; aktuellen
Pin und Installation prüfen. Keine Runtime-Overrides als Abnahme verwenden.

- Vollständige Designer-TypeScript-/Jest-Prüfung und relevante Browser-Suites
  für Account-Policy und Sites; bestehende Konfigurationen verwenden. Lokale
  Nutzer-Ports 5173–5178 und 5086 freihalten.
- iText-, Core- und Export-Suites sowie betroffene API-/Beispielprüfungen.
  Für MigrationApproval echte PostgreSQL-Tests mit `PVAD_RUN_POSTGRES_TESTS=1`;
  native Tests über `tools/native-licensing/with-test-license.mjs` starten.
- Dokumentations-Audit gegen develop, Check und Report:
  `node tools/documentation/pvad-docs.mjs audit --base develop`,
  `node tools/documentation/pvad-docs.mjs check`,
  `node tools/documentation/pvad-docs.mjs report`.
- `git diff --check`, Versions-/Fragmentprüfung und zugehörige Versioning-Tests
  gemäß Release-Skill. Passende Fragmente nur für tatsächliche Änderungen pflegen;
  kein Versionsbump und keine Änderung veröffentlichter Release-Einträge.

`pvad-version validate-change --base-ref develop` berücksichtigt laut bisheriger
Analyse nur Commits. Vor einem Commit ist das kein Vollnachweis für die aktuelle
uncommittete Integration. Nach einem separat autorisierten Commit erneut prüfen.
Keinen Commit nur zur Umgehung dieser Grenze erzeugen.

## Ausgangsevidenz und Abschluss

Im sechsten Review unabhängig bestätigt: vollständige Integrations-iText-Suite
**62 bestanden, 0 übersprungen**. F4 erzeugt bei einem unbenutzten Parameter
`documentSaved` jetzt `documentSaved2`; Output kompiliert. Close-vor-Lesen und
Speichern bei Division-/Getter-Ausnahme wurden erneut geprüft. Die neuen sieben
Namensregressionen umfassen sechs ausgeführte Fälle und einen Top-Level-Kompilierungstest.
Die Migrationsdatei war zwischen beiden Worktrees bytegleich.

Frühere unabhängige UI-Nachweise: TypeScript, 16 Guard-Tests und gezielter
Chromium-Code-Sitzungstest bestanden. Vollständige API-/Browser-/OCR-/Doku-Läufe
wurden im sechsten Review nicht wiederholt. Historische Zahlen nie als aktuelle
Ergebnisse übernehmen. Lokale ignorierte Berichte liegen unter
`artifacts/reviews/rereview/`, insbesondere `SIXTH-REVIEW.md`; sie können in einem
frischen Checkout fehlen. Maßgeblich sind neue Ausführungen und die Checkliste.

Abschluss in `checklists/Create-PDF-Branch-Review-Fixes.md` datiert dokumentieren:
Änderungen, Befehle, Toolchain/Quellenstand, bestanden/fehlgeschlagen/übersprungen,
Artefakte und verbleibende Grenzen. Alte Evidenz erhalten; Fingerabdrücke nicht
ohne erneute inhaltliche Prüfung frischstempeln. PR-Titel und Beschreibung lokal
vorbereiten, mit klaren Einschränkungen und ausstehenden Commit-Prüfungen.

Nicht Teil dieses Auftrags: Kontextmenü im Ebenenbaum, Einfügemarker, kompakte
Spaltensteuerung, echte Container/Area/Circle, Produktionshosting/-schlüssel und
automatische NPOI-Freigabe. Der frühere Archivieren-Verlustbefund ist zurückgenommen.

**Startprompt für die nächste AI:**

> Arbeite checklists/AI-Handoff-Create-PDF-Integration-Abnahme.md ab. Prüfe zuerst
> die beiden uncommitteten Worktrees. Aktualisiere Demo und Beispiele im
> Integrationsstand, prüfe SDK-Beispiele und Beispieldaten, kläre die OCR-Grenze
> und führe die abschließenden Integrationsprüfungen durch. Erhalte F1–F4 und
> fremde Änderungen. Dokumentiere aktuelle Nachweise und offene Schritte ehrlich.
> Bereite die PR-Beschreibung lokal vor. Kein Commit, Push, Merge oder Deployment.
