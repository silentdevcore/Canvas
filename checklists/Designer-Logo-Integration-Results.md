# Designer Logo Integration — Ergebnis 2026-12-06

## Umsetzung

Die Benutzerfreigabe für die Integration der ausgewählten Logos ist umgesetzt.
PVAD mit hochgestelltem kleinem e kennzeichnet den allgemeinen Designer; p/s
kennzeichnen die bestehenden PDF-/Tabellenbereiche. Keine technischen Umbenennungen.

- `public/brand/`: 12 transparente Wortmarkenvarianten, drei Kurzzeichen sowie
  Designer-Favicon, ICO und Plattform-Icons. Nur der ausgewählte Runtime-Satz ist
  übernommen, kein komplettes Design-/Druckpaket.
- `src/components/Brand/BrandLogo.tsx`: gemeinsame Komponente mit lokalen Bildpfaden,
  festen Seitenverhältnissen, Hintergrundvarianten und optional dekorativer Darstellung.
- `AppHeader`: e-Wortmarke plus „Designer“; bis 1320 Pixel automatisch e-Kurzzeichen.
  Home-Link und dessen lokalisierter zugänglicher Name bleiben erhalten. Bestehende
  Bereichsnamen bleiben Text. Nachbesserung siehe unten: Kürzel PVADP/PVADS wieder als Text statt p/s-Logo.
- `HubSidebar`: p/s-Wortmarke an der vorhandenen Bereichsüberschrift, ohne zusätzliche
  Logo-Sektion. Der vorhandene Sidebar-Kollaps bleibt bestehen.
- HTML und Manifest verwenden stabile Designer-e-Icons. Alle Manifestfelder außer
  `icons` sind gegenüber HEAD semantisch unverändert, insbesondere Identität,
  App-Rahmenfarbe, Scope, `/open-project`, Dateiendungen und MIME-Zuordnungen.
- Keine Maskable-Zusage, kein automatisches Spiegeln der Logos bei RTL, kein Logo
  in Kundendokumenten, Exporten oder Vorlageninhalten.
- Andere Webanwendungen und allgemeine UI-Farben bleiben außerhalb dieses Einbaus.

## Selbst ausgeführte Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| Designer Jest vollständig | 136 Suiten, 1515 Tests und ein Snapshot bestanden |
| TypeScript | bestanden |
| Produktionsbuild | bestanden; bestehende Chunk-/Importwarnungen |
| Lokale Runtime-Assets im Build | vorhanden |
| Bestehende Manifest-Verträge | unverändert, zusätzlich mit Regressionstest abgesichert |
| Dokumentationschecks | 137 Tests und alle gemeinsamen Checks bestanden |
| Release-/Versionierungstests | 29 Tests bestanden; Version bleibt 1.1.0 |
| Release-Fragmente / Versionssynchronisierung | bestanden |
| Whitespace-Prüfung | bestanden |

Browserprüfung mit synthetischen API-Antworten:

- Erster gezielter Satz (Toolbar, Code-Header und Logo in PDF-/Tabellenbereichen):
  5 bestanden, 1 erwartungsgemäß übersprungen (mobiles visuelles Editing).
- Abschließender erweiteter Logo-Satz: 2 bestanden (Chromium Desktop und Pixel-7-
  Emulation), jeweils PDF- und Tabellenbereich sowie alle sechs Sprachen über
  tatsächlichen Account-Sprachwechsel. `html.lang` und `html.dir` geprüft.
- Desktop-Zwischenbreiten: 680, 720, 768, 1024, 1200 und 1440 Pixel; korrekte
  Wortmarke/Icon-Umschaltung, geladene Bilder und keine horizontale Seitenüberbreite.
- Die Arabic-/RTL-Ansicht und Desktop-/Mobil-Screenshots wurden visuell geprüft.
  Beispiel bei 720 Pixeln: Logo bleibt ungespiegelt und der Header passt.
- Screenshots lokal unter `artifacts/designer-branding/`.

Während der Entwicklung aufgedeckte Punkte sind korrigiert: Der größere Header
benötigt den Kurzzeichen-Wechsel bereits bei 1320 statt 1200 Pixeln. Die mobile
Sprach-Testschleife muss vor dem nächsten Wechsel das Account-Sheet schließen;
Navigation nach der Sprachauswahl erledigt dies und prüft gleichzeitig Persistenz.
Frühere fehlgeschlagene Entwicklungsdurchläufe ersetzen nicht die obigen finalen
Ergebnisse. Die bekannte LivePreview-Unmount-Meldung trat in vorhandenen
Toolbar-/Vorschauabläufen auf und wurde nicht in diese Logoarbeit einbezogen.

## Dokumentation und Release

Asset-Inventar und übergeordnete Marken-Checkliste sind auf den Designer-Teilumfang
aktualisiert. Fachreferenz und Handbuch benötigen durch die reine Artwork-Änderung
keine neuen Bedienanweisungen; die gemeinsame Dokumentationsprüfung bleibt grün.
Release-Fragment: `designer-superscript-branding.json`, Impact **patch**, Komponente
**designer**. Keine eigenmächtige Versionsänderung oder Veröffentlichung.

## Grenzen und separate manuelle Abnahme

- Keine tatsächliche Betriebssystem-Installation, keine OS-Dateizuordnungs-/Launch-
  Abnahme und keine echten Backend-/Native-Tests für diese Logoänderung.
- 200-%-Browserzoom, erzwungene Systemfarben und eine vollständige manuelle
  Screenreader-Abnahme sind nicht als durchgeführt behauptet.
- Helle Designer-Oberfläche und ausgelieferte Vektor-/Icon-Strukturen wurden geprüft;
  keine neue dunkle Anwendungsthematik implementiert. Passende Logoassets sind vorhanden.
- Kein allgemeiner Markenrechts-/Druckfreigabenachweis. Andere Produktflächen und
  frühere offene Fach-/Inventaraufgaben werden nicht pauschal geschlossen.

Keine Commits, kein Push. Vorbestehende uncommittete Code-/Navigationskorrekturen
sind erhalten; dieser Ergebnisbericht ist keine erneute Freigabe sämtlicher
vorbestehender Branch-Änderungen.

## Nachbesserung nach Design-Befund — 2026-12-06

Auf Nutzerentscheidung nach dem Befund in der Design-Datei (Tafel „Logo: Befund zum Einbau“):

- Kopfzeile: nur noch eine Marke (PVADᵉ). Die 58 px breiten PVADᵖ/PVADˢ-Logos in den
  Bereichs-Schaltern sind ersetzt; dort war der hochgestellte Buchstabe etwa 4 px hoch.
  Stattdessen wieder das Text-Kürzel PVADP/PVADS aus dem freigegebenen
  Navigations-Redesign (über 1180 px sichtbar). Ein zwischenzeitliches vollständiges
  Entfernen wurde verworfen, weil die Produktmarke dann am Desktop fehlte.
  Im Telefon-Menü bleibt PVADᵖ/ˢ als Logo an der Bereichsüberschrift.
- App-Rahmenfarbe `theme-color` / `theme_color`: Türkis `#087f73` → Navy `#062D55`.
- `HubSidebar`: Marke über die Eigenschaft `brand="pdf" | "spreadsheet"` statt über den
  Vergleich `title === 'PVADP'`.
- Unverändert bewusst: UI-Orange `#D97706`, 16-px-Favicon.
- 2026-12-07: eigene `maskable`-Icons (192/512, Quelle `public/brand/pvade-maskable.svg`). Navy bis zum Rand,
  P und e vollständig im sicheren Kreis (80 % Durchmesser; gemessen 196,8 von 204,8 px Radius bei 512 px).
  Die bisherigen Icons bleiben `any`. Ein Test liest die PNG-Pixel und prüft den sicheren Kreis
  (Gegenprobe mit dem alten Icon: Radius 282 px, rot).

Prüfungen: TypeScript; neue Jest-Datei `designerLogoPlacement.test.tsx` (4 Tests, Gegenprobe
mit altem Stand: 2 rot); Browser-Logo-Test um „ein Bild in der Kopfzeile, keins in den
Bereichs-Schaltern, Kürzel PVADP/PVADS als Text über 1180 px“ erweitert; Playwright mit Testdaten 101 bestanden, 43 übersprungen.
