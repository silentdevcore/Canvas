# Dokumentation im Designer — Redesign

Stand: 2026-12-04. Grundlage ist der im Chat bestätigte visuelle Entwurf
„Dein erstes PDF erstellen“ mit Themenbaum, Artikel, Beispielen und
„Auf dieser Seite“. Diese Checkliste betrifft die Anwendung unter `/docs`,
nicht die öffentliche Documentation-Website.

## Ziel und Arbeitsstand

Die bestehende lange Dokumentationsseite wird zu einem durchsuchbaren,
mehrsprachigen Hilfebereich. Weiß, dezente Trennlinien, orange Akzente und
die vorhandenen Designer-Tokens verbinden ihn mit den übrigen neuen Ansichten.
Der vorhandene `AppHeader` und sein Hilfezugang werden wiederverwendet;
das Mockup ist keine Vorgabe, die globale Navigation erneut umzubauen.

- Schritte 1 bis 6 sind abgeschlossen: Bestand und Abnahmekriterien sind
  festgehalten; Themenbaum, Übersichtsseite, Einzelartikel und Abschnittsnavigation
  sind umgesetzt. Die neuen Anleitungen sind in sechs Sprachen verfügbar.
  Beispielintegration, lokale Suche und technisches Gesamtreview sind abgeschlossen; die erhaltene englische Langreferenz
  ist noch nicht vollständig gegen die aktuellen Verträge geprüft.
- Die bereits uncommitteten Änderungen an `DocsPage.tsx` unterstützen Hashlinks
  aus der neuen Navigation/Suche. Sie müssen beim Umbau erhalten bleiben.
- Die unvollendeten Spreadsheet-Designarbeiten sind zurückgestellt.
  Ihr bestehender Dokumentationsabschnitt bleibt lesbar; ihr Editor wird im
  Rahmen dieses Plans nicht verändert.
- Auch die sechs Folgeschritte zur Designer-Inhaltspflege sind abgeschlossen;
  Prüfbelege und verbleibende Grenzen stehen im Abschlussreview am Ende.
- Kein Commit, Push oder Merge vor dem vereinbarten Review dieser Arbeiten.

## Bestandsaufnahme

Quellen: `pvad-designer/src/pages/DocsPage.tsx`,
`pvad-designer/src/docs/elementCatalog.ts`, `pvad-designer/src/styles/docs.css`
und die sechs vorhandenen `src/locales/*/docs.json`-Dateien.

Die Seite hat 16 Hauptabschnitte. Die Elementreferenz verwendet bereits einen
gemeinsamen Katalog mit Eigenschaften, Formatunterstützung, JSON und teilweise
C#-Beispielen. `COMMON_PROPERTIES`, `STYLE_KEYS` und der Katalog werden auch
außerhalb der Dokumentation genutzt und bleiben gemeinsame Quellen.

Konkreter Änderungsbedarf:

- Navigation ist eine flache Liste; alle Artikel und Elementkarten werden auf
  derselben langen Seite aufgebaut. Suche und rechtes Inhaltsverzeichnis fehlen.
- Viele Artikeltexte, Zwischenüberschriften, Eigenschaftsbeschreibungen und
  Kategorien sind fest auf Englisch geschrieben. Übersetzte Navigation allein
  stellt keine vollständige Übersetzung dar.
- Hauptabschnitte und ihre Überschriften verwenden dieselben IDs doppelt.
  Neue Artikel und Unterabschnitte brauchen eindeutige, sprachstabile IDs.
- Hashnavigation verwendet ungeprüft `decodeURIComponent`; ungültige Hashes
  müssen ohne Seitenabsturz behandelt werden. Zurück/Vor und Direktaufrufe
  sollen denselben Artikel und Abschnitt wiederherstellen.
- Die Beispielvorschau ruft eine fest eingetragene lokale Backend-Adresse
  direkt per `fetch` auf. Sie muss über die vorhandene API-Konfiguration und
  den vorgesehenen Authentifizierungsweg laufen.
- Kopieren hat keine Fehleranzeige; Vorschau-Blob-URLs werden beim Ersetzen,
  aber nicht beim Verlassen der Karte aufgeräumt. Laufende Anfragen müssen
  beim Artikelwechsel beendet bzw. ihre Ergebnisse verworfen werden.
- Artikel beschreiben teilweise alte Positionen von Werkzeugen und empfehlen
  JSON als primären Speicherweg. Texte mit aktuellen Werkzeugen, nativen
  Projektdateien und tatsächlichen Konto-/Formatrechten abgleichen.

## Themenbaum und vollständige Inhaltszuordnung

Die vorhandenen IDs bleiben als Direktlinks gültig, auch wenn Titel und
Darstellung wechseln. Ein neuer Einstieg „Überblick“ ergänzt die bestehenden
Inhalte. Alle folgenden 16 Abschnitte haben genau einen Hauptplatz im Baum;
verwandte Themen verlinken darauf, statt Kopien anzulegen.

| Themenbereich | Vorhandene ID | Zielartikel / Inhalt |
| --- | --- | --- |
| Erste Schritte | `quick-start` | Dein erstes PDF: Dokument anlegen, Elemente hinzufügen, PDF exportieren, nächste Schritte |
| Erste Schritte | `documentation-map` | Beispiele und weiterführende Dokumentation; bestehende Ressourcenlinks erhalten |
| Designer | `editor-overview` | Arbeitsbereich: Panels, Seiten, Eigenschaften, Ebenen, Hilfslinien und Verlauf |
| Designer | `elements` | Elementreferenz: Kategorien und Detailansichten aus dem gemeinsamen Katalog |
| Designer | `document-ops` | Dokument bearbeiten: unterstützte Vorgänge und ihre Voraussetzungen |
| Designer | `word-features` | Word-/DOCX-Funktionen mit ausgewiesener Formatunterstützung |
| Daten und Bindungen | `data-binding` | Felder, Ausdrücke, Wiederholungen, Formate, Sprachen und Datenrendering |
| Import und Export | `import-export` | Formate und tatsächliche Import-/Exportmöglichkeiten; kontobezogene Voraussetzungen |
| Import und Export | `spreadsheets` | Bestehende Spreadsheet-Dokumentation; keine Zusage neuer Editorfunktionen |
| Migration | `migrations` | PDF-/Spreadsheet-Code und Reports; Freigabe pro Fähigkeit/Provider erklären |
| API und C# | `json-schema` | Design-JSON und Schema; auf kanonische Quellen verweisen |
| API und C# | `csharp-models` | Modelle und Eigenschaften; mit aktuellen DTOs abgleichen |
| API und C# | `csharp-examples` | Ausführbare Beispiele, Einlesen, Erstellen und Rendern |
| API und C# | `json-to-csharp` | Zuordnung zwischen JSON und C# |
| API und C# | `rest-api` | Endpunkte, Authentifizierung und Fehler; gegen aktuelle API-Verträge prüfen |
| API und C# | `ai-codegen` | KI-/Codegenerierung und maschinenlesbare Ressourcen |

Auch bestehende Unterlinks wie `/docs#data-binding-render` und
`/docs#element-text` müssen den richtigen Artikel öffnen und das Ziel sichtbar
machen. Element-IDs stammen aus dem Katalog. Unbekannte Ziele zeigen einen
verständlichen Rückweg zur Übersicht; es wird kein beliebiger Code ausgeführt.

## Die sechs Umsetzungsschritte

### 1. Plan und Inhalte — abgeschlossen

- [x] Bestehende Seite, gemeinsame Quellen und lokale Änderungen erfassen.
- [x] Alle 16 Hauptabschnitte dem neuen Themenbaum zuordnen.
- [x] Inhaltslücken, Kompatibilität und technische Folgearbeiten festhalten.
- [x] Schrittumfang und Abnahmekriterien definieren.

### 2. Grundlayout und Navigation — abgeschlossen

- [x] Metadaten für Themen, Artikel und stabile Ziele zentral ablegen.
- [x] Linken Themenbaum, lesbaren Artikelbereich und rechte Abschnittsnavigation
      als getrennte Komponenten aufbauen; vorhandene Inhalte erreichbar halten.
- [x] Einstieg mit Aufgaben-Karten und Breadcrumbs ergänzen.
- [x] Aktiven Artikel/Abschnitt markieren; Themen auf- und zuklappen.
- [x] Hashlinks, Browser-Zurück/Vor und ungültige Ziele unterstützen;
      keine doppelten DOM-IDs.
- [x] Auf schmalen Ansichten Navigation und Inhaltsverzeichnis einklappen;
      Fokusführung, Escape und Scrollbereiche berücksichtigen.

### 3. Artikelansicht und Inhalte — abgeschlossen

- [x] Artikelgerüst für Titel, Kurzbeschreibung, Schritte, Hinweise und
      Vorheriger-/Nächster-Artikel sowie passende Themen erstellen.
- [x] Bestehende Artikel schrittweise aus `DocsPage.tsx` herauslösen.
- [x] Navigation und neue/überarbeitete Artikeltexte in de/en/fr/es/it/ar
      pflegen; Prosa übersetzen, technische Bezeichner und Code beibehalten.
- [x] Angaben zu Werkzeugen, Speicherformaten, Endpunkten und Rechten prüfen;
      keine undokumentierten Fähigkeiten aus dem Mockup ableiten.
- [x] Rechte Abschnittsliste aus denselben Überschriften wie im Artikel ableiten.
      Lesezeit nur mit nachvollziehbarer Berechnung anzeigen, nicht frei erfinden.

### 4. Beispiele und Elementreferenz — abgeschlossen

- [x] Elementübersicht und Detailansicht aus dem bestehenden Katalog erstellen;
      Eigenschaften und Formatunterstützung nicht separat duplizieren.
- [x] Designer-/JSON-/C#-Ansichten nur anbieten, wenn ein passendes Beispiel
      existiert. Technischen Code in arabischer Oberfläche links-nach-rechts halten.
- [x] Kopieren mit Erfolg/Fehler und zugänglicher Rückmeldung ergänzen.
- [x] Beispielvorschau an vorhandene API-/Auth-Konfiguration anbinden;
      Laden, Fehler, fehlende Berechtigung und Abbruch sichtbar behandeln.
- [x] „Im Designer öffnen“ über den bestehenden Ladeweg umsetzen;
      Bearbeitungsrechte prüfen und ungesicherte Arbeit vor dem Ersetzen schützen.
      Kein automatisches Speichern oder Veröffentlichen beim Lesen eines Beispiels.
- [x] Blob-URLs und Anfragen beim Wechsel/Verlassen sauber aufräumen.

### 5. Suche — abgeschlossen

- [x] Artikel, Abschnitte, Elemente und Eigenschaften lokal indexieren;
      Titel und passende Ausschnitte in der gewählten Sprache anzeigen.
- [x] Suche nach technischen Bezeichnern weiter ermöglichen; keine Kundendokumente
      oder Eingaben an einen externen Suchdienst senden.
- [x] Suchtreffer direkt mit Artikel-/Abschnittsziel öffnen; keine Treffer und
      leere Eingabe verständlich darstellen.
- [x] Tastaturbedienung und vorhandene globale Befehlssuche abstimmen;
      die angezeigte Tastenkombination darf nicht beide Suchdialoge öffnen.

### 6. Review und technische Abnahme — abgeschlossen

- [x] Alle 16 bisherigen Hauptlinks sowie Render-Unterlink und alle
      katalogbasierten Elementlinks erreichen weiterhin das korrekte Ziel.
- [x] Navigation, Inhaltsverzeichnis, Zurück/Vor, Suchtreffer und unbekannte
      bzw. ungültig kodierte Hashes prüfen.
- [x] Beispiele öffnen ohne Verlust ungesicherter Arbeit; fehlende Rechte,
      abgelehnte API-Aufrufe und Kopierfehler prüfen.
- [x] Typprüfung, Produktionsbuild und betroffene Tests ausführen.
- [x] Browserprüfung bei 1440, 1024 und 390 Pixeln; keine horizontale
      Seitenausdehnung durch Tabellen/Code. Tastatur, Fokus und Escape prüfen.
- [x] Sechs Sprachen inklusive Arabisch/RTL visuell prüfen; fehlende
      Übersetzungen und verbleibende englische Prosa ausdrücklich festhalten.
- [x] Reale Vorschau-/Öffnungsintegration gesondert nachweisen;
      Browser-Tests mit API-Mocks allein gelten dafür nicht als Nachweis.
- [x] Änderungen vor dem Commit reviewen; Ergebnis und verbleibende Grenzen
      dokumentieren, Release-Fragment auf tatsächlichen Umfang abstimmen.

## Technische Grenzen und offene Punkte

Für die Navigation ist keine neue Datenbank, Cloud-Abhängigkeit oder Migration
vorgesehen. Während der Umsetzung ist das erneut zu prüfen, falls doch eine
persistente Einstellung nötig wird. Zunächst sind Suche und auf-/zugeklappte
Themen sitzungsintern; neue Browser-Speicherschlüssel sind nicht erforderlich.

Der Inhalt der bestehenden C#-/API-Beispiele ist noch nicht vollständig gegen
das Backend verifiziert. Nicht jedes Element besitzt eine C#-Entsprechung.
Die Screenshot-Beispiele im Mockup sind Gestaltungsvorschläge und keine
ausführbaren Testbelege. Aktuelle Hilfebilder sollen aus dem tatsächlichen
Designer stammen und keine erfundenen oder fremden Nutzerdaten enthalten.

## Verifikation von Schritt 1 und Release-Einordnung

Für diesen Schritt werden nur dieser Plan und ein internes Release-Fragment
ergänzt. Die 16 Ziele wurden mit `SECTION_IDS` und den vorhandenen Abschnitten
abgeglichen. Es wird noch keine UI-Abnahme behauptet. Release-Impact `none`,
Komponente `documentation`, Fragment `designer-documentation-redesign-plan.json`.
Die spätere neue Oberfläche erhält ein eigenes, am tatsächlichen Umfang
orientiertes Fragment. Die Produktversion bleibt 1.1.0.


## Umsetzung und Verifikation von Schritt 2

- `features/docs/navigation.ts` ordnet die sechs Themenbereiche und löst die
  bisherigen Artikel-, Element- und Render-Hashlinks sowie neue Unterabschnittslinks auf.
- `features/docs/DocsWorkspace.tsx` ergänzt Übersichtsseite, Themenbaum,
  Breadcrumb, Einzelartikel und aus Überschriften erzeugtes Inhaltsverzeichnis.
  Fehlerhafte/ungekannte Hashes haben einen Rückweg zur Übersicht.
- `DocsPage.tsx` behält die bisherigen Artikelkörper unverändert und liefert sie
  an das neue Gerüst. Nur der ausgewählte Artikel wird gemountet. Die doppelten
  IDs von Abschnitt und Hauptüberschrift sind beseitigt.
- Neue Navigationstexte liegen in allen sechs `docs.json`-Dateien vor.
  Die vorhandene englische Artikelprosa bleibt für Schritt 3 offen; eine
  übersetzte Navigation gilt nicht als vollständige Inhaltsübersetzung.
- Mobile Panels sperren den Hintergrund, halten den Fokus und schließen per
  Escape oder Hintergrundklick. Die Fokus-Rückgabe wurde im echten Browser
  korrigiert: Hintergrund zuerst entsperren, anschließend den Knopf fokussieren.
  Kopfzeile und mobile Navigationsknöpfe überdecken die Sprungziele nicht.
- Nummerierte Schritte behalten auf schmalen Bildschirmen normalen Textfluss,
  statt fett gesetzte Wörter als schmale Flex-Spalten umzubrechen.

Prüfungen: 26 gezielte Dokumentationstests; vollständiger Frontendlauf mit
1.288 Tests in 128 Testdateien und einem Snapshot; nach Fokus-/Scrollkorrekturen
erneut die betroffenen 26 Tests. Typprüfung und Produktionsbuild bestanden.
Die sechs Sprachdateien haben dieselben Schlüssel; alle bestehenden Artikelkörper
wurden gegen den Stand vor dem Umbau unverändert abgeglichen. 29
Version-/Releaseverträge, Versionsabgleich und Namensprüfung bestanden.

Browsernachweis: `pvad-designer/playwright.docs-workspace.config.ts`, sechs
Sprachen bei 1440/1024/390 Pixeln, einschließlich RTL, Direktlinks, Fehlerbehandlung,
mobilem Fokus und horizontalem Überlauf. Ergebnisse und Screenshots liegen unter
`artifacts/docs-workspace/`. Diese UI-Prüfung verwendet synthetische API-Antworten;
sie beweist keine echte PDF-Vorschau oder Backend-Berechtigungsdurchsetzung.
Diese Integration ist ausdrücklich Teil von Schritt 4.

Release-Fragment: `designer-documentation-workspace.json`, Impact `minor`,
Komponenten `designer` und `documentation`. Produktversion 1.1.0 unverändert;
kein Commit, Push oder Merge ausgeführt. Schritte 3 bis 6 bleiben offen.


## Umsetzung und Verifikation von Schritt 3

Die neue Artikelansicht besteht aus `GuideArticle.tsx` und dem bestehenden
`DocsWorkspace.tsx`. Alle 16 Themen besitzen eine lokalisierte Kurzbeschreibung
und drei gegliederte Anleitungsteile in de/en/fr/es/it/ar. Artikelwechsel,
Vorheriger-/Nächster-Artikel und passende Themen verwenden denselben Themenbaum.
Eine Lesezeit wird weiterhin nicht frei erfunden oder angezeigt.

`DocsPage.tsx` ist jetzt eine kleine Kompositionsseite. Die bestehenden
technischen Artikelkörper und Codebeispiele wurden unverändert nach
`DocumentationReference.tsx` verschoben. Eine aufklappbare Referenz ist
sichtbar als Englisch gekennzeichnet; sie wird erst beim Öffnen gemountet.
Die Erklärung nennt die weiterhin offenen Abgleiche älterer Angaben. Dies ist
keine Behauptung, dass die gesamte historische Langreferenz bereits übersetzt
oder technisch neu freigegeben wäre. Deren vollständiger Inhaltsabgleich und
Übersetzung bleiben als weitere Dokumentationsarbeit offen, auch nach diesen
sechs UI-Schritten.

Die neue Anleitung ist davon unabhängig lesbar. Alte Element-/Render- und
Unterabschnittslinks öffnen die passende Referenz automatisch. Neue Anleitungs-
Unterabschnitte verwenden eigene IDs. Das Inhaltsverzeichnis reagiert auch auf
das Öffnen/Schließen der Referenz und enthält ausschließlich gemountete Inhalte.
Die erhaltene englische Referenz wird links-nach-rechts ausgezeichnet; die
neue arabische Anleitung und Navigation bleiben rechts-nach-links.

Abgeglichen wurden die neuen Hinweise auf Panels, Gruppen/Hilfslinien und
Verlauf mit `useWorkspacePanels.ts` sowie dem bestehenden Ebenen-/Präzisionsumfang;
Projekt-/Ausgabedateien mit dem vorhandenen Projektlade-/Speicherweg und Export;
Migrationsfreigaben mit `PvadAccountLicensePolicy.cs`; verfügbare Beispiel-
Endpunkte mit `TemplatesController.cs` und `SpreadsheetController.cs`. Neue
Anleitungen versprechen keine universelle Formatfreigabe, keine Kinder von
Formen/Bildern und keine neue XLS-Unterstützung. Die alten ausführlichen
Endpoint- und Modelltabellen sind ausdrücklich noch nicht vollständig verifiziert.
Die Backend-Vorschau wird erst in Schritt 4 angebunden.

Schritt 3 ändert keine API, Datenbank, Lizenzregel oder Browser-Speicherung.
Release-Fragment `designer-documentation-article-guides.json`: `patch`,
Komponenten `designer` und `documentation`; der gesamte neue Workspace bleibt
über sein eigenes Fragment als `minor` eingeordnet. Produktversion bleibt 1.1.0.
Kein Commit, Push oder Merge ausgeführt. Schritte 4 bis 6 bleiben offen.


Abschließende Prüfungen für Schritt 3: 30 gezielte Dokumentationstests und der
vollständige Frontendlauf mit 1.292 Tests in 128 Testdateien sowie einem Snapshot
bestanden. Typprüfung und Produktionsbuild bestanden. Alle 96 lokalisierten
Anleitungen besitzen eine Kurzbeschreibung und drei vollständige Abschnitte;
die Übersetzungsschlüssel stimmen in sechs Sprachen überein. Die bisherigen
technischen Artikelkörper wurden unverändert mit dem Stand vor der Extraktion
abgeglichen. 18 Browserfälle bei 1440/1024/390 Pixeln in sechs Sprachen bestanden,
ohne Ausfälle oder Flakiness. Sie prüfen zusätzlich die lokalisierten
Anleitungen, das Auf-/Zuklappen der Referenz und alte Render-Sprungziele.
Screenshots und Ergebnisbericht: `artifacts/docs-workspace/`. Synthetische
API-Antworten bleiben die Grenze dieses UI-Nachweises. 29 Versions-/Release-
Vertragstests, Versionsabgleich, Fragmentvalidierung, Namensprüfung und
Whitespaceprüfung bestanden. Der Markdown-Pfadaudit meldet weiterhin zwei
bereits bestehende Fundstellen; er wurde nicht als vollständige Linkfreigabe
gewertet.


## Umsetzung von Schritt 4

`ElementReference.tsx` bietet den gemeinsamen Elementkatalog als Übersicht mit
Einzelansichten. Eigenschaften, Standardwerte, Formatunterstützung und vorhandene
C#-Ausschnitte stammen weiterhin aus `elementCatalog.ts`. Neue UI-Texte sind in
sechs Sprachen vorhanden. Die bestehenden technischen Eigenschaftsbeschreibungen
sind ausdrücklich als Englisch gekennzeichnet und nicht als übersetzt ausgegeben.
Designer-, Eigenschaften- und JSON-Tabs sowie ausschließlich vorhandene C#-Tabs
unterstützen Tastaturbedienung. Code bleibt bei RTL links-nach-rechts.

Die Designeransicht verwendet die vorhandene vereinfachte `PageMiniature` und
kennzeichnet sie als solche. Die echte PDF-Vorschau verwendet
`ExportService.renderDesignPdfBlob`, dessen bestehende Same-Origin-API und die
vorhandene Designer-Sitzungs-/CSRF-Anbindung. Der PDF-Rückgabetyp und die
Dateisignatur werden weiter geprüft. Die Methode erhielt einen kompatiblen,
optionalen AbortSignal-Parameter und behält HTTP-Fehlerstatus für die lokalisierte
Anzeige. Abbrechen, Wechsel, Berechtigungsentzug und Unmount verhindern späte
Antworten; Objekt-URLs werden beim Ersetzen/Verlassen freigegeben.

„Im Designer öffnen“ prüft PDF-Zugriff, Erstellen und Bearbeiten und verwendet
`openProject`, den vorhandenen Store-Ladeweg. Bei einem vorhandenen Dokument
wird erst nach Bestätigung ersetzt; auch beim Bestätigen gelten die aktuellen
Rechte. Dialog, Hintergrundsperre, Fokus und Abbrechen erhalten das bisherige
Dokument. Das neue Beispiel erhält eine eigene ID und Standard-Seiteneinstellungen;
vorherige Daten, generierter Code, Hintergrund-PDF und Dokumentmodus werden nicht
übernommen. Das Lesen oder Vorschauen öffnet/speichert kein neues Dokument.
Nach bewusstem Öffnen im Editor gilt dessen vorhandene Autosave-Einstellung.

Das lokale Bildbeispiel ersetzt nur für diese Ansicht die externe Dummy-URL durch
die bereits im Repository verwendete, gültige synthetische PNG-Testgrafik. Der
geteilte Katalog wird nicht verändert. `DocsCode.tsx` ersetzt den bisherigen
Kopierknopf auch in der Langreferenz und behandelt Clipboard-Fehler, Wiederholung,
Timer und spätes Promise-Ende nach Unmount. Legacy-Elementlinks öffnen die neue
Detailansicht; alte Referenz-Unterüberschriften bleiben erreichbar.

Der neue echte Prüfabschnitt `documentation-example-scenario.mjs` ist in die
vorhandene isolierte Account-Rehearsal eingebunden. Er prüft authentifizierte
PDF-Vorschau, CSRF, die tatsächlich im Browser angezeigten PDF-Bytes, unveränderten
Editorzustand beim Lesen/Vorschauen/Abbrechen und bestätigtes Öffnen mit dem
bestehenden Autosave. Pro synthetischem Privat-/Firmenkonto wird ein zusätzliches
Beispieldokument angelegt; die Abschlusszählung erwartet deshalb vier statt zwei
Dokumente. Vorhandene Originaldokumente und Veröffentlichungen werden weiterhin
geprüft. Temporäre Schlüssel, isolierte Builds und eigene Container werden nach
jedem Lauf entfernt; produktive Systeme werden nicht verwendet.

Der erste Lauf hat die neue Sequenz beim Lesen des PDF-Response-Caches über
Playwright abgebrochen. Die API lieferte HTTP 200 und die UI hatte bereits eine
validierte Blob-Vorschau. Die Sequenz liest jetzt die tatsächlich dargestellte
Blob-Datei; der echte Wiederholungslauf ist noch nicht als bestanden gewertet.
Der erste Lauf hat seine temporären Ressourcen vollständig entfernt
(`artifacts/connected-account-browser/1796329256573-94af8a94/cleanup.json`).

Release-Fragment: `designer-documentation-examples.json`, Impact `minor`,
Komponenten `designer` und `documentation`. Produktversion bleibt 1.1.0.
Kein Commit, Push oder Merge ausgeführt.


Im zweiten echten Lauf wurde die im Browser geladene PDF-Datei erfolgreich
geprüft (`documentation-real-pdf-preview`). Die anschließende Ersetzen-Prüfung
hatte das Dokument durch einen vollständigen Seitenaufruf selbst aus dem
flüchtigen Store entfernt. Der Prüflauf verwendet nun die interne Hilfe-/
Dokumentationsnavigation und gleicht den Zustand bereits vor und nach diesem
Wechsel ab. Die flüchtige Speicherung der Anwendung wird dafür nicht verändert.
Auch der zweite Lauf hat seine temporären Ressourcen entfernt
(`artifacts/connected-account-browser/1796329694737-1dcd3134/cleanup.json`).


Nachtrag am 2026-12-04: Der Lauf
`artifacts/connected-account-browser/1796330568739-da813007/` hat den neuen
Dokumentationsablauf für das Privatkonto vollständig bestanden. Der separate
`private-documentation.json`-Nachweis bestätigt echte API, CSRF, gültige
PDF-Bytes, unveränderten Zustand bei Vorschau/Abbrechen und erfolgreiches Öffnen
mit bestehendem Autosave. Der umfassendere Lauf stoppte später an einem alten
Selektor „PDF with Code“, der nach dem Navigationsumbau kein Link mehr ist.
Die Sequenz verwendet nun die vorhandene Arbeitsbereichsansicht „Code“ und die
explizite Aktion zum Öffnen des Code-Workspace. Der Wiederholungslauf für beide
Kontotypen bleibt bis zu seinem Abschluss offen.

Ein zwischenzeitlich stillstehender isolierter Build wurde gezielt beendet und
bereinigt (`1796330121400-beba09e3/cleanup.json`). Restore und Build deaktivieren
jetzt beide die Wiederverwendung von MSBuild-Knoten; der folgende Build lief
wieder durch. Produktbuilds und Quell-Truststore wurden nicht verändert.


Der neue Dokumentationsablauf wurde am 2026-12-04 im aktuellen Wiederholungslauf
für Privat- und Firmenkonto vollständig nachgewiesen. Die separaten
`private-documentation.json`- und `company-documentation.json`-Nachweise liegen
unter `artifacts/connected-account-browser/1796360110831-557edb9a/`. Sie bestätigen reale API-Antworten, CSRF,
gültige PDF-Bytes, unveränderten Editorzustand bei Vorschau/Abbrechen und bewusstes
Öffnen einschließlich des bestehenden Autosave. Die weiteren Prüfungen des
umfassenderen Account-Laufs und dessen finale Bereinigung laufen zu diesem
Zeitpunkt noch; ihr Ergebnis wird gesondert ergänzt.


### Abschluss von Schritt 4 am 2026-12-04

Der vollständige reale Account-/Designer-Lauf ist erfolgreich abgeschlossen:
`artifacts/connected-account-browser/1796360110831-557edb9a/`.
Privatkonto: 29 Prüfpunkte; Firmenkonto: 33 Prüfpunkte.
Beide enthalten den neuen Dokumentationsablauf: echte Same-Origin-PDF-Vorschau
mit Sitzung und CSRF, tatsächlich im Browser geladene PDF-Datei, unveränderter
Editorzustand bei Lesen/Vorschau/Abbrechen sowie bestätigte Beispielöffnung mit
bestehendem Autosave. Die separaten Dokumentationsnachweise, der Gesamtbericht
und `cleanup.json` liegen gemeinsam im genannten Verzeichnis.

Auch die bisherigen Prüfungen zu Speicherung, Ebenen/Präzision, Codeausführung,
Migrationsfreigaben und Lizenzerneuerung liefen durch. Die Datenbank enthält
vier Dokumente (ursprüngliches Dokument und bewusst geöffnetes Beispiel je Konto),
zwei Veröffentlichungen und die erwarteten Code-Workspaces. Vier Transformations-
und drei Hilfslinienprüfungen bestanden im isolierten Host; das ist kein separater
VSTest-Lauf. Temporäre Schlüssel, isolierte Builds und eigene Container wurden
entfernt; Quell-Truststore und reguläre Lizenzbuilds blieben unverändert.

Weitere Verifikation: 1.308 Frontendtests in 129 Testdateien und ein Snapshot;
66 fokussierte Dokumentations-/Beispiel-/Exporttests; 18 Chromium-Fälle mit
sechs Sprachen bei 1440/1024/390 Pixeln, einschließlich Tastatur-Tabs, JSON in
LTR und Abbrechen mit erhaltenem Dokument/Fokus. Typprüfung und Produktionsbuild
bestanden. 31 Versions-/Release-/Prüflaufverträge sowie Namens-, Fragment- und
Whitespaceprüfungen bestanden. Keine API-Antworten wurden im realen Lauf simuliert;
die separaten UI-Fälle verwenden ausdrücklich synthetische API-Antworten.

Schritt 4 ist damit abgeschlossen. Schritte 5 (Suche) und 6 (Gesamtreview und
Abnahme) bleiben offen. Technische Eigenschaftsbeschreibungen und die ältere
Langreferenz bleiben als Englisch gekennzeichnet; eine vollständige fachliche
oder sprachliche Freigabe aller alten Beispiele wird nicht behauptet.
Produktversion 1.1.0 unverändert. Weiterhin kein Commit, Push oder Merge.


### Abschluss von Schritt 5 am 2026-12-04

Die lokale Dokumentationssuche indexiert alle 16 Anleitungen mit ihren 48
Abschnitten, Elemente und Eigenschaften aus dem gemeinsamen Katalog sowie
55 Abschnitte der erhaltenen englischen technischen Referenz. Titel und
Anleitungsausschnitte folgen der Oberflächensprache; englische Referenztreffer
bleiben ausdrücklich gekennzeichnet. Technische Bezeichner bleiben suchbar.
Filter, leere Eingabe, fehlende Treffer und weitere Ergebnisse sind dargestellt.

Treffer öffnen den passenden Artikel, Abschnitt oder die konkrete Eigenschaft
im Eigenschaften-Tab. Suchbezogene URL-Parameter werden bei normaler Navigation
entfernt; andere Parameter bleiben erhalten. Die Suche öffnet über die sichtbare
Schaltfläche oder `/`; Strg/⌘ K bleibt der globalen Befehlssuche zugeordnet.
Pfeiltasten, Enter, Escape, Fokusführung und die Sperre des Hintergrunds sind
geprüft. Suchbegriffe werden weder gespeichert noch an einen Suchdienst gesendet.

Der technische Referenzindex ist reproduzierbar erzeugt:
`node tools/documentation/build-designer-search.mjs`.
Die Variante `--check` und ein regulärer Frontendtest erkennen veraltete
Indexdaten nach Änderungen an der Referenz. Alle 55 erzeugten Sprungziele
werden zusätzlich gegen die tatsächlich gerenderte Dokumentation geprüft.

Verifikation: 1.378 Frontendtests in 130 Testdateien und ein Snapshot bestanden;
Typprüfung und Produktionsbuild bestanden. 29 Versions-/Releaseverträge,
Fragmentprüfung, Namensprüfung und Whitespaceprüfung bestanden.
18 Chromium-Fälle decken sechs Sprachen bei 1440/1024/390 Pixeln ab,
einschließlich Suche, exaktem Eigenschaftsfokus und globaler Befehlssuche.
Bericht: `artifacts/docs-workspace/browser-results.json`.
Suchdialog-Screenshots liegen bei den jeweiligen Browserfällen; deutsche
Desktopansicht und arabische Mobilansicht wurden zusätzlich visuell geprüft.
Diese UI-Fälle verwenden synthetische API-Antworten.

Bei der zusätzlichen Screenshotprüfung lief die initial verzögerte
Navigationstelemetrie in das Messfenster für Suchanfragen. Der Test leert nun
vorher die vorhandene Telemetriequeue und beendet die Vitalsbeobachtung nur in
diesem Test. Das Messfenster umfasst Öffnen und Tippen bis vor der bewussten
Treffernavigation; ein Hashwechsel darf weiterhin Navigationstelemetrie auslösen.
Es werden dabei keine API-Anfragen pauschal aus der Messung ausgefiltert.
Produktverhalten und produktive Telemetrie bleiben unverändert.

Schritt 6 (Gesamtreview und Abnahme) bleibt offen. Insbesondere die ältere
englische Langreferenz erhält dadurch keine vollständige fachliche Freigabe.
Releasefragment: `designer-documentation-search.json`; Produktversion weiterhin
1.1.0. Kein Commit, Push oder Merge.


### Abschlussreview von Schritt 6 am 2026-12-04

Scope: Dokumentationsshell, Anleitungen, Elementbeispiele, Suche und die dafür
angepassten Integrationen. Die übrigen uncommitteten Workspace-/Spreadsheet-
Änderungen sind kein Bestandteil dieser Freigabe. Der Branchvergleich wurde
gegen den lokalen `develop`-Merge-Base betrachtet; ältere, unabhängige Branch-
Änderungen werden dadurch nicht erneut abgenommen.

Drei Befunde wurden behoben:

| Befund | Korrektur | Nachweis |
| --- | --- | --- |
| Elementansicht verschwindet beim Inhaltslink `elements--example-TYP`. | Sowohl der bisherige Elementlink als auch der Überschriftslink wählen dasselbe Katalogelement. | Vor der Korrektur schlugen alle 38 neuen Elementfälle fehl; danach bestanden alle einschließlich Zurück/Vor. Die Eigenschaftentabellen besitzen ebenfalls eindeutige IDs. |
| Elementnamen und Kurzbeschreibungen bleiben trotz gewählter Sprache englisch. | Vorhandene `editor:tools`-Schlüssel ersetzen die nicht vorhandenen `elements`-Schlüssel; Katalog und Suche verwenden dieselben Übersetzungen. | Für jedes der 38 Elemente werden in allen sechs Sprachen Name und Auffindbarkeit geprüft. |
| Die technische Tab-Bezeichnung C# erscheint im arabischen Layout als #C. | JSON und C# werden mit expliziter LTR-Isolation dargestellt. | RTL-Regressionstest und Browserprüfung der Tab-Beschriftungen. |

Die vollständige Frontendprüfung bestand mit 1.417 Tests in 130 Testdateien
und einem Snapshot. Zusätzlich bestanden die Typprüfung, der Produktionsbuild,
29 Versions-/Releaseverträge, Fragmentprüfung, Index-Abgleich und
Whitespaceprüfung. Der Build meldet weiterhin Hinweise zu großen Chunks und
bereits statisch importierten PDF-Viewer-Übersetzungen; diese verhindern den
Build nicht und wurden in diesem Dokumentationsreview nicht umgebaut.

18 Chromium-Fälle decken de/en/fr/es/it/ar bei 1440/1024/390 Pixeln ab.
Zusätzlich zu Navigation, Suche, Escape/Fokus, JSON-LTR, fehlenden Zielen und
Abbrechen prüfen sie nun den Element-Inhaltslink mit Zurück/Vor sowie die
technischen Tab-Beschriftungen. Bericht und Screenshots:
`artifacts/docs-workspace/browser-results.json` und
`artifacts/docs-workspace/browser-results/`.
Die Schnellstart-Ansichten aller sechs Sprachen wurden visuell geprüft;
die Sprachprüfung ist keine professionelle Übersetzungsfreigabe sämtlicher Texte.

Der bereits abgeschlossene echte Account-/Designer-Lauf aus Schritt 4 wurde
anhand von `report.json`, den separaten Privat-/Firmen-Dokumentationsnachweisen
und `cleanup.json` erneut nachvollzogen:
`artifacts/connected-account-browser/1796360110831-557edb9a/`.
Er belegt echte Vorschau, Erhaltung des Dokuments beim Abbrechen und bewusstes
Öffnen/Speichern mit beiden Kontotypen. Er wurde wegen der reinen UI-Korrekturen
in Schritt 6 nicht erneut ausgeführt. Die 18 aktuellen Chromium-Fälle verwenden
synthetische API-Antworten und ersetzen diesen Integrationsnachweis nicht.

Reproduzierbare Prüfungen:

```bash
npm --prefix pvad-designer test -- --runInBand
npm --prefix pvad-designer run type-check
npm --prefix pvad-designer run build
(cd pvad-designer && npx playwright test --config playwright.docs-workspace.config.ts)
node tools/documentation/build-designer-search.mjs --check
node tools/versioning/pvad-version.mjs check
node tools/versioning/pvad-version.mjs fragments
node --test tools/versioning/pvad-version.test.mjs tools/versioning/pvad-release-author.test.mjs
git diff --check
```

Das technische Gesamtreview ist damit abgeschlossen; es wurden keine weiteren
blockierenden Befunde im beschriebenen Umfang festgestellt. Alle sechs
Umsetzungsschritte sind erledigt. Eine persönliche Designfreigabe durch den
Nutzer wird nicht vorweggenommen. Die englische Langreferenz, technische
Eigenschaftsbeschreibungen und einzelne Beispieldaten bleiben ausdrücklich
englisch; nicht jedes alte C#-/API-Beispiel wurde gegen den aktuellen Backend-
Vertrag ausgeführt. Diese bestehende Inhaltsgrenze ist kein Nachweis für neue
Formatfähigkeiten. Chromium-Prüfung ersetzt keine separate Safari-/Firefox-
Abnahme. Keine neue Datenbank, Migration oder Cloud-Abhängigkeit erforderlich.

Die Reviewkorrekturen sind als Patch in
`product-metadata/release-fragments/designer-documentation-review-fixes.json`
erfasst; die neuen Dokumentationsfähigkeiten behalten ihre vorhandenen
Minor-Fragmente. Produktversion bleibt 1.1.0. Weiterhin kein Commit, Push oder
Merge; bestehende unabhängige Änderungen bleiben erhalten.

## Inhaltspflege nach dem Redesign — sechs Folgeschritte

Beauftragt am 2026-12-04 nach der Inhaltsanalyse. Gilt ausschließlich für die
Designer-Dokumentation; die öffentliche Dokumentationswebsite bleibt außerhalb
dieser Änderung. Die abgeschlossenen Redesign-Schritte oben werden nicht erneut
als offen geführt. Änderungen bleiben uncommittet.

1. [x] Veraltete Bedienanleitungen korrigieren: Navigation, Panels, Import,
   Speicherung, native Projektdateien und Export; sechs Sprachen und englische
   Langreferenz zusammen aktualisieren.
2. [x] API-/Codebeispiele gegen aktuelle Endpunkte, Anfrageverträge,
   Authentifizierung und Voraussetzungen prüfen und korrigieren.
3. [x] Ebenen, verschachtelte Gruppen, Sperren/Ausblenden, Lineale, Hilfslinien
   und Einrasten ausführlich erklären; zukünftige Elementcontainer abgrenzen.
4. [x] Autosave, Versionen, Veröffentlichung, Konflikte und Code-Workspace
   einschließlich Vergleich und Übernahme zusammenhängend dokumentieren.
5. [x] Konto-/Rollen-/Formatrechte, Migrationsfreigaben, Lizenzverlängerung und
   Einstiege zu PDF-Fachthemen und E-Rechnungen ergänzen.
6. [x] Alle ergänzten Inhalte und sechs Sprachen abschließend prüfen;
   Beispiel-, Link-, Browser- und Regressionsergebnisse dokumentieren.

### Inhaltspflege, Schritt 1

Schnellstart und Import-/Exportanleitung nennen jetzt die aktuellen
Arbeitsbereiche, Panels und Projektaktionen. Speicherung im Konto, portables
PVADP-/PVADS-Projekt, lokaler JSON-Export und PDF-Ausgabe werden unterschieden.
Die englische Langreferenz empfiehlt JSON nicht mehr als primären Speicherweg,
verortet Seiten nicht mehr unten und führt Quelldateiimport nicht mehr über die
Vorlagenseite. Die Beschreibung der Eigenschaften verspricht nicht länger,
dass jede technische Eigenschaft im Inspector bearbeitbar sei. Vorhandene
Überschriften-IDs und alle 16 Artikel bleiben erhalten. Die technischen
Render-Beispiele sind bewusst dem folgenden Schritt 2 zugeordnet und noch
nicht als korrigiert freigegeben. Keine neue Formatunterstützung zugesagt;
keine Spreadsheet-Editorfunktion und keine öffentliche Dokumentationsseite
geändert. Der Suchindex wurde aus der aktualisierten Referenz neu erzeugt.

Verifikation für Inhaltspflege Schritt 1: 152 betroffene Frontendtests in drei
Testdateien bestanden; alle 18 Chromium-Fälle mit sechs Sprachen und drei
Bildschirmbreiten bestanden. Typprüfung und Produktionsbuild bestanden,
ebenso 29 Versions-/Releaseverträge, Versions- und Fragmentprüfung,
Suchindex-Abgleich (55 Referenzabschnitte) und Whitespaceprüfung.
Arabische Anleitungen berücksichtigen die gespiegelte Panelanordnung.
Releasefragment `designer-documentation-current-workflows.json`: Patch,
Designer/Dokumentation; Produktversion 1.1.0 unverändert. Schritte 2–6 dieser
Inhaltspflege sind noch offen; keine Aussage über deren Abschluss.


### Inhaltspflege, Schritt 2 — API- und Codebeispiele

Der Designer unterscheidet nun drei Renderingverträge: direktes Design im Body
an `/api/pvad/templates/render-design`, Daten im Body mit Query-`templateId`
an `/api/pvad/templates/render` und das asynchrone Objekt mit `templateId` und
`payload`. Export verwendet das Design direkt im Body und `format` in der
Query. Die sechs lokalisierten API-Anleitungen und die englischen technischen
Beispiele erklären dieselben Unterschiede.

Die Haupt-C#-Anleitung verwendet jetzt `PVAD.Core.Contracts.DesignExportDto`,
`PageDto`, `ElementDto` und `PageSettingsDto` statt nachgebauter lokaler Klassen.
Geometrie, nullable Eigenschaften, Tabellen-/Chartdaten und Style-Dictionaries
wurden gegen den aktuellen Vertrag korrigiert. Der Serializerhinweis verweist
auf die tatsächlich verwendeten System.Text.Json-Attribute und Extension Data;
die bisher pauschal empfohlene Newtonsoft-Alternative wurde ersetzt.

Das irreführende minimale Server-/Controllerbeispiel wurde durch den Start des
vorhandenen Hosts und einen echten Browser-Anfrageablauf ersetzt. Beschrieben
sind angemeldete Sitzung, Same-Origin-Aufrufe, frischer CSRF-Token, Anwendungs-
header und die Grenze gegenüber Servicekonten. Die Beispiele enthalten keine
Zugangsdaten. Erfundenen Standardports und einheitlichen Fehlerantworten wird
nicht mehr vertraut; Status und Content-Type werden explizit geprüft. Ältere
C#-Ausführungs- und Migrationsrouten sind als Kompatibilitätswege gekennzeichnet,
mit Verweisen auf den versionierten Code-Workspace bzw. Migrationskatalog.
Bestehende Artikel und die 55 Referenzsprungziele bleiben erhalten.

Prüfungen:

- 1.417 Frontendtests in 130 Testdateien und ein Snapshot bestanden;
  nach dem letzten Referenzhinweis bestanden nochmals die 152 betroffenen Tests.
- 18 Chromium-Fälle mit sechs Sprachen und drei Bildschirmbreiten bestanden.
- Typprüfung, Produktionsbuild, 29 Versions-/Releaseverträge, Versions- und
  Fragmentprüfung, Index-Abgleich und Whitespaceprüfung bestanden.
- `node --test tools/documentation/designer-api-examples.test.mjs`: sechs
  Prüfungen für rohe Designanfrage, Sitzung/CSRF, Abbruch bei fehlendem Token,
  HTTP-/Content-Type-Fehler, gespeicherte Vorlagen, DTO-Tabellentypen und
  die deklarierten Methoden/Pfade der gesamten API-Übersicht bestanden.
- `node tools/documentation/verify-designer-csharp.mjs`: die fünf Haupt-C#-
  Beispielblöcke wurden gemeinsam gegen das aktuelle Core-Projekt kompiliert
  und ausgeführt. DTO-Roundtrip und die kodierte Query mit rohem Datenbody
  wurden mit einem synthetischen HttpMessageHandler geprüft. Temporäre
  Dateien werden danach entfernt. Die Prüfung benötigt das .NET-10-SDK und
  die Core-Projektabhängigkeiten.

Grenzen: Die HTTP-Verhaltensprüfungen verwenden synthetische Antworten;
HTTP-Anfragezusammensetzung ist kein erneuter echter PDF-Renderingnachweis.
Die reale Account-/PDF-Integration aus dem Redesign bleibt separat dokumentiert
und wurde hierfür nicht erneut ausgeführt. Die C#-Prüfung gilt für die fünf
Hauptbeispiele, nicht für die native Ausführung jedes elementbezogenen Katalog-
Snippets oder aller Migrationen. Es wurden weder neue Serverendpunkte noch
Authentifizierungsregeln, öffentliche Website-Texte, Produktionsschlüssel oder
Schema-Dateien geändert. Die gemeinsame API wird ausschließlich dokumentiert.

Releasefragment `designer-documentation-api-contracts.json`: Patch,
Designer/Dokumentation; Version 1.1.0 unverändert. Schritte 3–6 der
Inhaltspflege bleiben offen. Kein Commit, Push oder Merge.

### Inhaltspflege, Schritt 3 — Ebenen und Präzision

Die Editor-Übersicht enthält in de/en/fr/es/it/ar jeweils drei Anleitungen mit
insgesamt 18 nummerierten Schritten. Beschrieben sind Ebenensuche und Auswahl,
Zeichenreihenfolge, Gruppieren mit gleichem Elternknoten/Geltungsbereich,
Verschachteln und Umordnen im Baum, geerbte Sichtbarkeit/Sperren, Aufheben und
Löschen von Gruppen sowie unterstützte Gruppentransformationen. Die Anleitung
unterscheidet ausgeblendeten Dokumentinhalt von ausgeblendeten Workspace-Panels.
Das Ablegen auf einem Element ordnet im Elternzweig um und erzeugt keinen
Elementcontainer. Seiten und gemeinsame Elemente bleiben getrennte Bereiche.

Die Präzisionsanleitung erklärt Dokumenteinheiten, Zoom, seitenbezogene
Hilfslinien aus Linealen und über Seiteneigenschaften, numerische Positionen,
Sperren, Entfernen außerhalb der Seite, Enter/Escape, intelligentes Einrasten,
Alt zum Aussetzen sowie das gesonderte Rastereinrasten. Hilfslinien sind keine
PDF-Linien. Die englische Langreferenz ergänzt einen tatsächlichen verschachtelten
Gruppenbaum; Area/Circle/Image/Textbox-Container bleiben ausdrücklich Vorschläge.
Die Beschreibungen wurden gegen LayerTreePanel, LayerGroupActions,
layerOperations, GuideControls, useGuideDrag, documentRuler und die Einbindung
in SimplePvadSurface geprüft. Es wurde keine neue Containerfunktion umgesetzt.

Die drei bisherigen Abschnitts-IDs bleiben bestehen. Optionale nummerierte
Anweisungen werden als echte geordnete Listen gerendert; Artikel ohne solche
Anweisungen erzeugen keine leere Liste. Die lokale Suche indexiert zusätzlich
die Anweisungen. Regressionen prüfen die Listenstruktur und die Auffindbarkeit
von ausschließlich in Schritten beschriebenen Aktionen in allen sechs Sprachen.

Verifikation: 1.424 Frontendtests in 130 Testdateien und ein Snapshot bestanden;
nach der abschließenden Formulierungspräzisierung nochmals 159 betroffene Tests.
Typprüfung, Produktionsbuild, 35 API-/Versions-/Releaseverträge, Versions- und
Fragmentprüfung, Suchindex-Abgleich (55 Referenzabschnitte) und Whitespaceprüfung
bestanden. 18 Chromium-Fälle mit sechs Sprachen bei 1440/1024/390 Pixeln bestanden;
sie prüfen jetzt auch die 18 Anweisungsschritte, das direkte Präzisionsziel und
fehlenden horizontalen Überlauf. Bericht und Screenshots liegen unter
`artifacts/docs-workspace/browser-results.json` und
`artifacts/docs-workspace/browser-results/` (`docs-precision-*.png`). Deutsche
Desktop- und arabische Mobilansicht wurden zusätzlich visuell geprüft.

Der erste Browserlauf hatte einen gestörten Suchfall: Währenddessen wurden
Formulierungen präzisiert, worauf Vite die Anwendung neu lud und erneut
Feature-/Benachrichtigungsanfragen auslöste. Der vollständige Wiederholungslauf
auf unverändertem Stand bestand ohne übersprungene oder wiederholte Einzelfälle.
Browser-API-Antworten sind synthetisch; der reale Backend-Nachweis des Redesigns
wurde hierfür nicht erneut ausgeführt. Eine professionelle Übersetzungsfreigabe
wird nicht behauptet. Keine Datenbank-, Backend-, Container- oder Migrationsänderung.

Releasefragment `designer-documentation-layers-precision.json`: Patch,
Designer/Dokumentation; Produktversion 1.1.0 unverändert. Schritte 4–6 dieser
Inhaltspflege bleiben offen. Kein Commit, Push oder Merge.


### Inhaltspflege, Schritt 4 — Speicherung und Code-Workspace

Die Artikel Dokumentoperationen und Code-Workspace enthalten in allen sechs
Sprachen acht Schritte zu Speicherung/Versionen und zwölf zum Code-Workflow.
Der bestehende Artikel `json-to-csharp` heißt nun im Themenbaum Code-Workspace
mit sprachgerechter Bezeichnung; sein Direktlink und die drei Abschnittsziele
bleiben gültig. Die englische Langreferenz ergänzt die Workflowgrenzen, ohne
neue H3/H4-Überschriften oder andere Nummern für bestehende Ziele einzuführen.

Die Anleitungen unterscheiden visuellen Konto-Autosave, manuelles Speichern,
lokale Sicherung, natives Projekt und PDF-Ausgabe. Sie erklären bestätigte
Speicherung, Offline-/Fehlerzustände, HTTP-409-Konflikte, Sicherung vor dem
Neuladen und Als neu speichern. Versionsschnappschuss und Veröffentlichung
bleiben eigene Aktionen; identische Versionsinhalte können wiederverwendet
werden. Veröffentlichen ist kein öffentliches Teilen einer lokalen Projektdatei.

Die schreibgeschützte Codeansicht ist von der ausdrücklichen Bearbeitungsaktion
zum gespeicherten Code-Workspace getrennt. JSON, C# Model, C# PDF und
FromBase64String haben unabhängige Entwürfe. Dokumentiert sind aktiver
Code-Autosave, Validieren/Ausführen, ungültig gewordene Vorschauen nach
Quelländerung, Konvertierung mit Zielentwurfsprüfung, documentFidelity gegenüber
sourcePreservation sowie der Vergleich vor Übernahme in den Designer.
Ersetzung ist keine automatische Zusammenführung. Geprüfte Revisionen und
Ausführungsergebnisse dürfen sich zwischen Vergleich und Bestätigung nicht
unbemerkt ändern; Abbrechen und HTTP 409 behalten die lokalen Quellen für die
weitere Prüfung bei. Vor Neuladen sind diese Quellen zu sichern.

Quellenabgleich: useDesignerTemplateAutosave, CreatePage, SavedTemplates,
designerTemplateApi, DesignerTemplatesController, CodeView, LiveCodeEditor,
codeWorkspaceApi und die bestehende Code-Workspace-Anleitung. Keine Speicher-,
Veröffentlichungs- oder Backendregeln wurden hierfür geändert. Die Suche erfasst
auch die neuen Anweisungstexte; die bisherigen 16 Artikel und 55 technischen
Referenzsprungziele bleiben bestehen.

Die Browserprüfung deckte einen Fehler bei optionalen Anweisungen auf:
`returnEmptyString: false` im produktiven i18next ließ fehlende Anweisungstexte
als Schlüssel erscheinen. Die bisherige Testkonfiguration hatte diesen Fall
nicht abgebildet. Der Dokumentoperationsfall scheiterte mit neun statt acht
Listenpunkten; nach Übernahme der produktiven Einstellung auch im Komponententest.
Der Fallback in Darstellung und Suchindex verwendet jetzt einen nach Trimmen
leeren, nicht als leere Übersetzung verworfenen Wert. Artikel ohne Anweisungen
zeigen keine leeren Listen oder Übersetzungsschlüssel. Auch der Suchindex wird
auf solche Schlüssellecks geprüft. Der erste Browserlauf wurde nach bestätigter
Ursache beendet; der vollständige Wiederholungslauf bestand ohne Retries/Skips.

Verifikation: 1.433 Frontendtests in 130 Testdateien und ein Snapshot bestanden,
einschließlich vorhandener Autosave-/Code-Workspace-Regressionsprüfungen.
18 Chromium-Fälle mit sechs Sprachen und drei Bildschirmbreiten bestanden,
jetzt zusätzlich mit Speicher- und Codeanleitungen, unveränderten Direktzielen
und Überlaufprüfung. Bericht und Screenshots unter
`artifacts/docs-workspace/browser-results.json` und
`artifacts/docs-workspace/browser-results/` (`docs-code-workflow-*.png`).
Deutsche Desktop- und arabische Mobilansicht wurden zusätzlich visuell geprüft.
Typprüfung, Produktionsbuild, 35 API-/Versions-/Releaseverträge, Versions- und
Fragmentprüfung, Suchindex-Abgleich und Whitespaceprüfung bestanden.

Grenzen: Browserfälle verwenden synthetische API-Antworten. Die reale
Account-/Persistenz-/Code-Integration des Redesigns bleibt gesondert dokumentiert
und wurde für diese Inhaltsänderung nicht erneut ausgeführt. Eine professionelle
Übersetzungsfreigabe wird nicht behauptet. Keine Datenbankmigration, neue
API-Funktion oder Änderung der öffentlichen Dokumentationswebsite.
Releasefragment `designer-documentation-saving-code-workflow.json`: Patch,
Designer/Dokumentation; Version 1.1.0 unverändert. Schritte 5–6 dieser
Inhaltspflege bleiben offen. Kein Commit, Push oder Merge.


### Inhaltspflege, Schritt 5 — Rechte, Lizenzen und Fachthemen

In de/en/fr/es/it/ar wurden 20 zusätzliche Anleitungsschritte in Import/Export,
Dokumentoperationen, Migration und Dokumentationsübersicht ergänzt. Die Inhalte
unterscheiden Kontopolitik, Rollenberechtigung, implementierte/verfügbare Funktion
und native Produktrechte. Persönliche Lizenzzuordnung und Firmenkontext werden
erklärt; höhere Rollen ersetzen keine fehlenden Kontorechte.

Die Formatübersicht beschreibt private Import-/Exportrechte einschließlich
PDF-/SVG-/Bildimport, OCR/Bildanalyse und Bild-/Textformat-Exportbeschränkungen.
HTML/XML-Import bleibt ausdrücklich nur policy-erlaubt und nicht implementiert.
JSON-Export sowie bestimmte PDF-/E-Rechnungs-Lese- und Prüfrechte bleiben für
Privatkonten unentschieden; daraus wird keine Freigabe abgeleitet. XLS-Import
und -Export bleiben für beide Kontotypen zurückgestellt. Es wurde keine bisher
offene Produktentscheidung getroffen oder ein Recht durch Dokumentation erweitert.

Der Migrationsablauf erklärt Anfragen für die genaue Fähigkeit/Anbieter-Kombination,
Hersteller-Admin-Entscheidung, pending/approved/declined/cancelled, Zurückziehen
eigener offener Anfragen sowie weiter erforderliche Rollen-/Laufzeit-/signierte
Anbieterrechte. Die Anleitung verspricht keine pauschale Freigabe oder
Verfügbarkeit für jede Rolle oder jeden privaten Arbeitsbereich.

Die Lizenzanleitung beschreibt Account-Lizenzdetails, ausstehende Ausstellung,
bedingt verfügbare kostenlose Verlängerung, neuen Download und Laden in der
nativen Anwendung. Drei Kalendermonate und null Kulanz gelten für die kostenlose
native Lizenz; das wird nicht mit einer Web-Testlaufzeit, einem Datum für eine
Preisumstellung oder einem Offline-Modus des Web-Designers gleichgesetzt.
Hersteller-Signierschlüssel bleiben beim Hersteller; PDF-Signaturzertifikate sind
ein anderes Thema. Verlängerung erweitert keine Funktions-/Anbieterrechte.

Einstiege zu Viewer-Vertrauensprüfungen, Signaturen, Schwärzung, PDF/A/PDF/UA und
E-Rechnungen erläutern die jeweiligen Ergebnisgrenzen: Markierung entfernt noch
keinen Inhalt, Metadaten allein beweisen keine Barrierefreiheit, strukturelle
Erkennung und fachliche Prüfung sind keine pauschale offizielle Konformität.
Direktlinks führen zu bestehenden Viewer-, E-Rechnungs- und PDF-Migrationsrouten.
Der Account-Lizenzlink verwendet die vorhandene konfigurierte Account-URL-Funktion;
keine neue fest eingetragene Serveradresse und keine Verarbeitungsaktion beim Lesen.
Die regulären Zugriffsschranken bleiben an den Zielseiten wirksam.

Quellenabgleich: PvadAccountLicensePolicy, PvadAccountCapabilityMiddleware,
DesignerMigrationApprovalsController, migrationApprovalsApi/useMigrationApprovals,
AccountNativeLicensesController, PvadNativeLicenseFreeRenewal, Account-Lizenzseite,
App-Routen, PDF-Viewer und E-Rechnungs-/Validierungsansicht. Die englische
Langreferenz enthält dieselben Grenzen; 16 Artikel und 55 Referenzsprungziele
bleiben erhalten. Die lokale Suche erfasst auch Rechte-/Anfragestatus und
Lizenzanweisungen in allen sechs Sprachen.

Verifikation: 1.443 Frontendtests in 130 Testdateien und ein Snapshot bestanden;
164 fokussierte Navigations-/Suchtests bestanden. Die neuen Regressionen prüfen
Anweisungslängen, Suchziele, existierende Produktlinks und die konfigurierte
Account-Lizenzadresse. 18 Chromium-Fälle mit sechs Sprachen bei 1440/1024/390
Pixeln bestanden, ohne Retries/Skips; sie prüfen zusätzlich Format-/Fachthemen,
Migration, Lizenz-Direktziel und horizontalen Überlauf. Bericht und Screenshots:
`artifacts/docs-workspace/browser-results.json` und
`artifacts/docs-workspace/browser-results/` (`docs-license-workflow-*.png`).
Deutsche Desktop- und arabische Mobilansicht wurden zusätzlich visuell geprüft.
Typprüfung, Produktionsbuild, 35 API-/Versions-/Releaseverträge, Versions- und
Fragmentprüfung, Suchindex-Abgleich und Whitespaceprüfung bestanden.

Grenzen: Browserfälle verwenden synthetische API-Antworten. Echte
Lizenzausstellung/-verlängerung, PDF-Fachoperationen und E-Rechnungskonformität
wurden durch diese Inhaltsänderung nicht erneut integriert geprüft; der bestehende
reale Account-/Lizenznachweis bleibt separat dokumentiert. Keine professionelle
Übersetzungsfreigabe. Cloud-Anbieter/Produktionsschlüssel bleiben zurückgestellt;
keine Produktionsautomatik aktiviert, kein Backend-/Datenbank-/Rollenumbau und
keine Änderung der öffentlichen Dokumentationswebsite.
Releasefragment `designer-documentation-account-license-guides.json`: Patch,
Designer/Dokumentation; Version 1.1.0 unverändert. Schritt 6 der Inhaltspflege
bleibt offen. Kein Commit, Push oder Merge.


### Inhaltspflege, Schritt 6 — Abschlussreview und technische Abnahme

Alle sechs Folgeschritte dieser Designer-Inhaltspflege sind abgeschlossen.
Scope: 16 Designer-Artikel, neue Anweisungen in sechs Sprachen, die gezielt
aktualisierte englische Langreferenz, Element-/Artikelnavigation und Suche sowie
die zugehörigen Beispiele und Direktlinks. Unabhängige uncommittete Änderungen
an Startseite, Vorlagen, Viewer oder Spreadsheet-Editor werden dadurch nicht
als mitreviewt oder freigegeben betrachtet. Keine persönliche Designfreigabe
oder professionelle Übersetzungsfreigabe wird vorweggenommen.

Das Abschlussreview hat weitere konkrete Befunde korrigiert:

| Befund | Ergebnis |
| --- | --- |
| Suchen und Ersetzen verweist in einem alten Abschnitt noch auf den Toolbar-Suchknopf. | Der Einstieg nennt nun das aktuelle Editor-Aktionsmenü. |
| Workbook-JSON wird als natives PVADS-Format und pauschal verlustlos dargestellt. | Workbook-JSON und das `.pvads`-Paket sind getrennt; Projektaktionen, Kontorechte und tatsächliche Import-/Exportwege werden erklärt. Der falsche SpreadsheetDto-Quellpfad ist korrigiert. |
| Pauschale pixelgenaue/volle Formattreue sowie veraltete Mengen-/Verpackungsangaben. | Ausgabeprüfung, unterstützte Features und tatsächliche Antwortverpackung ersetzen diese Zusagen. XLS bleibt ausdrücklich zurückgestellt. |
| Stilwerte werden teilweise weiterhin als nullable Eigenschaften einer ElementStyle-Klasse beschrieben. | Die Zuordnung beschreibt `Style` als Dictionary und dessen Werte als `object`; nummerische/Stringwerte und mögliche JsonElement-Werte sind erläutert. |
| C# erscheint in arabischer Prosa oder Navigation als #C. | DocsText isoliert C#, C# Model und C# PDF per LTR-bdi in Überschriften, Anweisungen, Navigation und Suchtreffern. Kopierbare Texte und Suchdaten bleiben unverändert. |
| Die Quellenübersicht verweist teils auf historische Planungen statt gepflegte Fachanleitungen. | Vorhandene Fachquellen für native Projekte, Code-Workspace, Lizenzen und Migration ersetzen die betreffenden Einträge; eine Prüfung kontrolliert die referenzierten Dateien. |

Die Hinweiszeile der englischen Langreferenz benennt in allen sechs Sprachen
konkret gekürzte Ausschnitte und JSON mit Kommentaren. Solche Fragmente sind
vor Verwendung zu vervollständigen und zu validieren. Die eigenständige
Ausführung jedes SDK-/Formatbeispiels wird nicht pauschal behauptet. Die
geprüften fünf C#-Hauptblöcke sind hiervon getrennt nachgewiesen.

#### Endgültige Prüfbelege

- 1.444 Frontendtests in 130 Testdateien und ein Snapshot bestanden. Darin:
  alle bisherigen Artikel-/Elementlinks, 55 technische Referenzziele,
  Verlauf/Recovery, Suche, Berechtigungs-/Fehler-/Abbruchfälle der Beispiele,
  vorhandene Autosave-/Code-Workspace-Regressionen sowie die neue RTL-Isolation.
- Die sechs Sprachressourcen besitzen je 16 Artikel mit je drei nichtleeren
  Abschnitten; vorhandene Anweisungen haben nichtleere Schritte. Dies prüft
  Vollständigkeit und Struktur, keine professionelle sprachliche Richtigkeit.
- Nach der abschließenden Präzisierung der Style-Tabelle bestanden nochmals
  165 betroffene Navigations-/Suchtests und 37 API-/Versions-/Releaseverträge.
  Diese prüfen auch DTO-Typen, Style-Dictionary-Angaben, deklarierte API-Routen,
  Browseranfragen und vorhandene Quellverweise.
- Die fünf C#-Hauptbeispiele wurden erneut gegen das aktuelle Core-Projekt
  kompiliert und ausgeführt; DTO-Roundtrip und HTTP-Anfragezusammensetzung
  bestanden mit synthetischem Handler. Das ist kein echter Server-Renderlauf.
- 18 Chromium-Fälle mit de/en/fr/es/it/ar bei 1440/1024/390 Pixeln bestanden,
  ohne Retries/Skips. Sie prüfen Artikel-/Such-/Eigenschaftsziele, Tastatur,
  Fokus/Abbruch, JSON-LTR, C#-Isolierung, die neuen Workflows und Direktlinks
  sowie horizontalen Überlauf. Die anschließende reine Style-Tabellenkorrektur
  wurde über Vertrags-, Sprungziel- und Buildprüfungen abgesichert.
- Browserbericht: `artifacts/docs-workspace/browser-results.json`;
  Screenshots: `artifacts/docs-workspace/browser-results/` mit `docs-*`,
  `docs-code-workflow-*` und `docs-license-workflow-*`. Die arabische mobile
  Codeanleitung wurde nach der LTR-Korrektur zusätzlich visuell geprüft.
- Abschließende Typprüfung, Produktionsbuild, Versions-/Fragmentprüfung,
  reproduzierbarer Suchindex (55 Referenzabschnitte) und Whitespaceprüfung
  bestanden. Die bestehenden Buildhinweise zu Chunks/doppelten dynamischen
  PDF-Viewer-Importen sind keine neuen Dokumentationsfehler.

Reproduzierbare Befehle zusätzlich zu den bisherigen Frontend-/Browserprüfungen:

```bash
node --test tools/documentation/designer-api-examples.test.mjs
node tools/documentation/verify-designer-csharp.mjs
node tools/documentation/build-designer-search.mjs --check
node tools/versioning/pvad-version.mjs check
node tools/versioning/pvad-version.mjs fragments
node --test tools/versioning/pvad-version.test.mjs tools/versioning/pvad-release-author.test.mjs
```

#### Verbleibende Grenzen und separater Folgebedarf

Keine weiteren blockierenden Befunde im beschriebenen Designer-Umfang.
Browser-API-Antworten sind synthetisch; echte PDF-/Account-/Lizenzintegration
bleibt mit dem bisherigen separaten Nachweis
`artifacts/connected-account-browser/1796360110831-557edb9a/` dokumentiert und
wurde für diese Inhalte nicht erneut ausgeführt. Separate Safari-/Firefox-
Abnahme und vollständige Ausführung aller nativen Element-/Migrationsbeispiele
sind nicht erfolgt. Die technische englische Referenz bleibt ausdrücklich
englisch. Keiner dieser Tests ist ein amtlicher Konformitätsnachweis für
PDF/A, PDF/UA oder E-Rechnungen.

Außerhalb der Designer-Inhaltspflege bleibt der zuvor erkannte Abgleich des
externen Design-Schemas mit layerTree/sharedLayerTree/guides sowie die alte
Code-Workspace-Einschränkung unter Current boundaries in
`docs/native-designer-project-formats.md` als separater Folgeauftrag festgehalten.
Die öffentliche Dokumentationswebsite wurde nicht vollständig inhaltlich
abgenommen oder verändert. Diese Punkte verhindern nicht die hier geprüften
Designerabläufe, sind aber keine erledigte globale Dokumentationsbereinigung.
Cloud-Anbieter, Produktionsschlüssel und Produktionsausstellung bleiben
zurückgestellt; keine neue Rolle, Datenbankmigration oder Produktfähigkeit.

Releasefragment `designer-documentation-final-review.json`: Patch,
Designer/Dokumentation; die bestehenden Fähigkeitsfragmente bleiben getrennt.
Version 1.1.0 unverändert. Änderungen bleiben uncommittet: kein Commit, Push,
PR oder Merge ausgeführt.

## Neue Inhaltsaufteilung ab 2026-12-05

Der Nutzer hat anschließend eine neue Aufgabenverteilung festgelegt: Der Designer
soll die kompakte technische Referenz enthalten; die öffentliche Dokumentationsseite
soll ausführliche Erklärungen, vollständige Beispiele und Demos übernehmen.
Die abgeschlossenen Arbeiten oben bleiben als Implementierungs- und Prüfgeschichte
erhalten. Ihre damalige Platzierung langer Bedienanleitungen ist damit kein
verbindlicher Zielzustand für die nächste Ausbaustufe mehr.

Der detaillierte Folgeplan steht in
[Designer Referenz und öffentliches Handbuch mit gemeinsamer Pflege](Documentation-Split-and-Maintenance.md).
Er spezifiziert auch eine noch zu implementierende Projekt-Skill mit Aufgabenregister
und CI-Prüfungen. Dieser Nachtrag setzt den Plan nicht um und aktiviert keine Skill
oder Hintergrundautomation. Alle bestehenden Änderungen bleiben uncommittet.
