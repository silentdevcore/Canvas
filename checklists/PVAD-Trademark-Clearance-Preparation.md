# Markenprüfung PVAD – Vorbereitung für die anwaltliche Prüfung

Stand: 2026-12-07. Diese Unterlage ist **keine Rechtsberatung und kein Prüfergebnis**. Sie sammelt, was eine
Markenanwältin oder ein Markenanwalt für eine Verfügbarkeits- und Kollisionsprüfung braucht. Es wurde
bewusst **keine** Recherche in Registern oder Suchmaschinen durchgeführt (Produktname nicht an externe
Dienste gegeben). Entscheidungen über Anmeldung, Länder und Budget trifft der Nutzer.

## 1. Zu prüfende Zeichen

| Nr. | Zeichen | Art | Verwendung |
|---|---|---|---|
| 1 | PVAD | Wortmarke | Technischer Plattformname, Namensbestandteil aller Produkte |
| 2 | PVADE | Wortmarke | Marktname der Plattform/Engine, App-Name „PVADE Designer“, Websites |
| 3 | PVADP | Wortmarke | PDF-Produkt, Dateiendung `.pvadp`, MIME `application/vnd.pvad.pvadp+zip` |
| 4 | PVADS | Wortmarke | Tabellen-Produkt, Dateiendung `.pvads`, MIME `application/vnd.pvad.pvads+zip` |
| 5 | PVADᵉ / PVADᵖ / PVADˢ | Wort-/Bildmarke | Wortmarke mit hochgestelltem Kleinbuchstaben; P mit Bewegungslinien, A ohne Querstrich |
| 6 | P-Kurzzeichen mit hochgestelltem e/p/s | Bildmarke | App-Symbol, Favicon, Dateisymbole |

Langform laut `product-metadata/brand.json`: „Platform for Visualization & Automation of Documents - Engine“ (beschreibend,
eher nicht schutzfähig, aber für die Gesamtwirkung relevant). Claim: „Create. Visualize. Automate.“

Vektordateien für die Bildmarke: `output/pvad-logo/superscript-v2/svg/` (Hauptcheckout), Laufzeitkopien
`pvad-designer/public/brand/`. Farben: Navy `#062D55`, Orange `#FF7900` (Schutz auch in Schwarz-Weiß prüfen lassen).

## 2. Waren und Dienstleistungen (Vorschlag zur Abstimmung)

- **Klasse 9**: herunterladbare Software und Programmbibliotheken (SDK) zur Erstellung, Bearbeitung,
  Prüfung und Umwandlung von PDF- und Tabellendokumenten; Desktop-Anwendung.
- **Klasse 42**: Software as a Service, Plattform als Dienstleistung (PaaS) für Dokumenterstellung und
  -automatisierung; Bereitstellung von Programmierschnittstellen (API); Softwareentwicklung.
- Zu klären: **Klasse 35** (Lizenzverwaltung, Abonnements?), **Klasse 41** (Dokumentation, Schulungen?),
  **Klasse 16** nur bei Druckerzeugnissen.

## 3. Gebiete (Entscheidung des Nutzers)

- Deutschland (DPMA) und/oder Europäische Union (EUIPO, Unionsmarke).
- Weitere Märkte nur nach Vertriebsplan (z. B. USA/USPTO, Schweiz, UK) – ggf. über WIPO/Madrid.

## 4. Was die Prüfung klären soll

- [ ] Identische und ähnliche ältere Marken zu PVAD/PVADE/PVADP/PVADS in den Klassen oben
      (Schreibweise, Klang: „P-V-A-D“, „pevad“; Varianten wie PVAT, PBAD, PVA-D).
- [ ] Ähnliche Bildmarken: Buchstabe P mit Geschwindigkeits-/Bewegungslinien, hochgestellte Zusätze
      (Wiener Klassifikation für Buchstaben/Linien durch die Prüfenden bestimmen lassen).
- [ ] Schutzfähigkeit von Buchstabenfolgen (4–5 Buchstaben ohne Wortsinn) und der Produktzusätze E/P/S.
- [ ] Ob eine Dachmarke (PVAD/PVADE) plus Bildmarke ausreicht oder PVADP/PVADS eigene Anmeldungen brauchen.
- [ ] Firmennamen, Domains und App-Store-/Paketnamen (npm, NuGet) mit gleicher Zeichenfolge.
- [ ] Risiken durch die bereits genutzten technischen Kennungen (Dateiendungen, MIME-Typen, Paketnamen) –
      diese sind im Produkt fest verankert und wären bei einem Konflikt aufwendig zu ändern.
- [ ] Empfehlung: Anmeldung als Wortmarke, Bildmarke oder beides; Reihenfolge und Kosten.

## 5. Unterlagen für das Erstgespräch

- Diese Datei, `product-metadata/brand.json`, die Logo-Vorschau
  `output/pvad-logo/superscript-v2/vorschau/uebersicht.png` und die Design-Tafel „Logo: alle Formate“.
- Erste Benutzung: Datum des ersten öffentlichen Einsatzes von PVADE/PVADP/PVADS (vom Nutzer zu ergänzen).
- Geplante Märkte und Vertriebswege (vom Nutzer zu ergänzen).

## 6. Bis zur Freigabe

- Logo und Namen nicht in Werbung, Store-Einträgen oder Druck verwenden, die schwer zurückzunehmen sind.
- Kein ®-Zeichen; ™ nur nach anwaltlicher Empfehlung.
- Bestehende Hinweise bleiben gültig: `docs/pvad-brand-asset-inventory.md` („trademark clearance not included“),
  `checklists/PVAD.Brand-And-Logo-System.md` (offener Punkt „Commission trademark and company-name clearance“).
