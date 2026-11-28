# Create PDF: Layout und Favoriten

Stand: 2026-11-28. Status: geplant, noch nicht umgesetzt.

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

- [ ] **1. Ausgangszustand und Layoutgerüst:** bestehende Editor- und
  Favoritenprüfungen erfassen; Navigation, Kopfbereich und drei Arbeitsbereiche
  aufbauen. Die PDF-Variante gezielt abgrenzen, damit Word und andere Werkzeuge
  keine unbeabsichtigten Layoutänderungen erhalten.
- [ ] **2. Arbeitsfläche und Werkzeugleiste:** Seitenansicht automatisch an den
  verfügbaren Bereich anpassen. `ResizeObserver` berücksichtigt Panelgrößen und
  Seitenausrichtung. Manueller Zoom bleibt bestehen, bis „Seite einpassen“ erneut
  gewählt wird. Dokumentkoordinaten, Größen und gespeicherte Einheiten bleiben
  unverändert. Seltene Dokumentaktionen übersichtlich ins Menü einordnen.
- [ ] **3. Elemente und Favoriten:** kompakte Elementzeilen und Favoritenzugriffe
  ergänzen; Sternaktionen, Suche, Drag-and-drop und bestehende Inhaltsbibliothek
  über die vorhandenen Handler anbinden. Bestehende Favoriten nicht ersetzen.
- [ ] **4. Kontextabhängige Eigenschaften:** zwischen Seite und Element klar
  wechseln. Textformatierung und andere häufige Eigenschaften voranstellen,
  erweiterte Optionen einklappen. Ebenen, Mehrfachauswahl und gemeinsame Elemente
  weiterhin zugänglich halten.
- [ ] **5. Prüfung und Abschluss:** gezielte Interaktions- und Browserprüfungen,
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

Plan und Referenzbild werden vor der eigentlichen Umsetzung separat committed.
Die UI-Umsetzung, ein Push oder weiterer PR folgen nicht automatisch.
