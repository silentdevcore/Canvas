# Designer: Integration der freigegebenen PVAD-Logos

Stand: 2026-12-06. **Designer-Integration umgesetzt und automatisiert geprüft; nicht committet.**

Ergebnisse und verbleibende manuelle Abnahme: [Designer-Logo-Integration-Results.md](Designer-Logo-Integration-Results.md).
Die folgende Liste bleibt als ursprünglicher vollständiger Abnahmeplan erhalten;
der Ergebnisbericht unterscheidet durchgeführte Prüfungen von offenen manuellen Punkten.

## Ziel und freigegebene Gestaltung

Die neuen Logos werden in den bestehenden Designer integriert. Kein allgemeines
Layout-Redesign, keine Umbenennung von Produkten oder technischen Kennungen.

- PVAD bleibt in Großbuchstaben; Zusätze **e, p, s sind klein und hochgestellt**.
- P mit Bewegungslinien und A ohne Querstrich bleiben erhalten.
- Navy `#062D55`, Orange `#FF7900`, flache Farben und passende einfarbige Fassungen.
- Freigegebene Quelldateien liegen im Hauptcheckout unter
  `output/pvad-logo/superscript-v2/`. Ältere normal große E/S/P sind Entwurfshistorie.
- Nur ausgewählte Laufzeitdateien in den Designer übernehmen, keine ZIPs,
  Generatorskripte, Druck-PDFs oder sämtliche PNG-Größen ausliefern.

## Vorgeschlagene Zuordnung

| Stelle | Darstellung | Zugänglicher / technischer Name |
| --- | --- | --- |
| Allgemeiner Designer-Header und Startbereich | PVADᵉ | PVADE Designer |
| PDF-Bereich | PVADᵖ als ergänzende Bereichskennzeichnung | PVADP, PDF |
| Tabellenbereich | PVADˢ als ergänzende Bereichskennzeichnung | PVADS, Tabellen |
| Kompakte globale Navigation / allgemeines App-Icon | P mit hochgestelltem e | PVADE Designer |
| Dokument-/Dateitypen, soweit vorhanden | p-/s-Icon zusätzlich zum Dateinamen | .pvadp / .pvads |
| Browser-Favicon und installierte Designer-App | e-Kurzzeichen, appweit stabil | PVADE Designer |

Die Gesamtanwendung behält ein stabiles App-Icon. Bereichswechsel ändern nicht
automatisch die Identität einer installierten Anwendung. Die PDF-/Tabellenlogos
werden an vorhandenen Bereichskennzeichnungen eingesetzt; keine zusätzlichen
Logo-Blöcke in jeder Werkzeugleiste. Die E-Rechnungsansichten bleiben Teil des
PDF-Bereichs, erhalten kein neues zusätzliches Markenlogo.

Die visuelle Schreibweise PVADᵉ ersetzt keine bestehenden IDs, Routen, API-Namen,
Dateiendungen, MIME-Typen, Diagnosecodes, Releasehistorie oder Backendverträge.
Keine pauschale Änderung von `product-metadata/brand.json` erforderlich.

## Schritt 1 — Einbaustellen und Asset-Auswahl festlegen

- [ ] Header in `pvad-designer/src/components/Layout/AppHeader.tsx` aufnehmen:
      aktuell `pvadBrand.displayName` plus „Designer“ im Home-Link.
- [ ] Bereichsnavigation, Sidebar/Telefonmenü und vorhandene Start-/Zustandsseiten
      prüfen; Stellen mit tatsächlich eigenständigem Branding dokumentieren.
- [ ] Vorhandene Stile (`pdf-logo`, Header und kompakte Darstellung), verfügbare
      Breiten und deren Tests aufnehmen.
- [ ] Ausgewählte Master gegen die vom Nutzer bestätigte Vorschau vergleichen.
- [ ] Einbauliste abschließen: globale Wortmarke, bestehende Bereichskennzeichnungen,
      kompakte Darstellung, Favicon und Manifest-Icons.
- [ ] Bestehende uncommittete Code-/Navigationskorrekturen separat erhalten.

**Ergebnis:** Verbindliche Liste der zu ersetzenden Markenstellen und Asset-Dateien.

## Schritt 2 — Laufzeit-Assets und gemeinsame Logo-Komponente

- [ ] Gezielt ausgewählte SVGs unter z. B. `pvad-designer/public/brand/` übernehmen.
- [ ] Farb-, Weiß/Orange- und einfarbige Varianten nach tatsächlichem Bedarf wählen;
      transparente SVGs für vorhandene Hintergründe bevorzugen.
- [ ] Gemeinsame Komponente, z. B. `BrandLogo`, mit expliziter Marke
      `designer | pdf | spreadsheet`, Darstellung `wordmark | icon` und Hintergrundvariante.
- [ ] Natürliche Seitenverhältnisse verwenden; die hochgestellten Zeichen dürfen
      durch Höhe, `overflow` oder falsche Bildausschnitte nicht abgeschnitten werden.
- [ ] Abmessungen vorgeben, damit beim Laden keine Layoutsprünge entstehen.
- [ ] Beschriftung entweder am Link/Container oder am Bild vergeben, keine doppelte
      Screenreader-Ansage. Dekorative Wiederholungen mit leerem Alternativtext.
- [ ] Keine externe Schrift, kein externer Bilddienst, keine eingebetteten Skripte.

**Ergebnis:** Wiederverwendbare Logo-Darstellung und kleiner, klarer Asset-Satz.

## Schritt 3 — Header, Bereiche und kompakte Ansichten integrieren

- [ ] Im allgemeinen AppHeader die Text-Wortmarke durch PVADᵉ ersetzen und den
      Zusatz „Designer“ lesbar erhalten; Home-Ziel und zugänglicher Name bleiben korrekt.
- [ ] PDF-/Tabellenkennzeichnungen an den in Schritt 1 bestimmten Stellen durch
      PVADᵖ/PVADˢ ergänzen oder ersetzen; Bereichsnamen bleiben verständlich.
- [ ] In schmalen Headern gezielt auf das Kurzzeichen wechseln, bevor Suche,
      Navigation, Profil oder Dokumenttitel verdrängt werden.
- [ ] Vorhandene Header-Hintergründe mit der passenden Logovariante bedienen.
      Logo-Farben allein rechtfertigen keine globale Änderung der UI-Farben.
- [ ] Kleine Produktzusätze sind bei 16 Pixeln eingeschränkt lesbar: an solchen
      Stellen einen lesbaren Namen/Tooltip beibehalten, nicht nur den Zusatz verwenden.
- [ ] Keine Logos automatisch in Kundendokumente, PDF-Ausgaben, Vorlagen,
      Tabelleninhalte oder Wasserzeichen einfügen.

**Ergebnis:** Konsistente Logos ohne Änderung der Arbeitsabläufe und Dokumentinhalte.

## Schritt 4 — Browser- und installierbare App-Assets

- [ ] `pvad-designer/index.html`: SVG-/ICO-Favicon und Apple-Touch-Icon verknüpfen.
- [ ] `pvad-designer/public/manifest.webmanifest`: bestehende Icon-Einträge durch
      passende 192-/512-Pixel-e-Icons ersetzen; benötigte Dateien separat übernehmen.
- [ ] `theme_color` in HTML und Manifest konsistent prüfen. Nur die App-Rahmenfarbe
      bei Bedarf gezielt anpassen; keine unbeauftragte globale Farbüberarbeitung.
- [ ] `id`, `name`, `short_name`, `start_url`, `scope`, `display`, `launch_handler`
      und insbesondere `file_handlers` erhalten.
- [ ] Dateiendungen `.pvadp` / `.pvads`, MIME-Typen und `/open-project` bleiben intakt.
- [ ] Vorbereitete Logo-Paket-Manifeste nicht über das vorhandene App-Manifest kopieren.
- [ ] Plattformquelle ohne vorweggenommene Rundmaske nutzen; kein `maskable` deklarieren,
      solange Positionierung und sichere Innenfläche dafür nicht geprüft wurden.
- [ ] Cache-/Aktualisierungsverhalten prüfen; neue Assetnamen müssen im Build erreichbar sein.

**Ergebnis:** Neues Browser-/App-Branding ohne Verlust der Projekt-Dateizuordnungen.

## Schritt 5 — Visuelle und zugängliche Abnahme

- [ ] Desktop, kompakter Header und Telefonansicht prüfen, insbesondere die
      bestehenden Übergänge bei 680/768 Pixeln und lange Dokumenttitel.
- [ ] PDF-Designer, Code-Workspace, Vorschau, PDF-Viewer, Tabellen und E-Rechnungen
      auf verdeckte Bedienelemente, unbeabsichtigte Logo-Dopplungen und abgeschnittene Zusätze prüfen.
- [ ] Helle und vorhandene dunkle Hintergründe, 200 % Zoom und Tastaturfokus prüfen.
- [ ] Alle sechs Sprachen berücksichtigen; Arabisch/RTL spiegelt das Logo selbst nicht.
- [ ] Favicon bei 16/32/48 Pixeln und App-Icons bei 192/512 Pixeln ansehen.
- [ ] Referenzbilder für die wesentlichen Einbaustellen als Review-Artefakte festhalten.
- [ ] Desktop-Installation/Dateiöffnung nur als geprüft melden, wenn tatsächlich
      ausgeführt; ein Manifest-Strukturtest ersetzt diesen Nachweis nicht.

**Ergebnis:** Reviewbare Ansichten mit dokumentierten tatsächlichen Prüfgrenzen.

## Schritt 6 — Angemessene Regressionstests und Build-Prüfung

- [ ] Bestehende Branding-/Layouttests anpassen, soweit deren Erwartungen geändert werden.
- [ ] Gezielt prüfen: korrekte Marken-/Variantenwahl, zugänglicher Name/Home-Link,
      unveränderte Manifest-Dateizuordnungen und erreichbare Build-Assets.
- [ ] Vorhandene Browserfälle für Header-/Bereichsnavigation verwenden; nur für
      bisher ungesicherte relevante Logo-/Layoutfälle ergänzen.
- [ ] TypeScript-Prüfung und Produktionsbuild ausführen; relevante bestehende Tests laufen lassen.
- [ ] Dokumentationsauswirkungen prüfen. Bei erfassten Quelländerungen Inventar und
      Zuordnung kontrolliert aktualisieren, historische Nachweise nicht umschreiben.
- [ ] `git diff --check`; keine ausgelieferten Assetpfade außerhalb des Repositorys.
- [ ] Bestehende offene Fehler getrennt von neuen Branding-Regressionen berichten.

**Ergebnis:** Geprüfter Einbau mit nachvollziehbaren Testergebnissen und offenen Plattformprüfungen.

## Schritt 7 — Dokumentation und Übergabe

- [ ] Asset-Inventar und den bestehenden Plan `PVAD.Brand-And-Logo-System.md`
      um die hier integrierte Designer-Teilmenge ergänzen; keine globale Markenfreigabe behaupten.
- [ ] Gewählte Dateien, Einsatzorte, Mindestgrößen und Cache-Hinweise dokumentieren.
- [ ] Passenden Release-Fragment-Eintrag über den Repository-Workflow erstellen;
      Produktversion und veröffentlichtes Release-Manifest nicht eigenmächtig ändern.
- [ ] Gesamtdiff unabhängig reviewen; nur nach ausdrücklichem Auftrag committen/pushen.

**Ergebnis:** Abgeschlossene, dokumentierte Designer-Integration.

## Ausdrücklich außerhalb dieses Plans

Company-, Account-, Admin-, Documentation- und Demo-Webseiten, SDK-/CLI-Packaging,
Betriebssystem-Dateitypzuordnungen außerhalb der bestehenden Designer-PWA,
Installer-/Store-Veröffentlichungen, neue Farbthemen und eine rechtliche Markenfreigabe.
Diese Integration erfordert weder Cloud-Anbieter noch neue Lizenz-/Signierschlüssel.
