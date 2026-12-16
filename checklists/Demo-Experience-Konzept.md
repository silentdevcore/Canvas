# Konzept: PVAD ausprobieren

Stand: 2026-12-09. Vorschlag zur Abstimmung; keine Implementierungsfreigabe.

## 1. Ausgangslage

Grundlage sind die aktuellen Dateien unter `websites/PVAD.Demo/src/`, die Beispielassets und `SECURITY_AND_HOSTING.md`. Dieses Konzept ergänzt `Docs-Demo-Redesign.md`: Der dortige Umbau verbessert Darstellung und Navigation, dieses Konzept behandelt Nutzung und Inhalte.

Die öffentliche Galerie enthält sechs Beispiele. Der Beleg hat ein bearbeitbares Formular und eine HTML-Vorschau, erzeugt aber keine PDF-Datei. Die übrigen Beispiele zeigen überwiegend feste Tabellen, Diagramme, Listen oder Zustände. Das Spreadsheet-Beispiel führt keine echte Workbook-Dateiverarbeitung aus; der Viewer enthält keine eingebettete PDF-Laufzeit. „Code“ zeigt derzeit Beispielmetadaten statt eines vollständigen ausführbaren Integrationswegs. Downloads liefern illustrative JSON-Dateien. Import und Rich-Text-Migration sind geplant und ausgeblendet.

Folge: Besucher können sich orientieren, aber kaum eine echte Produktaufgabe abschließen oder ein brauchbares Ergebnis mitnehmen.

## 2. Zweck und Zielgruppen

Neuer öffentlicher Titel: **PVAD ausprobieren** / **Try PVAD**.

Versprechen: „Wähle ein Beispiel, ändere die Daten und prüfe das Ergebnis.“ Dieses Versprechen erst veröffentlichen, wenn die entsprechenden Abläufe tatsächlich funktionieren.

Die Seite erfüllt drei Aufgaben:

1. Interessenten prüfen ohne Einrichtung, ob PVAD ihre Aufgabe unterstützt.
2. Entwickler erhalten zusammenpassende Eingabedaten, Vorlage, Code und Ergebnis.
3. Bestehende Nutzer finden ein Ausgangsbeispiel für eigene Projekte.

Abgrenzung: Company erklärt Angebot und Nutzen; die Dokumentation erklärt Hintergründe und Verwendung; Demo lässt konkrete Abläufe ausprobieren. Der vollständige Designer bleibt das Werkzeug für eigene Projekte.

## 3. Aufbau der Startseite

1. Kurzer Einstieg mit einer direkt startbaren Leitdemo „Rechnung erstellen“.
2. Aufgabenwahl: „PDF erstellen“, „Vorlage gestalten“, „Tabelle berechnen“, „PDF prüfen“, „Datei übernehmen“, „Migration vergleichen“.
3. Drei geführte Einstiege: „Ich möchte das Ergebnis sehen“, „Ich möchte selbst bearbeiten“, „Ich möchte integrieren“.
4. Galerie mit Ergebnisvorschau, Aufgabe, konkreter Interaktion, benötigtem Zugang und verfügbaren Downloads.
5. Suche nach Aufgaben und Formaten; Filter nach Produkt und Art des Beispiels.

Keine leeren Kategorien oder nicht bedienbaren Produktkacheln. Nur tatsächlich verfügbare Abläufe als interaktive Demo anbieten. Statische Beispiele bleiben zugänglich, werden aber als „Beispiel ansehen“ bezeichnet. Keine öffentlichen internen Checklisten oder Entwicklungsstatus.

## 4. Einheitlicher Demo-Arbeitsbereich

- Oben: Aufgabe, erwartetes Ergebnis und ein kurzer Arbeitsauftrag.
- Links: kleine geführte Eingabe mit synthetischen Ausgangsdaten; komplexes JSON optional für Entwickler.
- Mitte: tatsächliches Ergebnis, beispielsweise PDF-Vorschau oder bearbeitbare Tabelle.
- Rechts beziehungsweise als Reiter: Anleitung, Hinweise und technische Details.
- Aktionen: „Erstellen/Aktualisieren“, „Zurücksetzen“, konkreter Download wie „PDF herunterladen“ und gegebenenfalls „Im Designer weiterarbeiten“.
- Entwickleransicht: vollständiger Quellcode, verwendete SDK-Version, Abhängigkeiten, Startbefehl und zusammengehöriges Beispielpaket.
- Auf kleinen Bildschirmen: Eingabe und Ergebnis als klar beschriftete Ansichten; Eingaben beim Wechsel erhalten.

Beispielablauf: Demo öffnen → Kundennamen ändern → Position ergänzen → Erstellen → PDF prüfen → PDF oder Beispielpaket herunterladen.

Downloads müssen zu den aktuellen Eingaben gehören. Ein vorab erzeugtes Muster ist ausdrücklich „Musterdatei“ und kein angeblich aktuelles Ergebnis. Kein JSON als Ersatz für einen beschrifteten PDF-/XLSX-Download.

## 5. Inhaltspaket und Priorität

| Priorität | Demo | Was Besucher tun | Ergebnis und Nutzen |
| --- | --- | --- | --- |
| 1 | Rechnung / Angebot | Empfänger, Positionen und Akzentfarbe ändern | Echte PDF erzeugen; zeigt Datenbindung, Tabellen und Summen |
| 1 | Mehrseitiger Bericht | Datensatz und Umfang wählen | PDF mit wiederholtem Tabellenkopf, Seitenzahlen und Umbrüchen |
| 1 | PDF prüfen und Formular ausfüllen | Mitgeliefertes PDF öffnen, suchen, zoomen und Formularfelder ändern | Bediente Viewer-Funktionen; gespeichertes Ergebnis nur soweit technisch unterstützt |
| 2 | Vorlage gestalten | Einen begrenzten Beispieltitel, Logo und Ausrichtung bearbeiten | Reale Dokumentdarstellung; Übergabe in den Designer erst nach geprüftem Übergabevertrag |
| 2 | Spreadsheet berechnen | Mengen und Preise in einem Beispiel ändern | Tatsächliche Formelberechnung und XLSX-Export über PVAD |
| 2 | CSV zu Bericht | Mitgelieferten CSV-Datensatz wählen und Spalten zuordnen | Importvorschau und daraus erzeugtes PDF; demonstriert eine vollständige Verarbeitungskette |
| 3 | Migration nachvollziehen | Ein geprüftes Provider-Beispiel auswählen | Quelle, konvertiertes Ziel, echte Diagnosen und Ergebnisvergleich |

Ergänzende spätere Inhalte: Serienbriefe, Gruppierungen und Master-Detail, Diagrammbericht, lange Texte und unterschiedliche Sprachen. PDF/A, Barrierefreiheit und E-Rechnungen nur mit tatsächlicher Implementierung und geeigneten Validierungsnachweisen demonstrieren; bloße Sichtprüfung genügt nicht.

Spreadsheet-Arbeiten und XLS bleiben nach bisheriger Entscheidung zurückgestellt. Die Tabelle beschreibt spätere Inhalte und hebt diese Zurückstellung nicht auf.

Migration zunächst als nachvollziehbares, vorab erzeugtes Beispielpaket. Eine ausführbare öffentliche Migration ist eine getrennte Erweiterung und darf bestehende Adminfreigaben nicht umgehen.

## 6. Vertrag für jedes Beispiel

Jede veröffentlichte Demo benötigt:

- Eine verständliche Aufgabe mit fachlichem Nutzen und zwei bis vier konkreten Arbeitsschritten.
- Einen vollständigen synthetischen Beispieldatensatz und eine passende Vorlage.
- Klarheit: interaktiv mit PVAD ausgeführt oder vorab erzeugtes Beispiel.
- Tatsächlich zusammengehörigen Code, Input und Ergebnis einschließlich Versionsangabe.
- Sichtbare Grenzen, etwa unterstützte Formate oder eingeschränkte Bearbeitung.
- Passenden Handbuchlink und technischen Referenzlink; keine pauschalen Links ohne Bezug.
- Verständliche Lade-, Fehler- und Leerzustände sowie einen Rücksetzweg.
- Geprüfte Tastaturbedienung, mobile Darstellung und funktionsfähige Downloads.

Nicht jedes Beispiel braucht jedes Produktfeature. Eine kleine abgeschlossene Aufgabe ist besser als eine scheinbar vollständige, aber nicht bedienbare Oberfläche.

## 7. Technischer Weg und Zugang

Zuerst ermitteln, welche vorhandenen PVAD-Komponenten und Ausführungspfade sich wiederverwenden lassen. Keine zweite Berechnungs-, PDF- oder Importengine nur für die Demo bauen.

Lokaler Prototyp zuerst; ein Cloudanbieter ist weiterhin offen. Statische Beispieldateien und vorab erzeugte echte Ergebnisse funktionieren ohne Cloud. Serverseitige interaktive Ausführung benötigt später eine bewusst eingerichtete Demo-Laufzeit. Bestehende Hostingregeln erlauben im aktuellen MVP keine Live-PDF-Erzeugung, Uploads oder Live-Migration; diese Regeln bei einer späteren Umsetzungsentscheidung ausdrücklich weiterentwickeln.

Vorschlag zum Zugang: mitgelieferte synthetische Beispiele öffentlich ausprobieren; eigene Projekte und dauerhafte Speicherung im Account/Designer. Das ist noch keine Entscheidung zur Lizenzierung. Eine öffentliche Ausführung braucht einen begrenzten, gesonderten Demo-Zugang; bestehende Rollen- und Lizenzprüfungen bleiben wirksam. Insbesondere Privatkonto-Importbeschränkungen und die Adminfreigabe für Migration nicht durch Deep Links umgehen.

Zum Start keine eigenen Datei-Uploads und keine beliebige Codeausführung. Nur ausgewählte Beispiele und validierte Parameter ausführen. Für eine spätere Serverausführung Laufzeit-, Größen- und Parallelitätsgrenzen sowie Aufräumen temporärer Ergebnisse festlegen. Spätere Uploads benötigen zusätzlich eine eigene Entscheidung über Verarbeitung und Aufbewahrung.

Bestehende `#demo/<id>`-Links erhalten oder gezielt auf passende Nachfolger führen. Neue Beispielpakete aus einer gemeinsamen Quelle erzeugen und gegen die verwendete PVAD-Version prüfen, damit Code, Screenshots und Downloads nicht auseinanderlaufen.

## 8. Umsetzungsvorschlag in sechs Schritten

1. Inhalte und Technik prüfen: vorhandene Beispiele bewerten, echte Ausführungspfade untersuchen und erste drei Demos verbindlich abgrenzen. Ergebnis: Machbarkeitsmatrix mit offenen Abhängigkeiten.
2. Eine Startseite und einen Demo-Arbeitsbereich als klickbaren Entwurf zeigen und abstimmen.
3. Rechnung als vollständigen lokalen Prototyp umsetzen: Daten ändern, echte PDF erzeugen, anzeigen und herunterladen. Technische Wiederverwendung und Zugangsmodell dabei belegen.
4. Mehrseitigen Bericht und PDF-Viewer ergänzen; alle drei Beispiele samt Code und Anleitung ausarbeiten.
5. Navigation, Suche, Beispielpakete, Dokumentationsverweise und gegebenenfalls geprüfte Designer-Übergabe vervollständigen. Alte Links absichern.
6. Fachliche Ergebnisse, Downloads, Rollen, Tastatur, Mobilansicht und Fehlerzustände prüfen; Freigabe für eine spätere Bereitstellung getrennt behandeln.

Das ergibt eine erste nützliche Version mit drei vollständigen Demos. Spreadsheet, Dateiimport und ausführbare Migration sind danach eigene Ausbauschritte.

## 9. Erfolg und offene Entscheidungen

Abnahme der ersten Version: Ein neuer Besucher kann eine Rechnung ohne Dokumentationssuche verändern und als echte PDF herunterladen; ein Entwickler kann das zugehörige Paket mit den angegebenen Schritten ausführen. Bericht und Viewer zeigen reale Produktfunktionen. Keine sichtbare Hauptaktion führt lediglich zu Metadaten oder einer Funktionsankündigung.

Offen zur Abstimmung:

1. Drei Startdemos wie vorgeschlagen: Rechnung, mehrseitiger Bericht und PDF-Viewer?
2. Öffentliche Nutzung mit mitgelieferten Daten ohne Anmeldung als gewünschtes Ziel?
3. Oberfläche Deutsch und Englisch, mit gemeinsamer Beispieldatenbasis und lokalisierten Anleitungen?

Vor einem konkreten Implementierungsplan Machbarkeit, Demo-Zugang und Hostingvertrag klären. Keine Produktions-Cloudentscheidung ist für das Konzept oder den lokalen Entwurf erforderlich.

## 10. Review und Ergänzungen — 2026-12-09

Prüfung des Konzepts gegen den aktuellen Code. Die Abschnitte 1–9 bleiben unverändert; dieser Abschnitt ergänzt sie.
Weiterhin keine Implementierungsfreigabe.

### 10.1 Korrekturen zum Stand

- **Produktname:** „PVAD ausprobieren“ / „Try PVAD“ – die übrigen Seiten (Company, Account, Admin) verwenden „PVADE“.
  Einheitlich festlegen.
- **Abschnitt 1 ist teilweise überholt:** Der Reiter „Code“ heißt seit U-01 (`Websites-Review-AI-Handoff.md`,
  Abschnitt 8) „Data“ und kennzeichnet den Inhalt als illustrativen Deskriptor.
- **Beispielbestand:** `websites/PVAD.Demo/public/examples` enthält acht Ordner, öffentlich sind sechs Beispiele.
  Festlegen, was mit den übrigen geschieht.

### 10.2 Vorhandene Technik, die in Schritt 1 ausdrücklich geprüft werden sollte

- PDF-Viewer des Designers: `pvad-designer/src/features/pdf-viewer/PdfViewer.tsx` (pdf.js-Worker).
- API-Wege: `/api/pvad/v1/pdf`, `/api/pvad/v1/pdf/compliance/validate`, `/api/pvad/v1/pdf/e-invoices`.
- Designer-Übergabe aus dem Account: `auth/designer-handoff` (`websites/PVAD.Account/src/api.ts`).
- Vorhandene Beispielpakete mit `input.json`, `output.json`, `source.js` (z. B. `booking-receipt`).

Ob und unter welchen Rechten diese Wege für eine öffentliche Demo nutzbar sind, ist offen und Teil der
Machbarkeitsmatrix.

### 10.3 Zwischenstufe ohne neue Hostingregeln

Echte PDF-Ergebnisse beim Bauen der Demo-Seite mit der echten PVAD-Engine erzeugen und statisch ausliefern. Das ist
echt, versionsgleich und vereinbar mit `SECURITY_AND_HOSTING.md` (keine Live-PDF-Erzeugung im MVP). Es genügt für
„Ergebnis ansehen“, Beispielpaket und Vorschaubilder. Erst „eigene Daten ändern und neu erzeugen“ braucht eine
Demo-Laufzeit. Vorschlag: als eigene Stufe zwischen Schritt 2 und 3 aufnehmen.

### 10.4 Fehlende Festlegungen

| # | Thema | Offene Frage |
| --- | --- | --- |
| 1 | Erfolgsmessung | Die Company-Seite sagt zu, keine optionale Analyse zu laden. Wie wird Erfolg ohne Tracking erkannt (z. B. serverseitige Download-Zähler ohne Personenbezug, freiwilliges „War das hilfreich?“)? |
| 2 | Datenschutz der Eingaben | Besucher können echte Namen eingeben. Bei serverseitiger Erzeugung: keine Speicherung, kein Logging von Inhalten, Aufbewahrung des Ergebnisses. |
| 3 | Missbrauchsschutz | Rate-Limits, Größen- und Parallelitätsgrenzen, Bot-Schutz für öffentliche Ausführung ohne Anmeldung. |
| 4 | Kennzeichnung | Erhalten öffentlich erzeugte PDFs ein Wasserzeichen „Demo“? Produkt- und Lizenzentscheidung. |
| 5 | Übergang | Was folgt nach der Demo: Trial starten, Account, „Im Designer weiterarbeiten“? Anschluss an den vorhandenen Trial-Hinweis. |
| 6 | Ausfallverhalten | Ist die Laufzeit nicht erreichbar: klar gekennzeichnete Musterdatei statt Fehlerseite. |
| 7 | Pflege | Zuständigkeit bei neuen Releases; Anbindung an `product-metadata/documentation-maintenance.json` (Änderungen an `demoData.js` machen heute 28 Doku-Aufgaben ungültig). |
| 8 | Ergebnisprüfung | Erzeugte PDFs automatisch gegen Referenzergebnisse prüfen, damit Code, Vorschau und Download nicht auseinanderlaufen. |
| 9 | Ladezeit | pdf.js erst laden, wenn eine Demo es braucht; Budget für die Startseite festlegen. |
| 10 | Barrierefreie Ergebnisse | Nicht nur die Seite, auch die erzeugten PDFs prüfen (Tags, Lesereihenfolge) – oder ausdrücklich als Grenze nennen. |

### 10.5 Zusätzliche Ideen

Vorhandene Stärken zeigen:

- **Sprachumschalter in der Rechnung:** dieselbe Rechnung auf Arabisch/Hebräisch (rechts nach links) oder mit
  chinesischen Zeichen erzeugen. Die mehrsprachige PDF-Unterstützung mit eingebetteten Schriften ist bereits vorhanden.
- **Belastungsproben als Schalter:** „sehr langer Text“, „150 Positionen“, „leere Felder“ – zeigt Seitenumbrüche,
  wiederholte Tabellenköpfe und Summen unter realen Bedingungen.
- **„Als E-Rechnung“ / „PDF/A prüfen“** über die vorhandenen Prüfwege, mit dem echten Prüfbericht als Ergebnis
  (erfüllt die Forderung aus Abschnitt 5 nach echten Validierungsnachweisen).

Verständnis:

- **Datenbindung sichtbar:** Ein Feld im Ergebnis markiert das zugehörige Datenfeld in der Eingabe und umgekehrt.
- **Vorher/Nachher bei Migration:** Quelle und PVADE-Ergebnis nebeneinander, Diagnosen an der betroffenen Stelle.

Entwickler:

- **Dieselbe Demo als C#-, JavaScript- und curl-Beispiel**, gefüllt mit den aktuellen Eingaben, mit „Kopieren“.
- **Beispielpaket als ZIP** mit README, fester SDK-Version und Startbefehl; im Build automatisch ausgeführt.

Teilen und Weiterarbeiten:

- **Teilbarer Link:** Eingabezustand im Link, keine Speicherung auf dem Server.
- **„Im Designer öffnen“** mit vorgeladener Vorlage über die vorhandene Designer-Übergabe; Anmeldung und
  Rechteprüfung bleiben.

Kleinigkeiten:

- Galerie-Vorschaubilder aus den echten Ergebnissen statt Icons.
- Jede Demo zeigt deutlich „Live erzeugt“ oder „Musterdatei“.

### 10.6 Empfehlung

- Schritt 1 (Machbarkeitsmatrix) um 10.2, die Zwischenstufe 10.3 und die Festlegungen 10.4 (Nr. 1–4) erweitern.
- Aus 10.5 zuerst: Sprachumschalter, Belastungsproben und teilbarer Link – wenig Aufwand, zeigen echte Stärken.
- Zu den offenen Fragen in Abschnitt 9: (1) Rechnung, Bericht, Viewer – ja. (2) Öffentlich ohne Anmeldung – als
  Ziel ja, zunächst mit beim Bauen erzeugten echten Ergebnissen. (3) Sprache – mit Englisch beginnen (die Demo ist
  heute englisch), Texte so anlegen, dass Deutsch ohne Umbau folgt.
