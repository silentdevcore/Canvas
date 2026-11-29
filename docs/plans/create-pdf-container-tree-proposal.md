# Create PDF: Container, Kinder und neuer Ebenenbaum – Vorschläge für später

Stand: 2026-11-29.
**Status: vorgemerkt; ausschließlich unverbindliche Vorschläge.**

Dieses Dokument sammelt Ideen und Prüffragen. Es legt weder die endgültige
Baumstruktur noch erlaubte Eltern-/Kindbeziehungen, das Datenmodell oder eine
Umsetzungsreihenfolge verbindlich fest. Der Plan soll später gemeinsam
verfeinert und definiert werden. Er beauftragt keine Implementierung,
Datenmigration, Veröffentlichung oder Änderung bestehender Dokumente.

Die abgeschlossene [Präzisions- und Ebenenausbaustufe](create-pdf-precision-and-layers.md)
bleibt abgeschlossen. Dieser Vorschlag beschreibt eine zusätzliche Erweiterung.

## 1. Gewünschte Richtung

Neben verschachtelten Gruppen sollen später geeignete Elemente selbst Kinder
und weitere Nachfahren aufnehmen können. Der Ebenenbaum soll diese Beziehungen
verständlich darstellen und bearbeiten lassen.

Mögliches Beispiel entsprechend dem Nutzerwunsch:

```text
Dokument
└── Page 1
    ├── area1
    │   └── Circle
    │       └── Image
    │           └── Textbox
    └── area2
        └── Circle
            └── Image
                └── Textbox
```

Diese Darstellung ist ein Zielbeispiel. Sie behauptet keine bereits verfügbare
Containerfunktion und entscheidet noch nicht, ob genau diese Kette fachlich
überall zulässig sein soll. Mehrere direkte Kinder und mehrere Zweige sollen
bei der späteren Definition ebenfalls betrachtet werden:

```text
Area
├── Circle A
│   ├── Image A
│   │   ├── Textbox A1
│   │   └── Textbox A2
│   └── Textbox A3
├── Rectangle B
│   └── Area B1
│       └── Circle B1
│           └── Textbox B1
└── bestehende Gruppe C
    ├── Image C1
    └── Textbox C2
```

Leere Container und Container mit nur einem Kind wären ebenfalls zu prüfen.
Die heutige Mindestanzahl zum Gruppieren soll dabei nicht ungeprüft zur
Beschränkung echter Container werden. Verschachtelung soll mehrere Ebenen
unterstützen; technische Tiefen-/Mengengrenzen sind später festzulegen.

## 2. Heute verifizierter Ausgangspunkt

Die folgenden Punkte dienen nur als Orientierung für die spätere Bestandsaufnahme:

- `pvad-designer/src/utils/layerTree.ts` unterscheidet derzeit Gruppen und
  Elementblätter. Gruppen können weitere Gruppen und Elemente enthalten.
- Kreis, Form, Rechteck, Bild und Textfeld besitzen im aktuellen Layoutbaum
  keine eigenen Kinder. Eine „Area“ kann heute als Gruppenname verwendet werden;
  ein eigenständiger Area-Containertyp ist damit nicht eingeführt.
- Die Blattdaten liegen weiterhin in flachen Elementlisten mit
  Dokumentkoordinaten. Der Gruppenbaum hält Beziehungen und Malreihenfolge fest.
- Sprachspiegel (`elementGroup`), die semantische Barrierefreiheitshierarchie
  (`accessibility.parentElementId`) und Layoutgruppen haben unterschiedliche
  Aufgaben. Sie dürfen nicht allein wegen ähnlicher Felder zusammengeführt werden.
- `src/Core/PVAD.Domain/ValueObjects/DesignerElement.cs` enthält bereits
  `Children`, `IsGroup` und `GroupId`. Das beweist noch keine durchgängige
  Unterstützung von Form-Containern in Designer, Speicheradapter oder Ausgabe.
- Aktuelle Verträge, native Projektformate, Transformations- und Exportpfade
  müssen bei der späteren Planung erneut gegen den dann aktuellen Code geprüft
  werden. Aus diesem Dokument folgt noch kein verpflichtender Datenbankumbau.

## 3. Mögliche Eltern und Kinder – noch zu definierende Matrix

Die Matrix sammelt Möglichkeiten. **Keine Zeile ist bereits eine Freigabe.**
Für jede konkrete Kombination sind später visuelles Verhalten, Datenbindung,
Ausgabe, Berechtigungen und technische Unterstützung festzulegen.

| Möglicher Elternkandidat | Zu untersuchende Kinder | Offene Fragen |
| --- | --- | --- |
| Dokument / Seite | Seiten bzw. Elemente, Gruppen und Container | Wurzel, Seitenzugehörigkeit und gemeinsame Elemente getrennt festlegen. |
| Bestehende Gruppe | Elemente, Gruppen und neue Container | Bestehende Gruppen sollen weiterhin verständlich funktionieren; eine Gruppe braucht nicht dieselben Layoutregeln wie eine Area. |
| Area | Shapes, Circle, Rectangle, Bilder, Textfelder, Gruppen, weitere Areas | Neuer Typ, Container-Modus oder spezialisierte Gruppe? Eigene Fläche, Rand, Padding und Hintergrund? |
| Shape / Rectangle / abgerundetes Rechteck | Bilder, Textfelder, Formen, Gruppen, weitere Container | Welche Formen haben einen sinnvollen Innenraum? Welche Schablonen erlauben Kinder? |
| Circle / Ellipse | Bilder, Textfelder, Formen, weitere Container | Rechteckiger Inhaltsbereich oder Forminnenraum? Überstehende Kinder zulassen, beschneiden oder melden? |
| Image | Textfelder, Formen, Badges, Bilder oder weitere Container | Kinder als Overlays? Verhältnis zu Bildausschnitt, Fit-Modus, transparenten Flächen und Beschnitt? |
| Text / Textbox / Richtext | Eventuell Inline-Inhalte, Bilder oder überlagerte Elemente | Einfache Text-Elemente, Richtext und ausfüllbare Formularfelder getrennt bewerten. Eigene Kindknoten könnten hier ungeeignet sein. |
| Tabelle / Zelle | Eventuell Text, Bilder, Container oder Untertabellen | Heutige Zeilen-/Zellstruktur und Zellformatierung bewahren; nicht automatisch beliebige Layoutkinder zulassen. |
| Diagramm / QR-Code / Barcode / Zeichenpfad / Linie / Pfeil | Eventuell Beschriftungen oder Dekorationen | Eigene Kinder oder gemeinsame umgebende Gruppe? Technischer Nutzen gegenüber unnötiger Komplexität prüfen. |
| Formularfeld / Button / Auswahlfeld / Signatur | Eventuell Label, Hilfetext oder Dekoration | Native PDF-Annotationen, Fokus, Interaktion und Transformationsgrenzen separat prüfen. |
| Wiederholung / Datenbindung / Inhaltssteuerung | Eventuell Vorlagenunterbaum oder generierte Nachfahren | Statische Bearbeitung von zur Laufzeit erzeugten Kindern trennen; Wiederholungs- und Binding-Scope definieren. |
| Seitenzahl / Wasserzeichen / Inhaltsverzeichnis / Umbruch / Kommentar / Notiz / Fußnote / Lesezeichen | Je nach Typ eventuell spezialisierte Inhalte | Gültigkeitsbereich, Word-/PDF-Unterschiede und Dokumentsemantik prüfen. Keine allgemeine Elternfähigkeit voraussetzen. |

Die spätere Bestandsaufnahme soll alle dann registrierten Elementtypen aus
`pvad-designer/src/data/elementRegistry.ts` aufnehmen. Pro Typ wären mindestens
folgende Punkte zu erfassen:

- Darf er selbst Kind sein? Darf er Elternknoten sein?
- Welche konkreten Kindtypen, Kombinationen und Verschachtelungen sind zulässig?
- Sind mehrere Kinder, leere Inhalte, ein einziges Kind und wiederholte Typen erlaubt?
- Welche Ausgabeformate und Migrationen unterstützen das Verhalten tatsächlich?
- Wie wird ein unzulässiger Drop erklärt und welche Alternative kann angeboten werden?

Als Varianten zu vergleichen: feste Typregeln, eine explizite
Container-Eigenschaft oder Fähigkeiten pro Elementtyp. Eine pauschale Regel
„jedes Element darf jedes andere Element enthalten“ wird hier nicht beschlossen.

## 4. Vorschläge für die neue Baumdarstellung

- Dokument, Seiten, gemeinsame Bereiche, Gruppen, Container und Blätter durch
  passende Symbole unterscheiden. Eigene Grafik und Kinder eines Containers
  sollen gemeinsam verständlich bleiben.
- Kinder einrücken, Zweige auf-/zuklappen und tiefe Pfade sichtbar machen.
  Bei Bedarf Breadcrumbs für die aktuelle Auswahl anbieten.
- Ein Element mit eigenem Inhalt und Kindern könnte etwa als „Circle“ erscheinen,
  dessen Kinder Bild und Textfeld heißen. Ob seine eigene Form als eigener
  Unterknoten dargestellt wird, bleibt ausdrücklich offen.
- Container- und Blattauswahl auf Arbeitsfläche und Baum synchronisieren.
  Klick durch überlagerte Kinder, Doppelklick zum Öffnen eines Containers und
  eine Auswahl über den Pfad wären mögliche Bedienvarianten.
- Typ, Name, Kindanzahl, Sperre, Sichtbarkeit und gegebenenfalls Beschnitt
  kennzeichnen. Eigene und geerbte Zustände unterscheiden.
- Suche mit Vorfahren, Umbenennen, Mehrfachauswahl, Aufklappen beim Ziehen und
  eine passende Tastaturalternative berücksichtigen.
- Sehr große und tiefe Bäume mit begrenzten DOM-Zeilen bzw. Virtualisierung,
  stabilen IDs und einer zugänglichen Tastaturnavigation untersuchen.
- Persönliche Darstellungspräferenzen von gespeicherten Dokumentbeziehungen
  trennen; auch Panelbreite und sinnvolle minimale Breite später bewerten.

## 5. Zuordnung durch Mausziehen auf der Arbeitsfläche

Gewünschter Ablauf als Vorschlag:

1. Der Nutzer zieht eine bestehende Textbox über eine Area.
2. Eine mögliche Ziel-Area wird hervorgehoben; eine Vorschau zeigt
   beispielsweise „Textbox in Area einordnen“ und den zukünftigen Pfad.
3. Beim Loslassen innerhalb eines gültigen Ziels wird die Textbox dessen Kind.
4. Baum und Arbeitsfläche zeigen dieselbe Beziehung. Position und Darstellung
   sollen beim Einordnen zunächst möglichst erhalten bleiben.
5. Die vollständige Aktion lässt sich mit einem Undo-Schritt zurücknehmen und
   wird über den bestehenden Autosave-Weg gespeichert.

**Noch zu entscheiden:** Wann bedeutet ein Ziehen wirklich „einordnen“ statt
bloßes Überlagern? Varianten sind unmittelbarer Drop in die Innenfläche,
eine kurze Verweildauer, ein ausdrücklicher Zielbereich oder eine Zusatztaste.
Der gewünschte Erkennungsmechanismus muss leicht verständlich sein und darf
nicht unbemerkt Elternbeziehungen verändern.

Weitere Prüffragen:

- Bei mehreren überlappenden oder tief verschachtelten Zielen: tiefster gültiger
  Container, oberste sichtbare Fläche oder explizite Zielauswahl?
- Wie werden Kontur, Innenraum, transparente Bildflächen und beschnittene
  Bereiche beim Hit-Test behandelt? Die sichtbare Grafik ist nicht zwangsläufig
  der rechteckige Auswahlrahmen.
- Aus einem Container herausziehen: zur Seite, zum bisherigen Großelternknoten
  oder nur über eine ausdrückliche Aktion „Aus Container lösen“?
- Mehrere ausgewählte Elemente: gemeinsame Einordnung, Erhalt ihrer Abstände
  und Behandlung bereits verschachtelter Auswahlmengen?
- Automatisches Scrollen und Aufklappen beim Ziehen; Koordinaten bei Zoom,
  Scroll, RTL, Rotation, Skalierung und anderen Transformationen?
- Verhalten bei gesperrten/versteckten Eltern, geerbten Sperren, ungültigen Zielen
  und fehlenden Rechten? Eine Sperre darf nicht durch Umhängen umgangen werden.
- Escape oder abgebrochener Pointer-Vorgang: ursprüngliche Beziehung und
  Geometrie wiederherstellen, keine halbe Speicherung und kein Geister-Undo.
- Einfügen aus der Elementpalette, Zwischenablage und Inhaltsbibliothek:
  gleiches Zielprinzip oder ausdrücklich separate Regeln?

## 6. Ziehen im Baum und alternative Bedienung

Als Vorschlag klar unterscheidbare Dropzonen anbieten:

- **Auf einen geeigneten Knoten:** als Kind einordnen.
- **Zwischen zwei Knoten:** als Geschwister einsortieren.
- **Auf eine Seite / einen Bereich:** aus dem bisherigen Container lösen.

Zielvorschau, Einrückung und Einfügemarke sollen die spätere Beziehung anzeigen.
Ob Mausziehen im Baum und auf der Fläche exakt dieselben Regeln verwenden,
ist im Detail festzulegen; die resultierenden Beziehungen dürfen sich nicht
widersprechen. Ein Kontextmenü oder eine Aktion „Verschieben nach …“ und eine
Tastaturalternative sollen dieselbe Operation ohne Drag-and-drop ermöglichen.

Seitenübergreifendes Ziehen und Wechsel zwischen gemeinsamen Elementen und
Seitenelementen werden gesondert entschieden. Beispielsweise darf ein Blatt
nicht unbemerkt auf allen Seiten erscheinen, nur weil es in den falschen
Wurzelzweig verschoben wurde.

## 7. Layout- und Darstellungsregeln für spätere Entscheidungen

| Thema | Zu vergleichende Möglichkeiten |
| --- | --- |
| Position | Absolute Seitenkoordinaten beibehalten; lokale Koordinaten relativ zum Elternknoten; Kombination mit einer Transformationskette. |
| Einordnen / Herauslösen | Aktuelle Seitenposition erhalten oder an Containerlayout anpassen. Umrechnung muss Rotation und Skalierung berücksichtigen; nicht invertierbare Transformationen ausdrücklich behandeln. |
| Elternbewegung | Alle Nachfahren bewegen sich mit. Definieren, ob Kinder unabhängig positioniert bleiben und wie Spracheinstellungen wirken. |
| Größenänderung | Kinder mitskalieren, Größen beibehalten, an Kanten verankern oder neu anordnen. Für Schrift, Bilder und Formularfelder separat bewerten. |
| Innenabstände | Padding, Ausrichtung, Zentrierung und eventuelle Anker/Constraints. |
| Überlauf | Zulassen, warnen, verbergen oder an der Elternform beschneiden. Keine Variante ist hier bereits Standard. |
| Malreihenfolge | Eigene Fläche, Hintergrund, Bildinhalt, Kinder und Geschwister; lokale Stapelkontexte und transparente Überlagerungen. |
| Sichtbarkeit / Sperre | Eigene Zustände und wirksame Vererbung; gespeicherte Kinderzustände beim Entsperren oder Herauslösen erhalten. |
| Löschen / Auflösen | Unterbaum löschen, Kinder herauslösen oder rückfragen. Bestehende Gruppenauflösung mit neuer Containerauflösung vergleichen. |
| Kopieren / Duplizieren | Unterbaum, eindeutige neue IDs und interne Referenzen gemeinsam übertragen; externe Referenzen bewusst behandeln. |
| Daten / Sprache | Sprachspiegel, Overrides, Binding-Scope, Wiederholung und dynamische Werte über alle Nachfahren prüfen. |
| Barrierefreiheit | Logischer Lesebaum und Layoutbaum dürfen sich unterscheiden. Lesereihenfolge, Labels, Tabellen- und Formularsemantik separat erhalten. |

## 8. Gemeinsames Datenmodell – Optionen, keine Schemaentscheidung

Mögliche Ansätze gegenüberstellen:

- Den bestehenden Layoutbaum um Elementknoten mit Kindern erweitern.
- Flache Elemente mit einer autoritativen Elternreferenz und expliziter
  Geschwisterreihenfolge speichern.
- Einen eigenen Szenen-/Containerbaum als gemeinsame Grundlage verwenden.

Vor einer Entscheidung festlegen, welche Darstellung autoritativ ist und wie
Elementlisten, IDs, Eltern, Geschwisterreihenfolge und Ausgabe zusammenhängen.
Mehrere unverbundene Elternfelder oder widersprüchliche Bäume wären zu vermeiden.
Heutige Sprach-, Barrierefreiheits- und Layoutbeziehungen müssen dabei erhalten
bleiben oder ausdrücklich und nachvollziehbar überführt werden.

Mögliche Validierungsregeln: keine Zyklen, kein Knoten unter sich selbst oder
einem Nachfahren, höchstens ein Layout-Elternknoten, eindeutige IDs, erlaubte
Typkombinationen, gültige Seitenscopes und feste Ressourcenlimits. Die konkreten
Grenzen und Regeln werden erst später entschieden. Backend und Frontend sollen
letztlich dieselben fachlichen Regeln durchsetzen.

## 9. Backend und Speicherung: Änderungsbedarf ausdrücklich prüfen

Eine UI-Darstellung allein würde echte Containerbeziehungen nicht absichern.
Vor Umsetzung ist ein Datenfluss-Audit mit repräsentativen Unterbäumen nötig:

| Prüfbereich / heutiger Einstiegspunkt | Später zu klären |
| --- | --- |
| Frontend `types.ts`, `layerTree.ts`, `layerOperations.ts`, Store | Neuer Knotentyp oder Containerfähigkeiten, Geometrie und atomare Unterbaumoperationen. |
| Domäne `PVAD.Domain/ValueObjects/DesignerElement.cs` | Bedeutung vorhandener `Children`/`IsGroup`/`GroupId`, notwendige Ergänzungen und Abgrenzung zu aktuellen DTOs. |
| Verträge `PVAD.Core/Contracts/DesignExportDto.cs` | API-, Import-/Export- und SDK-Repräsentation; Validierung, Limits und Kompatibilität. |
| `PVAD.WebApi/Infrastructure/PostgreSqlTemplateRepository.cs` | Draft-JSON, Versionen, Prüfsummen, Legacy-Adapter und tatsächliche Erhaltung aller Beziehungen. |
| Designer-Anwendungsdienste und Autosave | Revisionen, Konflikte, Rechte, Unterbaumänderung als atomarer Vorgang und Erhalt aktueller Servermetadaten bei Undo/Redo. |
| `PVAD.WebApi/Infrastructure/DesignJsonMapper.cs`, PDF-Generator | Hierarchie, Transformationsketten, Beschnitt, Malreihenfolge, Formularannotationen und Lesestruktur. |
| `PVAD.WebApi/Application/Designer/PvadCodeConversionService.cs`, CodeWorker-Mapper | Designer → Code → Designer, native Snapshots und Ausführung ohne Verlust von Eltern-/Kindbeziehungen. |
| Projektformate unter `PVAD.Core/ProjectFormats` | Speichern/Öffnen, Schema-/Capability-Erkennung, Erweiterungsdaten und ID-Neuvergabe mit allen internen Referenzen. |

Die spätere Prüfung soll pro Pfad nachweisen, ob Daten bereits vollständig
durchlaufen oder ob eine Änderung **erforderlich**, **optional** oder
**nicht notwendig** ist. Vorhandene Hierarchiefelder sind kein Ersatz für diesen
Nachweis. Auch direkte API-Eingaben müssen geprüft werden; die Browser-UI ist
keine Vertrauensgrenze.

## 10. Drei verschiedene Arten von Migration prüfen

### Bestehende Dokumentdaten

- Alte flache Dokumente, heutige verschachtelte Gruppen und neue Container
  unterscheiden. Alte Gruppen nicht automatisch in geometrische Container
  umdeuten, solange deren Bedeutung nicht entschieden ist.
- Bestehende Entwürfe, gespeicherte/veröffentlichte Versionen und Vorlagen
  berücksichtigen. Historische Daten und Prüfsummen nicht unbeabsichtigt ändern.
- Lazy-Upgrade beim Öffnen, explizite Konvertierung oder kontrollierte
  Batch-Migration als Alternativen prüfen. Entscheidung und Rückweg dokumentieren.
- Native Projektdateien, Schema-/Capability-Versionen, ältere Leser und
  nicht unterstützte Exporte berücksichtigen. Kein stilles Abflachen oder
  Weglassen von Kindern; begründete Fehlermeldung bzw. ausdrücklich gewählte
  verlustbehaftete Konvertierung als mögliche Strategien.

### Datenbank-/Vertragsmigration

- Prüfen, ob die gewählte Darstellung in vorhandenen JSON-Dokumenten getragen
  werden kann oder relationale Spalten, Tabellen, Indizes bzw. Constraints
  benötigt. **Eine Datenbankmigration ist derzeit weder beschlossen noch als
  zwingend nachgewiesen.**
- Unabhängig vom DB-Schema können Dokument-, API-, SDK- und Projektformatversionen
  angepasst werden müssen. Versions- und Kompatibilitätsmatrix erst nach dem
  Audit festlegen; hier keine nächste Versionsnummer reservieren.
- Bei erforderlicher Migration: Sicherung, idempotente Durchführung,
  Wiederaufnahme, Vorschau/Trockenlauf, Prüfsummen und Datenintegrität sowie
  Backup-/Wiederherstellungsweg planen. Reversibilität nicht pauschal versprechen,
  falls neue Beziehungen im alten Format nicht darstellbar sind.

### Import- und Framework-Migrationen

- Einstiegspunkte wie `PVAD.WebApi/Services/MigrationService.cs`,
  `ReportMigrationService.cs`, die PDF-/Spreadsheet-Migrationspakete und
  einzelne Import-/Exportadapter inventarisieren.
- Pro Format/Provider erfassen: Erkennt er Unterbäume bereits, muss sein Mapping
  angepasst werden oder kann er die Struktur fachlich nicht ausdrücken?
- Grenzen von PDF-Erkennung und verlorener Semantik beachten: reine geometrische
  Überlagerung beweist keine ursprüngliche Eltern-/Kindbeziehung. Automatisch
  erkannte Beziehungen gegebenenfalls nur als prüfbaren Vorschlag anbieten.
- Zwischen dokumentweitem Containerbaum und formatinternen Strukturen wie
  Tabellenzellen, Report-Bändern, Word-Absätzen oder Spreadsheet-Zellen
  unterscheiden. Eine eindeutige Zuordnung ist nicht für alle Formate garantiert.
- Bestehende Rollen-/Lizenzfreigaben für Migration und Import bleiben eigene
  Prüfungen. Neue Baumfunktionen sollen keine bisher gesperrten Wege öffnen.

## 11. Vorschläge für spätere Nachweise

- Beide Nutzerbeispiele über mehrere Ebenen anlegen, speichern, neu laden,
  duplizieren und mit rückgängig gemachten Beziehungen erneut speichern.
- Textbox per Maus in Area, Area in Circle oder Image in Shape ziehen:
  erlaubte/unerlaubte Kombinationen gemäß der dann beschlossenen Matrix testen.
- Überlappende Ziele, Kreisrand, Transparenz, Clipping, gesperrte Vorfahren,
  tiefe Ziele und Abbruch vor dem Drop prüfen.
- Einordnen/Herauslösen erhält die sichtbare Lage auch unter Zoom, Rotation,
  Skalierung, RTL, Sprach-Overrides und verschachtelten Transformationen.
- Unterbaum kopieren, umordnen, löschen und wiederherstellen; IDs, Anker,
  Binding-, Wiederholungs- und Barrierefreiheitsreferenzen kontrollieren.
- Frontend und Backend weisen Zyklen, Mehrfacheltern, fremde Seitenzuordnung,
  ungültige IDs und zu große/tiefe Daten gleichermaßen zurück.
- Echte API-/Datenbank-, Versions-, Projektdatei- und Code-Rundläufe durchführen.
  Canvas und Vorschau mit tatsächlich erzeugten PDFs/anderen unterstützten
  Ausgaben vergleichen; Klickbereiche und Formularfunktionen mitprüfen.
- Alte Dokumente und vorhandene Migrationen mit einer Kompatibilitätsmatrix
  prüfen. Nicht unterstützte Fälle müssen sichtbar erklärt werden.
- Große Bäume, alle unterstützten Sprachen, Tastatur und zugängliche Bedienung
  berücksichtigen. Mobile Bedienung getrennt bewerten.

## 12. Mögliche spätere Verfeinerung

1. Elementkatalog und Datenflüsse aufnehmen; konkrete Nutzerbeispiele sammeln.
2. Eltern-/Kindmatrix und gewünschte Baumdarstellung gemeinsam definieren.
3. Mausgesten, Auswahl, Positionierung, Beschnitt und Vererbung festlegen.
4. Backend-/Provider-Audit: Änderungsbedarf pro Pfad sowie mögliche
   Migrationspflicht und Kompatibilitätsgrenzen nachweisen.
5. Technische Varianten mit kleinen, isolierten Prototypen vergleichen.
6. Architektur-, Schema- und Migrationsentscheidungen schriftlich festhalten.
7. Erst anschließend einen verbindlichen Implementierungs- und Abnahmeplan
   erstellen und die eigentliche Umsetzung gesondert beauftragen.

**Aktueller Abschluss:** Idee vorgemerkt. Keine der vorgeschlagenen
Containerfunktionen wird mit diesem Dokument implementiert oder zugesagt.
