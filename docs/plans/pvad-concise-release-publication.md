# Gemeinsame kurze Release Notes und Versionshinweise

Status: Umsetzung lokal; keine Veröffentlichung, kein Commit oder Push beauftragt.

## Vereinbarung

- Eine gemeinsame Release-Liste versorgt Designer/API und öffentliche Dokumentation.
- Ab 2.0.0 bestehen öffentliche Release Notes aus einer Zusammenfassung (höchstens
  240 Zeichen) und höchstens sechs Punkten (je höchstens 180 Zeichen).
  Major-Versionen enthalten mindestens drei Punkte; kleine Korrekturversionen
  dürfen mit einem Punkt auskommen. Keine künstlichen Füllpunkte.
- Wichtig sind sichtbarer Nutzen, wesentliche Fehlerbehebungen und Umstellungen.
  Interne Tests, Tickets, Build-Arbeiten und einzelne Abhängigkeiten gehören nicht
  in die öffentliche Kurzfassung. Relevante Einschränkungen bleiben korrekt.
- Eine AI erstellt den Entwurf nach `pvad-release-author`. Jeder Hauptpunkt nennt
  intern seine Quellfragmente. Zusammengehörige Änderungen werden gebündelt.
  Der Skill startet sich nicht selbst; AGENTS.md verpflichtet die arbeitende AI.
- Release-Vorbereitung verlangt eine geprüfte Kurzfassung als JSON unter
  `product-metadata/release-notes/<version>.json`. Rohaggregation ist nur Vorschau.
  Sachliche Richtigkeit und Schwerpunktsetzung sind Teil des PR-Reviews.
- Alle inkompatiblen Fragmente müssen in der Kurzfassung abgedeckt sein; dazu
  gehört ein Link zur ausführlichen Umstellungshilfe. Alte veröffentlichte
  Release-Einträge werden nicht redaktionell umgeschrieben.
- Designer zeigt ungelesene Versionen im Benachrichtigungsbereich mit Neu an.
  Lesen wird über die bestehende API pro Nutzer gespeichert. Ein Neuladen
  markiert eine ungeöffnete Meldung nicht als gelesen. Dokumentation kennzeichnet
  die aktuelle Version als Neu (kein neuer lokaler Lesestatus und kein Tracking).
- Fehlende oder abweichende aktuelle Release-Daten der API werden im Designer
  sichtbar gemeldet. Alte API-Daten dürfen aktuelle Hinweise nicht still ersetzen.
- CI validiert Kurzfassung, Versionskonsistenz und die gemeinsame Auslieferung.
  Es wird keine AI in CI benötigt. CI schreibt und genehmigt keine Texte.
- Cloud, Produktionsschlüssel und Veröffentlichung bleiben separate Aufgaben.

## Umsetzung und Nachweis

1. Regeln, Skill und Werkzeug um die redaktionelle Eingabe erweitern.
2. Unveröffentlichten 2.0.0-Eintrag auf fünf Hauptpunkte kürzen und verlinkte
   Umstellungshilfe in der Dokumentation bereitstellen.
3. Neu-Markierungen und Erkennung gemischter Release-Stände ergänzen.
4. Positive und negative Werkzeugtests, API-Vertrag, UI-Tests und Browserprüfung.

Technische Prüfungen beweisen keine semantische Vollständigkeit. Produktiver
Rollout und ein echter Nutzer-Lesestatus werden getrennt von Testdaten bewertet.

## Lokaler Prüfstand 2026-12-09

- Umsetzung im isolierten Release-Arbeitsbaum; keine Company-Layoutänderungen.
- 2.0.0 hat fünf Hauptpunkte und eine verlinkte Umstellungshilfe. Historische
  veröffentlichte Einträge sind unverändert; Quellfragment-IDs bleiben intern.
- 40 Versionierungs-/Release-Werkzeugtests, 1.547 Designer-Tests (137 Suiten),
  Typecheck, 14 gezielte API-Tests und 139 Dokumentationsprüfungen bestanden.
- Acht Browserfälle mit Produktionsbundles für Desktop/Mobil bestanden:
  Kurzfassung und Sprungziel, fehlende API-Version, abweichende API-Texte,
  ungelesene Meldung, fehlgeschlagenes Lesen, erfolgreiches Lesen und Neuladen.
  HTTP-Antworten sind dabei synthetisch. API-Tests prüfen eingebettete echte
  Release-Daten und Nutzertrennung mit isolierter In-Memory-Datenbank.
- Alle sieben Buildinformationen (API und sechs Oberflächen) stimmen bei Version
  und SHA-256 der gemeinsamen Release-Liste überein. Die neue Inhaltsprüfung
  erkennt auch unterschiedliche Hinweise bei gleicher Versionsnummer.
- CI prüft den Ablauf im Frontend-Job und speichert Nachweise. Der stabile
  Release-Workflow führt denselben Browsercheck vor Veröffentlichungen aus.
  Dieser Workflow wurde lokal geprüft, aber nicht in GitHub ausgelöst.
- Bestehende Gelesen-Markierungen werden erhalten; eine bereits gelesene
  2.0.0-Meldung wird durch redaktionelle Anpassungen nicht erneut ungelesen.
- Kein Commit, Push, Tag, Release oder Deployment in diesem Arbeitsschritt.

## CI-Nachprüfung des Release-PRs

PR #220 hat eine fehlende Zuordnung der zwei versionsynchronisierten Dockerfiles
aufgedeckt. Beide Dateien ändern gegenüber develop ausschließlich den Standardwert
von PVAD_VERSION von 1.1.0 auf 2.0.0. Sie sind jetzt ausdrücklich Quellen des
Themas documentation-map; die Prüfung wird nicht ausgenommen. Ein Regressionstest
stellt sicher, dass andere unbekannte Container weiterhin als ungeprüft erscheinen.

Der Artefakt-Smoke meldete unmittelbar nach erfolgreichem Upload dieselbe ID als
nicht auffindbar; die GitHub-API bestätigte das unverfallene Artefakt anschließend.
Ein fehlgeschlagener erster Download wird einmal nach fünf Sekunden mit genau
derselben ID wiederholt. Der zweite Download und die anschließende Namens- und
Hashprüfung bleiben verpflichtend; Fehler werden nicht als Erfolg gewertet.
