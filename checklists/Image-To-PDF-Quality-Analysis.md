# Image-to-PDF: Qualitätsanalyse und vorgeschlagener Vergleich

Stand: **13. Dezember 2026**. Untersuchte Produktbasis: `48ebc511` aus
`develop`, ergänzt um die Beta-Kennzeichnung auf `fix/image-converter-beta`.

**Status: Recherche und Codeanalyse abgeschlossen. Die folgenden Empfehlungen
sind Vorschläge für spätere Arbeiten. Es wurde keine neue OCR-Engine ausgewählt
oder integriert und kein vergleichender Genauigkeitsbenchmark durchgeführt.**

## 1. Empfehlung und Entscheidungsgrenzen

Die vorhandene Infrastruktur weiterverwenden, aber die Ausgabeziele trennen:

| Ziel | Erfolgskriterium | Geeigneter Weg |
| --- | --- | --- |
| Bild als PDF | Bild, Ausrichtung und Seitengröße stimmen | Möglichst verlustfreie Einbettung und Platzierung |
| Durchsuchbare PDF | Bild bleibt erhalten; Text ist sinnvoll such- und kopierbar | Sichtbares Bild plus unsichtbare OCR-Textebene |
| Bearbeitbares Dokument | Inhalte lassen sich als einzelne Elemente bearbeiten | OCR, Struktur- und Layoutanalyse, Rekonstruktion |

Die sichtbare Rekonstruktion sollte nicht der Standard für eine lediglich
durchsuchbare PDF bleiben. Eine andere OCR-Engine allein behebt mögliche Fehler
beim anschließenden Nachbau nicht. Die bestehende OCR-Schnittstelle, Worker,
Lizenzprüfung und PDF-Infrastruktur bilden dagegen eine sinnvolle Grundlage.

Tesseract als Ausgangspunkt behalten, PaddleOCR als zusätzlichen
Erkennungskandidaten vergleichen und OCRmyPDF als Referenz für eine komplette
durchsuchbare PDF aufnehmen. SimdPaddleOCR ist ein möglicher .NET-Ausführungsweg.
Diese Bewertung ist noch kein gemessener Qualitätsnachweis für PVAD.

Bestehende Entscheidungen bleiben erhalten:

- Der eigene `PVAD.FileImporter.ImageAnalysis`-Importer bleibt entfernt.
- Originalbild-Import und Tesseract-OCR sind die vorhandenen Produktwege.
- Die Beta-Kennzeichnung betrifft den Bereich Bilder, nicht alle Dokumentkonverter.
- Kontoentscheidungen, native Lizenzprüfungen und Ressourcenlimits bleiben erhalten.
- Cloud-Anbieter, Produktionsschlüssel und produktive Bereitstellung bleiben
  zurückgestellt. Die Recherche erteilt keine Vertrags- oder Betriebsfreigabe.
- Es wurden keine Kundendokumente an die untersuchten Anbieter gesendet.

Siehe [Migrationsbeschreibung](../docs/guides/PVAD.Image-Analysis-Retirement.md)
und [Konverter-Workflow](Convert-To-PDF-Redesign.md).

## 2. Befunde im aktuellen Code

### 2.1 Durchsuchbare PDF und Nachbau sind gekoppelt

Der Client verwendet im normalen OCR-Aufruf standardmäßig `layoutMode=structured`.
Der Controller erzeugt ein Design und rendert dieses wieder als PDF. Bei
aktiviertem Hintergrund wird zuerst das Originalbild eingesetzt; danach folgen
rekonstruierte Tabellen, Formen und sichtbare Texte.

Dieser Ablauf ist im Code nachgewiesen. Mögliche Folgen sind Doppelkonturen,
andere Schriftgrößen, unpassende Tabellen oder Überlagerungen. Ob dies die
konkreten Problemdateien erklärt, muss an diesen Dateien geprüft werden.

**Empfehlung:** Für durchsuchbare PDFs den sichtbaren Nachbau umgehen und
unsichtbaren Text ergänzen. Den Nachbau als eigenen Modus anbieten.

Quellen: [OCR-Client](../pvad-designer/src/services/ExportService.ts),
[Controller](../PVAD.WebApi/Controllers/ImageConversionController.cs),
[Designaufbau](../src/Importing/PVAD.FileImporter.ImageOcr/ImageToPdfConverter.cs)
und [PDF-Zuordnung](../PVAD.WebApi/Infrastructure/DesignJsonMapper.cs).

### 2.2 Ohne OCR werden Bilder erneut kodiert

Der Browser zeichnet Bilder auf ein Canvas und kodiert sie erneut. PNG bleibt
nur mit Qualität `high` PNG; ansonsten wird JPEG verwendet. Die JPEG-Werte sind
`0.92`, `0.8` und `0.6`; die anfängliche Auswahl ist `medium`. Auch ein
vorhandenes JPEG wird dadurch neu kodiert. Transparenz wird im JPEG-Pfad bereits
auf Weiß gelegt; das darf nicht als fehlende Funktion beschrieben werden.

Zusätzliche Kompression kann kleine Schrift, Screenshots und feine Linien
beeinträchtigen. **Empfehlung:** Originalqualitätsmodus prüfen, geeignete JPEGs
direkt einbetten, PNGs verlustfrei behandeln und reine Drehungen möglichst über
die PDF-Platzierung lösen. EXIF, Transparenz und Farbprofile separat abdecken.
Direkte Einbettung allein garantiert noch keine identische Farbdarstellung in
jedem Viewer.

Quelle: [imagePdf.ts](../pvad-designer/src/features/convert/imagePdf.ts).
[PDF-LIB](https://pdf-lib.js.org/docs/api/classes/pdfdocument) bietet bereits
Einbettungs-APIs. [img2pdf](https://pypi.org/project/img2pdf/) ist eine Referenz
für direkte Einbettung geeigneter Formate, nicht automatisch eine neue
Produktabhängigkeit.

### 2.3 Vier-Megapixel-Grenze der OCR-Arbeitskopie

`MaxOcrImagePixels` beträgt `4_000_000`. Größere Bilder werden für die Erkennung
verkleinert; die Koordinaten werden danach auf das Ursprungsbild abgebildet.
Eine A4-Seite bei 300 dpi hat rechnerisch etwa 8,7 Megapixel. Das Limit entspricht
bei diesem Seitenverhältnis ungefähr 203 dpi. Das ist eine Größenberechnung,
kein gemessener Genauigkeitsverlust.

**Empfehlung:** Ressourcenbegrenzung behalten, aber höhere Auflösung,
bereichsweise Erkennung und adaptive Größenprofile vergleichen. Fußnoten und
dichte Zahlenkolonnen gesondert auswerten. Die Bildgröße nicht unbegrenzt erhöhen.

Quelle: [ResizeForOcr](../src/Importing/PVAD.FileImporter.ImageOcr/ImageToPdfConverter.cs).
Die [Tesseract-Qualitätsdokumentation](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html)
beschreibt Auflösung und Zeichenhöhe als Qualitätsfaktoren.

### 2.4 Vorverarbeitung und Geometrie

Vorhanden sind EXIF-Ausrichtung, Graustufen, mittelwertbezogene
Kontrastanpassung und optional eine feste Binarisierungsschwelle. Die untersuchte
Vorverarbeitungsmethode enthält keine Dokument-Perspektivkorrektur oder
Begradigung kleiner Schräglagen.

**Empfehlung:** Dokumentorientierung ohne passende Metadaten, Deskew,
Perspektivkorrektur, gegebenenfalls Buchseitenentzerrung und adaptive Verfahren
gegen Schatten getrennt vergleichen. Das Original verfügbar halten. Wenn sich
die Geometrie ändert, muss die Ausgabe dieselbe Bildfassung verwenden oder die
OCR-Koordinaten korrekt zurücktransformieren. Andernfalls liegt der Text an
einer anderen Stelle als das sichtbare Wort.

Quellen: [Vorverarbeitung](../src/Importing/PVAD.FileImporter.ImageOcr/ImageToPdfConverter.cs),
[Tesseract](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html) und
[OpenCV-Geometrie](https://docs.opencv.org/4.x/da/d54/group__imgproc__transform.html).

### 2.5 Modelle und Seitensegmentierung

Die lokale Modellbeschreibung ordnet neunzehn geprüfte Modelle `tessdata_fast`
zu. Für das ukrainische Modell nennt sie einen offenen Herkunftsnachweis. Neue
Modelle benötigen eigene Quellen-, Hash- und Lizenznachweise; ein Modelltausch
darf diese Grenzen nicht durch pauschale Annahmen ersetzen.

Die Engine wird mit `EngineMode.Default` aufgerufen. Die aktuellen Optionen
stellen keine ausdrückliche Auswahl des Seitensegmentierungsmodus bereit.
**Empfehlung:** `tessdata_best` und geeignete Segmentierungsprofile vergleichen.
Ein schnelleres Modell kann weiterhin sinnvoll sein; eine neuere Version oder
ein als genauer bezeichnetes Modell ist kein pauschaler PVAD-Qualitätsnachweis.

Quellen: [lokale Modelle](../src/Importing/PVAD.FileImporter.ImageOcr/tessdata/README.md),
[Engine](../src/Importing/PVAD.FileImporter.ImageOcr/EmbeddedTesseractOcrEngine.cs),
[Optionen](../src/Importing/PVAD.FileImporter.ImageOcr/ImageToPdfConversionOptions.cs),
[tessdata_best](https://github.com/tesseract-ocr/tessdata_best) und
[Tesseract-Aufrufparameter](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html).

### 2.6 Ergebnisgeometrie, Qualitätsstatus und Vollständigkeit

`OcrBoundingBox` enthält X, Y, Breite und Höhe. Die Ergebnismodelle kennen keine
ausdrückliche Wort-Vierecksgeometrie oder Transformationskette. Bei gedrehtem
oder perspektivischem Text muss geprüft werden, welche zusätzlichen Daten
verlustfrei durch die Pipeline geführt werden müssen.

Der Konverter ermittelt bereits Warnungen und niedrige Konfidenzen. Die normale
Antwort ist jedoch die PDF-Datei; ausführliche Diagnosen stehen im Debug-JSON.
**Empfehlung:** Einen normalen Qualitätsstatus wie kein Text erkannt oder
Bereiche prüfen vorsehen, ohne die bestehende PDF-API inkompatibel zu ersetzen.
Die OCR-Auswahl ist kein Nachweis eines tatsächlich suchbaren Ergebnisses.
Konfidenzen verschiedener Engines sind nicht automatisch gleich kalibriert.

Die Auswahl Bildgröße verwendet im Browser `0.75` Punkt pro Pixel; im OCR-Server
wirken Bild-DPI beziehungsweise der Ersatzwert 300 dpi. Die physische Größe kann
sich dadurch unterscheiden. Der untersuchte `BuildDesignDto` baut genau eine
Ausgabeseite auf. Mehrseiten-TIFF ist in der bestehenden Konverter-Checkliste
bereits als spätere Arbeit genannt und wird hier nicht als korrigiert dargestellt.

Quellen: [Ergebnisdaten](../src/Importing/PVAD.FileImporter.ImageOcr/OcrModels.cs),
[Controller](../PVAD.WebApi/Controllers/ImageConversionController.cs),
[Bild-PDF](../pvad-designer/src/features/convert/imagePdf.ts),
[Designaufbau](../src/Importing/PVAD.FileImporter.ImageOcr/ImageToPdfConverter.cs)
und [bestehende Checkliste](Convert-To-PDF-Redesign.md).

## 3. Alternative Verfahren und Einordnung

Die Einstufungen sind technische Bewertungen, keine gemessene Rangliste.

| Ansatz | Vergleichsrolle | Einordnung für PVAD |
| --- | --- | --- |
| Tesseract mit geeigneter Vorbereitung | Erkennungsbasis und Rückfalloption | Bestehende Integration behalten und messbar verbessern |
| PaddleOCR | Zusätzliche Erkennungsmodelle | Erster neuer Erkennungskandidat; Modell je Sprache festlegen |
| RapidOCR / ONNX Runtime | Ausführung konvertierter Modelle | Für .NET interessant; Vor-/Nachverarbeitung und Herkunft prüfen |
| SimdPaddleOCR | Alternative Ausführung der Paddle-Modelle in C# | Gezielter Integrationsversuch, Plattformen und Modellgleichheit prüfen |
| OCRmyPDF | Vollständiger durchsuchbarer PDF-Weg | Ausgabereferenz, zusätzlicher Python-/Werkzeugstack |
| Docling / PP-Structure | Tabellen, Struktur und Lesereihenfolge | Für gesonderten bearbeitbaren Nachbau untersuchen |
| docTR | OCR mit Wortpositionen | Reservekandidat, zusätzlicher Python-/PyTorch-Stack |
| ABBYY FineReader Engine | Kommerzieller SDK-Vergleich | Optional; Vertrag, Kosten und Plattformen konkret klären |
| Azure / Google / Mistral | Externe Vergleichsdienste | Optional, keine notwendige Startabhängigkeit |
| Surya | OCR, Layout und Tabellen | Vorläufig nachrangig wegen zusätzlicher Modellbedingungen |

### 3.1 PaddleOCR und mögliche .NET-Ausführungswege

Zum Recherchestand wurde PaddleOCR 3.8.0 vom 3. Dezember 2026 betrachtet.
Paketversion und Modellgeneration unterscheiden: PP-OCRv6 ist eine Modellfamilie,
keine Paketversion 6. Für Deutsch und weitere lateinische Sprachen kommen
PP-OCRv6-Modelle infrage; die Dokumentation führt für Arabisch ein separates
`arabic_PP-OCRv5_mobile_rec` auf. Die sechs UI-Sprachen ersetzen keine vollständige
Abdeckung der angebotenen OCR-Sprachen.

Die offizielle Modellübersicht nennt unterschiedliche Evaluationsdatensätze
bei bestimmten PP-OCRv6- und Vorgängermessungen. Daraus keine unmittelbare
Verbesserungsquote für PVAD ableiten.

PaddleOCR bezeichnet die Modellfamilie; ONNX Runtime oder SimdPaddleOCR sind
mögliche Ausführungswege. ONNX Runtime besitzt eine offizielle C#-Schnittstelle.
RapidOCR dokumentiert konvertierte Modelle und deren Nachweise. Modell,
Wörterbuch sowie Vor- und Nachverarbeitung müssen zusammenpassen.

SimdPaddleOCR beschreibt eine reine C#-Implementierung ohne Paddle Inference,
ONNX Runtime oder native OpenCV-Bibliotheken und nennt .NET-10-Unterstützung.
Dies kann die Auslieferung vereinfachen. CPU-Verbrauch, Speicher,
Ergebnisgleichheit und die unterstützten Windows-, Linux- und macOS-Varianten
müssen mit PVAD selbst geprüft werden. Optionalen GPU-Betrieb erst nach einem
belastbaren CPU-Vergleich untersuchen.

### 3.2 OCRmyPDF und Strukturwerkzeuge

OCRmyPDF ergänzt Bild-PDFs um suchbaren Text. Damit lässt sich die Wirkung
eines anderen Ausgabewegs trotz weiterverwendetem Tesseract untersuchen.
Seit Version 17 ist `fpdf2` der Standardrenderer. Der ältere `sandwich`-Renderer
hat dokumentierte Einschränkungen bei rechtsläufigen Schriften. Für Arabisch
deshalb keine alten Beispielaufrufe ungeprüft übernehmen.

Das Hauptprojekt nennt MPL-2.0; verwendete Abhängigkeiten getrennt bewerten.
Aktuelle v17-Pfade können bestimmte Schritte ohne Ghostscript ausführen.
Daraus folgt keine pauschale Freigabe jeder Installation oder PDF/A-Konfiguration.

Docling und PP-Structure sind für Tabellen, Struktur und Lesereihenfolge
interessant. Ihre Ergebnisse müssen bewusst in PVAD-Elemente übersetzt werden.
Eine strukturierte JSON-, HTML- oder Markdown-Ausgabe beweist keine
pixelgetreue PDF-Rekonstruktion. Docling dokumentiert Offline-Nutzung mit
vorbereiteten Modellen; die Code-Lizenz ist nicht automatisch die Lizenz jedes
verwendeten Modells.

### 3.3 Externe Dienste, Kosten und Lizenzgrenzen

Azure Read dokumentiert suchbare PDF-Ausgabe für `prebuilt-read`. Dafür
werden laut Dokumentation derzeit PDFs als Eingabe unterstützt; Bilder müssten
zunächst eingebettet werden. Google bietet Textpositionen und Bildqualitätsanalysen,
Mistral strukturierte Blöcke, Positionen und optionale Konfidenzen. Für eine
PVAD-PDF bleibt ein passender Ausgabeweg erforderlich.

Datierte Preisorientierung aus den am 13. Dezember gelesenen Anbieterlisten:

| Angebot | Basisorientierung in USD pro 1.000 Seiten | Einordnung |
| --- | --- | --- |
| Google Enterprise Document OCR | 1,50 im angegebenen Standardtarif | Freikontingente, Mengenstaffeln, Add-ons und weitere Dienste separat prüfen |
| Mistral OCR 4.1 | 4,00 Standardpreis | Regionale Verarbeitung, Batch und weitere Verarbeitung separat prüfen |

Dies ist kein Vergleich identischer Leistungen und kein verbindliches Angebot.
Lokaler Betrieb verursacht ebenfalls Entwicklungs-, Betriebs- und Wartungskosten.
Anfänglich kostenloses PVAD bedeutet weder kostenlose API-Nutzung noch eine
automatische Freigabe fremder Modelle.

Die untersuchte Surya-Modelllizenz enthält wirtschaftliche Schwellen und eine
Einschränkung für konkurrierende Produkte oder Dienste. Vor einer Einbindung
wäre die konkrete Nutzung zu klären. Diese Analyse erteilt keine Freigabe.

## 4. Vorgeschlagene Zielarchitektur

```mermaid
flowchart TD
    A["Originalbild und Metadaten"] --> B["Originalgetreue Bild-PDF"]
    A --> C["OCR-Arbeitskopie vorbereiten"]
    C --> D["Austauschbare OCR-Engine"]
    D --> E["Text, Positionen, Sprache und Qualitätsstatus"]
    A --> F["Durchsuchbare PDF: Bild plus unsichtbarer Text"]
    E --> F
    E --> G["Optionaler bearbeitbarer Nachbau – Beta"]
```

Upload, Konto- und native Lizenzprüfung, Worker-Isolation, Ressourcenlimits,
PDF-Infrastruktur und `IOcrEngine` beibehalten. Ergebnisgeometrie, Sprache,
Lesereihenfolge, Transformationen, Engine-/Modellversion und Qualitätsstatus
ausdrücklich definieren. Unsichtbarer Text muss tatsächlich such- und kopierbar
sein; die reine Existenz von Textobjekten genügt nicht als Abnahme.

Das Original muss verfügbar bleiben. Bei einer optional begradigten Ausgabekopie
müssen Bild und Text dieselbe Geometrie verwenden. Soll stattdessen das Original
unverändert ausgegeben werden, sind die Erkennungskoordinaten zurückzurechnen.

Reiner PDF-Export erzwingt keine neue Datenbank. Wenn zusätzliche Daten in
Designer-Projekten gespeichert werden, Formatversion, Abwärtskompatibilität,
öffentliche SDK-Verträge und mögliche Migrationen prüfen. Keine neue Engine darf
die vorhandenen Konto- und Lizenzentscheidungen umgehen.

## 5. Vorgeschlagener Vergleich

### Korpus und Varianten

Zunächst 60–100 repräsentative Seiten einschließlich konkreter Problemdateien
verwenden: saubere Scans, Screenshots, Handyfotos mit Schatten und Perspektive,
kleine Schrift, Rechnungen, Tabellen, Deutsch/Englisch und andere angebotene
Sprachen, Arabisch mit Mischtext, transparente Bilder und mehrseitige TIFFs.

Nur eigene oder zulässig verwendbare Dokumente einsetzen. Referenztexte und
Seitenanzahlen prüfen. Einen Teil zur Abstimmung verwenden, einen anderen für
die Abschlussprüfung zurückhalten. Aktuelle UI-Fixtures allein sind kein
repräsentativer Dokumentkorpus.

| Variante | Erkennung und Ausgabe | Fragestellung |
| --- | --- | --- |
| A | Aktueller PVAD-Weg | Ausgangswert |
| B | Gleiche aktuelle Tesseract-Erkennung, unsichtbare Textebene | Wirkung des Ausgabewegs |
| C | Optimierter Tesseract-Weg, dieselbe PDF-Ausgabe wie B | Wirkung von Modellen und Vorbereitung |
| D | PaddleOCR, dieselbe PDF-Ausgabe wie B | Wirkung einer anderen Erkennung |
| E | OCRmyPDF | Referenz eines vollständigen PDF-Verfahrens |

SimdPaddleOCR auf einer Teilmenge gegen die passende Modellreferenz prüfen.
Modell, Wörterbuch und Eingabepixel dabei festhalten, damit Laufzeit- und
Modellunterschiede nicht verwechselt werden.

### Messung und Abnahme

| Ziel | Prüfung |
| --- | --- |
| Sichtbare Qualität | Im Originalqualitätsmodus Bilddaten beziehungsweise Pixel prüfen; Rastervergleiche nur bei normalisierter Größe und Farbbehandlung |
| OCR | Zeichenfehlerrate (CER) und Wortfehlerrate (WER) gegen geprüften Referenztext |
| Kritische Werte | Beträge, Datumswerte und Kennzeichen separat exakt vergleichen |
| Positionen | Auswahl und Suchtreffer stimmen mit dem sichtbaren Wort überein |
| Lesereihenfolge | Kopieren erhält sinnvolle Spalten, Absätze und Zeilen |
| Arabisch und Mischtext | Unicode, Reihenfolge, Ziffern und Kopierverhalten prüfen |
| Vollständigkeit | Seitenanzahl und relevante Textbereiche vollständig |
| Betrieb | Kalter Start, Laufzeit, Spitzen-RAM, Dateigröße, Abbrüche und Wiederholbarkeit |
| Bearbeitbarer Nachbau | Separat Tabellenstruktur, Zellinhalte und Elementzuordnung bewerten |

Keine erfundenen Zielquoten oder pauschalen Gewinner festlegen. Fachliche
Abnahmeschwellen anhand des Ausgangswerts und der Nutzeranforderungen definieren.
OmniDocBench dient als methodische Referenz für Strukturbewertung, ersetzt aber
nicht den eigenen PDF-Ausgabevergleich. Modell-/Paketversionen, Hashes,
Sprachdateien, Plattform, CPU/GPU, Optionen und Limits je Lauf dokumentieren.
Konfidenzen nicht engineübergreifend als gleiche Genauigkeitswerte behandeln.

## 6. Offene Arbeitspunkte — Vorschläge, noch nicht umgesetzt

- [ ] Problemdateien sammeln und Fehler nach Darstellung, Text, Lesereihenfolge,
  Vollständigkeit und Geschwindigkeit unterscheiden.
- [ ] Korpus, Referenzen, OCR-Sprachen und zurückgehaltenen Abschlussteil festlegen.
- [ ] Modellherkunft und Nutzungsbedingungen vor Modellaufnahme prüfen.
- [ ] Originalqualitätsmodus ohne unnötige JPEG-Neukodierung erproben.
- [ ] Suchbare PDF unabhängig vom sichtbaren Nachbau erproben.
- [ ] Ausrichtung, Transformationen, Seitengröße und Farbprofile prüfen.
- [ ] Suche und Auswahl in mehreren Viewern einschließlich Arabisch prüfen.
- [ ] Mehrseiten-TIFF und verständlichen Qualitätsstatus abdecken.
- [ ] Varianten A bis E messen und nachvollziehbar vergleichen.
- [ ] SimdPaddleOCR als .NET-Ausführungsweg auf einer Teilmenge prüfen.
- [ ] Ergebnis, Auslieferung, Wartungsaufwand und Kosten gemeinsam bewerten.
- [ ] Standardengine und Rückfalloption anhand der Ergebnisse auswählen.
- [ ] API-/SDK-Kompatibilität und gegebenenfalls Projektmigration definieren.
- [ ] Designer-Referenz und Handbuch an die tatsächlich implementierten Modi,
  Grenzen und Statusmeldungen anpassen.
- [ ] Bearbeitbaren Nachbau bei Bedarf separat mit Strukturwerkzeugen evaluieren.
- [ ] Cloud- oder kommerzielle Integration nur nach späterer eigener Entscheidung
  konkretisieren; keine automatische externe Datenübermittlung als Rückfallweg.

## 7. Dokumentationswirkung und vorhandene Nachweise

Dies ist interne Entscheidungsdokumentation unter `checklists/`, keine fertige
Produktfunktion und keine neue öffentliche Bedienungsanleitung.

Die umgesetzte Beta-Kennzeichnung ändert Statusdarstellung und Prüfhinweis,
aber keine Importformate, Kontoentscheidungen, API-Verträge, Modelle oder
Konvertierungsalgorithmen. Technische Aufrufe und Handbuch-Arbeitsschritte bleiben
anwendbar. Die beiden Oberflächen werden für diese interne Analyse nicht durch
eine Liste unimplementierter Verfahren ersetzt. Ihre spätere Anpassung ist oben
offen vermerkt. Andere Dokument- und Spreadsheet-Pfade erhalten keinen neuen
Funktionsumfang.

Am 13. Dezember für die Beta-Änderung lokal nachgewiesen:

- TypeScript-Prüfung erfolgreich.
- Zwei bestehende Bildkonverter-UI-Szenarien auf Desktop und Smartphone erfolgreich;
  geprüft werden Badge, Hinweis, Ablauf und PDF-Downloads.
- API-Antworten im Browsertest sind ausdrücklich synthetisch. Dies ist kein Beleg
  verbesserter OCR-Genauigkeit oder einer echten Backend-Abnahme.
- 32 Release-/Versionierungsprüfungen erfolgreich; die UI-Änderung ist als Patch
  eingeordnet.
- Der lokale Designer wurde aus dem aktuellen Arbeitsstand gestartet; Beta-Code
  und deutsche Texte wurden an seiner ausgelieferten Quelle geprüft.

Lokale Artefakte liegen unter `artifacts/reviews/image-converter-beta/` und
`artifacts/research/image-to-pdf-2026-12-13/`. Sie werden nicht als veröffentlichte
Belege mitgeliefert. Für neue Engines und die vorgeschlagenen Ausgabewege liegen
noch keine ausgeführten Vergleichs- oder Plattformnachweise vor. Historische
native Tests und Release-Belege werden nicht auf diese Vorschläge übertragen.

## 8. Primärquellen

Recherchestand: 13. Dezember 2026. Verweise auf `main`, `latest` und `stable`
können sich ändern. Für Versuche konkrete Releases und Modellartefakte mit
Prüfsummen festschreiben. Herstellerangaben sind keine unabhängig gemessenen
PVAD-Ergebnisse; Lizenzangaben sind keine Vertragsannahme oder juristische Freigabe.

| Nr. | Quelle |
| --- | --- |
| 1 | [Tesseract quality guidance](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html) |
| 2 | [Tesseract models](https://github.com/tesseract-ocr/tessdata_best) |
| 3 | [Tesseract CLI and segmentation](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html) |
| 4 | [Tesseract license](https://github.com/tesseract-ocr/tesseract/blob/main/LICENSE) |
| 5 | [img2pdf lossless embedding and LGPLv3](https://pypi.org/project/img2pdf/) |
| 6 | [PDF-LIB direct image embedding](https://pdf-lib.js.org/docs/api/classes/pdfdocument) |
| 7 | [PDF-LIB invisible text rendering mode](https://pdf-lib.js.org/docs/api/enums/textrenderingmode) |
| 8 | [OCRmyPDF current rendering behavior](https://ocrmypdf.readthedocs.io/en/stable/advanced.html) |
| 9 | [OCRmyPDF dependency changes](https://ocrmypdf.readthedocs.io/en/stable/introduction.html) |
| 10 | [OCRmyPDF license boundaries](https://ocrmypdf.readthedocs.io/en/stable/contributing.html) |
| 11 | [PaddleOCR current release](https://github.com/PaddlePaddle/PaddleOCR/releases/tag/v3.8.0) |
| 12 | [PaddleOCR model generations and languages](https://www.paddleocr.ai/latest/en/version3.x/pipeline_usage/OCR.html) |
| 13 | [PaddleOCR structure pipeline](https://www.paddleocr.ai/main/en/version3.x/pipeline_usage/PP-StructureV3.html) |
| 14 | [PaddleOCR license](https://github.com/PaddlePaddle/PaddleOCR/blob/main/LICENSE) |
| 15 | [RapidOCR converted model registry and licenses](https://github.com/RapidAI/RapidOCR/blob/main/python/MODEL_LICENSES.md) |
| 16 | [SimdPaddleOCR architecture and license](https://github.com/sdcb/SimdPaddleOCR/blob/main/README_EN.md) |
| 17 | [ONNX Runtime C# integration](https://onnxruntime.ai/docs/get-started/with-csharp.html) |
| 18 | [docTR OCR](https://github.com/mindee/doctr) |
| 19 | [Docling extraction and licenses](https://github.com/docling-project/docling) |
| 20 | [Docling offline setup](https://docling-project.github.io/docling/usage/advanced_options/) |
| 21 | [Surya model restrictions](https://github.com/datalab-to/surya/blob/master/MODEL_LICENSE) |
| 22 | [Azure Read searchable PDF](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/read?view=doc-intel-4.0.0) |
| 23 | [Google Document OCR](https://docs.cloud.google.com/document-ai/docs/enterprise-document-ocr) |
| 24 | [Google Document AI pricing](https://cloud.google.com/products/document-ai/pricing) |
| 25 | [Mistral OCR output](https://docs.mistral.ai/studio/document-processing/process-documents) |
| 26 | [Mistral OCR pricing](https://docs.mistral.ai/inference/pricing) |
| 27 | [ABBYY OCR SDK](https://www.abbyy.com/ocr-sdk/) |
| 28 | [OpenCV geometry transforms](https://docs.opencv.org/4.x/da/d54/group__imgproc__transform.html) |
| 29 | [Document parsing evaluation](https://github.com/opendatalab/OmniDocBench) |
