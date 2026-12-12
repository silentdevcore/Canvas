# Ebenenmodell und Speichervertrag

Stand: 2026-11-28. Datenvertrag implementiert; UI-Gruppierung noch offen.

## Entscheidung

- Jede Seite erhält optional `layerTree`, das Dokument optional `sharedLayerTree`.
- Knoten sind Elementreferenzen (`kind: element`, `elementId`) oder benannte
  Gruppen (`kind: group`, `id`, `name`, `children`). Keine Elternrückreferenz.
- Blattelemente bleiben in bisherigen flachen Listen mit absoluten Koordinaten.
  Die Tiefensuche des Baums muss exakt deren Malreihenfolge ergeben.
  Widersprüche werden abgewiesen, keine stillen Neuordnungen.
- Gruppen-IDs sind dokumentweit eindeutig. Gruppen dürfen keine fremden Seiten
  referenzieren. Doppelte/fehlende Blätter, leere Gruppen und Zyklen sind ungültig.
- `elementGroup` bleibt ausschließlich für Sprachspiegel; Accessibility-Struktur
  bleibt unabhängig. Die Legacy-Domänenfelder sind kein zweiter Gruppenvertrag.

## Angeschlossene Datenwege

| Weg | Verhalten |
| --- | --- |
| Editor-Typen | Optionale Gruppenfelder an Page und Template. |
| ExportService | Gruppenfelder bleiben in Design- und Projektpayload erhalten. |
| Projektöffnung | Gruppen werden validiert und die gemeinsame Hierarchie in den Editor übernommen. |
| Autosave | Der bestehende vollständige Template-Snapshot enthält die neuen Felder. |
| Code-Modus | ParsedDesign und Anwendung erhalten gemeinsame Gruppen; JSON-Prüfung validiert die Hierarchie. |
| Backend-Codekonvertierung | Ungültige Hierarchien liefern PVADCODE106. |
| Nativer Projektvertrag | Typisierte LayerNodeDto-Felder, Validierung beim Schreiben/Lesen. |
| ID-Kollisionen | Gruppennamen bleiben erhalten; Gruppen-IDs und Blattreferenzen werden gemeinsam aktualisiert. |
| Kopiergrundlage | remapLayerTree erstellt unabhängige Bäume und lehnt unvollständige Abbildungen ab; noch keine UI-Kopieraktion für Gruppen. |

## Dateikompatibilität

Flache Projekte bleiben Schema 1.0. Nicht vorhandene Baumfelder werden nicht als
Null-Felder ausgeschrieben. Projekte mit Baum verwenden Dokument-Schema 1.1 und
melden `pdf.layer-groups` als benötigte Fähigkeit. Der aktuelle PDF-Leser
unterstützt 1.0 und 1.1; alte Leser mit Schema 1.0 lehnen 1.1 über die bestehende
Versionsprüfung ab. Kein globaler Produktversionssprung und keine Änderung der
bestehenden flachen Referenzdateien.

## Grenzen und nächste Integration

Die Oberfläche bietet noch keine Gruppenaktionen. Editoraktionen für Löschen,
Kopieren und Umordnen müssen vor Freigabe von Gruppen atomar beide Strukturen
aktualisieren. Bestehende Dateien enthalten noch keine aktiv erzeugten Bäume.
Gruppensperre, Sichtbarkeit und Transformationsregeln werden im Gruppierungsschritt
implementiert. Tatsächliche PDF-Parität, API-Autosave mit Gruppen und der
vollständige browsergestützte Code-Rundlauf sind noch separat abzunehmen.

Das Legacy-Repository bildet flache DesignerElement-Werte samt `legacy` ab.
Das moderne hierarchische Projektformat verwendet den neuen Vertrag; eine
Umwandlung in das Legacy-Format darf nicht als verlustfrei gelten.

## Verifikation dieser Änderung

- 28 Frontend-Tests (Baummodell und bestehendes Autosave-Verhalten) bestanden.
- TypeScript-Prüfung bestanden.
- 81 native Gruppen-/Projektarchivtests mit synthetischer Testlizenz bestanden,
  keine übersprungen. Enthält echten ZIP-Schreib-/Leserundlauf und ID-Kollisionen.
- 29 Versions-/Releasewerkzeugtests bestanden; Fragmentvalidierung und Diff-Prüfung bestanden.
- Evidenz: `artifacts/native-engine-tests/1795890011716-7b143614`.
- Noch kein browsergestützter Gruppen-Rundlauf gegen die API und kein visueller
  Gruppen-PDF-Vergleich. Die neuen Backend-Codevalidierungszeilen wurden nicht
  durch einen separaten API-Testlauf abgenommen.


## Fortschreibung 2026-11-29

Affine Blatttransformationen werden als sechs Zahlen in `layoutTransform`
gespeichert. Sie bleiben beim Auflösen von Gruppen und in Code-/Projekt-
Rundläufen erhalten. Die neue optionale Darstellung verlangt Projekt-Schema
1.2; der Leser unterstützt weiterhin 1.0 und 1.1. Native PDF-Zeichenbereiche
verwenden dieselbe affine Abbildung mit angepasster Y-Achse. Annotationen werden
in solchen Bereichen abgewiesen. Der verbundene API-/Datenbanklauf und der
Bildvergleich sind im Hauptplan dokumentiert; frühere offene Grundlagen zur
Gruppen-Sichtbarkeit und zu diesen Transformationen sind damit umgesetzt.


## Seiteneigene Hilfslinien (2026-11-29)

`Page.guides` / `PageDto.Guides` enthält ID, Achse (`x`/`y`), Position in
Dokumentpunkten und optionale Sperre. Der Vertrag ist Editor-Metadatum und erzeugt
keine PDF-Zeichnungsoperationen. Die Grenze liegt bei 1000 Guides je Seite.
Guide-IDs sind dokumentweit eindeutig und werden bei Kollisionen oder Seiten-
kopien neu vergeben. Native Projekte mit diesem Feld verwenden Schema 1.3 und
`pdf.layout-guides`; ohne Guides gelten weiterhin die bisherigen versions-
abhängigen Regeln. API-/PVADP-Rundlauf und die exakte Nichtdruckbarkeit wurden
im verbundenen Lauf geprüft; Details stehen im Hauptplan.
