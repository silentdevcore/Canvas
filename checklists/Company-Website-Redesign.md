# Company-Website neu gestalten

Stand: 2026-12-08. Auftrag des Nutzers (2026-12-07): „wir machen der Verbesserung der Company Design weiter“.
Die bisherige Regel „keine allgemeinen Company-Designänderungen“ ist für diese Arbeit aufgehoben.
Entwürfe: eigene Design-Datei **„PVADE Company-Website – Neugestaltung“**
(https://claude.ai/artifact/SWF4xNXSwDKonWbiqTqFkt; Tafeln *Startseite – Entwurf*, *Telefon und Menüs*,
*Heute*, *Plan*). Eine frühere Kopie liegt als Seite „Company-Website“ in der Designer-Design-Datei.

Vorgehen pro Seitenart: heute → Entwurf → Freigabe des Nutzers → Einbau → Prüfung → Commit nur auf Auftrag.

## Umfang: 19 Seiten, 5 Seitenarten

| # | Seitenart | Seiten | Stand |
|---|---|---|---|
| 1 | Startseite + Kopf- und Fußzeile | `/` (Kopf/Fuß auf allen 19) | Entwurf zur Freigabe |
| 2 | Produkte | `products.html` + 6 Produktseiten (eine Vorlage) | offen |
| 3 | Verkauf | Preise, Kontakt | offen |
| 4 | Unternehmen | Über uns, Support | offen |
| 5 | Rechtliches | AGB, Datenschutz, Cookies, Impressum, Widerruf, AV-Vertrag, Lizenz | offen, nur Rahmen |

## Regeln

- Marke: freigegebenes PVADᵉ-Logo (`websites/shared/brand/`), Navy `#062D55`, Orange `#FF7900` nur als Akzent.
- Keine erfundenen Kundenlogos, Zitate, Zahlen, Zertifikate. Unsichere Aussagen bleiben markiert, bis sie bestätigt sind.
- Rechtstexte, Preise, Lizenzbedingungen inhaltlich nicht ändern (Legal-Freigabe offen; Preise sind Platzhalter).
- Anmelden/Testen → PVADE Account; Admin nicht verlinken (`websites/PVAD.Company/COMPANY_STRATEGY.md`).
- Website-Sprache bleibt Englisch. Icons nur aus der Feather-Familie (`react-icons/fi`-Formen).
- Demo-Seite (`PVAD.Demo`) und gemeinsame `.pvad-brand`-Regeln nur gezielt anfassen, wenn Company sie braucht.

## Schritt 1 — Startseite, Kopf- und Fußzeile

- [x] Heutigen Stand aufnehmen (Screenshots, Befunde) — Tafel *Heute*.
- [x] Entwurf Desktop 1440 px mit Hinweisen — Tafel *Startseite – Entwurf*.
- [x] Entwurf Telefon 390 px, geöffnetes Menü, Produktmenü, Kopfzeile in drei Breiten — Tafel *Telefon und Menüs*.
- [x] Freigabe des Nutzers 2026-12-08 („ja, du hast meine Freigabe“), A–C wie im Entwurf:
  - A Produktstruktur: zwei Produkte (PVADᵖ, PVADˢ) + sechs Werkzeuge, oder sechs gleichrangige Produkte.
  - B Bilder: echte Designer-Screenshots (vor Veröffentlichung mit Beispieldaten neu aufnehmen).
  - C Aussagen „Cloud oder eigener Server“, „Daten je Organisation getrennt“ fachlich bestätigen.
- [x] Einbau: Kopfzeile mit Produktmenü (Tastatur, Escape, Fokus), mobiles Menü, Fußzeile, Startseite, Cookie-Leiste unten.
- [x] Tests: bestehende Company-Tests, neue Verträge (Logo, Links zu Account, kein Admin-Link, keine internen Roadmap-Inhalte),
      Browserprüfung Desktop/Telefon, Tastatur; Doku-Inventar geprüft. Kontrast nur rechnerisch (Farbwerte), kein Prüfwerkzeug.

### Ergebnis Schritt 1 — 2026-12-08 (nicht committet)

- `websites/PVAD.Company/src/main.js`: neue Kopfzeile (PVADᵉ-Wortmarke, Produktmenü als Disclosure mit Escape,
  Klick außerhalb und Fokus-Rückgabe; Telefon-Menü), neue Startseite (Hero mit Designer-Screenshot, zwei Produkte +
  sechs Werkzeuge, drei Schritte, Migration, Beispiele, „Built for teams“, Abschluss), eigene Company-Fußzeile mit
  allen sieben Rechtsseiten und „Storage settings“, „Skip to content“. Entfernt: Roadmap, Platform snapshot,
  Kennzahlen 6/2/1 samt ungenutzter Daten und CSS.
- `site.css`: neue `co-`-Stile; Cookie-Hinweis auf der Company-Seite als Leiste am unteren Rand, darunter
  reservierter Platz, damit die Fußzeile nie verdeckt ist. Gemeinsame Stile für Docs/Demo unverändert.
- Favicon/Theme-Farbe in allen 19 HTML-Seiten; `shared/brandLogo.js` kennt jetzt auch PVADᵖ/PVADˢ.
- Abweichungen vom Entwurf: „169 Vorlagen“ durch „Vorlagenkatalog“ ersetzt (Zahl ändert sich); Beispiele zeigen
  ihren Status weiter als „Ready to try“/„Preview“, damit nichts reifer wirkt als es ist; E-Rechnungen ohne Link
  (es gibt keine eigene Seite); Code-Screenshot neu aufgenommen, weil der alte den alten Editor zeigte.
- Tests: `pvad-designer/playwright.company.config.ts` + `e2e/company-redesign.spec.ts` (eigener Port 5292, nicht 5173):
  14 bestanden, 6 bewusst übersprungen; Gegenprobe alter Stand: 14 rot, ohne Platz unter der Leiste: 1 rot.
  Neuer Vertrag in `shared/brand.test.js` (Gegenprobe alter Stand: rot). Company 82/83, shared 41, Account 63,
  Admin 51, Docs 79, Demo 6; Designer Jest 1545; Doku 137.
- Bekannte, unabhängige Fehler (nicht durch diese Arbeit): `tools/legal/validate-browser-storage.mjs` meldet 7
  Designer-Dateien mit nicht eingetragenem Browser-Speicher; `tools/versioning` vermisst einen Registry-Eintrag für
  `documentation-content.schema.json`.
- Nicht ausgeführt: die bestehenden Company-E2E auf Port 5173 (`legal-*`, `company-account-flow`, `status-pages`),
  weil dort der Dienst des Nutzers aus dem Hauptcheckout läuft.

## Schritt 2 — Produkte (Übersicht + Vorlage für sechs Produktseiten)

- [x] Heutigen Stand aufnehmen; Befunde: sechs gleichrangige Karten (widerspricht Entscheidung A), uneinheitliche
      Namen („PVADP Viewer“, „PVADE Generator“), tote Doku-Links `#spreadsheet` und `#pdf-viewer`
      (richtig: `#pdf-viewer-details`; für Tabellen gibt es keinen allgemeinen Abschnitt), Produktseite ohne Bild/Testweg.
- [x] Entwurf in der Company-Design-Datei: Tafeln *Produkte – Übersicht*, *Produktseite – Vorlage*,
      *Produktseite Werkzeug, Telefon, heute*.
- [x] Freigabe des Nutzers 2026-12-08 („ja, du hast meine Freigabe“), D–F wie vorgeschlagen:
  - D Namen: Seiten heißen „PDF documents“ / „Spreadsheets“ (mit PVADᵖ/PVADˢ-Logo) und die Werkzeuge ohne
    „PVADE“-Präfix („PDF Viewer“ statt „PVADP Viewer“). URLs bleiben (`/products/generator.html` usw.).
  - E Bilder: PDF Viewer und Tabellen mit Beispieldaten neu aufnehmen (heutige Doku-Aufnahme zeigt die alte Oberfläche).
  - F Aussagen bleiben so vorsichtig wie heute, bis stärkere bestätigt sind.
- [x] Einbau, Tests, Gegenproben.

### Ergebnis Schritt 2 — 2026-12-08 (nicht committet)

- Produktdaten neu: zwei Produkte (`generator` = PDF documents, `spreadsheet` = Spreadsheets) und vier Werkzeuge
  (Designer, Import, PDF Viewer, Migration); URLs unverändert; Texte aus den bisherigen Produktdaten, gekürzt (F).
- `/products`: Kopf mit Brotkrumen, zwei große Produktkarten mit Bild, sechs Werkzeug-Karten (Code → Doku,
  E-Rechnungen ohne eigene Seite), Tabelle „Which one fits?“, Abschluss.
- Produktvorlage für alle sechs Seiten: Logo bzw. Werkzeug-Symbol, Testen/Demo/Doku, „Best fit“-Leiste, Abläufe,
  Fähigkeiten, „Works with“ mit Links, Demo-Block. Statische Titel/Beschreibungen der sechs HTML-Dateien angepasst.
- Tote Doku-Links behoben: PDF Viewer → `#pdf-viewer-details`, Spreadsheets → Doku-Startseite (es gibt keinen
  allgemeinen Tabellen-Abschnitt).
- Bilder (E): PDF Viewer mit Dokumentprüfung (eigenes Beispiel-PDF der Doku, Prüfergebnis aus Testdaten) und
  Tabellen mit Beispiel-Arbeitsmappe neu aufgenommen; Import und Migration ohne Bild (Symbol, am Telefon ausgeblendet).
- Tests: `src/productPages.test.js` (Namen/Struktur, jede Demo existiert, jeder Doku-Anker existiert, Bilder existieren;
  Gegenprobe mit alten toten Links, falscher Demo, altem Namen: 3 rot); Browser `company-redesign.spec.ts` um
  Übersicht und alle sechs Produktseiten erweitert: 28 bestanden, 6 bewusst übersprungen; Gegenprobe alter Stand: 18 rot.
  Company 86/87 (bekannter Speicher-Befund), shared 41, Build ok, Doku 137.
- Offen außerhalb der Company-Seite: Bildbeschreibungen in der Doku nennen noch „PVADP Viewer“
  (`PVAD.Documentation/src/main.js`); alte, nicht eingebundene Vorlage `websites/shared/templates/company.html`.

## Schritt 3 — Preise und Kontakt

- [x] Heutigen Stand aufnehmen; Befunde: keine Preise und kein klarer Platzhalter-Hinweis; Trial-Knopf „Start with demos“
      führt zur Registrierung; Team-Plan nur „Read docs“; **kein Kontaktweg auf der ganzen Website** (keine E-Mail,
      kein Formular, auch nicht im Account); Kontakt-Einleitung ist ein interner Satz über Formular/CRM.
- [x] Entwurf in der Company-Design-Datei: Tafeln *Preise – Entwurf*, *Kontakt – Entwurf* (mit heutigem Stand).
- [x] Freigabe des Nutzers 2026-12-08 („ja, Platzhalter und support@pvade.com“):
  - G Preise: Team/Enterprise mit markiertem Platzhalter „[PRICE – to be announced]“ und Hinweis „Prices are being
    finalized“ – oder echte Preise, die der Nutzer nennt.
  - H Kontaktweg: E-Mail mit vorbereitetem Betreff an eine bestätigte Adresse (z. B. `support@pvade.com`; Postfach laut
    Strategie noch nicht bestätigt) – ein Formular bräuchte ein Backend (CRM ist eine spätere Entscheidung).
- [x] Einbau, Tests, Gegenproben.

### Ergebnis Schritt 3 — 2026-12-08 (nicht committet)

- `/pricing`: Trial hervorgehoben (Free, 30 Tage, volles Produkt, keine Kreditkarte, „Start free trial“ → Account),
  Team und Enterprise mit „Price to be announced“ (auf der Website ohne die eckigen Klammern der Entwurfstafel) und
  Weg zum Kontakt; Hinweis „Prices are being finalized“; Migrationsblock; drei Fragen mit belegten Antworten.
- `/contact`: drei Anliegen, jeder Knopf öffnet eine E-Mail an `support@pvade.com` mit eigenem Betreff; Adresse auch
  als Link; Seitenleiste mit Vorbereitung, Doku/Demos/Support und Testangebot. Interner CRM-Satz entfernt.
- Entscheidungen in `websites/PVAD.Company/COMPANY_STRATEGY.md` nachgetragen (Postfach selbst ist vor dem Start
  betrieblich zu prüfen).
- Tests: `src/pricingContact.test.js` (keine Beträge, Platzhalter und Hinweis sichtbar, Ziele der Pläne, drei
  Betreffs an support@pvade.com); Browser 32 bestanden, 6 bewusst übersprungen. Gegenproben: eingesetzter Preis
  „€49 per month“ und doppelter Betreff → 2 Verträge und 4 Browser-Tests rot; alter Stand → 4 rot.

## Schritt 4 — Über uns und Support

- [x] Heutigen Stand aufnehmen; Befunde: „Über uns“ ohne Unternehmensangaben (nur das Impressum aus der Legal-API
      nennt die Rechtsperson); Hauptknopf „Read docs“; Support ohne direkten Kontakt; keine Anmeldung für Kunden;
      Themenliste ohne Links.
- [x] Entwurf in der Company-Design-Datei: Tafeln *Über uns – Entwurf*, *Support – Entwurf* (mit heutigem Stand).
- [x] Freigabe des Nutzers 2026-12-08 („ja, vorerst Link zum Impressum“):
  - I Unternehmensangaben (Rechtsperson, Ort, Gründungsjahr): vom Nutzer genannt – oder vorerst nur ein Link
    zum Impressum statt des Platzhalters.
- [x] Einbau, Tests, Gegenproben.

### Ergebnis Schritt 4 — 2026-12-08 (nicht committet)

- `/about`: Kopf, Erzählung „Why PVADE exists“ mit Leitsatz, drei nummerierte Grundsätze, Zielgruppe und Bauweise,
  Hinweis „The legal entity behind PVADE is listed in the Imprint“ (I), Abschluss mit Vertrieb und Test.
- `/support`: vier Wege (Doku, Demos, „Write to support“ an support@pvade.com, Migration review), sechs Themen als
  Links zu Doku-Abschnitten bzw. Kontakt, Anmeldung für Kunden, „Before you write“, Sicherheits-/Hosting-Hinweise.
  Keine Zusagen zu Antwortzeiten.
- Sichtprüfung fand einen Fehler: Leitsatz dunkel auf Navy (allgemeinere Absatzregel). Behoben; Browser-Test prüft
  jetzt die Farbe (Gegenprobe mit alter Regel: rot).
- Tests: `src/aboutSupport.test.js` (kein erfundenes Unternehmensdatum, Impressum-Link, Support-Adresse, keine
  Antwortzeit-Zusagen, jedes Thema → existierender Doku-Abschnitt; Gegenprobe: 3 rot); Browser 36 bestanden,
  6 bewusst übersprungen; Gegenprobe alter Stand: rot.

## Schritt 5 — Rechtsseiten (nur Rahmen)

- [x] Heutigen Stand mit synthetischer Legal-API-Antwort aufnehmen; Befunde: am Telefon laufen Prüfsumme und
      Änderungszusammenfassung über den Rand; die Dokumentliste füllt am Telefon den ersten Bildschirm; Statuskasten
      mit 64-stelliger Prüfsumme; kein Inhaltsverzeichnis, keine Druckmöglichkeit; Kopf ohne Brotkrumen.
- [x] Entwurf in der Company-Design-Datei: Tafel *Rechtsseiten – Entwurf (Rahmen)* mit Telefon und heutigem Stand.
- [x] Freigabe des Nutzers 2026-12-08 („ja, beides dazu“):
  - J „On this page“ (aus den Zwischenüberschriften des veröffentlichten Textes erzeugt) und „Print or save as PDF“.
- [x] Einbau ohne Änderung von Texten, Hinweisen und Einsetz-Merkmalen; Tests, Gegenproben.

### Ergebnis Schritt 5 — 2026-12-08 (nicht committet)

- Rahmen: Brotkrumen und Kopf; Dokumentliste links (am Telefon eine zugeklappte Auswahl); Status in einer Zeile
  (Badge, Quelle/Snapshot-Alter, Version, gültig ab, Sprache), Prüfsumme unter „Technical details“; Text in
  Lesebreite; Versionsverlauf als Zeitleiste; „On this page“ aus den h2 des veröffentlichten Textes (fehlende ids
  werden ergänzt, Wortlaut unverändert; unter zwei Überschriften ausgeblendet; am Telefon ausgeblendet);
  „Print or save as PDF“ mit Druckstil nur für Titel, Status, Text und Verlauf.
- Unverändert und geprüft gegen HEAD: `legalPages`, `legalDocumentNavigation`, alle Hinweis- und Fehlertexte der
  Hydrierung, die Merkmale `data-legal-*` und `.pvad-company-legal-notice`.
- Tests: die fünf Fälle aus `legal-company-fallback.spec.ts` (aktuell, Archiv, Snapshot, veralteter Snapshot,
  defekter Snapshot) zusätzlich in `company-redesign.spec.ts` auf Port 5292, dazu Inhaltsverzeichnis, Druck,
  „Technical details“, alle sieben Seiten, Telefon. 45 bestanden, 7 bewusst übersprungen; Gegenprobe alter Stand:
  12 rot. Die Original-Datei `legal-company-fallback.spec.ts` (Port 5173) wurde nicht ausgeführt.
- Alle 19 Seiten der Company-Website sind damit neu gestaltet (Schritte 1–5).
- [x] Review-Befund F-01 (Tastaturfokus im mobilen Menü) behoben, 2026-12-08; Details und Ergebnisse in
  `checklists/Company-Redesign-Review-AI-Handoff.md`, Abschnitt „Umsetzung F-01“. Company-Suite 48 bestanden, 10 übersprungen.

## Später

- Schritte 2–5 nach Freigabe von Schritt 1.
- [x] Demo-Seite an die neue Kopf-/Fußzeile angleichen → erledigt mit Entscheidung M, `checklists/Docs-Demo-Redesign.md`.
- Screenshots mit Beispieldaten für die Veröffentlichung.
