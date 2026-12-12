# Create PDF: Präzises Layout, Ebenenbaum und einblendbare Bereiche

Stand: 2026-11-29. Status: alle acht Schritte umgesetzt und lokal abgenommen.
Dieser Plan ist eine neue Ausbaustufe nach dem abgeschlossenen
[Layoutplan](create-pdf-layout-redesign.md). Er erweitert dessen Umfang und
macht bereits abgeschlossene Schritte nicht wieder zu offenen Arbeiten.

## Ziel und Referenz

Die fünf vorgeschlagenen Verbesserungen umsetzen und um einen echten Ebenenbaum,
Gruppierung und eine konfigurierbare Seitenleiste erweitern.

![Gestaltungsvorschlag für die nächste Ausbaustufe](../design/create-pdf-precision-concept.png)

Das Bild veranschaulicht Hilfslinien, intelligente Ausrichtung, gemeinsame
Eigenschaften, Fokusmodus und Verlauf. Der nachfolgende Ebenenbaum und die
Bereichsumschaltung konkretisieren die anschließenden Nutzerwünsche; sie sind
im Bild noch nicht dargestellt. Das Bild ist eine Referenz, kein automatisches
Standarddokument und kein Nachweis bereits vorhandener Funktionen.

## Verifizierter Ausgangspunkt vor der Umsetzung

- Die aktuelle Ebenenansicht in `SimplePvadSurface.tsx` zeigt flache Listen für
  gemeinsame Elemente und die aktive Seite. Sichtbarkeit, Sperren, Auswahl und
  Stapelreihenfolge besitzen bereits Handler.
- `SimpleElement` und der Editor-Store bieten keine vollständigen
  Gruppieren-/Auflösen-Aktionen und keinen Layout-Gruppenbaum.
- Das Backend-Domänenmodell `DesignerElement` kennt `Children`, `IsGroup` und
  `GroupId`. Das ist ein Ansatz, aber kein Nachweis einer funktionsfähigen
  Gruppierung im aktuellen Editor. Der Adapter
  `PostgreSqlTemplateRepository` bildet diese Felder nicht durchgehend in das
  aktuelle flache Elementformat ab; vorhandene `legacy`-Daten sind gesondert
  zu prüfen. PDF-Importer-Gruppen sind ebenfalls kein fertiges Editorwerkzeug.
- `SimpleElement.elementGroup` verbindet Sprachspiegel. Es darf nicht für
  Layoutgruppen umgedeutet werden. Auch `accessibility.parentElementId`
  beschreibt eine andere Hierarchie und bleibt unabhängig.
- Rasterausrichtung, Mehrfachauswahl, Ausrichten/Verteilen, Rückgängig/Wiederholen,
  Versionierung und Autosave existieren. Die neuen Funktionen erweitern diese
  Abläufe. Der aktuelle Eigenschaftenhandler bearbeitet vor allem das primäre
  Element; gemeinsame Eigenschaften benötigen eine ausdrückliche Umsetzung.

## Vorschlag für die Bereiche

```text
Ansicht ▾
  [✓] Elemente
  [✓] Seiten
  [✓] Ebenen
  [✓] Eigenschaften
  [✓] Lineale
  [✓] Hilfslinien anzeigen
      Fokusmodus
      Standardansicht wiederherstellen

┌──────────────────────────┬──────────────────────────┬────────────────────┐
│ Elemente | Seiten | Ebenen│ Dokument und Lineale     │ Seite | Element    │
│                          │                          │                    │
│ Aktiver linker Bereich   │                          │ Eigenschaften      │
└──────────────────────────┴──────────────────────────┴────────────────────┘
```

- **Links:** drei Hauptreiter „Elemente“, „Seiten“, „Ebenen“. „Elemente“ enthält
  weiterhin Suche, Favoriten und die bestehende Inhaltsbibliothek, erreichbar
  über eine untergeordnete Umschaltung „Elemente | Inhalte“.
- **Rechts:** „Seite | Element“ bleibt der Eigenschaftenbereich. Lokalisierte
  Dokumenteigenschaften bleiben dort zugänglich. Nach erfolgreicher Umstellung
  wird die bisherige Ebenenliste rechts entfernt, statt zwei parallele
  Ebenenansichten zu pflegen.
- **Ein-/Ausblenden:** Die Häkchen steuern die persönliche Sichtbarkeit von
  Bereichen. Wird der aktive Reiter ausgeblendet, wechselt der Fokus zu einem
  sichtbaren Reiter. Sind alle linken Bereiche ausgeblendet, klappt der linke
  Dock vollständig ein. Das globale Menü „Ansicht“ bleibt immer erreichbar.
- **Berechtigungen:** Persönliches Einblenden erteilt keine Rollen- oder
  Lizenzrechte. Ein fachlich nicht erlaubter Bereich bleibt gesperrt und erhält
  eine verständliche Begründung. „Ausgeblendet“ und „nicht berechtigt“ sind
  unterschiedliche Zustände.
- **Präferenzen:** Sichtbarkeit, aktiver Reiter und Baumbreiten/-aufklappzustände
  werden benutzerbezogen getrennt von Dokumentdaten gespeichert. Die bisherige
  Navigationseinstellung bleibt unabhängig. Kontowechsel darf keine fremden
  Präferenzen übernehmen. Kein neuer Cloud-Dienst als Voraussetzung.
- **Layout:** „Seite einpassen“ reagiert auf Panelwechsel. Manueller Zoom bleibt
  erhalten. „Standardansicht“ stellt Bereiche wieder her, ohne das Dokument
  zurückzusetzen. Kein unbeabsichtigtes Ein-/Ausblenden bei Größenwechseln.

### Beispiel: Ebenenbaum

```text
Dokument
├─ Gemeinsame Elemente – alle Seiten
│  └─ Briefkopf [Gruppe]              👁 🔒
│     ├─ Logo                        👁
│     └─ Firmenname                  👁
├─ Seite 1
│  ├─ Angebotstitel                  👁
│  ├─ Leistungen [Gruppe]            👁
│  │  ├─ Hintergrund
│  │  ├─ Tabelle
│  │  └─ Gesamtbetrag
│  └─ QR-Code
└─ Seite 2
   └─ Hinweise
```

- Dokument-/Seitenzweige und Gruppen sind auf-/zuklappbar; echte Verschachtelung
  statt lediglich eingerückter flacher Zeilen.
- Baum und Arbeitsfläche spiegeln Auswahl, Mehrfachauswahl, Sperren und
  Sichtbarkeit. Auswahl eines Elements auf einer anderen Seite aktiviert diese.
- Gemeinsame Elemente bleiben eindeutig von seiteneigenen Elementen getrennt.
  „Briefkopf“ ist eine normale benannte Gruppe, keine automatische Umdeutung
  bestehender gemeinsamer Elemente zu semantischen Kopf-/Fußzeilen.
- Umbenennen, Suchen/Filtern und Hierarchiewechsel erhalten stabile IDs.
  Filtern zeigt Treffer mitsamt ihren Vorfahren und verändert den Baum nicht.
- Tastatur: Pfeile für Navigation/Öffnen/Schließen, Home/End, F2 zum Umbenennen;
  Mehrfachauswahl und kontextbezogene Aktionen. Geeignete Tree-/Treeitem-Semantik,
  Fokusführung, Auswahl- und Aufklappzustände für Screenreader.
- Drag-and-drop und alternative Auf-/Ab-/Einrückaktionen ermöglichen Umordnen.
  Zyklen, ungültige Eltern, Gruppen in sich selbst und Referenzen auf gelöschte
  Elemente werden verhindert. Große Dokumente rendern nur benötigte Zweige.

## Gruppierung: notwendige Funktion

### Zielverhalten

- Mindestens zwei ausgewählte Elemente derselben Seite bzw. desselben
  gemeinsamen Geltungsbereichs gruppieren; Gruppen benennen und verschachteln.
- Gruppen auswählen, gemeinsam verschieben, duplizieren, löschen, sperren und
  ausblenden. Einzelne Kinder bleiben gezielt auswählbar und bearbeitbar.
- Gruppierung aufheben, ohne Positionen, Inhalte, IDs der Kinder oder die
  sichtbare Gestaltung zu verlieren. Eine Gruppe mit einem Kind darf nach
  Löschaktionen erhalten bleiben; leere Gruppen werden kontrolliert bereinigt.
- Gruppenmitgliedschaft über Baumaktionen ändern, mit klaren Drop-Zielen und
  Vorschau. Keine stillen Sprünge zwischen Seiten oder zwischen gemeinsamen
  und seiteneigenen Elementen.
- Größenänderung und Rotation einer Gruppe erhalten die relativen Positionen.
  Skalierung von Text, Linien und Rahmen sowie gesperrte Kinder müssen eine
  ausdrücklich definierte und zwischen Vorschau/PDF konsistente Regel haben;
  diese Funktionen werden nicht ohne entsprechende Ausgabeprüfung freigegeben.
- Gruppenaktionen sind jeweils ein Undo-Schritt. Sichtbarkeit/Sperre eines
  Elternknotens wirken auf Kinder, ohne deren eigene Einstellungen zu löschen.
- Bei nicht benachbarten Ebenen darf Gruppieren die Stapelreihenfolge nicht
  unbemerkt ändern. Auswirkungen müssen vorab sichtbar sein; der Nutzer kann
  den Vorgang verwerfen. Ungroup und Umordnen benötigen dieselbe Sorgfalt.

### Daten und Kompatibilität zuerst klären

Arbeitsvorschlag: eine explizite, geordnete Gruppen-/Ebenenhierarchie ergänzen
und bestehende Blatt-Elemente mit ihren absoluten Dokumentkoordinaten erhalten.
Gruppen dürfen nicht nur eine flüchtige Mehrfachauswahl sein. Vor Umsetzung wird
entschieden und dokumentiert, wie Hierarchie, Mitgliedschaft und Malreihenfolge
verlustfrei zusammenpassen; keine widersprüchlichen parallelen Wahrheiten.

Die Entscheidung muss `SimpleElement`/Page/SharedElements, vorhandene Backend-
Gruppenfelder, DTOs, Datenbankadapter, Projektpakete, ID-Neuvergabe, Code-
Vergleich/Anwenden, Sprachspiegel und native Renderpfade berücksichtigen.
`JsonExtensionData` allein beweist keine vollständige Unterstützung.
Bestehende flache Dateien bleiben lesbar. Neue Gruppen müssen Autosave,
Versionierung, PVADP-Speichern/Wiederöffnen, Kopieren und Code-Rundläufe überstehen.
Ältere Leser dürfen neue Hierarchiedaten nicht still verlieren; Versionierung,
Warnung und ein ausdrücklich gewählter flacher Kompatibilitätsweg sind zu prüfen.
Dokumentgruppen werden nicht automatisch zu PDF/UA-Lesestrukturgruppen.

## Weitere Verbesserungen aus dem Bild

1. **Hilfslinien:** aus beiden Linealen ziehen, verschieben und entfernen;
   Zahlenposition bearbeiten, sperren, ein-/ausblenden. Als Ausgangsregel
   seitenbezogen speichern, duplizierte Seiten übernehmen ihre Hilfslinien.
   Sie erscheinen nicht im fertigen PDF. Zoom, Einheiten, Scrollen und RTL
   verändern ihre Dokumentposition nicht.
2. **Intelligente Ausrichtung:** Einrasten an Hilfslinien, Seitenrändern,
   Elementkanten und Mittelpunkten; gleiche Abstände anzeigen. Raster, Abstand
   und Objektziele haben definierte Prioritäten. Fangtoleranz in Bildschirmpixeln
   bleibt bei Zoom bedienbar. Temporäres Übergehen mit einer geeigneten Taste,
   ohne Eingaben oder Tastenkürzel anderer Ansichten zu stören.
3. **Mehrfachbearbeitung:** Gemeinsame Eigenschaften auf alle passenden
   ausgewählten Elemente anwenden. Unterschiedliche Werte als „Verschiedene
   Werte“ kennzeichnen. Gesperrte Kinder und ungeeignete Typen klar behandeln;
   eine Änderung ist ein Undo-Schritt. Ausrichten/Verteilen in Bezug auf Auswahl
   oder Seite ausdrücklich wählbar machen.
4. **Fokusmodus:** Linken Dock, Eigenschaften und bei Bedarf Produktnavigation
   vorübergehend ausblenden. Zustand davor beim Verlassen wiederherstellen;
   Exit bleibt sichtbar und per Tastatur erreichbar. Keine Änderung des
   Dokuments oder dauerhafte Überschreibung der persönlichen Panelpräferenzen.
5. **Änderungsverlauf:** Vorhandenes Undo/Redo um benannte Schritte und einen
   gezielten Rücksprung erweitern. Gruppenoperationen erscheinen zusammengefasst.
   Lokaler Verlauf und gespeicherte Versionen werden klar getrennt. Änderungen
   nach einem Rücksprung verwerfen den Redo-Zweig kontrolliert. Ein Verlauf über
   Browserneustarts wird erst nach eigener Persistenzentscheidung versprochen.

## Umsetzung und Abnahme in acht Schritten

- [x] **1. Modell- und Kompatibilitätsprüfung:** Datenwege für Gruppen/Ebenen,
  Malreihenfolge, Sprachspiegel und Ausgabe klären; Schema-/Versionsentscheidung
  und repräsentative alte/neue Testdokumente festhalten.
- [x] **2. Konfigurierbare Bereiche:** Ansicht-Menü, linker Dock und persönliches
  Ein-/Ausblenden einschließlich Fokus, Kontowechsel und Wiederherstellen.
- [x] **3. Baumgerüst:** Gemeinsame Elemente und Seiten als echte Baumzweige,
  vorhandene Auswahl-/Sperr-/Sichtbarkeitsaktionen und Tastatur integrieren.
- [x] **4. Gruppierung:** Create/Ungroup, Verschachteln, Umordnen, Verschieben,
  Kopieren/Löschen und Vererbung; Skalierung/Rotation samt Ausgabekonsistenz.
  Den bisherigen rechten Ebenenzugriff erst bei gleichwertiger Funktion ersetzen.
- [x] **5. Hilfslinien und intelligente Ausrichtung:** Dokumentkoordinaten,
  Speichern/Wiederöffnen, Fangregeln, Messanzeigen und Bedienung bei Zoom.
- [x] **6. Gemeinsame Eigenschaften:** Typkompatibilität, unterschiedliche Werte,
  gesperrte Elemente, Sprachbezüge und atomare History-Schritte.
- [x] **7. Fokusmodus und benannter Verlauf:** Wiederherstellung der Ansichten,
  Tastenkürzel, Undo-/Redo-Zweige und Begrenzung der Verlaufseinträge.
- [x] **8. Gesamt-Abnahme:** Referenz und tatsächliche UI vergleichen, zusätzliche
  Abweichungen dokumentieren, Regressionen und echte Daten-/Export-Rundläufe
  durchführen. Erst dann den Plan als umgesetzt markieren.

### Verbindliche Prüffälle

| Bereich | Erwartung |
| --- | --- |
| Baum | Verschachtelung, Umbenennen, Fokus, Auswahl auf anderer Seite, gemeinsame Elemente und große Dokumente funktionieren. |
| Gruppen | Gruppieren/Auflösen, Copy/Paste/Duplizieren, Reorder, Delete sowie Move/Resize/Rotate bewahren Geometrie und referenzielle Integrität. |
| Darstellung | Verschachtelte Gruppen mit Text, Bild, Tabelle und Rotation stimmen in Design, Vorschau und tatsächlichem PDF überein. |
| Daten | Alte flache Dokumente bleiben nutzbar; neue Hierarchien und Hilfslinien überstehen echten Autosave, Wiederöffnen, Versionieren und PVADP-Rundlauf. |
| Rechte | Versteckte Bereiche lassen sich wiederherstellen; fehlende Berechtigungen lassen sich nicht über Ansicht-Menü oder Handler umgehen. |
| Präferenzen | Layout ist benutzergetrennt; Fokusmodus und Panelwechsel verändern keine Dokumentinhalte oder fremden Einstellungen. |
| History | Eine Sammelaktion entspricht einem Undo-Schritt; Rücksprung und neuer Redo-Zweig sind korrekt. |
| Sprachen/Größen | Alle sechs Sprachen, RTL, lange Beschriftungen, 1280/1440 px und die bestehende mobile Einschränkung berücksichtigen. |

Neue Präsentationsbausteine und reine Baum-/Geometrieoperationen aus
`SimplePvadSurface` herauslösen. Bestehende APIs und Dienste weiterverwenden,
wo sie die benötigten Daten tatsächlich erhalten. Kein neuer Cloud-Anbieter
oder Produktionssignierschlüssel ist für diese lokale Ausbaustufe erforderlich.

## Arbeitsstand und Freigabegrenzen

Alle acht Schritte sind implementiert und lokal abgenommen. Geprüfter Umfang,
Nachweise und Ausbaugrenzen stehen in
[der Gesamtabnahme](create-pdf-precision-acceptance.md). Die datierten Nachweise
unten dokumentieren die einzelnen Entwicklungsstände. Alle Designer-Arbeiten
bleiben uncommittet.
`PVAD.sln` und `.vscode/` im ursprünglichen Arbeitsverzeichnis bleiben unberührt.
Kein Commit, Push oder PR wird durch diesen Plan ausgelöst.

Die Release-Fragmente der Umsetzung dokumentieren neue Fähigkeiten mit `minor`
und kompatible Korrekturen mit `patch`. Reine Plan-/Teständerungen behalten
`none`. Die Produktversion wird durch diese Arbeiten nicht angehoben.

### Fortschritt der Datenanbindung (2026-11-28)

Der [Modell-Audit](create-pdf-layer-model-audit.md) beschreibt den implementierten
Vertrag: optionale geordnete Bäume, flache absolute Blattgeometrie, Schema 1.1
für Projekte mit Hierarchie und gemeinsames ID-Remapping. Editor-Projektpayload,
Projektöffnung und Code-Anwenden erhalten die Felder. Der vollständige Schritt 1
bleibt bis zur Prüfung der Render-/Transformationsregeln offen. UI-Gruppierung,
Editoraktionen auf Bäumen und echte Browser-/API-Gruppenabnahme folgen noch.


### Schritt 2 umgesetzt (2026-11-28)

- Links „Elemente | Seiten | Ebenen“, mit bestehender Inhaltsbibliothek unter
  „Elemente | Inhalte“. Die bisherige flache Ebenenliste wurde mit unveränderten
  Auswahl-, Sichtbarkeits- und Sperraktionen nach links verlegt. Der echte Baum
  bleibt Schritt 3.
- „Ansicht“ schaltet jeden linken Bereich und den rechten Eigenschaftenbereich.
  Der aktive ausgeblendete Reiter wechselt zum nächsten sichtbaren Bereich;
  ohne linke Bereiche klappt der Dock vollständig ein. Standardansicht setzt
  nur persönliche Ansichtsoptionen zurück.
- Speicherung getrennt nach Nutzer und Organisation; Konto-/Organisationswechsel
  liest die passenden Einstellungen ohne Übernahme fremder Präferenzen.
  Speicherung ist bei nicht verfügbarem localStorage optional.
- Fit-page nutzt weiterhin den ResizeObserver; manuell gewählter Zoom bleibt
  unabhängig. Escape schließt das Ansichtsmenü und setzt den Fokus zurück.
- Beschriftungen in allen sechs Editor-Sprachen ergänzt; Rollen-/Lizenzprüfung
  und Word-Arbeitsbereich bleiben unabhängig von der persönlichen Sichtbarkeit.

Prüfung: 25 gezielte Unit-/Routentests, TypeScript-Prüfung, Produktionsbuild und
29 Releasewerkzeugtests bestanden. Fünf Desktop-Browserfälle bestanden:
Navigation/Favoriten bei 1280/1440 px, kontextuelle Eigenschaften/Mehrfachauswahl,
Seitenaktionen, Statusleiste und neues Ausblenden/Wiederherstellen mit Reload.
Browserprüfung mit synthetischen API-Antworten; keine zusätzliche reale
Backend-Abnahme in diesem Schritt. Die mobile Editor-Einschränkung bleibt bestehen.
Referenzaufnahme: `artifacts/account-policy-review/browser-results/`.
Release-Fragment: `create-pdf-configurable-panels.json`, Impact `minor`.


### Schritt 3 umgesetzt (2026-11-28)

`LayerTreePanel` ersetzt im PDF-Arbeitsbereich die flache Liste durch einen
aufklappbaren Dokument-/Seitenbaum mit gemeinsamen Elementen und vorhandenen
verschachtelten Gruppen. Die sichtbare Stapelreihenfolge zeigt vordere Elemente
oben. Zugeklappte Zweige erzeugen keine DOM-Zeilen; andere Seiten starten
zugeklappt. Der Word-Arbeitsbereich behält seine bestehende Ebenenliste.

- Auswahl und Mehrfachauswahl bleiben mit der Arbeitsfläche verbunden. Auswahl
  eines Blatts einer anderen Seite aktiviert die Seite; ein Seitenwechsel setzt
  die Mehrfachauswahl auf das neue Blatt zurück.
- Sichtbarkeit und Sperren verwenden die bestehenden Mutationshandler, auch bei
  anderen Seiten. F2 benennt Blattelemente um; Escape verwirft die Eingabe.
- Suche erhält die Vorfahren der Treffer. Ungültige oder veraltete Hierarchien
  werden mit Hinweis als flache Blätter angezeigt, statt Elemente zu verbergen.
- Tree-Semantik mit Ebenen-/Positionsangaben, Fokusnavigation über Pfeile und
  Home/End, Auswahl über Enter/Leertaste. Tastaturereignisse im Baum gelangen
  nicht zu den Zeichenflächen-Shortcuts.
- Zugeklappte Zweige werden pro Nutzer, Organisation und Dokument gespeichert;
  eine Auswahl auf der Arbeitsfläche öffnet ihre Vorfahren wieder.
- Neue Beschriftungen in allen sechs Editor-Sprachen; Einrückung nutzt logische
  CSS-Abstände und berücksichtigt RTL.

Gruppen werden hier dargestellt und aufgeklappt. Erstellen/Auflösen, Gruppen-
Auswahl und gemeinsame Bearbeitung bleiben ausdrücklich Schritt 4. Auch
Baum-Reordering/Drag-and-drop gehört zur folgenden Gruppenintegration.

Verifikation: 47 gezielte Frontend-Tests, TypeScript-Prüfung, Produktionsbuild
und 29 Releasewerkzeugtests bestanden. Vier Desktop-Browserfälle prüfen den
Baum mit verschachtelten Beispieldaten, Seitenwechsel/Lock/Rename/Suche und
Pfeiltasten ohne Geometrieänderung sowie Eigenschaften, Seitenverwaltung und
Bereichsumschaltung. Diese Browserfälle verwenden synthetische API-Antworten;
sie ersetzen keine spätere echte API-/PDF-Gruppenabnahme. Aufnahme und Bericht
liegen unter `artifacts/account-policy-review/browser-results/`.
Release-Fragment: `create-pdf-layer-tree.json`, Impact `minor`.

### Schritt 4: Gruppen-Grundaktionen umgesetzt (2026-11-28)

Die Grundaktionen sind implementiert; der gesamte Schritt bleibt wegen der
noch offenen Größenänderung und Rotation von Gruppen offen.

- Mehrfachauswahl derselben Seite bzw. desselben gemeinsamen Bereichs gruppieren.
  Bestehende Geschwister behalten ihre Reihenfolge; bei nicht benachbarten
  Ebenen wird die mögliche Änderung von Überlagerungen ausdrücklich bestätigt.
- Gruppen auswählen, benennen, verschachteln, auflösen, duplizieren und löschen.
  Drag-and-drop sowie Zielauswahl und Vor-/Zurück-Aktionen ändern die Hierarchie.
  Zyklen und stiller Wechsel zwischen Seiten/gemeinsamen Bereichen sind gesperrt.
- Gemeinsames Verschieben über numerische Deltas, Pfeiltasten auf der Arbeitsfläche
  und den bestehenden Mehrfach-Drag. Am Seitenrand wird die Gruppe gemeinsam
  begrenzt; relative Positionen werden nicht einzeln geklemmt.
- Copy/Paste erzeugt eine unabhängige Gruppe. Neue IDs werden auch für Untergruppen,
  interne Elementreferenzen und Sprachspiegel verwendet. Seitenduplikate erhalten
  ebenfalls eine neue Gruppenhierarchie.
- Sichtbarkeit und Sperren werden vererbt, ohne die eigenen Einstellungen der
  Kinder zu überschreiben. Gesperrte Kinder verhindern geometrische Änderungen
  der gesamten Gruppe. Beim Auflösen einer selbst ausgeblendeten Gruppe erhalten
  ihre Kinder explizite Sichtbarkeitseinstellungen, damit die Ausgabe gleich bleibt.
- Gruppenaktionen verändern Baum und flache Malreihenfolge atomar und erzeugen
  jeweils einen Undo-Schritt. Fehlerhafte Aktionen verändern weder Dokument noch
  Verlauf. Herkömmliches Einfügen/Löschen von Blättern hält die Hierarchie aktuell;
  leere Gruppen werden entfernt, Gruppen mit einem Kind bleiben erhalten.
- Vorschau, native PDF-Planung und andere Exporte berücksichtigen die vererbte
  Sichtbarkeit. Exportprojektionen verändern keine kanonischen Kinddaten.
  Projekte mit Hierarchie verwenden ihre explizite Malreihenfolge; alte flache
  Projekte behalten das bisherige Planungsverhalten.

Einzelne Resize-/Rotationsgriffe werden während einer Gruppenauswahl ausgeblendet.
Gruppen-Skalierung/Rotation, deren Regeln für Text/Tabellen/Linien und die breite
visuelle PDF-Abnahme bleiben offen. Deshalb ist Schritt 4 insgesamt noch nicht
als abgeschlossen markiert. Die produktiven Cloud-/Lizenzentscheidungen sind
von diesen lokalen Designer-Arbeiten unabhängig.

Verifikation der Grundaktionen: siehe nachfolgender Ergebnisstand. Die Browser-
Tests verwenden synthetische API-Antworten; eine echte Datenbank-Abnahme von
Gruppen-Autosave steht weiterhin aus.
Release-Fragment: `create-pdf-group-actions.json`, Impact `minor`.

Ergebnisstand der Gruppen-Grundaktionen:

- 55 gezielte Frontend-Tests bestanden, einschließlich atomarem Undo/Redo,
  verschachteltem Kopieren, Sprachspiegeln, Seitenduplikation und Vererbung.
- Vier Desktop-Browserfälle bestanden: Gruppenaktionen mit numerischem Move,
  gemeinsamem Ziehen, Copy/Paste, Drag-and-drop, Nested/Ungroup/Delete/Undo sowie
  Ebenenbaum, bestehende Seitenverwaltung und kontextuelle Eigenschaften.
- Sechs native Prüfungen bestanden, ohne übersprungene Fälle: native Geometrie,
  tatsächliches PDF mit unsichtbarer Untergruppe, HTML-Ausgabe, explizite
  Malreihenfolge, PVADP-Rundlauf der Gruppenflags und unveränderte kanonische
  Daten beim Sprachwechsel. Evidenz:
  `artifacts/native-engine-tests/1795892162238-66d64c16/`.
- TypeScript, Produktionsbuild, 29 Releasewerkzeugtests und Diff-Prüfung bestanden.
- Änderungen bleiben uncommittet. Die ursprünglich offenen Gruppen-Transforms
  und die echte Datenbank-/breite visuelle Abnahme bleiben offen.


### Schritt 4 abgeschlossen: Transformationen und verbundene Abnahme (2026-11-29)

Gruppen lassen sich im Ebenenbereich über **Skalierung (%)**, **Drehung (°)** und
**Transformation anwenden** proportional vergrößern/verkleinern und um den
Mittelpunkt ihres aktuellen sichtbaren Begrenzungsrechtecks drehen. Die Werte
wirken relativ zum aktuellen Zustand. Jede Anwendung ist ein Undo-Schritt.

- Eine affine `layoutTransform` pro Blatt erhält lokale Geometrie, Schriftgrößen,
  Tabellenzellen, Linienbreiten und Bildinhalt. Der gesamte Inhalt wird skaliert,
  statt Schrift oder Tabellenlayout durch geänderte Boxmaße neu umbrechen zu lassen.
- Verschachtelte Transformationen werden komponiert. Auflösen einer Gruppe
  erhält die Transformationen ihrer Kinder. Verschieben und Kopieren beachten
  bereits transformierte Blätter; numerische Verschiebung wirkt in Seitenachsen.
- Designer, Seitenminiaturen, visuelle Vergleichsansicht und Vorschau verwenden
  dieselbe CSS-Matrix. Der native PDF-Zeichenpfad setzt die äquivalente Matrix
  unter Berücksichtigung der umgekehrten Y-Achse. Auch native Zeichnungs-Snapshots
  und deren Code-Rückübernahme erhalten die Matrix.
- Gesperrte Kinder verhindern die gesamte Aktion. Ungültige, singuläre und nicht
  endliche Matrizen werden abgewiesen. Unterstützt sind druckbare Text-, Bild-,
  Tabellen-, Linien-, Form-, Zeichnungs- und Codegrafik-Elemente. Interaktive
  Felder, Wiederholungs-/seitenübergreifende Elemente werden nicht still skaliert;
  die Aktion meldet die Einschränkung. Native Annotationen in einem Zeichnungs-
  Transformationsbereich werden ausdrücklich abgewiesen.
- Projekte mit affinen Blättern deklarieren **Schema 1.2** und
  `pdf.layer-transforms`. Gruppen ohne solche Transformationen bleiben Schema
  1.1; alte flache Projekte Schema 1.0. Ältere Leser lehnen die neue Schema-Version
  ab, statt Transformationen zu verlieren.
- Ausgabe derzeit über den Designer-PDF-Pfad, Erhaltung im PVADP-Projekt. Andere
  Exportadapter lehnen transformierte Dokumente ausdrücklich ab, solange sie die
  Transformation nicht unterstützen. Die ursprünglichen kanonischen Werte werden
  durch Rendern nicht verändert. Prozent-/Winkelbedienung ist umgesetzt; zusätzliche
  direkt ziehbare Gruppengriffe sind kein Bestandteil dieser Abnahme.

Verifikation:

- **127 Frontend-Tests** in acht Suites, TypeScript-Prüfung und Produktionsbuild
  bestanden; **drei Desktop-Browserfälle** einschließlich Skalierung/Drehung/Undo
  bestanden. **31 Release-/Workflowwerkzeugtests** bestanden.
- Verbundener Lauf mit echtem Kestrel, PostgreSQL, Signierer und C#-Worker:
  `artifacts/connected-account-browser/1795893362759-087f1a97/`.
  Keine ersetzten API-Antworten. Privat- und Firmenkonto speichern die Gruppen-
  Matrix und erhalten sie nach tatsächlichem Neuladen aus der API wieder.
- Vier native Prüfmethoden wurden im isolierten Workflow-Host ausgeführt (keine
  übersprungen): Transformationsmatrix aller Zeichnungsprimitive, Projekt-
  Rundlauf/Schema, Wiederherstellung des Zeichnungszustands und explizite
  Ablehnung nicht unterstützter Exportadapter. Dies war eine direkte Ausführung
  der Prüfmethoden im Host, kein separater VSTest-Lauf.
- Gemischte Referenz mit Text, Bild, Tabelle und Linie über authentifizierten
  PDF-Export erzeugt und gerastert. Bildvergleich bei 72 dpi: normalisierter
  RMSE **0.0331568** (Designer/PDF) und **0.0331681** (Vorschau/PDF), beide unter
  der vorher festgelegten Antialias-Toleranz **0.08**. Zusätzlich Bilder visuell
  geprüft. Dies ist eine toleranzbasierte Layoutprüfung, keine Pixelidentität.
- Bericht, Vergleichsbilder/PDF und `cleanup.json` liegen im genannten Lauf.
  Temporäre Schlüssel, isolierter Build und eigene Container wurden entfernt;
  Quell-Truststore und regulärer Lizenz-Build blieben unverändert.

Schritt 4 ist innerhalb der beschriebenen unterstützten Druckelemente und
Ausgabewege abgeschlossen. Die Gesamt-Abnahme in Schritt 8 bleibt weiterhin
separat, einschließlich weiterer Dokumente, Sprachen und Bildschirmgrößen.
Release-Fragment: `create-pdf-group-transforms.json`, Impact `minor`, Komponenten
Designer/API/SDK. Kein Commit oder Push.


Mit dem geprüften Schema 1.2, den repräsentativen flachen/hierarchischen bzw.
transformierten Beispielen und den festgelegten Render-/Exportgrenzen ist auch
die Grundlagenprüfung aus Schritt 1 abgeschlossen. Nächster Umsetzungsschritt:
Schritt 5, Hilfslinien und intelligente Ausrichtung.


### Schritt 5 abgeschlossen: Hilfslinien und Einrasten (2026-11-29)

- Aus dem oberen Lineal horizontale, aus dem seitlichen Lineal vertikale
  Hilfslinien ziehen. Positionen bleiben Dokumentkoordinaten bei Zoom/Scrollen;
  RTL spiegelt die Anzeige und die Zeigerkoordinaten konsistent.
- Unter **Seite → Hilfslinien** Linien numerisch in der gewählten Einheit ändern,
  sperren/entsperren, hinzufügen und löschen. Eine entsperrte Linie lässt sich
  auch aus der Seite herausziehen. Escape verwirft die laufende Ziehgeste.
  Gesperrte Linien bleiben Fangziele. Eine Geste bzw. abgeschlossene numerische
  Eingabe ist ein Undo-Schritt; reine Ansichtseinstellungen verändern keine Daten.
- Linien werden pro Seite gespeichert. Seitenduplikate erhalten eigene Guide-IDs.
  Maximal 1000 Linien pro Seite; ungültige Achsen, Positionen und kollidierende
  IDs werden abgewiesen. Projektdateien mit Guide-Metadaten deklarieren Schema
  **1.3** und `pdf.layout-guides`; ältere 1.0/1.1/1.2-Dateien bleiben lesbar.
- **Ansicht → Hilfslinien** steuert nur die Sichtbarkeit. **Intelligentes Einrasten**
  ist ebenfalls eine persönliche Einstellung, getrennt nach Nutzer/Organisation.
  Das vorhandene Dokumentraster bleibt eine eigenständige Option.
- Beim Verschieben von Elementen, Mehrfachauswahlen und transformierten Gruppen
  gilt die Reihenfolge: Hilfslinien, Seitenränder/-mitte und Ränder, Objektkanten/-
  mittelpunkte, gleiche Abstände; anschließend gegebenenfalls das Raster.
  Die Fangtoleranz beträgt sechs CSS-Bildschirmpixel bei jedem Zoom.
  Alt setzt sämtliche Fangziele während der Ziehgeste aus.
- Gleichmäßige Abstände zeigen Messlinien und Werte in der aktuellen Einheit.
  Kurze Abstände erhalten versetzte Labels, damit Zahlen nicht übereinanderliegen.
  Diese Rückmeldungen und die Hilfslinien sind reine Arbeitsflächen-Overlays.
- Neue Beschriftungen in allen sechs Editor-Sprachen. Ungedrehte/gedrehte
  Rechteckgrenzen werden über die bestehenden affinen Geometriefunktionen
  ermittelt. Dieses Fangverhalten betrifft das Verschieben; zusätzliche Fang-
  funktionen für Resize-/Rotationsgriffe sind nicht Teil dieses Schritts.

Verifikation:

- **53 gezielte Tests** in neun Frontend-Suites, TypeScript und Produktionsbuild
  bestanden. **Vier Desktop-Browserfälle** bestanden: Guides ziehen/bearbeiten/
  sperren/ausblenden/Undo/Zoom, Guide-Fangziel/Alt/gleiche Abstände, Gruppenaktionen
  und kontextuelle Eigenschaften. Vergleichsbilder visuell geprüft.
- **31 Versions-/Release-/Workflowwerkzeugtests** bestanden.
- Verbundener Lauf mit echter API, PostgreSQL und C#-Worker, ohne ersetzte API-
  Antworten: `artifacts/connected-account-browser/1795936108383-eb3c55c8/`.
  Privat- und Firmenkonto ziehen Guides aus den Linealen, ändern und sperren sie
  und laden den gespeicherten Zustand nach Neuladen aus der API.
- Das Firmenkonto speichert und öffnet die Guides samt Gruppen im PVADP-Projekt.
  Eine zusätzlich authentifiziert erzeugte PDF mit Guide-Metadaten hat beim
  Rastervergleich **RMSE 0** gegenüber der Referenz ohne Guide: keine zusätzlichen
  Druckpixel. Nachweis: `guides-nonprinting.json` und die Vergleichsbilder/PDFs.
- Drei native Guide-Prüfmethoden im isolierten Workflow-Host bestanden (keine
  übersprungen): Schema-/Projektrundlauf, unveränderte PDF-Zeichnungsoperationen,
  ID-Neuvergabe und ungültige Positionen. Die vier Transformationsprüfungen aus
  Schritt 4 wurden im selben Host ebenfalls ausgeführt. Kein separater VSTest-Lauf.
- `cleanup.json` bestätigt die Entfernung von Testschlüsseln, isoliertem Build
  und eigenen Containern; Quell-Truststore und regulärer Lizenz-Build unverändert.

Release-Fragment: `create-pdf-guides-and-snapping.json`, Impact `minor`,
Designer/API/SDK. Änderungen bleiben uncommittet. Als Nächstes folgt Schritt 6:
gemeinsame Eigenschaften für Mehrfachauswahlen.

### Schritt 6: Gemeinsame Eigenschaften

Die PDF-Mehrfachauswahl ersetzt die bisherigen Eigenschaften des primären
Elements durch einen gemeinsamen Bereich. Er zeigt unterschiedliche Werte als
„Verschiedene Werte“ und pro Eigenschaft die Anzahl passender, entsperrter
Elemente gegenüber der gesamten Auswahl.

- Schriftfamilie, Größe, Textfarbe, Stärke und Stil gelten für einfache Texte,
  Datum, Zahlen, Links und Seitenzahlen. Textausrichtung gilt für Text und Datum;
  Formularfelder bieten nur die tatsächlich unterstützten Werte Größe/Farbe.
  Richtext-Inlineformatierung, Tabellenzellen und andere spezialisierte Inhalte
  werden nicht aus einem ausgewählten Element auf andere kopiert.
- Füllfarbe gilt für Rechteck/Form/Kreis, Rahmenfarbe und -breite für diese Formen
  sowie Tabellen. Bestehende Zellrahmen bleiben eigene Überschreibungen. Linien
  verwenden andere Stroke-Eigenschaften und werden davon nicht verändert.
  Bildanpassung gilt ausschließlich für Bilder; eine explizite Anpassungswahl
  hebt deren Vorrangschalter „Seitenverhältnis beibehalten“ auf.
- Stiländerungen gelten für alle Sprachen; nur der ausgewählte Schlüssel wird in
  den vorhandenen Stil jedes Elements eingefügt. Inhalte, Sprachspiegel und
  andere Stileigenschaften bleiben erhalten. Eigene und geerbte Gruppensperren
  werden berücksichtigt.
- Ausrichtung und Verteilung haben ausdrücklich Auswahl oder Seite als Bezug.
  Bei Ausrichtung bilden gesperrte Elemente weiterhin Auswahlgrenzen, bleiben
  selbst aber unverändert. Verteilung braucht mindestens drei entsperrte Elemente
  und genug Platz für nichtnegative Abstände. Seitenelemente und gemeinsame
  Elemente werden geometrisch getrennt bearbeitet.
- Mehrsprachige Dokumente wählen aktuelle Sprache oder alle Sprachen für
  Positionsänderungen. Aktuelle Sprache schreibt nur deren Positionsoverride
  (mit Basis-Sprachfallback); affine Matrizen werden für den Seitenversatz
  invertiert. Alle Sprachen verschieben vorhandene Overrides gemeinsam bzw.
  komponieren eine Seitentranslation auf die vorhandene Matrix.
- Jede vollständige Sammeländerung ist genau ein Undo-Schritt. Keine Änderung
  erzeugt keinen Eintrag. Zahlen/Farben werden erst bei Enter/Fokusverlust
  übernommen; Escape verwirft den Entwurf. Veraltete Auswahl und ungültige Werte
  werden vor der Dokumentänderung abgewiesen.

Lokale Abnahme: **76 Tests in zwölf Frontend-Suites**, TypeScript und
Produktionsbuild bestanden. Vier Desktop-Browserfälle prüfen gemeinsame
Eigenschaften samt Ein-Schritt-Undo, bestehenden kontextuellen Inspector,
Gruppenaktionen und Hilfslinien. Der gemeinsame Eigenschaftenbereich wurde
anhand des Browser-Screenshots geprüft. **31 Versions-/Release-/Workflowtests**
bestanden. Der verbundene API-Nachweis ist nachfolgend dokumentiert.

Release-Fragment: `create-pdf-multi-selection-properties.json`, Impact `minor`,
Komponente Designer. Kein Dokumentformatwechsel erforderlich.

Zusätzliche Regression aus dem verbundenen Lauf: Lineale lesen die aktuelle
Seitenreferenz und aktualisieren ihren Ursprung auch nach CSS-Animationen und
inline gesetzten Transformationen von übergeordneten Containern (Framer Motion).
Damit bleiben beim Wiederöffnen gemessene Ursprünge nach Ende der
Eingangsanimation nicht auf einem Zwischenstand stehen. Ein isolierter
Komponententest und der Browserfall decken Positionsänderungen ohne Resize ab.

Der erste verbundene Lauf `1795937684217-05e0330c` bestand die neue
Mehrfachbearbeitung beim Privatkonto, scheiterte beim Firmenkonto zuvor an der
Linealposition. Er wird ausdrücklich nicht als bestandener Gesamtlauf gezählt;
`cleanup.json` bestätigt trotzdem die Entfernung seiner temporären Ressourcen.

Der zweite Lauf `1795938175535-ab06ca06` bestand die Linealprüfung beim
Firmenkonto, scheiterte dann an einer Testannahme über stabile Element-IDs nach
PVADP-Import. Der neue Fall wartet nun auf den gespeicherten Zustand und ordnet
die zwei unterschiedlichen synthetischen Texte über ihren Inhalt zu.
Vor dem Vergleich müssen die API-IDs außerdem mit den sichtbaren Canvas-IDs
übereinstimmen, damit eine noch ausstehende Import-Speicherung erkannt wird. Auch
dieser Lauf zählt nicht als bestandener Gesamtlauf; seine temporären Ressourcen
wurden laut `cleanup.json` entfernt.


Der abschließende verbundene Lauf **`1795938652135-ce5254cc`** bestand mit
echter Kestrel-API, PostgreSQL und C#-Worker ohne ersetzte API-Antworten.
Privatkonto (22 Prüfpunkte) und Firmenkonto (25 Prüfpunkte) ändern gemeinsame
Schriftgrößen bei gesperrtem und entsperrtem Element, erhalten individuelle
Farben/Inhalte und Matrizen und öffnen den gespeicherten Zustand erneut.
Beim Firmenkonto erfolgt dies zusätzlich nach dem PVADP-Rundlauf der Guides.
Die anschließenden Versions-, Veröffentlichungs-, PDF-, Code- und
Lizenzprüfungen bestanden ebenfalls. `report.json` und die beiden
`*-multi-properties.png` dokumentieren den Nachweis.

Vier Transformations- und drei Guide-Prüfmethoden bestanden im isolierten
Workflow-Host; kein separater VSTest-Lauf. `cleanup.json` bestätigt den
vollständig erfolgreichen Lauf und die Entfernung von Testschlüsseln, eigenem
Build und Containern bei unverändertem Quell-Truststore und regulärem
Lizenz-Build. Schritt 6 ist abgeschlossen; offen bleiben **7 und 8**.
Änderungen bleiben uncommittet.

### Schritt 7: Fokusmodus und benannter Änderungsverlauf

- Fokus blendet linken Dock, Eigenschaften und Produktnavigation vorübergehend
  aus. Ein sichtbarer Button beendet den Modus; Strg/Cmd+Umschalt+F schaltet ihn
  außerhalb von Texteingaben um. Escape schließt zuerst ein geöffnetes Menü und
  beendet danach den Fokus, sofern keine Texteingabe oder Zeigeraktion aktiv ist.
- Persönliche Panelpräferenzen, aktiver Dock und Navigationszustand werden nicht
  überschrieben. Layout-Umschalter sind während Fokus deaktiviert. Konten-/
  Organisationswechsel, Dokumentwechsel und Wechsel aus der Designansicht
  verlassen Fokus; er wird weder ins Dokument noch dauerhaft gespeichert.
- Der Verlauf zeigt bis zu 50 Änderungen mit Namen, verfügbarem Ausgangszustand,
  aktuellem Stand und wiederherstellbarem Redo-Zweig. Ein direkter Sprung stellt
  Dokument und Seiteneinstellungen mit einer einzigen Store-Änderung wieder her.
  Der aktive Seitenindex wird auf die wiederhergestellte Seitenzahl begrenzt.
- Gruppenaktionen und gemeinsame Eigenschaften bleiben je ein Eintrag. Normale
  Element- und Konfigurationsänderungen sind nun ebenfalls rückgängig machbar.
  Zeigeraktionen erhalten ihren Eintrag erst bei tatsächlicher Bewegung und
  behalten diesen für ihre gesamte Bewegung. Wiederholte identische Elementwerte
  erzeugen keinen Eintrag. Neue Änderungen nach einem Rücksprung verwerfen Redo.
- Undo/Redo und Verlaufssprünge sind während aktiver Zeigeraktionen gesperrt.
  Tastatur-Undo funktioniert auch aus dem Ebenenbaum; Texteingaben behalten ihre
  eigene Tastenbehandlung. Der Verlauf bleibt lokal in der Sitzung, wird beim
  Neuladen/Designer-Dokumentwechsel geleert und ist ausdrücklich von gespeicherten
  Versionen getrennt. Ein PVADP-Import innerhalb derselben Sitzung ist selbst ein
  rückgängig machbarer Schritt.

Lokale Abnahme: **105 gezielte Tests in 15 Suites**, **fünf Desktop-
Browserfälle**, TypeScript und Produktionsbuild bestanden. Die Browserfälle
prüfen Fokus samt Linealen und unveränderten Präferenzen, benannte Sprünge,
neuen Redo-Zweig, Gruppierung, gemeinsame Eigenschaften, kontextuellen Inspector
und Guides. Fokus- und Verlaufsbilder wurden visuell geprüft. **31 Versions-/
Release-/Workflowtests** bestanden. Der verbundene API-Nachweis ist nachfolgend dokumentiert.

Release-Fragment: `create-pdf-focus-and-history.json`, Impact `minor`, Designer.
Keine Änderung des Dokumentformats oder der Produktversion.

Bekannter Befund außerhalb dieses Schritts: Der komplette Frontend-Testlauf
endet mit **1.178 von 1.179 bestandenen Tests** (113 von 114 Suites, ein Snapshot bestanden).
`visibleBranding.test.tsx` scheitert an der Mutation `organizationLicenses: true`
beim Rendern von `websites/PVAD.Account/src/pages/licenses.ts`. Test und
Account-Quelldatei sind gegenüber dem Branch-HEAD unverändert. Dies ist kein
bestandenes Gesamtergebnis und bleibt für die Gesamtabnahme in Schritt 8 offen.


Der erste verbundene Lauf dieses Schritts `1795940307630-9c1a3822` deckte
nach dem Fokuswechsel einen Autosave-Konflikt beim Rücksprung auf: Der alte
Snapshot enthielt eine alte Serverrevision. Der Lauf zählt nicht als bestanden;
seine Ressourcen wurden laut `cleanup.json` entfernt. Verlaufssprünge behalten
nun die aktuelle Serveridentität, Revision und den Veröffentlichungsstatus bei.
Nur Dokumentinhalt und Seiteneinstellungen werden zurückgesetzt. Ein Import in
einen anderen Server-Dokumentkontext verwirft den alten Verlauf. Zusätzliche
Store- und Autosave-Regressionstests prüfen Speichern → Undo → Speichern → Redo
mit jeweils aktueller Revision sowie den Dokumentkontextwechsel.


Der abschließende verbundene Lauf **`1795940802146-cc7e8eb3`** bestand:
Privatkonto mit **23 Prüfpunkten**, Firmenkonto mit **26 Prüfpunkten**, echte
Kestrel-API, PostgreSQL und C#-Worker, keine ersetzten API-Antworten. Beide Konten
verifizieren Fokus ohne Inhalts-/Präferenzänderung, gespeicherte Sammeländerung,
benannten Rücksprung, Redo, erneutes Undo, neue Änderung mit verworfenem Redo und
Neuladen. Der neue Dokumentinhalt bleibt gespeichert; der lokale Verlauf bleibt
leer. PDF-, Code-, Versions-, Veröffentlichungs- und Lizenzprüfungen bestanden
anschließend ebenfalls. Nachweis: `report.json` und `*-focus-history.png`.

Vier Transformations- und drei Guide-Prüfmethoden bestanden im isolierten Host
(kein separater VSTest-Lauf). `cleanup.json` bestätigt den erfolgreichen Lauf,
die Entfernung temporärer Schlüssel, des isolierten Builds und eigener
Container sowie unveränderten Quell-Truststore und regulären Lizenz-Build.
Schritt 7 ist abgeschlossen. **Offen bleibt Schritt 8: Gesamtabnahme**,
einschließlich des oben dokumentierten unveränderten Account-Testfehlers.
Änderungen bleiben uncommittet.


### Schritt 8: Gesamtabnahme (2026-11-29)

Abgeschlossen; vollständiger Vergleich mit Referenz, Prüfnachweise und
Ausbaugrenzen stehen in [create-pdf-precision-acceptance.md](create-pdf-precision-acceptance.md).

- **1180 Frontendtests / 114 Suites** und ein Snapshot bestanden.
- **51 Browserfälle bestanden**, 27 visuelle Desktopfälle im mobilen Projekt
  planmäßig übersprungen. Alle zwölf Sprach-/Größenvarianten bestanden.
- **31 Werkzeugtests**, TypeScript, Build und Versions-/Fragmentprüfung bestanden.
- Echter API-Rundlauf `1795941962379-f36396eb`: Privatkonto 24, Firmenkonto 28
  Prüfpunkte. Verschachtelte Struktur über Autosave, Reload und PVADP geprüft;
  gemischte Gruppe und Area/Circle/Text in Canvas, Vorschau und echter PDF
  verglichen. Guides bleiben ohne zusätzliche Druckpixel; Bereinigung bestätigt.
- Der zuvor offene Account-Test ist durch Vervollständigung seines synthetischen
  Initialzustands behoben. Die Produktionslogik wurde dabei nicht geändert.
- Die Zoomkorrektur verhindert zusätzliche Zentrierung innerhalb des bereits
  skalierten Rahmens; tatsächliche Seite und Rahmen passen nach Fokuswechsel.

Damit ist dieser Plan im vereinbarten Umfang vollständig umgesetzt und lokal
abgenommen. Keine Produktionsfreigabe oder gesonderte Container-Erweiterung wird
damit behauptet. Alle Änderungen bleiben uncommittet; ursprüngliche
`PVAD.sln`-/`.vscode`-Arbeiten bleiben unberührt.
