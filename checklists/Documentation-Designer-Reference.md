# Kompakte Designer-Referenz und Handbuchverknüpfung

Stand: 2026-12-05. Schritt 5 abgeschlossen.

## Verhalten

Die 29 zugeordneten Anleitungsabschnitte zeigen im Designer kurze technische
Hinweise in allen sechs Sprachen und einen Link zum ausführlichen Handbuch.
Die 19 primär technischen Abschnitte behalten ihre technischen Texte.
Artikelzusammenfassungen und bisherige Abschnittsüberschriften bleiben erhalten;
alle alten `--guide-N`-Ziele öffnen weiter sinnvollen Kontext im Designer.
Es gibt keine automatische externe Weiterleitung.

Die Linkauflösung verwendet ausschließlich das bestehende Handbuchmanifest und
die konfigurierte Dokumentationsbasis. Sprache und genaue Abschnitts-ID werden
angefügt; bestehender Basispfad und andere Queryparameter bleiben erhalten.
Regionale Sprachkennungen werden normalisiert, unbekannte Sprachen verwenden
Englisch. Die 29 Ziele existieren bereits in der öffentlichen Handbuchausgabe.
Eine Anmeldung im Designer wird dadurch nicht für das öffentliche Handbuch nötig.

Die Designer-Suche indexiert die sichtbaren technischen Kurztexte und die
technische Referenz. Die nicht mehr angezeigten langen Anleitungsschritte werden
nicht als lokale Abschnittsinhalte ausgegeben. Überschriften bleiben auffindbar,
und ihr Ziel bietet den passenden Handbuchlink. Eigenschaften, Formatverträge,
Schema-/API-Verweise, technische Beispiele und vorhandene Suchdirektziele bleiben
lokal nutzbar. Die bestehende Referenz-Aufklappfunktion ist erhalten.

Die englische Schnellstartreferenz enthält nun kompakte Angaben zu Designstruktur,
Elementgeometrie, Vorlagen und Projekt-/Ausgabetrennung statt zweier Bedienlisten.
Der Lizenzabsatz beschreibt den technischen Vertrag statt des Verlängerungsablaufs.
Alle 32 technischen Codesnippets sind anhand ihrer bisherigen Kennungen und
SHA-256-Werte unverändert erhalten; es wird kein neuer Ausführungsbeleg behauptet.

## Quellen und Grenzen

Die vollständigen Anleitungen und alle 58 Schritte pro Sprache bleiben in den
78 gemeinsamen Handbuchdateien erhalten. Die ursprünglichen lokalisierten
Artikeltexte bleiben vorerst auch als geprüfte Übernahmequelle bestehen;
Darstellung und Suche greifen für Anleitungsabschnitte auf kompakte Inhalte zu.
Es findet somit keine verlustbehaftete Löschung von Sprachinhalten statt.

Die Herkunftsprüfsummen wurden bewusst nachgezogen, nachdem geprüft wurde, dass
die ursprünglichen Artikelobjekte mit den übernommenen Handbuchinhalten weiterhin
vollständig identisch sind. Die zusätzlichen Sprachschlüssel enthalten nur die
Kurztexte und Handbuch-Linkbeschriftungen. Dies ist keine semantische Freigabe
sämtlicher Übersetzungen. Das Aufgabenregister bleibt auf `review-required`:
Beispielausführung und Gesamtabnahme stehen noch aus.

Layout, CSS, Menüs und Company-Seiten werden in diesem Schritt nicht geändert.
Produkt-, Rollen-, Format- und Lizenzregeln werden nicht neu entschieden.
Die Verbindung technischer Quellen ersetzt noch nicht den späteren Abgleich
aller separat gepflegten Elementfakten. Pflege-Skill und CI bleiben Schritt 7.

## Prüfnachweise

- 169 Designer-Tests: Suche, Referenz, Handbuchlink-Auflösung, Beispiele,
  alte Abschnittsziele und Navigation bestanden.
- 139 Dokumentations-/Website-/Versions-/Release-Tests bestanden. Dazu gehören
  der Erhalt aller bisherigen 117 öffentlichen und 1363 Designer-Ziele,
  unveränderte Codesnippets und vollständige Handbuchinhalte in sechs Sprachen.
- 18 Chromium-Browserfälle bestanden: sechs Sprachen bei 1440, 1024 und 390 Pixeln.
  Suche, Direktziele, Handbuchlink-Präsenz, kompakte Inhalte, Navigation, RTL
  und Recovery funktionieren. API und Anmeldung sind dabei synthetisch;
  Nachweise liegen unter `artifacts/docs-workspace/browser-results.json`.
- Designer-Typprüfung und beide Produktionsbuilds bestanden.
- Designer-Build verwendet den Standard-Configloader. Der Runner ist dort wegen
  des bestehenden `__dirname`-Konfigurationsgebrauchs ungeeignet; dieser
  fehlgeschlagene Versuch wurde durch den regulären erfolgreichen Build ersetzt.
  Der Dokumentationsbuild verwendet wie zuvor `--configLoader runner`.
- Inventar-, Zuordnungs-, Import-, Referenzsuchindex-, Grundlagen-, Versions- und
  Fragmentprüfung sowie `git diff --check` bestanden.

Es wurden keine echten Backend-Renderläufe oder SDK-Demos ausgeführt.
Release-Auswirkung: `patch` für Designer und Dokumentation; VERSION bleibt 1.1.0.
Kein Commit, Push, PR oder Publish.

Als Nächstes folgt Schritt 6: Beispiele und Demos inhaltlich ergänzen und mit
passenden Ausführungsnachweisen prüfen.
