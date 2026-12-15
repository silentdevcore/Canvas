# Try PVADE – Fertigstellung

Stand: 2026-12-13. Auftrag des Nutzers: „Lass uns bitte Demo fertig machen, dann schauen wir mit dem Push“.
Gewählt: Re-Review + Feinschliff, Arabisch-Fehler in der Engine, Welle 2 beginnen; dazu die Frage
„Was ist mit Spreadsheet, Migration und allen anderen Funktionalitäten?“.
Grundlage: `checklists/Try-PVADE-Redesign.md` (Version 1, Commits `5e857ead`, `0b7b88f4`, `f3f8b613`, nicht gepusht).

## Regeln

- Keine Commits, Pushes oder Merges ohne Auftrag; keine Live-Server-Tests, nur synthetische Daten.
- Neue Demos erst nach Konzept und Freigabe (wie D1–D7). Keine erfundenen Zahlen, Versionen oder SDK-Aufrufe.
- Engine-Änderungen mit eigenen Tests; bestehende PDF-Ausgaben anderer Kunden dürfen sich nur dort ändern, wo der Fehler liegt.

## Schritte

- [x] A Re-Review der drei Commits (Befunde, Korrekturen, Tests).
- [x] B Feinschliff: Datumsfeld im Format der Dokumentsprache; Prüfung in Firefox und WebKit; pdf.js früher laden.
  Offen: Firefox (siehe unten).
- [x] C Engine: arabischer Text in logischer Reihenfolge im PDF (Kopieren/Suchen), mit Engine-Tests; Musterdateien neu erzeugen.
- [x] D Konzept „Demo für alle Produktbereiche“ (Entwurf 2026-12-13: `checklists/Try-PVADE-Alle-Produktbereiche.md`, W1–W8 zur Freigabe): Welle 2, Spreadsheet, Migration, Import, Designer, Signatur, weitere –
  je Demo Machbarkeit, echte Ergebnisse, Entscheidungen zur Freigabe.
- [x] E Nach Freigabe: Bau der freigegebenen Demos in Wellen (Welle 2: 13c1316b/5cafacd4; Welle 3: f903fdc9/d93a1487/7f1776e7).
- [x] F Gesamtprüfung (2026-12-15, „ja, mach weiter mit der Gesamtprüfung“): Ergebnisse und Befunde F-1…F-3 in
  `checklists/Try-PVADE-Welle3-Review-Handoff.md`.
- [ ] Push-Entscheidung (Nutzer: „Noch nicht“, Stand 2026-12-15).

## A – Re-Review (erledigt, nicht committet)

| Befund | Korrektur | Test |
| --- | --- | --- |
| R-1 Zeilenbeträge: Vorschau rechnete mit Gleitkomma, das PDF rundete anders | Beträge in Cent, kaufmännisch gerundet (JS mit BigInt, C# `MidpointRounding.AwayFromZero`); Mengen und Preise mit 2 Nachkommastellen | Unit-Test R-1; `generate.mjs` rendert eine Rundungs-Rechnung und vergleicht die Summen aus JS mit dem PDF-Text |
| R-2 Teilen-Link ohne Grenze (lange Listen ergaben unbrauchbar lange Adressen) | Grenzen für Positionen, Menge, Preis, Link-Länge; zu langer Link wird abgelehnt mit Hinweis auf den Daten-Tab | Unit-Test R-2 |
| Manifest wurde doppelt geladen | gemeinsames `loadManifest()` mit Abbruch-Signal | bestehende e2e |
| Wirkungsloses `replace` beim Teilen | entfernt | Unit-Tests |

Geprüft ohne Befund: Abbrüche bei schnellem Wechsel (Bericht, Viewer, pdf.js), Escaping aller Eingaben.

## B – Feinschliff (erledigt, nicht committet)

- Datumsfeld: Hinweis „On the invoice: …“ im Format der Dokumentsprache (EN = en-GB, DE, AR), per
  `aria-describedby` verbunden; e2e-Test.
- WebKit (Desktop Safari, iPhone 13): alle Try-PVADE-Tests laufen (49 bestanden, 3 nur-Telefon-Tests im
  Desktop-Projekt übersprungen). Gefunden und behoben:
  - Echter Fehler: Ein PDF, das im verborgenen Bereich lädt (Telefon, Eingabe sichtbar), bekam die Zoomstufe
    aus Breite 0 („-5 %“) und blieb unsichtbar. Jetzt wird die Seitenbreite neu angepasst, sobald der Bereich
    Breite hat, bis der Nutzer selbst zoomt. Telefon-Test prüft das.
  - Tests: Zwischenablage-Berechtigung gibt es nur in Chromium; andere Engines zeichnen das Kopierte auf.
    Telefon-Tests laufen jetzt auf jedem Telefon-Projekt, nicht nur `chromium-mobile`.
  - Die ersten „Importing a module script failed“-Meldungen kamen von Vites erster Abhängigkeits-Optimierung
    im Dev-Server (Seite lädt neu), nicht vom Build; der Build lief in WebKit fehlerfrei.
- Firefox: offen. Der Playwright-Firefox (Build 1555) startet auf diesem Rechner (macOS 27) mit keinem
  Profil („Could not find profile folder“), auch direkt und ohne Sandbox. Umgebungsproblem, nicht Demo.
  Vorschlag: Firefox-Lauf in CI (Linux) oder auf einem anderen Rechner.
- pdf.js früher: PDF lädt parallel zu pdf.js, Stylesheet parallel zum Kern, ein gemeinsamer Worker für alle
  Dokumente, Vorladen bei Zeiger/Fokus auf einem Link zu Bericht oder Viewer.

Messung (Produktions-Build, Slow 4G 1,6 Mbit/s, 150 ms, CPU ×4; vorher → nachher):

| Weg | vorher | nachher |
| --- | --- | --- |
| Bericht/Viewer direkt geöffnet, PDF sichtbar | 5,1 s | 4,7 s |
| Klick von der Startseite, PDF sichtbar | 4,9 s | 3,9 s (3,4 s nach 1 s Zeiger auf dem Link) |
| Bericht: Wechsel auf „Long“ | 3,0 s | 1,4 s |

Der Rest ist Bandbreite: Worker ≈ 280 KB, Kern ≈ 115 KB, PDF ≈ 185 KB (gzip bzw. Datei).

Prüfungen: Demo-Unit 27, Sites-Playwright (Chromium) 79, WebKit 49, Company 48, Doku-Check 158,
`git diff --check` sauber.

## C – Arabisch in der Engine (erledigt, nicht committet)

Befund mit drei unabhängigen Lesern (Poppler `pdftotext` 26.04, pdf.js 5.4.296, Apple PDFKit):

| Variante | Poppler | pdf.js (Demo-Viewer, Firefox) | PDFKit (Vorschau, Safari) |
| --- | --- | --- | --- |
| vorher: ganzer Text als `/ActualText` | ganze Zeile rückwärts | Lam-Alif vertauscht („ال“ statt „لا“) | richtig |
| nachher: ToUnicode je Glyphe, Ligatur als Präsentationsform | richtig | richtig | richtig |

Ursache: Poppler verteilt `/ActualText` von links nach rechts und dreht die RTL-Zeile danach noch einmal um.
pdf.js und PDFKit lesen `/ActualText` hier gar nicht, sondern drehen die Glyphen selbst – pdf.js Zeichen für
Zeichen, PDFKit Glyphe für Glyphe. Eine Ligatur mit zwei Buchstaben kann beides nur als ein Zeichen überstehen.
Zusätzlich gefunden: Die ToUnicode-Zuordnung kam aus dem ersten Vorkommen einer Glyphe; ein vokalisiertes „مُ“ hätte
sein Vokalzeichen an jedes spätere „م“ vererbt.

Änderung (`src/Generation/PVAD.Pdf`):
- `PdfEmbeddedFont.Shape`: Text je Glyphe aus dem Cluster – Vokalzeichen über ihre Glyphen-ID, Grundglyphe bekommt
  die übrigen Buchstaben; RTL-Glyphe für mehrere Buchstaben → arabische Präsentationsform mit gleicher
  NFKC-Zerlegung (لا → U+FEFB). LTR-Text unverändert.
- `PdfPageContentRenderer`: kein `/ActualText`-Span mehr um geformten Text.
- `PdfWriter`: leere Zuordnungen werden nicht in die ToUnicode-CMap geschrieben.

Bekannte Grenze: Lam-Alif wird als ein Zeichen kopiert (ﻻ); pdf.js-Suche normalisiert es (NFKC), „لا“ wird gefunden.
Poppler setzt Leerzeichen neben „-“ und „،“ an andere Stellen (Buchstabenfolge richtig).

Tests:
- Neu: `RtlMixedTextShapingTests` (beide Lesarten ergeben den logischen Text; Vokalzeichen; Ligatur; LTR unverändert),
  `samples.test.mjs` „Arabic sample reads in logical order“ (Poppler, in CI).
- Angepasst: `VisualRenderingRegressionTests.Arabic_UsesBundledFont_AndRetainsLogicalText` prüft jetzt ToUnicode statt `/ActualText`.
- Läufe (native Testsitzung): PDF-Infrastruktur 82, Generator 142, Importer 734, API 1482 bestanden / 4 rot – dieselben
  4 sind auch mit dem unveränderten Engine-Stand rot (Bildkonvertierung, MSBuild-Abhängigkeitsprüfung; Umgebung).
- Musterdateien neu erzeugt: nur `invoice.ar.pdf` geändert, alle anderen byte-gleich; `generate.mjs --check` ok;
  Demo-Unit 27, Musterdateien 10, Sites (Chromium) 79, WebKit 49, Doku-Check 158.
- Demo-Hinweise angepasst (Rechnung „Limits“, Viewer-Hinweis entfernt), Release-Fragment
  `product-metadata/release-fragments/pdf-arabic-text-extraction-order.json` (patch).
