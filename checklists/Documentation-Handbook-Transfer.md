# Ausführliche Designer-Anleitungen im Handbuch

Stand: 2026-12-05. Schritt 4 abgeschlossen.

## Inhalt und Erreichbarkeit

Alle 29 als ausführliche Anleitung zugeordneten Abschnitte aus 13 Designer-Artikeln
liegen in der gemeinsamen Handbuchquelle. Die 78 Sprachdateien unter
`docs/content/topics/` erhalten de/en/fr/es/it/ar einschließlich aller ursprünglichen
Texte und 58 Anleitungsschritte je Sprache. Ungekürzte Artikelquellen bleiben als
Vergleichsgrundlage erhalten; angezeigt werden nur die 29 zugeordneten Abschnitte.
Die übrigen 19 Abschnitte bleiben primär technische Referenz.

`docs/content/handbook-manifest.json` enthält die kontrollierte Zuordnung zu den
bestehenden Handbuchkapiteln. `handbook.js` hängt die Anleitungen dort als Inhalt
an; bestehende Kapitel, Texte, Menüs und Linkziele bleiben erhalten. Es gibt keine
CSS-, Layout- oder Company-Seiten-Änderung. Der Designer wurde nicht gekürzt.

Beispiele für Links relativ zur konfigurierten Dokumentationsbasis:

- `/?lang=de#handbook-quick-start--guide-1`
- `/?lang=de#handbook-editor-overview--guide-1`
- `/?lang=ar#handbook-json-to-csharp--guide-1`

Ohne Sprachparameter erscheinen die neuen Anleitungen auf Englisch. Regionale
Sprachangaben wie `de-DE` werden auf die unterstützte Sprache normalisiert;
unbekannte Sprachen verwenden Englisch. Der Parameter betrifft die übernommenen
Anleitungen; die bestehende englische Website-Oberfläche wird damit nicht als
vollständig übersetzt ausgegeben. Ein Sprachmenü ist nicht Teil dieser Phase.
Jeder Inhaltsblock hat ein korrektes `lang` und `dir`; C#-Bezeichnungen werden
in RTL-Text isoliert. Fehlende Sprachinhalte erhalten einen ausdrücklich
gekennzeichneten englischen Fallback. Der Build verlangt derzeit alle sechs
Sprachfassungen, damit ein fehlender Inhalt vor Veröffentlichung auffällt.

## Veröffentlichungsgrenze und Nachverfolgung

Die generierte Datei `handbook-content.js` importiert ausschließlich die im
Handbuchmanifest aufgeführten Inhalte mit expliziten Pfaden. Es gibt keinen
Verzeichnis-Glob, der künftige Entwürfe versehentlich einbezieht. Importiert wird
nur das Handbuchfeld, nicht der interne Herkunftsnachweis. Themen- und
Aufgabenregister werden nicht ins öffentliche Bundle eingebunden. Die bestehende
`publicGuides.js`-Positivliste wurde nicht erweitert.

Die Modelle unterscheiden nun `handbook-integrated` von einer bloßen Zuordnung.
Die offenen Aufgaben bleiben offen beziehungsweise `review-required`, weil
technisches Kürzen, semantischer Review, vollständige Beispielausführung und
Gesamtabnahme noch ausstehen. Die erfolgreichen Inhaltstests sind mit ihrem
begrenzten Prüfumfang im Register festgehalten. Der Quellabgleich wurde bewusst
auf die neue Inhaltsanbindung erweitert; dies ist keine automatische fachliche
Freigabe der übernommenen Aussagen oder Übersetzungen.

Der Inventarsnapshot wurde nach Prüfung auf den neuen Stand aktualisiert.
`compatibility-before-handbook.json` hält die bisherigen 117 öffentlichen und
1363 Designer-Ziele als unabhängige Verlustprüfung fest. Sie bleiben sämtlich
vorhanden; 29 zusätzliche Handbuch-IDs ermöglichen direkte Abschnittslinks.

## Nachweise

- Inventar-, Zuordnungs-, Import- und Grundlagenprüfung: bestanden.
- 138 Dokumentations-, Website-, Versions- und Release-Tests bestanden;
  keine Fehler oder übersprungenen Tests. Inhaltstests vergleichen alle Sprachen
  direkt mit den vorhandenen Quellen, einschließlich vollständiger Schritte.
- Produktionsbuild: `npm run build --prefix websites/PVAD.Documentation -- --configLoader runner`
  bestanden. Der Standard-Configloader versuchte eine temporäre Datei außerhalb
  des erlaubten Arbeitsbereichs zu schreiben; der Runner lädt dieselbe Konfiguration
  ohne diesen Schreibzugriff.
- `node tools/documentation/handbook-browser-smoke.cjs`: gebautes Produkt in Chromium
  auf sechs Sprachrouten geprüft, jeweils 29 Abschnitte und 58 Schritte,
  bisherige öffentliche Ziele und Anspringen eines neuen Direktlinks geprüft;
  keine Seitenfehler. Externe Requests wurden für diesen lokalen Test blockiert.
- Versionssynchronisierung, Fragmentprüfung und `git diff --check`: bestanden.

Diese Prüfung bestätigt Inhaltsübernahme und lokale Erreichbarkeit. Sie führt
keine SDK-Demos aus und ersetzt weder semantische Übersetzungsfreigabe noch
Konformitätsprüfung erzeugter Dokumente. Es fand kein Deployment statt.

Release-Auswirkung: `patch` für die nutzbare Handbuchergänzung; VERSION bleibt 1.1.0.
Kein Commit, Push, PR oder Publish.

Als Nächstes folgt Schritt 5: den Designer auf kompakte technische Inhalte kürzen
und mit den ausführlichen Handbuchanleitungen verknüpfen. Dabei müssen sämtliche
bestehenden Designer-Ziele sinnvoll erhalten bleiben und die Herkunftsprüfung
bewusst auf die neue maßgebliche Inhaltsquelle umgestellt werden.
