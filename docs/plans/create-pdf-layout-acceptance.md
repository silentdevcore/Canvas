# Create PDF: Entwurfsvergleich und lokale Gesamt-Abnahme

Stand: 2026-11-28. Status: vereinbarter Umfang umgesetzt und lokal abgenommen.

## Referenz und Umfang

Referenz ist `../design/create-pdf-layout-concept.png`. Der SHA-256-Wert
`af20a62ac47e2010c6af5caa45ecf2cdf6d727ca8098c0a332a09c20c123ffa4`
ist identisch mit dem zuletzt vom Nutzer gezeigten Bild. Geprüft wird der
vereinbarte Funktions- und Layoutumfang aus `create-pdf-layout-redesign.md`,
kein pixelgenauer Nachbau des generierten Beispieldokuments.

| Bereich im Entwurf | Umsetzung und Nachweis |
| --- | --- |
| Dokumentname und Speicherstatus | Umbenennung und Autosave bleiben erhalten; der Name erhält auch bei ausgeklappter Navigation Platz. Normale Speicherzustände sind lokalisiert. |
| Schmale Navigation | Eigene, standardmäßig eingeklappte PDF-Arbeitsnavigation; andere PDF-Werkzeuge bleiben erreichbar. |
| Arbeitsfläche und Lineale | Seite einpassen, manueller Zoom, beide Lineale, Einheiten sowie Scroll- und Seitenformatwechsel geprüft. |
| Design / Vorschau / Code | Gemeinsame Ansichtsgruppe; Dokument-ID, Auswahl, Zoom und Codeentwürfe bleiben erhalten. Rollen- und Kontorechte gelten weiter. |
| PDF exportieren | Direkter Download in Design/Vorschau; vorhandener Exportdienst mit Barrierefreiheits- und Artefaktprüfung. Code besitzt weiterhin seine eigenen Ausgabeaktionen. |
| Elemente und Favoriten | Kompakte Zeilen, Suche und ausdrücklicher Favoritenbereich. Sternaktion, Drag-and-drop und Speicherrücknahme geprüft. |
| Seitenminiaturen | Eigener Seitenreiter mit Inhalt, Hintergrund und gemeinsamen Elementen; Auswahl, Hinzufügen, Duplizieren, Löschen und Umordnen geprüft. |
| Seite / Element | Expliziter Wechsel ohne Verlust der Auswahl; Element bei fehlender Auswahl deaktiviert. Zusätzliches oberes Zahnrad im PDF-Arbeitsbereich entfernt. |
| Eigenschaften | Inhalt und Typografie vor Layout; weitere Eigenschaften in Klappbereichen. Ebenen und lokalisierte Dokumenteigenschaften bleiben erreichbar. |
| Untere Statuszeile | Aktive Seite, Seitenzahl, Format und Ausrichtung; eigene Maße und Einheit für benutzerdefinierte Formate. Sichtbarkeit bis 1000 px Breite geprüft. |

## Dokumentierte Unterschiede zum Bild

- Die bestehende globale Produktnavigation bleibt erhalten. Dokumentname und
  Dokumentaktionen stehen darunter in der eigenen Werkzeugleiste; bei wenig
  Platz werden die Aktionen umgebrochen.
- Links existiert zusätzlich „Inhalte“, damit die vorhandene Inhaltsbibliothek
  erreichbar bleibt. Miniaturen stehen im eigenen Reiter „Seiten“ und werden
  nicht dauerhaft unter der Elementliste wiederholt.
- Die Zoomsteuerung verwendet die vorhandenen Plus-/Minus-Tasten, eine
  Prozentanzeige und „Seite einpassen“, statt der Dropdowns im Referenzbild.
- Rechts bleiben Ebenen, Sprachbezüge und die zusätzlichen Eigenschaften der
  unterstützten Elementtypen erhalten. Der Bereich ist deshalb umfangreicher
  als die reine Textauswahl im Bild.
- Lineale zeigen die gewählte Dokumenteinheit; bestehende Dokumente behalten
  ihre Einheit. Die Beispielseite im Bild wird nicht automatisch angelegt.
- Die vorhandene Word-Ansicht und die mobile Bearbeitungssperre bleiben bestehen.
  Verschiebbare Hilfslinien gehören weiterhin zu einer späteren Erweiterung.

Diese Unterschiede sind kein Nachweis fehlender Umsetzung der vereinbarten
Punkte 6–10, aber sie müssen bei der Aussage „Entwurf umgesetzt“ mitgenannt
werden. Ein pixelidentisches Erscheinungsbild wird nicht behauptet.

## Prüfungen und Ergebnis

- 62 gezielte Unit-Tests und 32 UI-Browserfälle bestehen; acht Desktop-Fälle
  werden mobil bewusst übersprungen. Typecheck, Produktionsbuild und 31
  Werkzeug-/Versionierungsprüfungen bestehen ebenfalls.
- Der verbundene Lauf verwendet echte Kestrel-API und PostgreSQL, synthetische
  Privat-/Firmenkonten und temporäre Testschlüssel. Er ersetzt keine
  API-Antworten und verändert keine bestehenden lokalen Benutzer/Dokumente.
- Zusätzlich zum bisherigen Speicher-/Exportablauf prüft er die erweiterten
  Lineale, Seite-/Element-Umschaltung, Ansichtsgruppe, Seitenliste, Statuszeile
  und den direkten PDF-Download. Dateien werden mit einem PDF-Parser geprüft.
- Bericht und Bereinigungsnachweis liegen nach erfolgreichem Abschluss vor. Produktionsbetrieb und Cloud-Bereitstellung sind nicht Teil dieser
  lokalen Designer-Abnahme.

### Verbundener Nachweis

Lauf: `artifacts/connected-account-browser/1795886831906-f923247e/`.
`report.json` enthält 19 Prüfpunkte für das Privatkonto und 20 für das
Firmenkonto. Beide verwenden die aktuelle Oberfläche und echte HTTP-/Datenbank-
Operationen. Die neuen Ruler-/Kontext-/Status- und direkten Exportprüfpunkte sind
für beide Konten vorhanden.

- Zwei gespeicherte und veröffentlichte Dokumente mit zwei Versionen.
- Zwei bearbeitete und ausgeführte Code-Arbeitsbereiche.
- Vier geparste PDF-Downloads: je ein direkter und ein Vorschau-Download pro Konto.
- Firmenkonto: Projektdatei heruntergeladen und erneut geöffnet; eine
  zwischenzeitlich gespeicherte Änderung wurde korrekt durch den Dateiinhalt ersetzt.
- Bereinigungsnachweis vollständig positiv: temporäre Schlüssel, isolierter Build
  und eigene Container entfernt; Quellvertrauen und reguläre Lizenzierungs-
  Builddateien unverändert.

Aktuelle Screenshots: `private-designer-workspace.png` und
`company-designer-workspace.png` im Laufverzeichnis. UI-Protokolle und weitere
Screenshots: `artifacts/create-pdf-workspace/acceptance/`. Nach dem verbundenen
Lauf wurde die rein visuelle Meldungsposition über der Statuszeile zusätzlich
im Browser geprüft; andere Ansichten behalten ihre bisherige Meldungsposition.

## Ergebnis

Alle vereinbarten Umsetzungsschritte einschließlich Gesamt-Abnahme sind
abgeschlossen. Es gibt keine offenen Punkte dieser Checkliste. Die oben
aufgeführten Abweichungen bleiben transparent; eine pixelidentische Darstellung
wird nicht behauptet. Der Vergleich ist eine manuelle Layoutprüfung mit
Interaktionsnachweisen, kein automatischer Pixel-Diff.

Die Änderungen sind noch nicht committed oder gepusht. Cloud-/Produktionsabnahme
und verschiebbare Hilfslinien waren nicht Teil dieses Umfangs.
