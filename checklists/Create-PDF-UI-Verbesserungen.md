# Create PDF – UI-Verbesserungen (6 Schritte)

Stand: 2026-11-29. Branch/Worktree: `feature/create-pdf-workspace-redesign`.
Entwurf: https://claude.ai/artifact/HzfwyhmCnRoyUcM1b1vg6S (privat).

Regeln für alle Schritte:

- Alle vorhandenen Funktionen, Rechte und Tastenkürzel bleiben erhalten.
- Bestehende Test-Selektoren (`.editor-stage-zoom`, `.editor-fit-page`,
  `.editor-pdf-statusbar`, …) bleiben stabil oder werden mit den Tests angepasst.
- Pro Schritt: Typecheck, betroffene Unit-Tests, Browser-Nachweis
  (`node tools/native-licensing/connected-account-browser.mjs`), Screenshots.
- Kein Commit ohne ausdrückliche Freigabe.

## Schritt 1 – Schnelle Verbesserungen

- [x] Undo/Redo mit eindeutigen Icons (Pfeil zurück/vor statt zwei „Neu laden“-Icons).
- [x] Doppelte Seitenmaße („595 × 842 px“) aus der Werkzeugleiste des PDF-Arbeitsbereichs entfernen.
- [x] Leiste über der Seite (Seite x/y, Maße, Zoom) im PDF-Arbeitsbereich entfernen;
      „Seite einpassen“, −, Prozent, + in die Statuszeile verschieben.
- [x] Horizontale Scrollleiste im PDF-Arbeitsbereich nur anzeigen, wenn die Seite breiter als die Fläche ist.
- [x] Verlauf, Fokus und Ansicht als gleich große, beschriftete Buttons mit Icon.
- [x] PDF-Navigation in Create PDF standardmäßig eingeklappt (bereits vorhanden: `pdf-workspace-sidebar-collapsed`, Standard `true`).
- [x] Hinweise (Toasts) im PDF-Arbeitsbereich unten mittig statt über dem Inspektor (Klicks gehen weiterhin durch).
- [x] Typecheck grün; Jest 114 Suites / 1180 Tests grün.
- [x] Synthetische Browserfälle (`playwright.account-policy.config.ts`): Desktop 39/39, Mobil 12 bestanden, 27 bewusst übersprungen.
- [x] E2E-Erwartung in `account-designer-flow.spec.ts`: Scrollleiste sichtbar genau dann, wenn die Seite überläuft.
- [ ] Verbundener Lauf mit echter API/Datenbank (`connected-account-browser.mjs`) – noch offen.

## Schritt 2 – Werkzeugleiste in einer Zeile

- [x] Name + Speicherstatus | PDF/Word + Design/Vorschau/Code | Undo/Redo, Ansicht, Verlauf, Fokus, „⋯“, Download
      (Reihenfolge per CSS `order`; `.editor-workspace-actions` mit `display: contents` in der Leiste).
- [x] „Design actions“ als „⋯“-Button am Ende; Zugänglichkeitsname und Klassen `.editor-brand-menu*` unverändert, Menü rechtsbündig.
- [x] Einzeilig ab ca. 1180 px Fensterbreite (DE/EN/AR/FR geprüft); darunter bricht der Download-Button sauber um,
      Gruppen werden nie gequetscht. Unter 1240 px Leistenbreite zeigen Ansicht/Verlauf/Fokus nur Icons (Text bleibt für Screenreader).
- [x] Kicker „UI DESIGNER“ im PDF-Arbeitsbereich ausgeblendet; Höhe der Leiste ≈ 57 px statt ≈ 110 px.
- [x] Typecheck, Jest 1180/1180, synthetische Browserfälle 51 bestanden / 27 bewusst übersprungen.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

## Schritt 3 – Icon-Leisten links und rechts

- [x] Links: Elemente, Inhalte, Seiten, Ebenen. Rechts: Seite, Element (Gruppen „Left panels“ / „Properties view“ unverändert benannt).
- [x] Klick öffnet, erneuter Klick auf dasselbe Icon oder „Bereich einklappen“ (») schließt; Zustand pro Konto in
      `pvad.workspace-panels.v1:*` gespeichert (`open.left/right`), alte gespeicherte Werte bleiben gültig.
- [x] Zähler am Icon „Element“ bei Mehrfachauswahl; Hinweispunkt an „Seite“ bei ungeexportierten Seiteneinstellungen.
- [x] Verschachtelte Reiter (Elements/Content) im PDF-Arbeitsbereich entfallen; „Inhalte“ ist eigener Leisteneintrag.
- [x] Ansicht-Menü (welche Einträge existieren), Fokusmodus (blendet Panels samt Leisten aus) und „Layout zurücksetzen“ (öffnet beide Seiten) abgestimmt.
- [x] Neuer Schlüssel `workspacePanels.collapse` in allen 6 Sprachen; RTL gespiegelt.
- [x] Tests: neuer Browserfall „Icon rails collapse and reopen …“; drei Tests und zwei Szenarien des verbundenen Laufs
      klickten „Element“/„Page“, obwohl bereits aktiv – jetzt wird der aktive Zustand geprüft (Klick würde einklappen).
- [x] Typecheck, Jest 1180/1180, synthetische Browserfälle 52 bestanden / 28 bewusst übersprungen.
- [ ] Teilweise: Leiste ist eigene Komponente (`WorkspaceRail.tsx`); der Inhalt der Panels steckt noch in
      `SimplePvadSurface.tsx` – Auslagerung als eigener, rein technischer Schritt.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

## Schritt 4 – Inspektor kompakt

- [x] Mehrfachauswahl: Anzahl + ein Hinweis oben; gesperrte Elemente nur erwähnt, wenn vorhanden („Locked: 0“ entfällt).
- [x] „Gilt für x von y“ nur noch, wenn eine Eigenschaft nicht alle bearbeitbaren Elemente erreicht (vorher unter jedem Feld).
- [x] Zweispaltige Felder; Farbfelder mit Farbvorschau; abweichende Werte als „Gemischt“.
- [x] Fett/Kursiv als Umschalt-Buttons (`aria-pressed="mixed"` bei gemischter Auswahl), Textausrichtung als Button-Gruppe.
- [x] Ausrichten/Verteilen als Symbolleiste; Zugänglichkeitsnamen („Align left“ …) unverändert.
- [x] Seiten-Inspektor: Hilfslinien stehen jetzt unter den Seiteneinstellungen statt ganz oben.
- [x] Neue Texte `multiSelection.textStyle`, `multiSelection.lockedUnchanged` in allen 6 Sprachen.
- [x] Typecheck, Jest 1182/1182 (2 neue Tests), synthetische Browserfälle 52 bestanden / 28 übersprungen.
- [ ] Bewusst nicht umgesetzt: Formate als Kacheln, Einheiten als Buttons und verknüpfte Ränder im Seiten-Inspektor –
      die vorhandenen Auswahllisten werden von vielen Tests und Abläufen genutzt; eigener Schritt nach Rücksprache.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

## Schritt 5 – Ebenen und Elemente

- [x] Ebenenbaum: Typsymbol je Element (gleiche Symbole wie die Palette), Symbole für Dokument/gemeinsame Elemente/Seite/Gruppe,
      Kinderanzahl, ausgeblendete Elemente kursiv; Auge/Schloss bei Hover/Fokus/Auswahl, abweichender Zustand immer sichtbar;
      Gruppen zeigen ausgeblendet/gesperrt als Symbol; Pfadanzeige der Auswahl („Seite 1 › Kopfbereich“, neuer Text `layerTree.path`).
- [x] Gruppenaktionen als Symbolleiste (Gruppieren, Aufheben, Vor, Zurück, Duplizieren, Ein-/Ausblenden, Sperren, Löschen);
      Namensfeld nur beim Gruppieren/Umbenennen; „Verschieben nach“, Bewegen und Transformieren kompakt.
      Alle Zugänglichkeitsnamen unverändert („Group“, „Move into“, „Apply transform“ …).
- [x] Kontextmenü (Rechtsklick/Umschalt+F10) im Baum – umgesetzt 2026-12-16; Nachweise in `Create-PDF-UI-Abnahme.md`.
- [x] Elemente-Palette als Kacheln (3 pro Reihe, Silbentrennung, Kurzbeschreibung bleibt im Tooltip und Zugänglichkeitsnamen);
      Favoritenstern in der Kachelecke. Kategorien waren bereits einklappbar.
- [x] Test „Compact PDF elements …“ erwartet jetzt kompakte Kacheln (≤ 80 px hoch, ≤ 90 px breit) statt Zeilen < 55 px.
- [x] Typecheck, Jest 1182/1182, synthetische Browserfälle 52 bestanden / 28 übersprungen.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

## Schritt 6 – Schnellformat an der Auswahl

- [x] Schwebende Leiste `QuickFormatBar.tsx` über der Auswahl (Einzel- und Mehrfachauswahl): Schriftart, Größe,
      Fett/Kursiv, Farbe, Ausrichtung links/zentriert/rechts, Gruppieren (ab 2 Elementen im selben Bereich),
      „Weitere Eigenschaften“ (öffnet den Element-Inspektor, auch wenn er eingeklappt ist).
- [x] Gleiche Store-Aktion wie der Inspektor (`editSelectedElements`): gesperrte Elemente, „Gemischt“ und ein Rückgängig-Schritt pro Änderung.
      Farbe wird erst beim Schließen der Farbauswahl übernommen (kein Undo-Schritt pro Zieh-Bewegung).
- [x] Ausgeblendet beim Ziehen, Skalieren, Drehen, Zeichnen, beim Ziehen von Hilfslinien und bei ausgewählten Gruppen.
- [x] Position: über der Auswahl mit Abstand zum Drehgriff, sonst darunter; RTL gespiegelt; eigene Stapelebene,
      damit Menüs aus der Werkzeugleiste (Ansicht, Verlauf, „⋯“) darüber liegen.
- [x] Tastatur: normale Tab-Reihenfolge, Enter übernimmt, Escape verwirft die Größe; Editor-Tastenkürzel werden in der Leiste nicht ausgelöst.
- [x] Neue Texte `quickFormat.label`, `quickFormat.more` in 6 Sprachen; neuer Browserfall „Quick format bar …“.
- [x] Typecheck, Jest 1182/1182, synthetische Browserfälle 53 bestanden / 29 übersprungen.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen (für alle Schritte gemeinsam vor dem Commit).

## Zusatz – Werkzeugleiste: einheitliche Größen und Autosave-Schalter

Entwurf: Zeichenfläche „Werkzeugleiste: einheitliche Größen und Autosave“ im Artifact.
Gemessen vorher: 5 Höhen (24/32/34/38/40 px), 3 Rundungen, 4 Schriftgrößen.

- [x] Alle Bedienelemente der PDF-Werkzeugleiste 32 px hoch, Rundung 8 px, Schrift 13 px; Segmentgruppen (PDF/Word,
      Design/Vorschau/Code) 32 px mit 24-px-Segmenten, aktives Segment weiß statt orange; nur „PDF exportieren“ gefüllt.
- [x] Neuer Browserfall prüft, dass jedes Bedienelement der Leiste 32 px hoch ist (nach der Einblend-Animation gemessen).
- [x] Schalter „Auto-Speichern“ (role="switch") vor dem Speicherstatus, nur im PDF-Arbeitsbereich.
- [x] Speicherstatus als reiner Text („Gespeichert · 14:32“); Uhrzeit außerhalb der Status-Rolle, damit „Saved“ exakt bleibt.
- [x] Aus: kein zeitgesteuertes Speichern; Button „Speichern ⌘S/Ctrl+S“ (32 px) bei ungespeicherten Änderungen,
      Status-Text dann nur für Screenreader; Nachfrage beim Verlassen (vorhandener beforeunload-Schutz).
- [x] ⌘S/Ctrl+S speichert sofort in jedem Modus (auch bei eingeschaltetem Autosave); Fehler/Offline: „Erneut speichern“.
- [x] Wieder einschalten speichert Ausstehendes sofort.
- [x] Hook `useDesignerTemplateAutosave(enabled, automatic)` mit `save()` und `savedAt`; 2 neue Unit-Tests.

Getroffene Standardentscheidungen (änderbar):
1. Einstellung gilt pro Konto/Organisation (`pvad.autosave.v1:*`, lokal gespeichert wie die Panel-Einstellungen).
2. Standard „An“; keine Sperre durch Firmenkonten.
3. Bei „Aus“: Nachfrage beim Verlassen und ⌘S.
4. Veröffentlichen und Versionen setzen weiterhin einen gespeicherten Stand voraus (Buttons wie bisher deaktiviert,
   bis gespeichert ist); Code-Ansicht/Vergleich speichert vorher automatisch (vorhandenes `flush`). Der PDF-Export nutzt
   den aktuellen Inhalt und braucht kein Speichern.

- [x] Typecheck, Jest 1184/1184, synthetische Browserfälle Desktop 42/42, Mobil bestanden.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

## Zusatz – Vorschau im Arbeitsbereich

Entwurf: Zeichenflächen „Vorschlag: Vorschau“ und „Vorschau: heute und Vorschlag“ im Artifact.

- [x] Vorschau nutzt dieselbe Werkzeugleiste wie das Design (Zurück, Name, Auto-Speichern, PDF/Word, Design/Vorschau/Code);
      zweite Kopfzeile, blauer Export-Button und „← Zurück zum Editor“ entfallen; Überschrift bleibt für Screenreader.
- [x] Ein orangener Export-Button („Exportieren ▾“) mit PDF, Bild, JSON, Drucken, „Weitere Formate …“; schließt mit Escape
      (Fokus zurück) und Klick daneben; Einträge bleiben Buttons (Tests/Szenarien unverändert). „Im PDF-Viewer öffnen“ nach PDF-Export.
- [x] Seitenübersicht links (Miniaturen, Klick springt, aktuelle Seite markiert), Standard offen; Dokument-Info rechts, Standard zu;
      Zustand pro Konto (`pvad.preview-panels.v1:*`).
- [x] Vorschau-Hinweis oben, ausblendbar und gemerkt (`pvad.preview-notice.v1:*`).
- [x] Nur die Seitenfläche scrollt; Statuszeile mit „Seite x von y“ (folgt dem Scrollen), „Breite“, „Seite einpassen“ (Standard), Zoom.
- [x] Sprachwahl in der Statuszeile nur bei mehrsprachigen Dokumenten.
- [x] Fehlerbehebungen: „2 Seite“ → richtige Pluralform (i18next `_one/_other`); orangener Hauptbutton wurde beim Hover blau (alle Ansichten).
- [x] Legacy-Layout von `LivePreview` (Code-Editor, Paritätsseite) unverändert.
- [x] Tests: neuer Browserfall „Preview uses the workspace frame …“; Statuszeilen-Test unterscheidet Design- und Vorschau-Statuszeile;
      Live-Test nutzt „Design“ statt „Back to editor“. Typecheck, Jest 1184/1184, Browserfälle 55 bestanden / 31 übersprungen.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

## Zusatz – Code-Ansicht (nur lesen: JSON und C#)

Entwurf: Zeichenflächen „Vorschlag: Code-Ansicht (JSON und C#)“ und „Code-Ansicht: heute und Vorschlag“ im Artifact.

- [x] „Code“ in Create PDF zeigt das Design schreibgeschützt; keine Weiterleitung mehr: Adresse bleibt `/pdf/create`,
      die Navigation bleibt auf „Create PDF“. `?mode=code` (Navigation „PDF mit Code“, alte Links) öffnet weiter den Code-Arbeitsbereich.
- [x] Gleiche Werkzeugleiste wie Design/Vorschau; Button „In ‚PDF mit Code‘ bearbeiten“ (speichert vorher, öffnet den Arbeitsbereich;
      dessen Entwurf bleibt erhalten). Lesen und Bearbeiten weiterhin nur mit Code-Recht.
- [x] Reiter JSON | C#; C#-Varianten PDF-Builder (Standard), Modell, Kompakt (Base64) über die vorhandene Konvertierungs-API;
      ohne gespeicherte Vorlage Hinweis statt C#; Fehler mit „Erneut versuchen“.
- [x] Gliederung links (Seiten, gemeinsame Elemente, Elemente mit Zeilennummer, Klick springt), Standard offen.
- [x] Ausgewähltes Element aus dem Design im Code hervorgehoben (JSON über die Objektgrenzen, C# über die Source-Map) und in der Statuszeile genannt.
- [x] Suche (Treffer x/y, Enter/Umschalt+Enter), Kopieren, Herunterladen (.json/.cs); Syntaxfarben; Statuszeile mit Zeilen und Größe.
- [x] Einstellungen (Gliederung, Reiter, Variante) pro Konto (`pvad.code-view.v1:*`), ungültige gespeicherte Werte fallen auf Standard zurück.
- [x] Übergang „PDF mit Code“ → „Create PDF“ zeigt die Lese-Ansicht nicht versehentlich an (nur nach ausdrücklicher Wahl von „Code“).
- [x] Tests: neuer Browserfall „Code view shows the design read-only …“; Toolbar-Fall prüft jetzt Lese-Ansicht + ausdrücklichen Wechsel
      in den Arbeitsbereich mit erhaltenem Entwurf; Szenario des verbundenen Laufs erwartet die Lese-Ansicht.
      Typecheck, Jest 1184/1184, Browserfälle 56 bestanden / 32 übersprungen.
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

### Nachtrag – Code-Faltung (2026-11-30)

- [x] Faltbare Blöcke: mehrzeilige `{ }` und `[ ]` außerhalb von Strings und Kommentaren (`utils/codeFolding.ts`);
      in C# wird ein Block mit Klammer in eigener Zeile ab der zugehörigen Anweisung gefaltet.
- [x] Pfeil neben der Zeilennummer (beim Überfahren, bei Fokus und bei zugeklappten Blöcken sichtbar); zugeklappte Zeile zeigt
      Anfang, erste innere Zeile als Vorschau, „n Zeilen“ und die schließende Zeile; Klick klappt wieder auf.
- [x] Kopfzeile: „Alle zuklappen“ (ab Ebene 1, die äußere Klammer bleibt offen), „Alle aufklappen“, „Bis Ebene zuklappen“ (1–5);
      im JSON zeigt Ebene 4 jedes Element als eine Zeile. Statuszeile: „n Blöcke zugeklappt“.
- [x] Gliederung und ausgewähltes Element klappen ihren Block auf; Suchtreffer in zugeklappten Blöcken werden markiert und
      beim Springen aufgeklappt. Zeilennummern bleiben echt; Kopieren und Herunterladen liefern immer den ganzen Code.
- [x] Tastatur: ⌘/Strg+⌥+[ / ] am fokussierten Block; Pfeile teilen sich einen Tab-Stopp, ↑/↓ wechseln zwischen ihnen.
- [x] Gemerkt je Design und Sprache für die Browsersitzung (sessionStorage), mit Schlüsseln, die Änderungen weiter oben überstehen
      (Element-IDs im JSON).
- [x] Texte in sechs Sprachen; Tests `codeFolding.test.ts` und Browserfall „Code view folds …“.
      Typecheck, Jest 1207/1207 (118 Suites), Browserfälle 59 bestanden / 35 übersprungen.

### Nachtrag – Gliederung wählt aus, Code-Zoom (2026-11-30)

- [x] Klick in der Gliederung verschiebt die Markierung im Code sofort (auch `aria-current` und „Ausgewählt:“ in der Statuszeile)
      und wählt das Element im Design aus, auch auf anderen Seiten (`selectRequest` an `SimplePvadSurface`).
      Vorher blieb die Markierung beim zuvor im Design gewählten Element.
- [x] Code-Zoom 60–200 % in 10-%-Schritten in der Statuszeile (gleiches Bedienelement wie der Seiten-Zoom; Prozentwert setzt
      auf 100 % zurück), ⌘/Strg + / − / 0 und ⌘/Strg + Mausrad bzw. Trackpad-Pinch über dem Code – ohne Browser-Zoom.
      Gemerkt im Konto-Profil der Code-Ansicht. Zeilenhöhe, Nummern- und Faltspalte skalieren mit.
- [x] `ZoomControls` hat jetzt optional Grenzen, Schrittweite, Beschriftungen und Zurücksetzen; der Seiten-Zoom bleibt unverändert.
- [x] Tests: Browserfall „Code outline moves …“; der bestehende Code-Ansicht-Fall prüft jetzt, dass die Gliederung die Markierung
      mitnimmt. Typecheck, Jest 1207/1207, Browserfälle 60 bestanden / 36 übersprungen.

## Zusatz – Word als Ausgabemodus im Arbeitsbereich

Entscheidung: kein eigenes Produkt (kein PVADW); Word bleibt Ausgabemodus desselben Dokuments in Create PDF.
Entwurf: Zeichenflächen „Vorschlag: Word-Modus“ und „Word-Modus: heute und Vorschlag“ im Artifact.

- [x] Neuer Arbeitsbereich gilt für PDF und Word (`pdfWorkspace = workspaceLayout`); Word zeigt dieselbe Leiste, Icon-Leisten,
      Lineale, Statuszeile und Schnellformat. Schalter „Word“ mit W-Marke; Seiten-Panel bleibt auch in Word.
- [x] Export: direkter Button je Modus („PDF herunterladen“ / „Word herunterladen“ → .docx) plus Pfeil „Weitere Exportformate“
      (vorhandener Dialog inkl. „Sign DOCX…“). Word nur mit Recht `pdfExport` und Konto-Fähigkeit `export.docx`.
- [x] Kompatibilität aus einer Quelle: `utils/outputCompatibility.ts` bildet den WordDocumentExporter ab (nativ / vereinfacht /
      nur Hinweis); Unit-Test liest die `case`-Zweige des C#-Exporters und schlägt bei Abweichung fehl.
      Befund: `Word-Element-Support-Matrix.md` ist veraltet (Rechteck/Kreis/Linie werden seit FidelityV2 als Formen exportiert).
- [x] Panel „Word-Kompatibilität“ / „PDF-Kompatibilität“ als dritter Eintrag rechts (Anzahl am Icon); Klick wählt Element, Panel bleibt offen.
      PDF-Eintrag nur, wenn Nur-Word-Elemente fehlen würden.
- [x] Markierung auf der Seite: gestrichelte Kontur, Hinweis bei Hover/Auswahl („≈ In Word als Textzeile“, „Fehlt im PDF“).
- [x] Palette: ≈-Abzeichen an Elementen, die Word vereinfacht (gelb) oder nur als Hinweis ausgibt (rot).
- [x] Statuszeile: „Ausgabe: Word (.docx) · n Word-Hinweise“ (öffnet das Panel).
- [x] Vorschau im Word-Modus: Hinweis „Das Word-Dokument kann von dieser Vorschau abweichen“ (separat ausblendbar).
- [x] Mitbehoben: Export-Dialog schließt jetzt mit Escape.
- [x] Tests: neuer Browserfall „Word output mode …“; fünf bestehende Fälle erwarteten das alte Word-Layout (kein Zoom, keine Lineale,
      keine Statuszeile, Seitenleiste unten) und prüfen jetzt den erhaltenen Arbeitsbereich. Typecheck, Jest 1189/1189,
      Browserfälle 57 bestanden / 33 übersprungen.
- [x] Doku `Word-Element-Support-Matrix.md` an den Exporter angeglichen (Formen nativ seit FidelityV2; Quelle und Test genannt).
- [ ] Verbundener Lauf mit echter API/Datenbank – noch offen.

## Zusatz – Element-Symbole

Entwurf: Zeichenfläche „Element-Symbole: heute und Vorschlag“ im Artifact.

- [x] Vorher: `FiBox` für 6 Elemente, `FiLayers` für 3, `FiHash` für 3, Barcode als Kreditkarte, Schaltfläche als „Abspielen“,
      Pfeil nur nach oben; Überschneidungen mit Leisten-Symbolen (Ebenen, Inhalte, Code).
- [x] Neu: `components/Editor/elementIcons.tsx` mit einem eindeutigen Symbol für alle 38 Elementtypen –
      10 behalten, 10 andere Feather-Symbole, 18 eigene Symbole im Feather-Stil (24 px, Strich 2, runde Enden).
- [x] Palette nutzt die Zuordnung; Ebenenbaum übernimmt sie automatisch (über die Werkzeug-Symbole).
- [x] Test `elementIcons.test.tsx`: jeder registrierte Typ hat ein Symbol, keine Doppelung, keine Überschneidung mit
      Leisten-Symbolen, jedes Symbol ist ein 24-px-SVG mit `currentColor`.
- [x] Typecheck, Jest 1193/1193 (116 Suites), Browserfälle bestanden.

## Zusatz – Inhalte (Liste, Filter, Details, Einfügeort)

Entwürfe: Zeichenflächen „Vorschlag: Inhalte“, „Inhalte: heute und Vorschlag“, „Inhalte: wohin ein Block kommt“
und „Inhalte: Liste und Filter“ im Artifact. Entscheidungen: Klick zeigt Details; Einfügeort „Automatisch“;
Mini-Vorschau schematisch; „Auswahl als eigenen Inhalt speichern“ später.

- [x] Kopf bleibt beim Scrollen stehen: Suche „Inhalte suchen“ mit Gesamtzahl bzw. Leeren-Knopf, Schalter Kacheln/Liste
      (gemerkt), Art Alle/Blöcke/Seiten, Filterknopf mit Anzahl aktiver Filter.
- [x] Filter: Kategorien (mehrere kombinierbar) und Eigenschaften „Mit Datenfeldern“, „Formularfelder zum Ausfüllen“,
      „Vollständig in Word“ (nur im Word-Modus); jede Option zeigt ihre Trefferzahl. Aktive Filter als entfernbare Chips,
      „Alle zurücksetzen“, Trefferzahl; Hinweis, wenn Filter Suchtreffer ausblenden.
- [x] Suche über Titel, Beschreibung, Kategorie, Schlagwörter und Datenfelder; Treffer im Titel markiert, Gruppen mit
      Treffern aufgeklappt, leere Gruppen ausgeblendet.
- [x] „Zuletzt verwendet“ (die bereits gespeicherten letzten Inhalte, bis 3) oben; Kategorien als einklappbare Gruppen (gemerkt).
- [x] Kacheln: schematische SVG-Vorschau aus den echten Elementen, Art („Block“ / „n Seiten“), Titel einzeilig,
      Kurzangabe (z. B. „3 Texte · 2 Datenfelder“, „Tabelle 3 × 2“, „A4 hoch“), ≈ im Word-Modus.
      Beim Überfahren ⓘ Details und + Einfügen. Liste als kompakte Alternative.
- [x] Tastatur: Pfeiltasten zwischen Kacheln, Enter öffnet Details, Strg/⌘+Enter fügt ein, Escape schließt und gibt den Fokus zurück.
- [x] Detailkarte neben dem Panel (statt Dialog): lesbare Vorschau mit markierten Datenfeldern, Größe/Format, Inhalt,
      Daten, Word-Tauglichkeit, Feldkonfiguration für „Eigene Formularfelder“, Einfügeort Automatisch/Seitenmitte (gemerkt).
      Die Arbeitsfläche rückt zur Seite, solange die Karte offen ist, damit die Platzierung sichtbar bleibt.
      Einklappen des Panels schließt die Karte.
- [x] Automatischer Einfügeort (`autoPlacement` in `utils/contentInsertion.ts`): leere Seite oben im Satzspiegel, sonst
      12 px unter dem untersten Element, mit Auswahl in die erste ausreichende Lücke darunter; nie überlappend, Kopf-/Fußzeile
      beachtet, ausgeblendete Elemente ignoriert. Zu breit (> 3 %) → proportional verkleinert mit Hinweis.
      Kein Platz → „Auf neuer Seite“ oder „Trotzdem in die Mitte“.
- [x] Gestrichelte Kontur mit Beschriftung auf der Seite (Detailkarte und beim Ziehen); Seitenvorlagen lassen sich jetzt
      auch ziehen und landen als neue Seiten nach der aktuellen Seite.
- [x] Linkes Panel ist bei „Inhalte“ breiter (300 px, bis 1280 px Fensterbreite 260 px).
- [x] Texte in allen sechs Sprachen; RTL geprüft (Karte links vom Panel, Beschriftung der Kontur lesbar).
- [x] Tests: `contentInsertion.test.ts` (Platzierung, Toleranz, Skalierung), `contentMeta.test.ts` (Zahlen = Entwurf:
      17 Blöcke, 10 vollständig in Word, 6 mit Datenfeldern, 4 mit Formularfeldern), Browserfall „Content panel …“.
      Typecheck, Jest 1204/1204 (117 Suites), Browserfälle 58 bestanden / 34 übersprungen.
- [x] Einfügestellen in der Seitenleiste beim Ziehen von Seitenvorlagen – umgesetzt 2026-12-16, vor/zwischen/nach vorhandenen Seiten; ein Undo-Schritt.
- [ ] Später: „Auswahl als eigenen Inhalt speichern“ (braucht Speicherung im Backend).

## Zusatz – Inspektor für Element und Seite (Gestalten / Daten / Sprachen)

Entwürfe: „Vorschlag: Element-Inspektor“, „Vorschlag: Seiten-Inspektor“, „Inspektor: heute und Vorschlag“ im Artifact.
Entscheidungen (2026-11-30): Beispieldaten für die Vorschau später; „Dokument und Export“ als eingeklappte Gruppe im
Tab Gestalten der Seite (kein vierter Tab); Löschen und Zurücksetzen ins ⋯-Menü.

- [x] Befunde behoben: Position und Layout ragte rechts aus der Karte; Tabellen-Kästchen standen über statt neben ihrem Text;
      Typnamen englisch („TEXT BLOCK“, „TABLE“); Sprache doppelt (Typografie und Barrierefreiheit); „Blocksatz“ brach um;
      Hilfslinien mit Browser-Knöpfen; roter Zurücksetzen-Block mitten im Panel; Sprachen versteckt in „Erweitert“.
- [x] Formularsystem (CSS, nur Arbeitsbereich): eine Gruppenform (Titelzeile mit Pfeil), Karten in Gruppen als Unterüberschriften,
      Beschriftung 11 px über 30-px-Feldern, Raster ohne Überlauf, Kästchen links vom Text, X/Y/B/H und Ränder in einer Zeile.
- [x] Karten aufklappbar über `useCollapsibleSections` (Klick, Enter, Leertaste; `aria-expanded`; je Karte gemerkt);
      Seitenzahlen, Anschnitt, Wasserzeichen, Paginierung, Arbeitsbereich starten eingeklappt. Gruppen zeigen eingeklappt eine
      Zusammenfassung (Position, Darstellung, Dokument und Export).
- [x] Kopf (`InspectorHeader`): Symbol, umbenennbarer Name, Typ auf Deutsch und Ebene; Sperren, Ausblenden, Duplizieren, ⋯-Menü
      (Duplizieren, Vorder-/Hintergrund, Löschen). Seite: „Seite n von m“, Format · Ausrichtung · Standard/Abweichend; Duplizieren,
      ⋯-Menü (Auf alle Seiten anwenden, Auf Dokumentstandard zurücksetzen, Auf Standardwerte zurücksetzen).
- [x] Tabs Gestalten / Daten / Sprachen mit Zahl (Pfeiltasten wechseln); der Tab bleibt beim Auswahlwechsel erhalten.
- [x] Element: typspezifische Einstellungen (31 Typen) als erste Gruppe mit dem Typnamen; Word-Ausgabe nur im Word-Modus.
- [x] Daten (Element): Platzhalter im Inhalt + Einfügen aus allen Datenfeldern, Wert binden, Für jeden Eintrag wiederholen,
      Bedingung (bisher unter Sichtbarkeit). Daten (Seite): alle Datenfelder und Formularfelder mit Verwendung, Klick wählt aus.
- [x] Sprachen (Element): Sprache, Schreibrichtung (Automatisch/LTR/RTL), Sprache für Hilfstechnologien, Nur anzeigen in,
      Anpassungen je Sprache mit Zurücksetzen. Sprachen (Seite): Dokumentsprachen, übersetzte Eigenschaften, Übersicht der Anpassungen.
- [x] Seite: Format-Kacheln A4/A5/Letter/16:9 (Liste bleibt für weitere Formate), Hoch/Quer als Segmente.
- [x] Texte in sechs Sprachen; Tests `documentData.test.ts` und Browserfall „Inspector has one head …“; der bestehende
      Inspektor-Fall folgt der umbenannten Gruppe. Typecheck, Jest, Browserfälle 61 bestanden / 37 übersprungen.
- [x] Tabellen-Einstellungen zweispaltig und Spaltenbreite/-ausrichtung je Spalte in einer Zeile – umgesetzt 2026-12-16; DE/EN/AR im Browser geprüft.
- [ ] Später: Beispieldaten für die Vorschau.

### Nachtrag – Sprachen als eigener Eintrag in der rechten Leiste (2026-11-30)

- [x] Auf Wunsch: „Sprachen“ ist ein eigener Eintrag in der rechten Leiste direkt unter „Seite“ (Reihenfolge Seite, Sprachen,
      Element, Ausgabe), mit Anzahl der Dokumentsprachen ab zwei. Der Inspektor hat nur noch die Tabs Gestalten und Daten.
- [x] Panel „Sprachen“: Dokumentsprachen, darunter die Einstellungen des ausgewählten Elements (Sprache, Schreibrichtung,
      Hilfstechnologie-Sprache, Nur anzeigen in, Anpassungen je Sprache) bzw. ein Hinweis ohne Auswahl, Übersicht
      „Anpassungen im Dokument“, übersetzte Eigenschaften. Das Panel bleibt beim Auswahlwechsel offen.
- [x] Browserfall „Inspector has one head …“ prüft Reihenfolge der Leiste und das Panel. Typecheck, Jest 1211/1211,
      Browserfälle 61 bestanden / 37 übersprungen.
- [ ] Daten ebenso als Leisteneintrag – erst nach dem Konzept für Datenbindung.
