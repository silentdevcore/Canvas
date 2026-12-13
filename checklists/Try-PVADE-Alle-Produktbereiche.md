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
- [ ] E5 Welle 3 (Machbarkeit, Entwurf, Bau) entsprechend W6–W8.

## Offene Punkte außerhalb dieses Konzepts

- Release-Fragment für die Try-PVADE-Seite selbst (vor dem Push).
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
