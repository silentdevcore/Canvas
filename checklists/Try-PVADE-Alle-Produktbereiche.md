# Try PVADE – Demos für alle Produktbereiche (Konzept, Schritt D)

Stand: 2026-12-13. Auftrag: „ja, mach weiter mit dem Konzept für alle Produktbereiche“ (Schritt D in
`checklists/Try-PVADE-Fertigstellung.md`). Dieses Dokument ist ein **Konzept zur Freigabe**. Gebaut wird erst nach
Freigabe der Entscheidungen W1–W8 (Schritt E).

## Ausgangslage

- Version 1 (gebaut): Rechnung, mehrseitiger Bericht, PDF-Viewer mit Formular. Spreadsheet und Provider-Migration
  stehen als „View example“ ohne echte Ausgabe (Texte aus `demoData.js`).
- Grundsatz aus D3/E1: Die Seite ist statisch. Echte Ergebnisse entstehen **beim Bauen** mit der Engine in einer
  synthetischen nativen Testsitzung („Sample file“); im Browser passiert nur, was dort ehrlich möglich ist (Vorschau,
  Auswahl, pdf.js). Es gibt keine Live-API, keine Konten, keine Cloud-Schlüssel (zurückgestellt).
- Regeln: keine erfundenen Zahlen, Versionen, SDK-Aufrufe oder Paket-IDs (Platzhalter `[VERSION]`, `[SDK CALL]`,
  `[API ENDPOINT]`, `[PACKAGE ID]`); Prüfungen nur mit echten Prüfergebnissen; nur synthetische Daten.

## Befund je Produktbereich (am Code geprüft)

| Bereich | Was die Engine hat | Was eine statische Demo ehrlich zeigen kann | Hürde |
| --- | --- | --- | --- |
| E-Rechnung erstellen | `EInvoiceGeneration.GenerateXml` / `CreatePdf` (PVAD.Generator) | Aus den Rechnungsdaten der Leitdemo: PDF mit eingebetteter XML, XML zum Ansehen, Strukturbericht | `EInvoice.Validate` prüft nur die Struktur; volle Konformität braucht Prüfartefakte (`ManifestPaths` leer). Darf nicht „geprüft/konform“ heißen. |
| E-Rechnung prüfen | wie oben | – | Ohne Prüfartefakte nicht ehrlich möglich. |
| Schwärzen | `PdfRedactionApplier` mit Preflight (PVAD.Importer) | Vorher/Nachher-PDF; Beleg: Textauszug nach dem Schwärzen enthält die Werte nicht mehr (Poppler beim Bauen, pdf.js-Suche im Browser) | Auswahl im Browser nur aus vorgerechneten Varianten. |
| Signatur | `PdfPadesSigningService` (PAdES B-B ohne Zeitstempel), `PdfSignatureValidator`, Änderungsanalyse | Signierte Musterdatei, Prüfbericht; zweite Datei nach Änderung → Prüfung erkennt die Änderung | Nur synthetisches, selbst ausgestelltes Zertifikat → Prüfung meldet „nicht vertrauenswürdig“. Muss so dastehen. B-T/LT/LTA brauchen Zeitstempeldienst → nicht in der Demo. |
| PDF/A | `PdfCompliancePreflight` beim Schreiben; **Korrektur E1:** `PdfTrustInspector.InspectAsync` prüft auch fremde PDFs, die PDF/A-2b/3b angeben („PVAD PDF/A-2b/3b structural validator 1.3“); `PdfA2bConverter` wandelt nach PDF/A-2b | „PDF/A erzeugen“ und „PDF/A prüfen“ (mitgelieferte Dateien) | Nur 2b/3b, nur strukturell, kein unabhängiger Prüfer (veraPDF). Die ursprüngliche Aussage „fremde PDFs prüfen kann die Engine nicht“ war falsch. |
| In PDF umwandeln | FileImporter: DOCX, DOC, ODT, Markdown, PPTX, SVG, Bild (OCR), PDF → Design → PDF | Mitgelieferte Dateien (DOCX, Markdown, Bild) → PDF, nebeneinander | **HTML wird nicht importiert** (Text der Karte „Word, HTML and image“ ist falsch). Bildumwandlung ist Beta (main `2eaac759`). |
| Serienbrief | Kein eigenes Produktmerkmal; Muster: Vorlage + Datenzeilen in einer Schleife rendern | Zehn PDFs aus einer CSV als Zip + Code | Wäre ein Code-Muster, kein Feature. Darf nicht als eigene Funktion verkauft werden. |
| Spreadsheet | Server-Berechnung, Rendern nach PDF/HTML/PNG, XLSX/XLS/CSV, Workbook-JSON | Beim Bauen: Workbook-JSON → berechnete Werte, PDF, PNG, XLSX; Browser zeigt Ergebnis und Formeln | Neuberechnung im Browser wäre nicht dieselbe Engine → nur vorgerechnete Varianten. Bereich war auf Nutzerwunsch zurückgestellt. |
| Migration (Code) | Roslyn-Umsetzer, 24 Provider-Einstiege (`native-code-migration-entries.v1.json`) | Vorher/Nachher-Code für kurze synthetische Beispiele, beim Bauen umgesetzt, plus Hinweise des Umsetzers | Fremde Produktnamen öffentlich: nur so, wie die Company-Seite sie schon nennt; ob Legal das prüfen soll, entscheidet der Nutzer (W7). Lizenz-Grants in der Testsitzung noch zu prüfen. |
| Migration (Berichts-Designer) | 8 Umsetzer (DevExpress, FastReport, JasperReports, ActiveReportsJs …) | Synthetische Berichtsdatei → Canvas-Design → gerendertes PDF | Wie oben; Beispieldateien müssen selbst erstellt sein (keine fremden Beispiele kopieren). |
| Import (PDF → Design) | `PdfFileImporter` (inkl. Diagrammerkennung) | Musterdatei → erkannte Elemente als Überlagerung + neu gerendertes PDF | War zurückgestellt; Erkennungsqualität ehrlich zeigen (auch Fehltreffer). |
| Designer | Läuft nur mit Anmeldung (`auth/designer-handoff`) | Vorlage als JSON + Bild, Link „Im Designer öffnen“ über Testzugang | Keine anonyme Designer-Sitzung. |
| PDF-Viewer | pdf.js (Version 1) | vorhanden | – |

## Entscheidungen (freigegeben 2026-12-13: „ja, du hast meine Freigabe für W1–W8 wie empfohlen“)

- [x] **W1 Grundsatz.** → **wie empfohlen**. Alle neuen Demos wie Version 1: Ergebnisse beim Bauen mit der Engine, im Browser nur
  Auswahl/Vorschau/pdf.js; jede Datei als „Sample file“ mit SHA-256 (**empfohlen**) / Live-Ausführung über eine
  öffentliche Demo-API (braucht Server, Missbrauchsschutz und Cloud-Schlüssel – zurückgestellt).
- [x] **W2 Welle 2 (als Nächstes bauen).** → **wie empfohlen**. E-Rechnung erstellen, Schwärzen, Signatur, PDF/A erzeugen, In PDF umwandeln
  (**empfohlen**) / Welle 2 wie bisher angekündigt (inkl. Serienbrief und „PDF/A prüfen“).
- [x] **W3 Ehrliche Kennzeichnung der Prüfungen.** → **wie empfohlen**. E-Rechnung: „Structure checked – conformance not evaluated“;
  Signatur: „Signed with a demo certificate – not trusted“; PDF/A: „PVADE preflight – no independent validator“
  (**empfohlen**) / Prüfdemos erst nach Einrichtung echter Prüfartefakte bzw. eines unabhängigen Prüfers.
- [x] **W4 „PDF/A prüfen“ und „E-Rechnung prüfen“.** → **wie empfohlen**. Karten aus „Coming next“ nehmen, bis die Engine fremde PDFs bzw.
  die volle Konformität prüfen kann (**empfohlen**) / als „geplant“ stehen lassen.
- [x] **W5 Serienbrief.** → **wie empfohlen**. Als Code-Muster im Bereich „Developers“ (Zip mit zehn PDFs + Program.cs), keine eigene Demo-Karte
  (**empfohlen**) / eigene Demo-Karte.
- [x] **W6 Spreadsheet.** → **wie empfohlen**. Zurückstellung aufheben: Welle 3 mit echten Ausgaben (PDF, PNG, XLSX aus Workbook-JSON),
  Auswahl vorgerechneter Varianten (**empfohlen**) / bleibt „View example“ ohne echte Ausgabe.
- [x] **W7 Migration und Import.** → **wie empfohlen**. Welle 3: Code-Migration vorher/nachher (synthetische Beispiele, nur bereits auf der
  Company-Seite genannte Anbieter), Berichts-Designer-Migration mit eigenem Beispiel, Import
  PDF → Design mit sichtbaren Fehltreffern (**empfohlen**) / Migration nur als Text, Import bleibt zurückgestellt.
- [x] **W8 Designer.** → **wie empfohlen**. Welle 3: Vorlage + Bild + „Im Designer öffnen“ über den Testzugang (**empfohlen**) / kein Designer-Bezug.

## Vorgeschlagene Wellen (bei Freigabe wie empfohlen)

| Welle | Demos | Eingang auf der Startseite |
| --- | --- | --- |
| 1 (fertig) | Rechnung, Bericht, PDF-Viewer | interaktive Karten |
| 2 | E-Rechnung erstellen, Schwärzen, Signatur, PDF/A erzeugen, In PDF umwandeln | interaktive Karten; „Coming next“ wird kleiner |
| 3 | Spreadsheet, Migration (Code, Berichts-Designer), Import PDF → Design, Designer-Übergabe; Serienbrief als Code-Muster | ersetzen die zwei „View example“-Seiten |

Jede Demo folgt dem Muster der Version 1: Arbeitsbereich Eingabe/Ergebnis/Anleitung, Reiter Code/Daten/Grenzen,
Code-Paket-Eintrag, Musterdateien mit Byte-Vergleich (`generate.mjs --check`), Unit-, e2e- (Chromium + WebKit) und
axe-Tests, Doku-Pflege für betroffene Aufgaben.

## Schritte nach Freigabe

- [x] E1 Machbarkeit Welle 2 (2026-12-13, Ergebnis unten): Lizenz-Grants der Testsitzung für Importer (`pdf.signature.sign`,
  `import.*`, Schwärzen), E-Rechnungs-PDF, Schwärzen + Textbeleg, Signatur + Prüfung, PDF/A-3b mit Preflight.
- [x] E2 Entwurf (Tafeln wie im Design-Artefakt der Version 1) – freigegeben 2026-12-13 („ja, Freigabe für E2-1 bis E2-8 wie empfohlen“).
- [x] E3 Bau Welle 2, je Demo ein Teilschritt mit Tests (committet 13c1316b).
- [x] E4 Gesamtprüfung Welle 2, Re-Review-Handoff (2026-12-13).
- [x] E5 Welle 3 (Machbarkeit, Entwurf, Bau) entsprechend W6–W8 (E5-1 bis E5-3, W15–W19 unten).
- [x] F Gesamtprüfung aller drei Wellen (2026-12-15): `checklists/Try-PVADE-Welle3-Review-Handoff.md`.

## Offene Punkte außerhalb dieses Konzepts

- [x] Release-Fragment für die Try-PVADE-Seite selbst: `try-pvade-interactive-examples` (F-3, 2026-12-15).
- Firefox-Prüfung (startet auf dem Prüfrechner nicht; Vorschlag: CI unter Linux).

## E1 – Machbarkeit Welle 2 (2026-12-13)

Probe: `artifacts/try-wave2-probe/` (git-ignoriert, nicht Teil des Produkts), öffentliche API, synthetische native
Testsitzung (`PvadLicense.LoadFromFile`), synthetische Daten. Gegenprüfung mit Poppler 26.04.

| Demo | Ergebnis der Engine | Unabhängige Gegenprüfung | Befund |
| --- | --- | --- | --- |
| E-Rechnung erstellen | `EInvoice.CreatePdf` Factur-X 1.09.2 EN 16931: erzeugt, 0 Diagnosen; `Validate`: strukturell gültig, Konformität nicht bewertet | `pdfdetach`: `factur-x.xml` eingebettet; `PdfTrustInspector`: PDF/A gültig | machbar (W3-Kennzeichnung) |
| PDF/A erzeugen | PDF/A-3b, Prüfung „Valid“ | normale PDF: „NotApplicable“ | machbar |
| PDF/A prüfen | `PdfTrustInspector` prüft mitgelieferte Dateien (2b/3b, strukturell) | – | machbar – **W4 neu entscheiden** |
| Schwärzen | Standardschriften: 2 Elemente entfernt, Prüfung bestanden, Rest intakt (Bild + `pdftotext`); nach W9 auch mit eingebetteten Schriften (Poppler-Text und Bild geprüft) | ok | **Behoben (W9), ursprünglich: Fehler mit eingebetteten Schriften** (CID/Identity-H, wie alle PVADE-Musterdateien): Seite zerstört – aller Text weg, ein leeres Glyphenkästchen, kein Schwärzungsbalken – und die Engine-Prüfung meldet trotzdem „bestanden“. Engine-Fehler, Behebung nur nach Freigabe. |
| Signatur | PAdES mit Demo-Zertifikat: „Indeterminate“; nach geändertem Byte: „Invalid“ | `pdfsig`: „Signature is Valid“, „Certificate issuer is unknown“; geändert: „Digest Mismatch“ | machbar (W3-Kennzeichnung) |
| In PDF umwandeln | Markdown → Design → PDF, Text vollständig (Überschrift, Liste, Tabelle) | `pdftotext` | machbar; aber nur über `DesignJsonMapper` aus PVAD.WebApi – für das Code-Paket gibt es keinen SDK-Aufruf → Platzhalter `[SDK CALL]` oder API-Weg `[API ENDPOINT]`. DOCX/Bild nicht in der Probe (durch Importer-Tests abgedeckt). |

Weitere Befunde: E-Rechnung erstellen braucht die Konto-Fähigkeit `pdf.e-invoice.create`; die Testsitzung gewährt sie.

Offene Entscheidungen aus E1:
- [x] **W4-neu** → **wie empfohlen** (2026-12-13). „PDF/A prüfen“ zurück in Welle 2, gekennzeichnet „PVADE structural validator – PDF/A-2b/3b only, no
  independent validator“ (empfohlen) / bleibt draußen.
- [x] **W9** → **wie empfohlen** (2026-12-13). Schwärzungsfehler mit eingebetteten Schriften in der Engine beheben (eigene Tests, inkl. Prüfung, die den
  Seitenverlust erkennt), danach Schwärzen-Demo (empfohlen) / Schwärzen-Demo zurückstellen.

## W9 – Schwärzen mit eingebetteten Schriften (Engine, 2026-12-13)

Ursache: `PdfContentStreamRewriter` schrieb **nicht geschwärzten** Text als dekodierten Unicode-Text in Latin-1 zurück
statt der Original-Glyphencodes. Bei CID-Schriften (Identity-H, 2-Byte-Glyphen-IDs) und einfachen Schriften mit eigener
Kodierung (z. B. € in WinAnsi) wählt das andere Glyphen; Zeichenabstand (Tc), Wortabstand (Tw), horizontale Skalierung
(Tz) und TJ-Abstände gingen ebenfalls verloren. Die Prüfung sah nur in die Schwärzungsbereiche und meldete deshalb
„bestanden“.

Änderung (`src/Importing/PVAD.Importer`):
- `PdfTextElement` trägt Tc/Tw/Tz aus dem Interpreter.
- Rewriter: Tc/Tw/Tz werden geschrieben; nicht geschwärzter Text als TJ mit den Original-Glyphenbytes, Abstände aus den
  Glyphenpositionen als TJ-Zahlen.
- Prüfung: neuer Befund `PVADPDFREDACT304`, wenn der Text außerhalb der Bereiche auf einer neu geschriebenen Seite nicht
  mehr derselbe ist.

Tests: `PdfRedactionApplierTests.Apply_WithEmbeddedCidFont_KeepsTextOutsideTheRegionReadableAndInPlace` (CID-Schrift,
Tc 1,5, Tz 80, €): Text bleibt lesbar, jede Glyphe an derselben Stelle (±0,001); schlägt mit dem alten Rewriter fehl
(mit neuer Prüfung: Prüfung nicht bestanden). Release-Fragment `pdf-redaction-embedded-fonts` (patch).

Nachprüfung W9 (2026-12-13): Probe erneut – eingebettete Schriften: 2 Elemente entfernt, Prüfung bestanden, `pdftotext`
liefert „Customer letter“ und „Amount due: 1,341.00 EUR“, Seitenbild korrekt. Läufe: Importer 735, FileImporter 29,
API 1482 bestanden / dieselben 4 umgebungsbedingten Fehler wie ohne Änderung. Hinweis für E2: Die Schwärzung entfernt
Inhalte ohne sichtbaren Balken; ob die Demo einen Balken zeigt, ist eine Entwurfsfrage (die API hat dafür keine Option).

## E2 – Entwurf Welle 2 (2026-12-13, zur Freigabe)

Tafeln im Design-Artefakt der Version 1 („PVADE Try – Demo-Neugestaltung“), Zeile „Welle 2 – Entwurf E2“: Entscheidungen,
Startseite (Beispiele + Coming next), E-Rechnung erstellen, Schwärzen (Desktop + Telefon), Signatur, PDF/A erzeugen und
prüfen, In PDF umwandeln. Kopf und Fuß wie Version 1; nur synthetische Daten; Zahlen in Prüfberichten sind Entwurfswerte,
die gebaute Seite zeigt die echten Berichte.

Entscheidungen (freigegeben 2026-12-13: „ja, Freigabe für E2-1 bis E2-8 wie empfohlen“):
- [x] **E2-1 Aufgaben-Filter.** → **wie empfohlen**. Neue Aufgabe „Secure a PDF“ (Schwärzen, Signatur); E-Rechnung und Umwandeln unter
  „Create a PDF“, PDF/A unter „Check a PDF“ (empfohlen) / alles unter den bestehenden Aufgaben.
- [x] **E2-2 Schwärzungsbalken.** → **wie empfohlen**. Zeigen, was die Engine liefert: Inhalt entfernt, kein Balken; Vorher-Ansicht umrandet
  die Bereiche gestrichelt; Limits sagt es (empfohlen) / Balken nur in die Musterdatei zeichnen (API kann das nicht –
  irreführend) / Engine-Option für Balken (Engine-Änderung, eigene Freigabe, später).
- [x] **E2-3 Beleg beim Schwärzen.** → **wie empfohlen**. Drei vorgerechnete Varianten (Namen, Beträge, beides); Prüfbericht der Engine plus
  Suche im geschwärzten PDF im Browser (pdf.js) (empfohlen) / zusätzlich Poppler-Textauszug beim Bauen.
- [x] **E2-4 Geänderte Kopie bei der Signatur.** → **wie empfohlen**. Betrag nach dem Signieren als inkrementelle Aktualisierung ändern; wenn
  die Prüfung das in E3 nicht sauber meldet, Rückfall auf geändertes Byte wie E1 (empfohlen) / nur geändertes Byte.
- [x] **E2-5 PDF/A.** → **wie empfohlen**. Eine Demo mit zwei Reitern „Make PDF/A“ und „Check a PDF“ (drei mitgelieferte Dateien: gültig,
  normale PDF, absichtlich fehlerhaft; welche Regel verletzt wird, legt E3 fest) (empfohlen) / zwei Karten.
- [x] **E2-6 E-Rechnung.** → **wie empfohlen**. Feste Daten der Leitdemo, ein Profil (Factur-X 1.09.2 EN 16931 wie in E1), Ansichten PDF / XML /
  Strukturbericht (empfohlen) / weitere Profile, soweit die Engine sie erzeugt (in E3 zu prüfen).
- [x] **E2-7 In PDF umwandeln.** → **wie empfohlen**. Drei mitgelieferte Dateien (DOCX, Markdown, Bild mit „Beta“), Quelle und PDF
  nebeneinander, Code mit `[API ENDPOINT]` / `[SDK CALL]`; „HTML“ aus allen Texten (empfohlen) / Bild erst nach Beta.
- [x] **E2-8 Startseite.** → **wie empfohlen**. Acht interaktive Karten; „Coming next“ nur noch Welle 3 (Spreadsheet, Migration, Import,
  Designer); Serienbrief als Code-Muster unter „Integrate it“ (W5) (empfohlen).

Kennzeichnungen im Entwurf (W3, W4-neu): „Structure checked – conformance not evaluated“, „Signed with a demo certificate –
not trusted“, „PVADE preflight – no independent validator“, „PVADE structural validator – PDF/A-2b/3b only, no independent
validator“, „Beta“ (Bildumwandlung). Platzhalter im Entwurf: `[VERSION]`, `[SDK CALL]`, `[API ENDPOINT]`, `[AUTH HEADER]`,
`[FINDING n]`.

## E3 – Bau Welle 2 (ab 2026-12-13)

Aufbau der Musterdateien (`tools/demo-samples`):
- `PVAD.DemoTasks` (Code-Paket, nur öffentliche API): E-Rechnung (Factur-X 1.09.2 EN 16931 aus `input/invoice.en.json`),
  drei Schwärzungsvarianten von `invoice.en.pdf`, Signatur mit dem Demo-Zertifikat `tasks-input/demo-certificate.pfx`
  (selbst ausgestellt, Passwort `demo`, vertraut niemand), PDF/A-3b per `PdfA2bConverter`, je ein JSON-Bericht.
- `PVAD.DemoFixtures` (nur Build, nicht im Paket): Gegenbeispiele für die Prüfungen und Umwandlungen über
  `DesignJsonMapper` (wie die API; kein SDK-Aufruf → Platzhalter im Code-Tab).
- Beide Läufe zweimal ausgeführt: alle Ausgaben byte-gleich (Voraussetzung für `generate.mjs --check`).

Befunde E3 (am echten Lauf, gegengeprüft mit Poppler):
- Schwärzen: Bereiche müssen gezeichnete Formen ganz einschließen (sonst sperrt die Vorprüfung mit PVADPDFREDACT210).
  Der Gesamtbetrag liegt auf einem Band → der Bereich umfasst die ganze Summenzeile (auch „Total due“). Variante
  „Beträge“ entfernt auch die Einzelpreise (sonst ließen sich die Beträge aus Menge × Preis zurückrechnen).
- Signatur, E2-4: Eine inkrementelle Änderung des Gesamtbetrags nach dem Signieren meldet die Prüfung nur als Info
  (PVADPDFTRUST111 „later incremental revisions exist“); der Status bleibt „Indeterminate“ wie bei der unveränderten
  Datei. → Freigegebener Rückfall: ein Byte im signierten Teil (Dokumenttitel) geändert → „Invalid“
  (PVADPDFTRUST105), Poppler: „Digest Mismatch“. Möglicher Engine-Ausbau, nicht Teil dieser Arbeit (W12).
- PDF/A prüfen: gültig (PDF/A-3b, „Valid“), normale PDF („NotApplicable“), Output Intent entfernt („Invalid“,
  PVADPDFTRUST313).
- Umwandeln, Bild: `ImageFileImporter` (SDK) legt das Bild nur auf eine A4-Seite; Texterkennung gibt es nur im
  API-Dienst `ImageConversionController` (dessen Tests in dieser Umgebung scheitern) → offene Entscheidung W10.
- Umwandeln, DOCX: **Engine-Fehler** in `DocxFileImporter`: jeder Absatz bekommt die Höhe einer Zeile
  (`lineH = fontSize * 1.4 + 2`), umbrochene Absätze überlappen den folgenden Inhalt → offene Entscheidung W11.
- Markdown → PDF: korrekt (Überschriften, Liste, Tabelle).
- Signatur, sichtbares Feld: **Engine-Fehler** in `PdfPadesSigningService.CreateAppearance`: der Text (Titel,
  Unterzeichner, Zeit) wird in der Hintergrundfarbe gezeichnet (`0.98 0.98 0.97 rg`, danach keine Textfarbe) und ist
  unsichtbar; in pdf.js und Poppler gleich → offene Entscheidung W13.

Stand E3 (2026-12-13, nicht committet):
- [x] Musterdateien + Berichte + Code-Paket `pvade-demo-pdf-tasks-code.zip`, `generate.mjs --check` (21 Dateien) bestanden.
- [x] Frontend: `src/try/taskWorkspace.js` (gemeinsamer Arbeitsbereich), `src/try/taskDemos.js` (5 Demos), Routen
  `#try/einvoice|redact|sign|pdfa|convert`, `pdfStage.js` (`countMatches`, Bereichsrahmen), Startseite (E2-8).
- [x] Unit-Tests: 32 bestanden (neu `tests/task-demos.test.js`, Startseiten-Test auf E2-8 angepasst).
- [x] Chromium-Durchlauf aller Seiten (Desktop + Telefon): keine Konsolenfehler; Suche „Original 1 / Redacted 0“.
- [x] Nach W10/W11/W13: Umwandeln (DOCX, Bild) und Signaturfeld nachgezogen (2026-12-13):
  - W13: `PdfPadesSigningService.CreateAppearance` setzt nach `BT` die Textfarbe `0.07 0.09 0.15 rg`; Test in
    `PdfPadesSigningServiceTests.Sign_ShouldCreateVisibleWidgetAppearanceOnRequestedPage`. Demo-Signaturfeld auf
    X=297, Breite 250 verbreitert, weil der lange Name des Demo-Zertifikats sonst über den Rand läuft (die Engine
    kürzt/umbricht Zeilen im Signaturfeld nicht – nur zur Kenntnis, W14).
  - W11: `DocxFileImporter` schätzt die Absatzhöhe aus dem Zeilenumbruch (wie `MarkdownFileImporter`); Test
    `DocxImporter_GivesWrappedParagraphsRoomForAllLines`.
  - W10: synthetisches Balkendiagramm `fixtures-input/quarterly-chart.png` (ohne Text) → `quarterly-chart.on-page.pdf`
    (eigener Name, weil das PDF-Vorschaubild sonst die Quelldatei überschreibt). Option „Image placed on a page – no
    text recognition“, ohne Beta; Bericht „No text in this PDF“.
  - Release-Fragmente: `pdf-signature-appearance-text`, `docx-wrapped-paragraph-height`, `try-pvade-pdf-task-demos`.
  - Prüfungen: `generate.mjs --check` (22 Dateien), Importer 735/735, FileImporter 30/30, Demo-Unit 33/33,
    `pvad-version.mjs check`, `pvad-docs.mjs check` bestanden. Export.Tests: 1 vorbestehender Fehler
    (`Word_Export_DoesNotThrow_WhenPagesAndElementsAreNull`, `DesignDataLanguage.ForLanguage` bei `Pages = null`),
    unabhängig von dieser Arbeit.
- [x] e2e (Chromium + WebKit, Desktop + Telefon) und axe: neue Spec `pvad-designer/e2e/try-pdf-tasks.spec.ts` (in
  `playwright.sites.config.ts` aufgenommen), Startseiten-Test auf zehn Beispiele angepasst; 126 bestanden, 6 übersprungen
  (vorhandene Skips), 0 Fehler. Firefox lokal nicht installiert. Doku-Prüfung und Release-Fragmente erledigt.
- [x] E4-Gesamtprüfung und Übergabe (2026-12-13): Handoff `checklists/Try-PVADE-Welle2-Review-Handoff.md`. Nacharbeiten:
  `samples.test.mjs` kennt die neuen Dateien (sonst CI rot), Hash-Prüfung für XML und Quellen,
  Doku-Links zu den fünf Demos (PDF/A, PDF Trust, Electronic invoicing, Importer) mit Doku-Pflege (28 Aufgaben, neuer
  Nachweis), `demo-links.test.js` kennt die neuen Adressen. Repo-Browser-Suite 93 bestanden, 0 Fehler.
- [x] Demo-Zertifikat (2026-12-13, „ja, Zertifikat entfernen, Commit umschreiben und E4 committen“): `.pfx` entfernt und
  aus dem ungepushten Commit getilgt; Zertifikat wird bei jedem Lauf nur im Speicher erzeugt; `--check` vergleicht die
  zwei signierten PDFs über Seitenzahl, Text und Bericht.

Entscheidungen aus E3 (freigegeben 2026-12-13: „ja, Freigabe für W10, W11 und W13 wie empfohlen“):
- [x] **W10 Bild → PDF.** → **wie empfohlen**. Bildbeispiel ohne Texterkennung als „Image placed on a page“, ohne Beta-Kennzeichen
  (empfohlen) / Bildbeispiel weglassen, bis Texterkennung beim Bauen läuft.
- [x] **W11 DOCX-Absatzhöhe.** → **wie empfohlen**. Engine-Fehler beheben: Absatzhöhe aus dem Zeilenumbruch berechnen, mit Test; danach
  DOCX-Beispiel (empfohlen) / DOCX-Beispiel weglassen.
- [x] **W13 Signaturfeld.** → **wie empfohlen**. Engine-Fehler beheben: Textfarbe im Signaturfeld setzen, mit Test (empfohlen) /
  unsichtbares Feld in der Demo vermeiden (Signatur ohne sichtbares Feld).
- W12 (nur zur Kenntnis): Änderungen in späteren Revisionen nach dem Signieren meldet die Prüfung nur als Info. Ein
  Ausbau (Änderungsanalyse in die Prüfung) wäre eine eigene Engine-Aufgabe.

## E5-1 – Machbarkeit Welle 3 (2026-12-13)

Auftrag: „ja, mach weiter mit E5 für Welle 3“. Probe: `artifacts/try-wave3-probe/` (git-ignoriert, nicht Teil des
Produkts), synthetische native Testsitzung (Lizenzen `integrated`, `migration-code`, `migration-report` der Sitzung),
nur selbst erstellte synthetische Eingaben. Gegenprüfung mit Poppler und Sichtprüfung.

| Demo | Ergebnis der Engine | Gegenprüfung | Befund |
| --- | --- | --- | --- |
| Spreadsheet-Ergebnisse (W6) | `PvadWorkbook` → `SpreadsheetCalculator` (8 Formeln) → XLSX, PDF (`SpreadsheetToDesignConverter` + `DesignJsonMapper`), PNG (`ImageDocumentExporter`), Workbook-JSON | `pdftotext`: Summen stimmen (1200+900+1500+800 = 4400; gesamt 8900); PNG sauber | machbar. **Engine-Befund W16:** `ToXlsx(recalculate: true)` schreibt Formeln ohne gespeicherte Werte (`<f>` ohne `<v>`), obwohl die Doku „fresh cached values“ verspricht – Programme, die nur gespeicherte Werte lesen, sehen leere Summen; Excel rechnet beim Öffnen neu. |
| Migration Code (W7) | iText 7 → PVADE und Aspose.Cells → PVADE (beide auf der Company-Seite genannt), mit Diagnosen des Umsetzers | Sichtprüfung des Codes | Aspose.Cells: plausibel, nutzt vorhandene API (`AddSheet`, `Cell().Value/Formula`, `Save`). **Engine-Befund W15 (iText 7):** in einer Methode fehlt `var page = document.AddPage();` und `document.Save(path);` landet hinter der Klasse (kompiliert nicht); auch als Top-Level-Code werden alle Absätze an dieselbe Stelle (40, 40) gezeichnet – die Zeilen überlagern sich. Tabellen meldet der Umsetzer ehrlich als „manual migration“. |
| Migration Berichts-Designer (W7) | eigene `.jrxml` (JasperReports, auf der Company-Seite genannt) → Design (5 Elemente, Diagnosen je Element) → PDF | `pdftotext`, Sichtprüfung | machbar; Datenfelder werden Platzhalter `{{item}}`/`{{amount}}` (Layout übernommen, Daten getrennt) – so beschriften. |
| Import PDF → Design (W7) | `PdfFileImporter` auf `invoice.en.pdf`: 42 Texte, 4 Rechtecke, 1 Form → neu gerendertes PDF | Seitenvergleich Original/Import | machbar, aber **Befund W17:** erkannte Textboxen sind zu schmal; im neu gerenderten PDF brechen Zeilen um und überlagern sich („Invoice date“, „10115 Berlin“, Beträge, Kundenname). Laut W7 sollen Fehltreffer sichtbar sein. |
| Designer-Übergabe (W8) | Design → `.pvadp` (`PvadProjectArchive.WritePdf`, deterministisch) → zurückgelesen | Designer öffnet `.pvadp` (`CreatePage`, Projekt öffnen) | machbar: Vorlage + Vorschaubild herunterladen, Testzugang starten, im Designer öffnen. Keine anonyme Sitzung (wie bekannt). |
| Serienbrief (W5) | Generator wie die Rechnungs-Demo, Schleife über CSV-Zeilen | – | machbar (Code-Muster, kein eigenes Merkmal). |

Lizenz: Migration läuft nur mit eigener Migrationslizenz; beim Bauen über die synthetischen Sitzungslizenzen. Ein
Code-Paket für Migrationen bräuchte eine Migrationslizenz des Nutzers → nur Vorher/Nachher-Code und Diagnosen zeigen,
Aufrufe mit `[SDK CALL]`/`[API ENDPOINT]`.

Entscheidungen aus E5-1 (freigegeben 2026-12-13: „ja, Freigabe für W15, W16 und W17 wie empfohlen“):
- [x] **W15 iText-7-Umsetzer.** → **wie empfohlen**. Engine-Fehler beheben (fehlende Seite in Methoden, `Save` hinter der Klasse, Absätze
  untereinander statt übereinander), mit Tests; danach iText 7 in der Demo (empfohlen) / Code-Migration in der Demo nur
  mit Aspose.Cells, iText 7 später.
- [x] **W16 XLSX ohne gespeicherte Werte.** → **wie empfohlen**. Engine-Fehler beheben (berechnete Werte in die Datei schreiben, wie
  dokumentiert), mit Test (empfohlen) / XLSX so veröffentlichen mit Hinweis „Excel berechnet beim Öffnen“.
- [x] **W17 Import-Genauigkeit.** → **wie empfohlen**. Import-Demo zeigt Original und erkannte Boxen übereinander plus das neu gerenderte PDF,
  gekennzeichnet „Recognition preview – text boxes can be too narrow“; Engine-Verbesserung als eigene Aufgabe später
  (empfohlen) / erst Engine verbessern, Import-Demo danach / Import-Demo zurückstellen.

Umsetzung W15/W16 (2026-12-13, uncommittet):
- [x] W16: `ExcelWorkbookExporter` speichert mit `SaveOptions.EvaluateFormulasBeforeSaving = recalculate`; Test
  `Recalculated_export_stores_formula_results_in_the_file` (prüft `<v>` direkt im XLSX, schlägt ohne Fix fehl).
  Probe: `F2…F5` tragen jetzt 4400/2850/1650/8900. Spreadsheet-, Export- (Spreadsheet) und API-Tests (Spreadsheet) grün.
- [x] W15: `IText7Migration` setzt Absätze untereinander (`CANMIGITEXT019`, geschätzte Zeilenhöhe) und legt in Methoden
  `AddPage()` nach der Dokument-Deklaration und `Save(...)` ans Blockende (vor `return`). Drei bestehende Tests, die das
  Überlagern festschrieben, angepasst; neuer Test für Methoden. iText7 23/23, Migration.Pdf 104/104, Licensing 241/241,
  API (Migration) 167 + 4 übersprungen; `checklists/Code-Migration-iText7.md` ergänzt. `CANMIGITEXT019` bewusst nicht im
  historischen Register `legacy-migration-diagnostics.json` (fest 432 Einträge).
- [x] Release-Fragmente `itext7-migration-paragraph-flow`, `xlsx-export-cached-formula-values`.
- [x] E5-2 Entwurf Welle 3 (Tafeln im Design-Artefakt), 2026-12-14: Reihe „Welle 3 – Entwurf E5-2“ (W3Plan, W3Start,
  W3Sheet, W3Migrate, W3Report, W3Import, W3Designer, W3Phone); Bilder sind echte Probe-Ausgaben nach W15/W16.

## E5-2 – Entscheidungen Welle 3 (freigegeben 2026-12-14: „ja, Freigabe für E5-2-1 bis E5-2-8 wie empfohlen“)

- [x] **E5-2-1 Aufgaben-Filter.** → **wie empfohlen**. 13 interaktive Karten, sechs Filter: Create a PDF, Check a PDF, Secure a PDF,
  Spreadsheets, Migrate to PVADE (Code und Bericht), neu Edit a design (Import, Designer) (empfohlen) / Filternamen
  behalten, Import und Designer unter „Create a PDF“.
- [x] **E5-2-2 Spreadsheet-Ergebnisse.** → **wie empfohlen**. Drei vorgerechnete Arbeitsmappen (Quartalsbudget geprüft; Preisliste mit MwSt.
  und lange Liste in E5-3 prüfen, sonst weglassen); Reiter Sheet/PDF/Image/XLSX/Workbook JSON; Schalter „Show formulas“
  (empfohlen) / nur das Quartalsbudget.
- [x] **E5-2-3 Zahlenformat.** → **wie empfohlen**. Zahlenformat in den Beispieldaten setzen, wenn PDF und PNG es umsetzen (E5-3 prüfen)
  (empfohlen) / unformatiert wie in der Probe.
- [x] **E5-2-4 Code-Migration.** → **wie empfohlen**. Eine Demo mit Auswahl iText 7 / Aspose.Cells, Vorher/Nachher, Hinweise wörtlich mit ID,
  Warnung CANMIGITEXT005 (Tabelle) bleibt sichtbar; Kennzeichnung „PVADE migration report – review the code before use“
  (empfohlen) / nur Aspose.Cells.
- [x] **E5-2-5 Berichts-Migration.** → **wie empfohlen**. JasperReports (.jrxml, synthetisch) → Design → PDF mit Platzhaltern
  `{{item}}`/`{{amount}}`, Kennzeichnung „Layout migrated – data fields become placeholders“ (empfohlen) / zusätzlich mit
  Beispieldaten füllen, falls die Engine das sauber kann.
- [x] **E5-2-6 PDF importieren.** → **wie empfohlen**. Wie W17: Ansichten „Detected boxes“, „Re-rendered“, „Side by side“; Zählung 42/4/1;
  Kennzeichnung „Recognition preview – text boxes can be too narrow“; Download Design-JSON (empfohlen) / nur „Side by side“.
- [x] **E5-2-7 Im Designer öffnen.** → **wie empfohlen**. `.pvadp` + Vorschaubild; „Open in the Designer“ führt zum Testzugang, dort
  „Open project“ (empfohlen) / direkter Link mit Vorlage, falls der Designer einen Vorlagen-Parameter hat (E5-3 prüfen).
- [x] **E5-2-8 Startseite und Serienbrief.** → **wie empfohlen**. „Coming next“ entfällt; die zwei „View example“-Seiten werden ersetzt, alte
  Adressen leiten weiter; Serienbrief unter „Integrate it“ (zehn CSV-Zeilen → Zip mit zehn PDFs + Program.cs + CSV)
  (empfohlen) / „View example“-Seiten zusätzlich behalten.
- [x] E5-3 Bau Welle 3 nach Freigabe (siehe unten).

## E5-3 – Bau Welle 3 (2026-12-14, uncommittet)

Erzeugung (`tools/demo-samples`):
- [x] `PVAD.DemoWave3` (nur Build, Engine-Projekte) schreibt Budget (XLSX/PDF/PNG/Workbook-JSON/Bericht), Code-Migration iText 7 und
  Aspose.Cells (vorher/nachher/Bericht mit Diagnosen wörtlich), JasperReports → Design → PDF mit Platzhaltern, Import
  `invoice.en.pdf` (42 Texte, 4 Rechtecke, 1 Form) und Designer-Vorlage `invoice-template.pvadp`. Feste IDs, `InvariantCulture`.
- [x] `PVAD.DemoMailMerge` (öffentliche API): `letters.csv` (zehn erfundene Zeilen) → `letter-01..10.pdf`; Paket
  `pvade-demo-mail-merge.zip` mit Program.cs, csproj, CSV, zehn PDFs, README.
- [x] `generate.mjs`: Abschnitt `wave3` im Manifest (Hashes, XLSX über `xlsxDigest`, da Paket-IDs zufällig), `--check` vergleicht
  Welle 3 und Serienbrief; Ausschnitte mit gemeinsamer Einrückung. `--check`: „Samples match a fresh render (29 files)“.
- [x] E5-2-2/E5-2-3 geprüft: Preisliste mit MwSt. und lange Liste **weggelassen** (Befunde W18/W19), Budget **unformatiert**.
- [x] E5-2-7 geprüft: Der Designer hat keinen Vorlagen-Parameter → Link „Open the Designer“ (neuer Tab) plus „Start free trial“.

Oberfläche (`websites/PVAD.Demo`):
- [x] Neue Demos `#try/spreadsheet`, `#try/migrate-code`, `#try/migrate-report`, `#try/import`, `#try/designer`
  (`src/try/wave3Demos.js`); `createTaskWorkspace` um eigene Bühne erweitert; Umrisse im PDF nach Art (Text/Form).
- [x] Startseite: 13 interaktive Karten, sechs Filter, „Coming next“ entfernt; `#demo/spreadsheet-import-export` →
  `#try/spreadsheet`, `#demo/provider-migration-examples` → `#try/migrate-code`; Serienbrief-Block unter „Integrate it“.
- [x] Docs-Links auf die neuen Demos (`websites/PVAD.Documentation/src/main.js`).

Prüfungen:
- [x] Demo `npm test` 41/41, Documentation `npm test` 79/79, `samples.test.mjs` 12/12.
- [x] e2e `demo-redesign.spec.ts` angepasst, neu `try-wave3.spec.ts`; Chromium + WebKit, Desktop + Telefon: 66 bestanden
  (2 nur Telefon übersprungen); `playwright.sites.config.ts` (Chromium): 107 bestanden, 5 übersprungen; axe ohne Verstöße.
- [x] Release-Fragment `try-pvade-wave3-demos.json`; `pvad-version check` bereit.
- [x] Doku-Pflege: Inventar/Zuordnung neu (nur Zeilen/Digests), Nachweise für 28 Aufgaben (Docs `main.js`); `pvad-docs check` 172/172.
- [x] Produktions-Builds Demo und Documentation; Former-Name-Guard, Speicher-Katalog, Abhängigkeits-Compliance ok;
  Markdown-Pfad-Audit nur mit den zwei bekannten Altfundstellen.
- [x] Preisliste nach W18 nachgezogen (siehe unten); Budget mit `#,##0`.
- [x] Lokal committet nach Auftrag 2026-12-14 („ja, committe Welle 3 mit W15, W16 und W18“); kein Push.

Nachtrag 2026-12-14 (Nutzerhinweis „Die Suche Input-Field ist schwarz aber der Text auch schwarz“):
- [x] Ursache: das nachgeladene pdf.js-CSS setzt `color-scheme: light dark` auf `:root`; im Dunkelmodus wurden Felder dunkel,
  der Text blieb dunkel. `html:root { color-scheme: light; }` in `site.css`, PDF-Suche und Seitenfeld mit weißem Hintergrund;
  e2e-Test im Dunkelmodus; Release-Fragment `try-pvade-dark-mode-fields`. Lokal committet nach Auftrag („ja, committe den Dunkelmodus-Fix“); kein Push.

Engine-Befunde aus E5-3 (nicht behoben, Freigabe nötig):
- **W18 Zahlen in PDF/PNG aus Tabellen.** `SpreadsheetToDesignConverter.ValueToString` ignoriert `NumberFormat` und nutzt die aktuelle
  Kultur (`value.ToString()`): „330.21999999999997“ statt „330.22“, auf deutschem System „159,6“. Der Bild-Export ignoriert
  Spaltenbreiten, umbrechender Text überlagert sich. Vorschlag: invariante Formatierung plus einfache Excel-Formate
  (`0`, `0.00`, `#,##0.00`, Prozent) im Umsetzer; Spaltenbreite im Bild-Export beachten. Danach Preisliste mit MwSt. nachziehen.
- **W19 Lange Tabellen.** Der Umsetzer legt das ganze Blatt als eine Tabelle auf eine Seite; Zeilen jenseits der Seite (ab Zeile 36
  von 120, samt Summe) fehlen im PDF. Vorschlag: Seitenumbruch mit Wiederholung der Kopfzeile – größere Änderung, eigene Aufgabe.


Entscheidung (2026-12-14: „ja, Freigabe für W18 wie empfohlen, W19 als eigene Aufgabe“):
- [x] **W18** → **wie empfohlen**, umgesetzt (uncommittet):
  - `SpreadsheetCellText` (intern): Zahlen kulturunabhängig, ohne Format wie „General“ (15 signifikante Stellen),
    einfache Formate `0`, `0.00`, `#,##0`, `#,##0.00`, Prozent, Text davor/danach; nur der erste Abschnitt; Datumsformate
    weiter als Rohwert. `SpreadsheetToDesignConverter` nutzt es.
  - `ImageDocumentExporter`: Tabellenspalten nach `ColumnWidths` statt gleich breit.
  - Tests: 15 Format-Fälle unter `de-DE`, JSON-Werte, Spaltenbreite im Bild. Spreadsheet-Tests 15/15, API-Spreadsheet 17/17;
    Export-Tests 237/238 – der eine Fehler `Word_Export_DoesNotThrow_WhenPagesAndElementsAreNull` liegt in unverändertem
    Code (`DesignDataLanguage.ForLanguage`) und bestand schon vorher.
  - Release-Fragment `spreadsheet-render-number-formats`.
  - Demo: Preisliste mit MwSt. (zweite Arbeitsmappe, 330.22 / 2,068.22), Budget mit Tausendertrennern, Bericht und Grenzen
    angepasst; e2e Welle 3 32/32; `--check` 30 Dateien.
- [x] **W19** als eigene Aufgabe („ja, mach weiter mit W19“, 2026-12-14), umgesetzt und lokal committet nach Auftrag
  („ja, Zip ist ok, committe W19 mit der langen Liste“; kein Push):
  - `SpreadsheetToDesignConverter`: Blätter länger als eine A4-Seite (36 Zeilen à 22 pt) gehen auf weiteren Seiten weiter,
    eine Tabelle je Seite; Titelzeilen (eingefrorene Zeilen, sonst bei Gitternetz die Kopfzeile) wiederholen sich; manuelle
    Zeilenumbrüche (`RowPageBreaks`, Umbruch nach der Zeile) werden beachtet; Zellstile werden je Seite umadressiert.
    Einseitige Blätter bleiben unverändert (gleiche IDs und Ausgabe).
  - Folge (vom Nutzer bestätigt: „Zip ist ok“): `png`/`jpeg` über `/api/spreadsheet/render` liefern bei mehrseitigen Blättern ein Zip mit einem Bild je Seite
    (bestehendes Verhalten für mehrseitige Dokumente); vorher ein abgeschnittenes Einzelbild. Im Controller-Kommentar und im
    Release-Fragment `spreadsheet-render-long-sheets` genannt.
  - Nicht enthalten: Querformat/Papiergröße aus `PageSetup`, Aufteilen breiter Blätter auf Seiten.
  - Tests: drei neue Umsetzer-Tests (120 Zeilen → 4 Seiten mit Kopfzeile und allen Zeilen, PDF-Seitenzahl, manuelle Umbrüche,
    eingefrorene Zeilen). Spreadsheet 15/15, API-Spreadsheet 17/17, Export 240/241 (bekannter Word-Fehler).
  - Demo: dritte Arbeitsmappe „Long order list“ (120 Zeilen, 4 PDF-Seiten, Summe 6,327.00); Blatt zeigt die ersten 30 Zeilen
    mit Hinweis, Bild Seite 1; Bericht nennt Zeilen und Seiten. `--check` 31 Dateien, Demo-Tests 43/43, e2e 74/74
    (2 nur Telefon übersprungen), `pvad-docs check` 174/174.