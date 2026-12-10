# Handbuch-Karten in der Designer-Dokumentation

Stand: 2026-12-06. Vom Nutzer nach der Inhaltsphase ausdrücklich beauftragte
Designanpassung der Handbuchlinks; Company-Seiten bleiben unverändert.

Die bisherigen Textlinks der 29 Anleitungsabschnitte erscheinen als kompakte,
vollständig anklickbare Karten: Buchsymbol, konkreter Abschnittstitel,
übersetzter Hinweis auf Anleitung/Beispiele und orange umrandete Öffnen-Aktion.
Desktop zeigt die Aktion neben dem Text, schmalere Ansichten ordnen sie darunter an.
Logische Abstände erhalten die Darstellung in RTL. Eine Tastatur-Fokusmarkierung
ist vorhanden; die Karte enthält genau einen nativen Link statt verschachtelter
Buttons. Öffnen in einem neuen Tab wird im zugänglichen Namen angekündigt.
`noopener noreferrer` schützt den Kontext der weiterhin geöffneten Designer-Seite.

Alle sechs Sprachen sind berücksichtigt. Die bisherigen Spracheinstellungen,
Ziel-IDs, technische Gliederung und Produkt-/Kontoregeln bleiben erhalten.
Die neuen Kartenüberschriften verwenden `strong`, damit keine zusätzlichen
Inhaltsverzeichnis- oder Legacy-Referenzziele entstehen. Öffnen führt keine
Produktmutation aus; es bleibt eine explizite Navigation ins Handbuch.

Die 78 Handbuch-Inhaltsdateien wurden gegen ihre ursprünglichen Artikelobjekte
verglichen: Die Anleitungstexte sind unverändert. Nur die Herkunftsprüfsummen
wurden nach den zusätzlichen Designer-UI-Übersetzungsschlüsseln bewusst
aktualisiert. Historische Nachweise im Register werden nicht überschrieben.
Der Designer-CSS-Quellpfad gehört jetzt ebenfalls zum überwachten Quellumfang.

Prüfungen:

- 144 gezielte Tests für Dokumentation, Linkauflösung und Lokalisierung bestanden.
- Typprüfung und Designer-Produktionsbuild bestanden.
- 18 Browserfälle für sechs Sprachen und 1440/1024/390 Pixel bestanden; Ziel,
  zugänglicher Name, neuer Tab, Fokus, RTL und Überlauf geprüft.
- Desktop- und Mobile-Kartenausschnitte visuell geprüft; Bilder liegen unter
  `artifacts/docs-workspace/browser-results/` mit Präfix `handbook-card-`.
- Gemeinsame Dokumentationsprüfungen mit 136 Tests bestanden.

Die fünf separat offenen Fachprüfungen aus der Gesamtabnahme bleiben offen.
Es wurden keine nativen oder Backend-Szenarien erneut ausgeführt: Der Auftrag
ändert Linkdarstellung und Navigation. Der öffentliche Handbuchinhalt und
Company-Designs wurden nicht umgebaut.

Release-Auswirkung: `patch` für Designer/Dokumentation; VERSION bleibt 1.1.0.
Kein Projektcommit, Push, PR oder Publish.

Die 23 zuvor abgeschlossenen Inhaltsaufgaben behalten nach erneuter Prüfung
ihren Status mit einem neuen, ausdrücklich begrenzten Nachweis. Die fünf
weitergehenden Fachaufgaben werden dadurch nicht geschlossen.
