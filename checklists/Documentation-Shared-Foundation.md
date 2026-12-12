# Gemeinsame Inhaltsquellen und Aufgabenverfolgung

Stand: 2026-12-05. Schritt 3 vorbereitet und mit einem internen Pilot geprüft.
Die beiden Produktansichten sind noch nicht umgestellt. Company-Seiten, Gestaltung,
Navigation und Veröffentlichungsgrenzen bleiben unverändert.

## Quellen und Pilot

- `product-metadata/documentation-topics.json` bindet alle 16 bisherigen Artikel
  an die zugeordneten technischen Themen, Handbuchthemen, Sprachen, Abschnitte,
  Beispiele und vorhandenen Zielcontainer. Implementierungsstand, Kontopolitik
  und redaktioneller Reviewstand sind separate Felder.
- `docs/content/topics/first-pdf/{de,en,fr,es,it,ar}.json` enthält den Schnellstart
  als ersten gemeinsamen Handbuchinhalt. Alle bisherigen Texte bleiben exakt
  erhalten, einschließlich Reihenfolge und zusätzlicher Quellfelder. Quellpfad,
  JSON-Zeiger und SHA-256 machen die Übernahme nachvollziehbar. Der Status lautet
  ausdrücklich `staged-not-published`.
- Technische Quellen und Beispiele werden im Themenregister referenziert;
  technische Produktverträge werden hier nicht aus Anleitungsprosa neu erfunden.
  Der Abgleich gemeinsamer Elementfakten bleibt als INV-02 offen.
- Die drei `documentation-*.schema.json` beschreiben Themenregister,
  Aufgabenregister und Pilot-Inhalte. Das lokale Prüfwerkzeug unterstützt nur
  die darin verwendete Teilmenge von JSON Schema und weist unbekannte Schlüssel
  zurück; es ist kein allgemeiner JSON-Schema-Validator.

Der Pilot prüft die Trennung von redaktionellem Handbuchinhalt, Themen-/Zielzuordnung
und interner Nachweisverwaltung. Er ist eine vorbereitete Inhaltsquelle und noch
keine gemeinsame Runtime-Nutzung durch beide Frontends. Die öffentliche Anwendung
bleibt beim bisherigen Inhalt, bis Schritt 4 die gezielte Übernahme implementiert.
Der Designer behält seine bestehenden Texte bis zum technischen Kürzen in Schritt 5.
Es entstehen dadurch keine neuen öffentlich erreichbaren Dateien oder URLs.

## Dauerhaftes Register

`product-metadata/documentation-maintenance.json` enthält 16 offene
Migrationsaufgaben und neun konkretisierte Folgeaufgaben aus INV-02 bis INV-10.
INV-01 wurde durch die verbindliche Zuordnung in Schritt 2 abgearbeitet.
Die historischen Befunde im Inventar bleiben als damaliger Stand erhalten.

Jede Aufgabe enthält Thema, verantwortlichen Bereich, Oberflächen, Sprachen,
Befund, Zielzustand, Priorität, Abhängigkeiten, Revision, Merge-Base und
Fingerabdrücke der relevanten Arbeitsdateien einschließlich uncommittierter Inhalte.
Der Bereich `documentation` ist eine Zuständigkeit, keine bereits erfolgte
persönliche Zuweisung. Es wird keine Cloud- oder Betreiberentscheidung getroffen.

Nachweise unterscheiden Inhaltsprüfung, Schema, Kompilierung, simulierten Ablauf,
echte Integration, visuelle und externe Prüfung. Zu einem Nachweis gehören Befehl,
Exitstatus, Zeitpunkt, Umgebung, Quellfingerabdrücke, Kurzbefund und optionaler
Artefaktbezug. Die Aufgaben bleiben offen; ein erfolgreicher Strukturtest bedeutet
keinen abgeschlossenen semantischen Review und keinen erfolgreichen PDF-Renderlauf.

Ändern sich erfasste Quellen, meldet der Prüfer den effektiven Status
`review-required` und endet mit Fehlerstatus. Er schreibt keinen Status und keinen
neuen Fingerabdruck stillschweigend zurück. Bei geändertem Pilot-Ursprung muss
zuerst der Inhalt bewusst abgeglichen werden. `verified` benötigt erfolgreiche
Nachweise für den gesamten erfassten Quellstand. Zurückgestellte oder blockierte
Aufgaben benötigen Grund und Rückkehrbedingung. Unbekannte Abhängigkeiten und
Abhängigkeitszyklen werden abgelehnt.

Die anfängliche Quellzuordnung ist bewusst breit: Sprachdateien, technische
Designer-Referenz und öffentliche Inhaltsdatei werden vollständig gehasht.
Das kann zusätzliche Reviews auslösen. Eine semantische Diff-Auswertung sowie
präzisere Symbolzuordnung und CI-Einbindung sind Teil der späteren Pflegearbeit.
Ein nicht erfasster Produktvertrag wird dadurch noch nicht automatisch überwacht.

## Prüfung und Fortsetzung

```bash
node tools/documentation/inventory-current.mjs --check
node tools/documentation/allocate-content.mjs --check
node tools/documentation/check-foundation.mjs
node --test tools/documentation/*.test.mjs
```

Das Prüfwerkzeug ist lesend. Bei einer bewussten Aktualisierung werden Quelle,
Pilotinhalt, Zuordnung und betroffene Nachweise gemeinsam geprüft; danach werden
Fingerabdrücke gezielt aktualisiert. Eine automatische Abnahme oder Publikation
ist damit nicht verbunden. Das Register wird nicht in öffentliche Bundles importiert.

Als Nächstes folgt Schritt 4: ausführliche Anleitungen mit allen vorhandenen
Sprachfassungen in die Handbuch-Inhaltsquelle übertragen und an die bestehende
öffentliche Oberfläche anbinden. Der Pflege-Skill und passende CI-Kontrolle folgen
in Schritt 7. Beispiele und Demos benötigen weiterhin ihre passenden Ausführungsbelege.

Prüfstand 2026-12-05: Inventar-, Zuordnungs- und Grundlagenprüfung bestanden;
58 Dokumentations-/Versions-/Release-Tests bestanden, keine übersprungen.
Versions- und Fragmentprüfung sowie `git diff --check` bestanden.
Es wurden keine Produkt-Builds, Browserabläufe oder SDK-Demos ausgeführt.
Release-Auswirkung: `none`; VERSION unverändert 1.1.0. Nichts committet oder gepusht.
