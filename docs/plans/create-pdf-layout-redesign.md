# Create PDF: Layout und Favoriten

Stand: 2026-11-28. Status: Schritte 1–11 umgesetzt und lokal geprüft.
Entwurfsvergleich und dokumentierte Unterschiede: [Abnahmebericht](create-pdf-layout-acceptance.md).

## Vereinbartes Ziel

Den freigegebenen visuellen Entwurf schrittweise auf den bestehenden PDF-Editor
übertragen: mehr Platz für das Dokument, eine übersichtliche Werkzeugleiste,
kompakte Elementauswahl und passende Eigenschaften zum ausgewählten Element.
PVADE-Farben und bestehende Funktionen bleiben erhalten.

![Freigegebener Layoutentwurf](../design/create-pdf-layout-concept.png)

Das Bild ist eine Gestaltungsreferenz. Die darin fehlenden Favoriten werden wie
anschließend vereinbart direkt unter der Suche ergänzt. Das Beispieldokument im
Bild ist kein neues Standarddokument und wird nicht automatisch angelegt.

## Geplanter Aufbau

| Bereich | Umsetzung |
| --- | --- |
| Navigation | Im Create-PDF-Arbeitsbereich standardmäßig eine schmale Symbolleiste; bei Bedarf ausklappbar. Andere PDF-Werkzeuge behalten ihre Navigation. |
| Kopf und Werkzeugleiste | Dokumentname und Speicherstatus klar anzeigen. Rückgängig/Wiederholen, Seitenansicht, Design/Vorschau/Code und erlaubte Exportaktionen verständlich gruppieren. Seltene Aktionen in ein beschriftetes Menü verschieben. |
| Linke Seite | Suche, Favoriten und kompakte Elementgruppen. Elemente, bestehende Inhaltsbibliothek und Seitenverwaltung bleiben erreichbar. |
| Arbeitsfläche | Dokument im Mittelpunkt. „Seite einpassen“ zeigt die vollständige Seite ohne horizontales Scrollen; manueller Zoom und Scrollen bleiben möglich. |
| Rechte Seite | Ohne Auswahl: Seiteneinstellungen. Mit Auswahl: Eigenschaften des Elements. Häufige Einstellungen zuerst, erweiterte Einstellungen einklappbar. |
| Status | Aktuelle Seite, Seitenzahl, Papierformat und Ausrichtung kompakt anzeigen. |

Die vorhandenen Übergänge zwischen Design, Vorschau und Code werden verwendet.
Ein Wechsel darf weder einen neuen Entwurf erzeugen noch Dokumentänderungen,
Template-ID oder den bestehenden Speicherzustand verlieren.

## Favoriten ausdrücklich erhalten

```text
Element suchen …

⭐ Favoriten
[Text] [Bild] [Tabelle]

Alle Elemente
Text                      ★
Rich Text                 ☆
Bild                      ★
Tabelle                   ★
```

- Favoriten stehen direkt unter der Suche als kompakte, beschriftete Zugriffe.
- Der Stern an einem Element fügt es hinzu oder entfernt es. Diese Aktion fügt
  nicht gleichzeitig ein Element ins Dokument ein und startet keinen Drag.
- Ein Klick auf den Favoriten verwendet dieselbe Einfüge- oder Zeichenaktion wie
  die vollständige Elementliste; Drag-and-drop bleibt nutzbar.
- Suche und vorhandene Dokumentmodus-Filter gelten auch für Favoriten. Die
  bestehenden Elementgruppen bleiben vollständig zugänglich.
- Ein leerer Bereich erklärt kurz, wie man Favoriten über den Stern hinzufügt.
- Laden, fehlgeschlagenes Speichern und Offline-Zustand bleiben erkennbar.
- `useElementFavorites` und die bestehende API bleiben die gemeinsame Quelle.
  Benutzerwechsel, Cache-Trennung und Rücknahme fehlgeschlagener Änderungen
  bleiben erhalten. Keine neue Favoriten-API und keine Schemaänderung.

## Umsetzung in fünf Schritten

- [x] **1. Ausgangszustand und Layoutgerüst:** bestehende Editor- und
  Favoritenprüfungen erfassen; Navigation, Kopfbereich und drei Arbeitsbereiche
  aufbauen. Die PDF-Variante gezielt abgrenzen, damit Word und andere Werkzeuge
  keine unbeabsichtigten Layoutänderungen erhalten.
- [x] **2. Arbeitsfläche und Werkzeugleiste:** Seitenansicht automatisch an den
  verfügbaren Bereich anpassen. `ResizeObserver` berücksichtigt Panelgrößen und
  Seitenausrichtung. Manueller Zoom bleibt bestehen, bis „Seite einpassen“ erneut
  gewählt wird. Dokumentkoordinaten, Größen und gespeicherte Einheiten bleiben
  unverändert. Seltene Dokumentaktionen übersichtlich ins Menü einordnen.
- [x] **3. Elemente und Favoriten:** kompakte Elementzeilen und Favoritenzugriffe
  ergänzen; Sternaktionen, Suche, Drag-and-drop und bestehende Inhaltsbibliothek
  über die vorhandenen Handler anbinden. Bestehende Favoriten nicht ersetzen.
- [x] **4. Kontextabhängige Eigenschaften:** zwischen Seite und Element klar
  wechseln. Textformatierung und andere häufige Eigenschaften voranstellen,
  erweiterte Optionen einklappen. Ebenen, Mehrfachauswahl und gemeinsame Elemente
  weiterhin zugänglich halten.
- [x] **5. Prüfung und Abschluss:** gezielte Interaktions- und Browserprüfungen,
  Screenshots und Build ausführen. Tatsächlichen Versionsimpact und Release-Text
  anhand der fertigen Umsetzung festlegen.

Nach jedem Schritt muss der Editor benutzbar bleiben. Neue Präsentationsbausteine
werden aus `SimplePvadSurface` herausgelöst, soweit es die Änderung vereinfacht;
Canvas-, Dokument- und Speichermodelle werden dabei weiterverwendet.

## Betroffene Stellen

- `pvad-designer/src/pages/CreatePage.tsx`: vorhandene Ansichten und Dokumentzustand.
- `pvad-designer/src/components/Layout/PdfLayout.tsx`: Navigation im Arbeitsbereich.
- `pvad-designer/src/components/Editor/SimplePvadSurface.tsx`: Werkzeugleiste,
  Elementauswahl, Arbeitsfläche und Eigenschaften; bei Bedarf kleinere Bausteine.
- `pvad-designer/src/hooks/useElementFavorites.ts`: bestehendes Verhalten bewahren.
- `pvad-designer/src/styles/editor.css` und gezielt benötigte Layoutstile.
- Bestehende Übersetzungskataloge: neue Beschriftungen in allen sechs Sprachen;
  keine fest eingebauten deutschen Texte im Produktcode. RTL berücksichtigen.

## Abnahme

| Prüfung | Erwartetes Ergebnis |
| --- | --- |
| Desktop, etwa 1440 × 900 und 1280 × 800 | Hauptaktionen sichtbar; vollständige Seite bei „Seite einpassen“ ohne horizontales Scrollen; Panels unabhängig bedienbar. |
| Zoom und Interaktion | Einfügen, Zeichnen, Verschieben, Größenänderung, Auswahl und Rückgängig/Wiederholen funktionieren auch nach Zoom und Panelwechsel korrekt. |
| Favoriten | Hinzufügen/Entfernen, Wiederladen, Suche, Benutzerwechsel und Speicherfehler funktionieren; Sternaktionen erzeugen kein Dokumentelement. |
| Dokumente | Umbenennen, Autosave, Öffnen/Speichern von Projekten, Versionieren, Veröffentlichen und Seitenoperationen bleiben funktionsfähig. |
| Ansichten und Rechte | Wechsel Design/Vorschau/Code erhält den Entwurf. Konto- und Rollenrechte gelten für sichtbare Aktionen und ihre Handler unverändert. |
| Zugänglichkeit | Tastatur, Fokus, verständliche Icon-Beschriftungen und aktive Zustände prüfen. Meldungen blockieren keine Bedienelemente. |
| Kleine Bildschirme und Sprachen | Bestehenden Hinweis für mobile visuelle Bearbeitung erhalten; keine neue mobile Editor-Freigabe behaupten. Lange Texte und RTL prüfen. |

Gezielte bestehende Tests erweitern, anschließend Typecheck und Produktionsbuild
ausführen. Ein verbundener Browser-/API-Lauf prüft die tatsächlich umgebauten
Arbeitsabläufe vor dem Abschluss; synthetische UI-Antworten allein werden nicht
als vollständiger Nachweis für Speichern und Export gewertet.

## Arbeitsorganisation und Abhängigkeiten

Branch: `feature/create-pdf-workspace-redesign`.
Separates Arbeitsverzeichnis: `.worktrees/create-pdf-workspace-redesign` unter
dem bisherigen Repository. Dieses Verzeichnis im Editor öffnen, um dort mit
dem neuen Branch zu arbeiten; das bisherige Verzeichnis bleibt auf seinem Branch.

Der Branch wurde auf `b00700be` angelegt und vor Beginn der Layoutarbeit per
Fast-forward auf `f129ec25` aktualisiert. Dieser separate Commit enthält die
abgeschlossenen Passwort-Reset- und Rechtstext-Korrekturen.
Der zugrunde liegende Lizenzierungs-PR #217 ist noch offen. Vor einem späteren
eigenständigen PR nach `develop` den Basisstand aktualisieren beziehungsweise die
Abhängigkeit auflösen; keinen zweiten Lizenzierungsumfang als UI-Änderung ausgeben.

Die Account-Korrekturen sind damit eine separat abgeschlossene Grundlage und
kein Teil der folgenden Layoutumsetzung. Die persönlichen Änderungen an
`PVAD.sln` und `.vscode/` bleiben im bisherigen Arbeitsverzeichnis; sie werden
nicht als Voraussetzung des neuen Layouts übernommen.

Plan und Referenzbild wurden vor der UI-Umsetzung separat committed.
Die UI-Umsetzung und Abschlussprüfung liegen uncommitted in diesem Branch vor.
Ein Push oder weiterer PR wurde nicht durchgeführt.

## Umsetzung: Schritt 1

Die PDF-Arbeitsansicht startet mit eingeklappter, separat gespeicherter
Navigation. Kopfbereich und drei Arbeitsbereiche sind kompakter; andere
PDF-Werkzeuge behalten ihre bisherige Navigation. Die bisherige
Favoritenfunktion bleibt erhalten. Automatisches Scrollen zur aktiven
Seitenminiatur bleibt in der PDF-Arbeitsansicht auf die Miniaturleiste begrenzt.

Validierung für Schritt 1: 33 Unit-Tests, 24 Desktop-/Mobile-Browserprüfungen,
Typecheck, Produktionsbuild und 29 Versionierungsprüfungen erfolgreich. Die
Interaktionsprüfungen decken Navigation, Hauptaktionen und Favoriten ab. Die Browserprüfungen verwenden synthetische API-Antworten; sie
ersetzen keine verbundene Prüfung von Speichern oder Export. Die kompakte Favoritendarstellung und der neue Eigenschaftenbereich wurden
anschließend in den Schritten 3 und 4 ergänzt.

## Umsetzung: Schritt 2

Die Desktop-PDF-Ansicht ab 1025 px Breite nutzt die verfügbare Fensterhöhe.
Werkzeuge, Eigenschaften und die vergrößerte Dokumentseite scrollen unabhängig;
Kopfbereich und Seitenminiaturen bleiben erreichbar. „Seite einpassen“
berücksichtigt die tatsächliche Größe des Dokumentbereichs über einen
`ResizeObserver`, einschließlich Navigationswechsel und Seitenausrichtung.
Die Dokumentmaße und gespeicherten Elementkoordinaten bleiben unverändert.

Zoomtasten und Tastenkürzel beenden die automatische Anpassung. Der manuelle
Zoom bleibt bei Größen- und Seitenwechseln erhalten, bis erneut „Seite einpassen“
gewählt wird. Die bisherigen Word- und mobilen Bearbeitungsregeln bleiben
bestehen. Die automatische Anpassung ist für die Desktop-Ansicht vorgesehen.

Das vorhandene, jetzt beschriftete Menü „Designaktionen“ bündelt Projekt
öffnen/speichern, Suchen/Ersetzen, Codeexport und Hilfe sowie die bisherigen
Vorlagenaktionen. Berechtigungen und Aktionshandler bleiben bestehen.
Neue Beschriftungen sind in allen sechs Sprachen vorhanden.

Release-Impact der zusammengehörigen Layoutverbesserung: Minor. Es werden keine
API- oder Datenformate geändert. Verbundene Speicher- und Exportabnahme bleibt
Teil von Schritt 5.

Validierung für Schritt 2: 36 Unit-Tests und 25 Browserprüfungen erfolgreich;
eine Desktop-Zoomprüfung wird im mobilen Profil bewusst übersprungen.
Zusätzliche Browserprüfung für alle sechs Sprachen einschließlich RTL
erfolgreich. Typecheck, Produktionsbuild und 29 Versionierungsprüfungen
erfolgreich. Browserdaten sind synthetische API-Antworten; produktives
Speichern und Export wurden damit nicht nachgewiesen.

## Umsetzung: Schritt 3

Die PDF-Elementauswahl verwendet kompakte, beschriftete Zeilen. Erläuterungen
bleiben für Screenreader und über den Tooltip verfügbar. Favoriten stehen
direkt unter der Suche; ein leerer Bereich erklärt die Sternaktion. Wenn Suche
oder Dokumentmodus alle Favoriten ausblenden, erscheint ein eigener Hinweis.
Die vorhandenen einklappbaren Gruppen, Suchregeln und Inhaltsbibliothek bleiben
bestehen. Word verwendet weiterhin die bisherige Kartendarstellung.

Favoriten verwenden unverändert `useElementFavorites` und die vorhandene API,
einschließlich Cache-Trennung, Warteschlange und Rücknahme bei Speicherfehlern.
Sterne und Einfügeaktionen bleiben getrennte Schaltflächen. Klick, Tastatur
und Drag-and-drop verwenden die vorhandenen Handler.

Die gezielte Browserprüfung bestätigt Suche über Beschreibungstext, Sternaktionen
per Tastatur ohne Einfügen, Einfügen durch Drag-and-drop aus den Favoriten,
Rücknahme bei HTTP-Fehler und Favoriten nach erneutem Laden. Die neuen
Leerzustandstexte sind in allen sechs Sprachen vorhanden.

Validierung für Schritt 3: 36 Unit-Tests und 26 Browserprüfungen erfolgreich;
zwei Desktop-Interaktionsprüfungen werden im mobilen Profil bewusst
übersprungen. Typecheck, Produktionsbuild und 29 Versionierungsprüfungen
erfolgreich. Die Browserprüfungen verwenden synthetische API-Antworten;
verbundene Speicher- und Exportabnahme bleibt Teil von Schritt 5.

## Umsetzung: Schritt 4

Der PDF-Eigenschaftenbereich zeigt ohne Auswahl weiterhin die aktuelle Seite.
Bei Text stehen Inhalt und Typografie vor Position und Layout. Bei Bildern
stehen Quelle und Einpassung oben; Zuschnitt und Fokuspunkt sind einklappbar.
Die vorhandenen Eingaben, Sprachbezüge und Änderungsfunktionen werden
weiterverwendet. Word behält die bisherige Reihenfolge und Darstellung.

`InspectorGroup` stellt native, per Tastatur bedienbare Klappbereiche bereit.
Layout ist zunächst geöffnet; Struktur und Validierung, Darstellung sowie
Sichtbarkeit und Metadaten beginnen eingeklappt. Erweiterte Dokumentoptionen
sind in der Seitenansicht gruppiert. Die Steuerelemente bleiben beim Einklappen
eingebunden. Beim Wechsel der Auswahl oder beim Öffnen des Eigenschaften-Tabs
scrollt der PDF-Bereich nach oben. Der Ebenen-Tab bleibt dabei separat bedienbar.

Mehrfachauswahl erhält einen Hinweis zur Anzahl ausgewählter Elemente; die
bestehenden Ausrichtungs- und Ebenenaktionen bleiben erhalten. Seit Schritt 7 lassen sich die Seiteneinstellungen ohne Aufheben der Auswahl
öffnen. Gemeinsame Elemente und
lokalisierte Dokumenteigenschaften bleiben über ihre bisherigen Bereiche
erreichbar. Neue Gruppentitel sind in allen sechs Sprachen vorhanden.

Validierung für Schritt 4: 36 Unit-Tests und 27 Browserprüfungen erfolgreich;
drei Desktop-Interaktionsprüfungen werden im mobilen Profil bewusst
übersprungen. Die neue Prüfung deckt Textinhalt, Schriftgröße, Position,
Bild-Einpassung, Klappbereiche per Tastatur, Ebenen, Mehrfachauswahl,
Sprachwechsel und Word ab. Typecheck, Produktionsbuild und 29
Versionierungsprüfungen erfolgreich. Browserdaten sind synthetische
API-Antworten; die verbundene Speicher- und Exportabnahme folgte anschließend in Schritt 5.

## Abschlussprüfung: Schritt 5

Reproduzierbarer verbundener Lauf:

```bash
node tools/native-licensing/connected-account-browser.mjs
```

Der vorhandene Testhost startet eine separate PostgreSQL-Datenbank, echte API,
Account und Designer mit synthetischen Privat- und Firmenkonten. Es werden keine
API-Antworten ersetzt und keine bestehenden lokalen Benutzer oder Dokumente
verändert. Temporäre Signierschlüssel und Testcontainer gehören ausschließlich
diesem Lauf. Produktionsbetrieb und Produktionsschlüssel bleiben davon getrennt.

Die zusätzliche Szenariodatei
`tools/native-licensing/designer-workspace-scenario.mjs` prüft Eigenschaften,
Verschieben und Größenänderung bei Zoom, Favoriten und Drag-and-drop,
Rückgängig/Wiederholen, echtes erneutes Laden, Seitenoperationen und beim
Firmenkonto den PVADP-Download mit anschließendem Öffnen. Der bestehende Lauf
prüft weiterhin Versionieren, Veröffentlichen, PDF-Download und Codeausführung.
PDF-Downloads werden zusätzlich geparst.

Status: verbundene Prüfung erfolgreich; Ergebnis und Bereinigungsnachweis siehe unten.

Im ersten verbundenen Lauf wurde ein bestehender Autosave-Statusfehler sichtbar:
Nach schnell aufeinanderfolgenden, sich aufhebenden Änderungen blieb
„Ungespeicherte Änderungen“ stehen, obwohl kein Unterschied zum gespeicherten
Stand mehr vorlag. `useDesignerTemplateAutosave` stellt in diesem Fall den
Status wieder her, sofern kein Speichervorgang läuft und kein Konflikt oder
Zugriffsfehler offen ist. Der Regressionstest schlug vor der Korrektur fehl;
Tests für den ausstehenden Schreibvorgang und den Konfliktfall bleiben erhalten.
Der fehlgeschlagene Lauf ist separat unter
`artifacts/connected-account-browser/1795869221251-de788bac/` dokumentiert und
wird nicht als bestandene Abnahme gezählt. Sein Bereinigungsnachweis bestätigt
entfernte Testschlüssel, Builddateien und Testcontainer sowie unverändertes
Quellvertrauen und reguläre Lizenzierungs-Builddateien.

### Erfolgreiche lokale Abnahme

Der wiederholte verbundene Lauf
`artifacts/connected-account-browser/1795869675795-42990b49/` besteht mit
17 Prüfpunkten für das Privatkonto und 18 für das Firmenkonto. Die API-Antworten
sind echt; beide Konten verwenden dieselbe überarbeitete Designer-Oberfläche.

| Nachweis | Ergebnis |
| --- | --- |
| Echte API und PostgreSQL | Zwei gespeicherte Dokumente, zwei veröffentlichte Versionen und zwei bearbeitete Code-Arbeitsbereiche |
| Bearbeitung und Wiederöffnen | Text, Schriftgröße, Position, Zoom, Favoriten, Verschieben, Größenänderung und Seitenoperationen erfolgreich |
| Ausgabe | PDF-Download für beide Konten erfolgreich; Dateien mit PDF-Parser geprüft |
| Projektdatei | Firmenkonto: PVADP heruntergeladen, eine anschließende Änderung gespeichert und durch erneutes Öffnen der Datei korrekt ersetzt |
| Rücknahme und Status | Rückgängig/Wiederholen erfolgreich; aufgehobene Änderungen zeigen wieder „Gespeichert“ |
| Bereinigung | Testschlüssel, isolierter Build und eigene Container entfernt; Quellvertrauen und reguläre Lizenz-Builddateien unverändert |

Abschließende gezielte Tests: 48 Unit-Tests, 27 UI-Browserprüfungen und
31 Werkzeug-/Versionierungsprüfungen erfolgreich. Drei Desktop-Prüfungen
werden im mobilen Profil bewusst übersprungen. Typecheck und Produktionsbuild
erfolgreich. UI-Protokolle und vorher/nachher Autosave-Testnachweis liegen unter
`artifacts/create-pdf-workspace/final/`; verbundener Bericht und Screenshots
im oben genannten Laufverzeichnis.

Das ist eine lokale Entwicklungsabnahme mit synthetischen Konten und temporären
Testschlüsseln. Cloud-Bereitstellung, Produktionsschlüssel und Produktionsbetrieb
waren nicht Teil dieser Designer-Änderung.

## Restarbeiten zur vollständigen Übertragung des Entwurfs

Diese Liste konkretisiert die nach der ersten lokalen Abnahme besprochenen
Abweichungen vom Referenzbild. Die bestandenen Prüfungen oben belegen den
bisherigen Funktionsumfang; sie belegen keine vollständige Umsetzung des Bildes.
Der Status der weiteren Punkte ist in den folgenden Kontrollkästchen vermerkt.

- [x] **6. Lineale:** horizontales und vertikales Lineal mit Nullpunkt an der
  Dokumentseite, Anzeige in der gewählten Einheit sowie korrekter Anpassung an
  Zoom, Scrollposition, Seitengröße und Ausrichtung. Dokumentkoordinaten und
  gespeicherte Maße bleiben unverändert. Verschiebbare Hilfslinien sind eine
  spätere Erweiterung und kein Bestandteil dieser ersten Lineal-Umsetzung.
- [x] **7. Seite und Element:** rechts eine klare Umschaltung „Seite | Element“
  vorsehen. Seiteneinstellungen lassen sich öffnen, ohne die Elementauswahl
  aufzuheben; beim Zurückwechseln bleiben Auswahl und Eingaben erhalten.
  Ohne Auswahl ist „Seite“ sinnvoll aktiv. Erst wenn dieser Zugang funktioniert,
  das zusätzliche Zahnrad neben dem PDF-/Word-Umschalter entfernen. Ebenen und
  lokalisierte Eigenschaften bleiben erreichbar.
- [x] **8. Werkzeugleiste:** „Design | Vorschau | Code“ zusammen gruppieren.
  Wechsel erhalten Dokument, Template-ID und Speicherzustand. Einen direkten
  PDF-Export nur im Rahmen der bestehenden Konto-/Rollenrechte anbieten und
  vorhandene Exporthandler wiederverwenden. Word bleibt erreichbar.
- [x] **9. Seitenverwaltung links:** eigener Bereich beziehungsweise Tab
  „Seiten“ mit Miniaturen. Auswahl, Hinzufügen, Duplizieren, Löschen und
  Reihenfolge über die bestehenden Handler erhalten. Die bisherige untere
  Miniaturleiste erst nach gleichwertiger Prüfung der linken Verwaltung
  ersetzen. Elemente, Favoriten und Inhaltsbibliothek bleiben zugänglich.
- [x] **10. Statuszeile:** aktuelle Seite, Seitenzahl, Papierformat und
  Ausrichtung unten kompakt anzeigen. Angaben reagieren auf Seitenwechsel und
  unterschiedliche Seitenlayouts und bleiben bei Zoom und Panelwechsel sichtbar.
- [x] **11. Erneute Abnahme:** tatsächliche Oberfläche mit dem Referenzbild und
  dieser Liste vergleichen; Abweichungen ausdrücklich dokumentieren. Neue
  Interaktionen, Tastatur/Fokus, alle sechs Sprachen einschließlich RTL,
  bestehende mobile Einschränkungen sowie Speichern/Wiederöffnen/Export mit
  echtem Backend prüfen. Erst danach die Entwurfsumsetzung als vollständig
  abgeschlossen kennzeichnen.

Favoriten bleiben direkt unter der Elementsuche erhalten. Die dekorative
Beispielrechnung im Entwurf wird nicht zum automatischen Standarddokument.
Die Reihenfolge 6–10 ist die vorgemerkte Arbeitsreihenfolge; Punkt 11 ist die
gemeinsame Abschlussprüfung. Diese Planergänzung ändert noch keine Oberfläche
und führt keinen Commit, Push oder PR aus.

## Umsetzung: Schritt 6 – Lineale

Horizontales und vertikales SVG-Lineal stehen am Dokumentbereich. Ihre
Nullpunkte folgen der Dokument-Koordinatenfläche; sichtbare Teilstriche werden
aus den vorhandenen Einheitenfaktoren und dem Zoom ohne Koordinatenrundung
berechnet. Skalen passen sich an Scrollposition, verfügbare Fläche, Seitengröße
und Ausrichtung an. Die gewählte Einheit wird in der Ecke angezeigt.

`DocumentRulers` ist ein eigener Darstellungsbaustein; `documentRulerTicks`
berechnet nur die sichtbaren Teilstriche mit angepassten Abständen. Die Lineale
nehmen keine Zeigerereignisse entgegen, verändern keine Dokumentdaten und
führen keine Hilfslinien ein. Word behält seine bisherige Darstellung. Die
Dokumentachsen bleiben auch in einer RTL-Oberfläche stabil; die Lineale besitzen
lokalisierte zugängliche Bezeichnungen in allen sechs Sprachen.

Die gezielte Browserprüfung vergleicht tatsächliche Skalenpositionen mit der
Dokumentfläche für px, pt, mm, cm und in sowie nach Zoom, Scrollen, Navigation,
Fenstergrößenwechsel, Querformat und RTL-Wechsel. Die vollständige erneute
verbundene Abnahme des erweiterten Entwurfs ist in Schritt 11 nachgewiesen;
der vorherige verbundene Lauf belegt noch nicht diese Lineal-Ergänzung.

Validierung der Lineale: 56 gezielte Unit-Tests, 28 UI-Browserprüfungen,
Typecheck, Produktionsbuild und 29 Versionierungsprüfungen erfolgreich. Vier
Desktop-Interaktionsprüfungen werden im mobilen Profil bewusst übersprungen.
Die ergänzte Prüfung bei 1000 px Fensterbreite ist ebenfalls erfolgreich.
Protokolle und Screenshots: `artifacts/create-pdf-workspace/rulers/`.

Die erneute Gesamt-Abnahme ist in Schritt 11 abgeschlossen. Verschiebbare Hilfslinien sind weiterhin eine spätere Erweiterung.

## Umsetzung: Schritt 7 – Seite und Element

Der PDF-Eigenschaftenbereich bietet die expliziten Schaltflächen „Seite“ und
„Element“. „Seite“ zeigt die aktuelle Seite unabhängig von der Elementauswahl.
„Element“ kehrt zu den Eigenschaften derselben Auswahl zurück. Elementwerte,
Mehrfachauswahl und Dokumentdaten werden durch den Ansichtswechsel nicht
verändert. Ohne gültige Elementauswahl ist „Element“ deaktiviert und die
Seitenansicht aktiv. Ein erneuter Klick auf ein ausgewähltes Dokumentelement
öffnet dessen Eigenschaften auch dann, wenn zuvor „Seite“ angezeigt wurde.

Ebenen und lokalisierte Dokumenteigenschaften sind weiterhin separat erreichbar.
Der bisherige obere Zahnradzugriff wird nur im PDF-Arbeitsbereich entfernt;
sein Hinweis auf noch nicht exportierte Seiteneinstellungen steht am neuen
Seitenzugriff. Word behält seinen bisherigen Zugriff und seine Darstellung.
Neue Beschriftungen sind in allen sechs Sprachen vorhanden.

Die Browserprüfung deckt Umschalten per Tastatur, Ändern der Seitenausrichtung
bei erhaltener Auswahl, unveränderte Text-/Schriftwerte, Wiederwahl auf der
Arbeitsfläche, Erhalt der Mehrfachauswahl, Aufheben per Escape und den
Word-Zugriff ab. Die erneute verbundene Gesamt-Abnahme ist in Schritt 11 dokumentiert.

Validierung für Schritt 7: 56 gezielte Unit-Tests, 28 UI-Browserprüfungen,
Typecheck, Produktionsbuild und 29 Versionierungsprüfungen erfolgreich. Vier
Desktop-Prüfungen werden im mobilen Profil bewusst übersprungen. Protokolle
und Screenshots: `artifacts/create-pdf-workspace/context/`. Die erneute Gesamt-Abnahme ist in Schritt 11 dokumentiert.

## Umsetzung: Schritt 8 – Werkzeugleiste und PDF-Download

„Design | Vorschau | Code“ stehen als gemeinsame Ansichtsgruppe bereit. In der
Designansicht ist die Gruppe in die Dokument-Werkzeugleiste integriert; in
Vorschau und Code ist sie oberhalb der jeweiligen Ansicht erreichbar. Der
Wechsel erhält Template-ID und URL-Parameter. Vor dem Wechsel zu Code wird
der visuelle Entwurf gespeichert; Konflikte und Speicherfehler lassen den
Entwurf in seiner bisherigen Ansicht. Die Codeansicht wird nur mit den
bestehenden PDF-Bearbeitungs- und Code-Leserechten angeboten.

Design- und bereits geöffnete Codeansicht bleiben beim Umschalten eingebunden,
aber verborgen. Dadurch bleiben Auswahl, manueller Zoom und lokale Codeeingaben
erhalten; Tastenkürzel des visuellen Editors sind während seiner Inaktivität
abgeschaltet. Word behält seine bisherige Werkzeugleiste.

Der direkte PDF-Download ist in Design und Vorschau verfügbar, wenn sowohl
PDF-Exportrolle als auch Kontofähigkeit `export.pdf` vorhanden sind. Er verwendet
`ExportService.exportToPDF`, einschließlich vorhandener Barrierefreiheits- und
Artefaktprüfungen sowie derselben Zielsprache wie die Vorschau. Laufende Exporte
werden gegen Mehrfachauslösung geschützt. Bei Fehlern bleibt die Bearbeitung
erhalten. Nachträgliche Änderungen werden nicht als bereits exportiert markiert.
Im Code-Modus bleiben die vorhandenen Code-Ausgabeaktionen zuständig; der neue
Download gibt keine noch nicht angewendeten Codeänderungen als Dokument aus.

Die UI-Prüfung deckt die drei Ansichten, erhaltene Textwerte, Auswahl und Zoom,
einen lokalen Codeentwurf, unveränderte Template-ID, PDF-Download und
Exportfehler ab. Rollen- und Kontorechte werden unabhängig voneinander geprüft.
Die PDF-Antwort dieser UI-Prüfung ist eine synthetische, gültige PDF-Datei; sie
ersetzt nicht die erneute verbundene Gesamt-Abnahme in Schritt 11.

Validierung: 56 gezielte Unit-Tests, 30 UI-Browserprüfungen, Typecheck und
Produktionsbuild erfolgreich. Sechs Desktop-Prüfungen werden im mobilen Profil
bewusst übersprungen. Protokolle und Screenshots:
`artifacts/create-pdf-workspace/toolbar/`. Schritt 11 ist im abschließenden Abnahmebericht dokumentiert.

## Umsetzung: Schritt 9 – Seitenverwaltung links

Der PDF-Werkzeugbereich bietet die Reiter „Elemente“, „Inhalte“ und „Seiten“.
Der Seitenreiter zeigt schreibgeschützte Inhaltsminiaturen in den tatsächlichen
Seitenproportionen, mit Hintergrund, sprachabhängigem Inhalt und gemeinsamen
Elementen. Die vorhandenen Dokumentrenderer werden weiterverwendet; Miniaturen
sind für Eingabe und Tastaturfokus gesperrt und verändern keine Dokumentdaten.
Aufwendige Miniaturinhalte werden erst in der Nähe des sichtbaren Bereichs
gerendert. Die aktive Seite ist ausdrücklich markiert.

Hinzufügen, Auswählen, Duplizieren, Löschen mit Bestätigung und Seitenextraktion
verwenden die vorhandenen Handler. Drag-and-drop sowie Auf-/Ab-Schaltflächen
ermöglichen das Umordnen. Die letzte Seite kann nicht gelöscht werden. Die
bisherige untere Seitenleiste und deren Scrollsteuerung entfallen nur im
PDF-Arbeitsbereich; Word verwendet weiterhin seine ursprüngliche Seitenleiste.
Elemente, Favoriten und Inhaltsbibliothek bleiben über die benachbarten Reiter
erreichbar. Die neuen Beschriftungen sind in allen sechs Sprachen vorhanden.

Die vorbereitete echte Backend-Prüfung öffnet den neuen Seitenreiter, bevor sie
Seitenoperationen ausführt. Die erneute verbundene Gesamt-Abnahme bleibt Schritt
11; die UI-Prüfung ersetzt keinen aktuellen Nachweis für Speichern oder Export.

Zusätzliche Prüfungen: gemischte Hoch-/Querformatseiten behalten ihre
Proportionen; beim Auswählen oder Bearbeiten der Seitenliste wird die alte
Elementauswahl aufgehoben. Die JSON-Extraktion wird nur mit PDF-Exportrolle
und Kontofähigkeit `export.json` angeboten und im Handler ebenfalls geprüft.

Validierung für Schritt 9: 56 gezielte Unit-Tests, 31 UI-Browserprüfungen sowie
Typecheck, Produktionsbuild und 29 Versionierungsprüfungen erfolgreich. Sieben
Desktop-Prüfungen werden im mobilen Profil bewusst übersprungen. Die ergänzten
Prüfungen für gemischte Seiten und Exportrechte bestehen ebenfalls.
Protokolle und Screenshots: `artifacts/create-pdf-workspace/pages/`.
Schritt 11 ist im abschließenden Abnahmebericht dokumentiert.

## Umsetzung: Schritt 10 – Statuszeile

Die PDF-Designansicht zeigt unten die aktive Seite und Gesamtseitenzahl sowie
Papierformat und Ausrichtung. Die Angaben verwenden das effektive Layout der
aktiven Seite, einschließlich seitenspezifischer Änderungen. Standardformate
werden unabhängig von Hoch-/Querformat erkannt; bei importierten PDF-Maßen
wird eine Rundungstoleranz von einem Dokumentpunkt berücksichtigt. Eigene
Formate zeigen zusätzlich Maße in der gewählten Einheit. Quadratische Seiten
werden als solche bezeichnet. Die Presetdefinitionen werden mit den bisherigen
Seiteneinstellungen geteilt.

Die Statuszeile belegt ihren eigenen Layoutbereich und überlagert keine
Bedienelemente. Sie bleibt bei Zoom, Scrollen und Panelwechseln sichtbar.
Vorschau und Code erhalten keine zusätzliche Design-Statuszeile; Word behält
seine bisherige Darstellung. Die Statusangaben sind in allen sechs Sprachen
vorhanden und als nicht unterbrechende Statusmeldung zugänglich.

Die Browserprüfung deckt Seitenauswahl und Seitenzahl, unterschiedliche
Seitenausrichtungen, Standard-/eigene Formate, Einheiten, quadratische Seiten,
Scrollen, Zoom, Navigation, Fenstergrößenwechsel bis 1000 px, Vorschauwechsel,
alle sechs Sprachen und den Word-Rückfall ab. Die erneute verbundene
Gesamt-Abnahme ist in Schritt 11 dokumentiert.

Für schmale Bearbeitungsansichten wird der gestapelte Arbeitsbereich separat
gescrollt, damit die Statuszeile ihren eigenen sichtbaren Platz behält. Der
ursprüngliche Fehler bei 1000 px ist im ersten Lauf dokumentiert und nach der
Korrektur gezielt sowie im vollständigen Browserlauf erfolgreich nachgeprüft.

Validierung für Schritt 10: 58 gezielte Unit-Tests, 32 UI-Browserprüfungen sowie
Typecheck, Produktionsbuild und 29 Versionierungsprüfungen erfolgreich. Acht
Desktop-Interaktionsprüfungen werden im mobilen Profil bewusst übersprungen.
Protokolle und Screenshots: `artifacts/create-pdf-workspace/status/`.
Entwurfsvergleich und Gesamt-Abnahme mit echtem Backend sind in Schritt 11
abgeschlossen.

## Abschluss: Schritt 11

Der [Abnahmebericht](create-pdf-layout-acceptance.md) vergleicht die tatsächliche
Oberfläche mit der identischen Bildreferenz und nennt die Unterschiede
ausdrücklich. Der vereinbarte Umfang ist umgesetzt; ein pixelidentischer Nachbau
wird nicht behauptet. Produktnavigation, Inhaltsbibliothek, Ebenen und
zusätzliche Elementeigenschaften bleiben erhalten. Hilfslinien sind weiterhin
eine ausdrücklich spätere Erweiterung.

Im Abschluss wurden die Dokumentnamen bei schmaler Werkzeugleiste besser
lesbar gemacht, normale Speicheranzeigen und Vorlagenaktionen lokalisiert und
Meldungen oberhalb der Statuszeile positioniert. Klickdurchlässigkeit und
Aktionsschaltflächen der Meldungen sind weiterhin geprüft.

Der verbundene Lauf unter
`artifacts/connected-account-browser/1795886831906-f923247e/` besteht mit
19 Prüfpunkten für das Privatkonto und 20 für das Firmenkonto. Es wurden echte
API und PostgreSQL verwendet, keine API-Antworten ersetzt. Beide direkten und
beide Vorschau-PDF-Downloads wurden geparst; der Firmen-PVADP-Rundlauf,
Versionieren, Veröffentlichen, Codebearbeitung und Codeausführung bestehen.
Auch die neuen Lineale, Kontextwechsel, Ansichtsgruppe, Seitenverwaltung und
Statuszeile werden im verbundenen Lauf geprüft.

Abschlussvalidierung: 62 gezielte Unit-Tests, 32 vollständige UI-Browserfälle,
31 Werkzeug-/Versionierungsprüfungen, Typecheck und Produktionsbuild
erfolgreich. Acht Desktop-Prüfungen werden mobil bewusst übersprungen. Nach den
letzten Beschriftungs- und Meldungsanpassungen bestehen zusätzlich die gezielten
Sprach-/Werkzeugleisten- und Meldungsprüfungen. Protokolle liegen unter
`artifacts/create-pdf-workspace/acceptance/`.

`cleanup.json` bestätigt entfernte Testschlüssel, isolierte Builddateien und
eigene Container sowie unverändertes Quellvertrauen und reguläre
Lizenzierungs-Builddateien. Bestehende lokale Benutzer/Dokumente wurden nicht
verändert. Der Umsetzungsteil dieses Plans ist abgeschlossen; Commit, Push und
PR wurden für diese Änderungen noch nicht ausgeführt.
