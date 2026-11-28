# Create PDF: Präzises Layout, Ebenenbaum und einblendbare Bereiche

Stand: 2026-11-28. Status: geplant, noch nicht implementiert.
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

## Verifizierter Ausgangspunkt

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

- [ ] **1. Modell- und Kompatibilitätsprüfung:** Datenwege für Gruppen/Ebenen,
  Malreihenfolge, Sprachspiegel und Ausgabe klären; Schema-/Versionsentscheidung
  und repräsentative alte/neue Testdokumente festhalten.
- [ ] **2. Konfigurierbare Bereiche:** Ansicht-Menü, linker Dock und persönliches
  Ein-/Ausblenden einschließlich Fokus, Kontowechsel und Wiederherstellen.
- [ ] **3. Baumgerüst:** Gemeinsame Elemente und Seiten als echte Baumzweige,
  vorhandene Auswahl-/Sperr-/Sichtbarkeitsaktionen und Tastatur integrieren.
- [ ] **4. Gruppierung:** Create/Ungroup, Verschachteln, Umordnen, Verschieben,
  Kopieren/Löschen und Vererbung; Skalierung/Rotation samt Ausgabekonsistenz.
  Den bisherigen rechten Ebenenzugriff erst bei gleichwertiger Funktion ersetzen.
- [ ] **5. Hilfslinien und intelligente Ausrichtung:** Dokumentkoordinaten,
  Speichern/Wiederöffnen, Fangregeln, Messanzeigen und Bedienung bei Zoom.
- [ ] **6. Gemeinsame Eigenschaften:** Typkompatibilität, unterschiedliche Werte,
  gesperrte Elemente, Sprachbezüge und atomare History-Schritte.
- [ ] **7. Fokusmodus und benannter Verlauf:** Wiederherstellung der Ansichten,
  Tastenkürzel, Undo-/Redo-Zweige und Begrenzung der Verlaufseinträge.
- [ ] **8. Gesamt-Abnahme:** Referenz und tatsächliche UI vergleichen, zusätzliche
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

Nur Plan und Referenzbild werden mit dieser Änderung ergänzt. Keine der hier
beschriebenen neuen Gruppen-, Baum- oder Präzisionsfunktionen ist dadurch
implementiert. Bestehende uncommittete Designer-Arbeiten bleiben erhalten.
`PVAD.sln` und `.vscode/` im ursprünglichen Arbeitsverzeichnis bleiben unberührt.
Kein Commit, Push oder PR wird durch diesen Plan ausgelöst.

Der Plan benötigt während seiner späteren Umsetzung ein Release-Fragment nach
dem tatsächlichen Versionsimpact. Die jetzige Planergänzung hat Impact `none`.
