# Dokumentationspflege: Skill, Prüfungen und CI

Stand: 2026-12-05. Schritt 7 abgeschlossen.

## Bedienung

Der projektbezogene Skill liegt unter
`.agents/skills/pvad-documentation-maintainer/SKILL.md`. Er beschreibt Audit,
autorisierte Aktualisierung, Prüfung und Statusbericht. Inhaltszuordnung und
Nachweisverfahren stehen in zwei fokussierten Referenzen. Normale automatische
Skill-Auswahl bleibt erlaubt; der Skill richtet keinen Hintergrunddienst ein.

```sh
node tools/documentation/pvad-docs.mjs audit --base develop
node tools/documentation/pvad-docs.mjs check
node tools/documentation/pvad-docs.mjs report
```

Alle drei Befehle lesen ausschließlich. Sie aktualisieren weder Fingerabdrücke
noch Inhalte oder Aufgabenstatus. Bewusstes Generieren und inhaltliche Änderungen
gehören zum autorisierten Update durch den Bearbeiter. `--write` wird an diesen
Befehlen abgelehnt. Projekt-Commit, Push, PR und Veröffentlichung folgen allein
dem Auftrag des Nutzers, nicht einer Berechtigung aus dem Skill.

## Audit und Quellen

Das Audit bestimmt die Merge-Base zum angegebenen Ziel und berücksichtigt die
aktuellen Branchänderungen einschließlich gestagter, ungestagter und ungetrackter
Dateien. Rename-/Delete-Status und Dateinamen mit Leerzeichen oder Unicode bleiben
erhalten. Es führt keinen Checkout oder andere Git-Mutation aus.

`product-metadata/documentation-routing.json` ergänzt die exakten Quellen aus
dem Themenregister um bekannte Produktbereiche. Beide Pfade einer Umbenennung
werden zugeordnet. Neue Produktquellen außerhalb der abgebildeten Bereiche führen
zu einem sichtbaren Fehlerstatus. Die Regeln sind fachliche Reviewhinweise,
keine Aussage, dass jede geänderte Datei zwingend einen neuen Fachtext benötigt.

Die Auswirkungen auf Designer-Referenz und Handbuch müssen anhand des tatsächlichen
Diffs geprüft werden. Unbetroffenheit braucht einen konkreten Grund. CSS/Bilder
werden als Darstellungsreview eingeordnet, Tests als Nachweisreview. Geschützte
Betreiber-/Konfigurations-/Schlüsselpfade werden anhand ihrer Namen erkannt;
das Audit liest oder veröffentlicht ihre Inhalte nicht.

Der aktuelle Auditlauf gegen `develop` ordnet die bekannten Änderungen zu und
meldet keine unzugeordnete Produktquelle. Das ist keine nachträgliche fachliche
Freigabe sämtlicher früherer Branchänderungen.

## Gemeinsame Prüfung und Status

`check` führt dieselben vorhandenen Inventar-, Zuordnungs-, Import-, Suchindex-,
Grundlagen- und Demo-Quellprüfungen aus. Ergänzt sind eine Prüfung der öffentlichen
Assetgrenze und alle Node-Tests für Dokumentation und Demo. Unzulässige öffentliche
Pfade oder erkennbare private PEM-Schlüsselblöcke führen zum Fehler. Dies ist eine
gezielte Veröffentlichungsgrenze und keine allgemeine Geheimnis-/Sicherheitsprüfung.

`report` trennt gespeicherten und effektiven Aufgabenstatus, Quellfrische,
Nachweisart/-umfang und lokale Artefaktverfügbarkeit. Fehlende Dateien werden als
fehlend angezeigt. Ein veralteter oder nicht belegter `verified`-Status wird im
Bericht zu `review-required`, ohne das Register umzuschreiben. Quellen außerhalb
des registrierten Scopes werden vom Pfad-Audit erkannt und benötigen eine
bewusste fachliche Zuordnung; der Statusbericht allein ist keine semantische Diff-Analyse.

Historische fehlgeschlagene oder veraltete Nachweise bleiben erhalten. Ein neuer
erfolgreicher Nachweis für den vollständigen aktuellen Quellumfang kann sie
ablösen; die Historie muss dafür nicht gelöscht oder umdatiert werden. Ein Beleg
für einen Teilumfang reicht nicht, um eine vollständige Aufgabe zu verifizieren.
Auch ein passender technischer Beleg ersetzt nicht die Prüfung des gewünschten
fachlichen Zielzustands durch den Bearbeiter.

28 bestehende Aufgaben bleiben im Register nachvollziehbar: drei offene
Integrations-/Konformitätsbelege und 25 Aufgaben mit Reviewbedarf. Es wird keine
Fertigquote aus diesen Statuszahlen berechnet. Native Ausgabe, HTTP-Attrappe,
C#-Kompilierung, Parser, echte Backend-Integration und externe Konformitätsprüfung
bleiben ausdrücklich verschiedene Nachweisarten. Cloudanbieter und Produktionsschlüssel
bleiben wie vereinbart zurückgestellt.

## CI

Die vorhandene Frontend-CI bekommt nach der Dependency-Installation:

1. denselben lokalen `check`-Befehl;
2. ein Audit gegen den PR-Basiscommit beziehungsweise die Pushbasis;
3. einen auch bei Fehlern ausgegebenen Aufgaben-/Nachweisbericht;
4. einen Upload der JSON-Berichte als Reviewartefakt.

Das Checkout lädt die Historie für eine korrekte Merge-Base. Der Basiskontext wird
über eine Umgebungsvariable an Git übergeben. Neue relevante unzugeordnete Quellen
und fehlerhafte Pflichtprüfungen scheitern sichtbar. CI aktualisiert keine
Produkttexte, stellt keine Lizenz aus und publiziert keine Dokumentation.

Dies ist lokal geprüfte Workflow-Konfiguration. Der entfernte GitHub-Lauf kann
erst nach einem späteren autorisierten Commit/Push geprüft werden. Interne
Aufgaben-/Auditberichte gelangen nicht in öffentliche Frontend-Bundles.

## Validierung und Grenzen

Der offizielle Skill-Validator besteht. Sein fehlendes PyYAML wurde ausschließlich
in ein temporäres Verzeichnis installiert; keine Projekt-/globale Pythonabhängigkeit
wurde geändert. YAML-Metadaten und Skill-Verweise werden zusätzlich in Node geprüft.

Funktionale Tests nutzen temporäre Git-Repositories und synthetische Belege:
kommittierte/staged/unstaged/untracked Änderungen, Rename/Delete, neue unbekannte
Produktbereiche, private Pfade, alte und partielle Nachweise, fehlende Artefakte,
begründete Rückstellungen und lesende CLI-Modi. Echte Regeln werden für neue
DTO-Felder, Editorabläufe, API-Routen, Kontopolitik, Spreadsheet-Code, arabische
Texte und Featurestatus geprüft. Daraus werden keine Rechte oder Verfügbarkeiten
erfunden. Syntaxprüfung allein wird nicht als Verhaltenstest ausgegeben.

Die Skill-Anweisungen wurden gegen diese Fälle manuell geprüft; ein unabhängiger
Agentenlauf wurde nicht durchgeführt. Keine Delegation war dafür erforderlich.
Produkt-, Browser-, .NET- und externe Validatorläufe wurden in diesem internen
Tooling-Schritt nicht wiederholt; ihre bisherigen Nachweise bleiben mit ihrem
ursprünglichen Umfang und Datum erhalten.

Release-Auswirkung `none`; VERSION bleibt 1.1.0. Design und Company-Seiten bleiben
unverändert. Kein Projektcommit, Push, PR oder Publish.
Als Nächstes folgt Schritt 8: Gesamtabnahme von Inhalten, Links, Sprachen und Beispielen.

Abschlussnachweise: `pvad-docs.mjs check` besteht mit 134 Tests ohne Fehler oder
übersprungene Tests; zusätzlich bestehen 29 Versions-/Release-Tests. Der offizielle
Skill-Validator meldet `Skill is valid!`. Audit gegen `develop` meldet keine
unzugeordneten Produktquellen, der lesende Bericht trennt drei offene und 25
reviewbedürftige Aufgaben. Versions-/Fragmentprüfung und `git diff --check` bestehen.
