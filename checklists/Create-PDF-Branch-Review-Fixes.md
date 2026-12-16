# Create-PDF-Branch: Review-Befunde R1–R7 beheben und Integration vorbereiten

Stand: 2026-12-15. Auftrag: `checklists/AI-Handoff-Create-PDF-Branch-Review.md`.
Nachträge aus dem Re-Review (`checklists/AI-Handoff-Create-PDF-ReReview.md`): Abschnitt „Re-Review N1–N5“ am Ende;
ältere Zeilen behalten ihren damaligen Stand und tragen datierte Korrekturhinweise.
Nichts committet, gepusht, gemergt oder veröffentlicht.

## Ausgangslage

- [x] Feature-Worktree `.worktrees/create-pdf-workspace-redesign`, HEAD `874c8f19`, vor Beginn sauber
      (außer Handoff und dessen Fragment, beide erhalten).
- [x] `develop` = `48ebc511` (#223), darunter `930c3898` (#220) und `9cbaade9` (#218).
- [x] Befund: der Baum von `784ca963` ist identisch mit `9cbaade9` (#218 ist dieser Stand als Squash).
      Neu gegenüber `develop` sind nur die 11 Commits `784ca963..874c8f19` (Try PVADE, W15–W19, Dunkelmodus, F).

## R1 – Integration (vorbereitet, nicht committet)

- [x] Strategie: nur die 11 neuen Commits als Patch auf `develop` übertragen statt historischem Merge.
      Simulation: 4 Konflikte statt 168.
- [x] Integrations-Worktree `.worktrees/create-pdf-integration` (detached auf `develop`, kein Branch, kein Commit).
- [x] Konflikte gelöst:
  - `websites/PVAD.Documentation/src/main.js`: beide Importe (`pvadVersion` aus develop, `demoRoute` aus dem Feature).
  - `product-metadata/documentation-maintenance.json`: semantischer Drei-Wege-Merge je Aufgabe (Basis `784ca963`);
    Nachweise vereinigt, nur Quell-Fingerabdrücke kollidierten; danach Fingerabdrücke auf den integrierten Stand
    und je verifizierter Aufgabe ein neuer Integrationsnachweis (Doku-Tests 80/80).
  - `checklists/documentation-inventory/{current,allocation}.json`: neu erzeugt.
  - 78 Handbuch-Themen (`docs/content/topics/*`): Hash der integrierten `docs.json`, Inhalt unverändert
    (außer der neuen Anleitung in `saving-versions-and-pdf-workflows`).
  - `handbook-content.test.js`: 60 Schritte (develop +1 Bildanalyse-Hinweis, Feature +1 Verlassen-Hinweis).
- [x] Konfliktgruppen des Handoffs (168 Dateien aus Lizenzierung/Trust, PDF-Schriften/Schwärzung, Konverter/Importer,
      CI, Dokumentation/Übersetzungen, Release-Metadaten, Websites) stammen aus der Squash-Historie von #218 und sind
      inhaltlich schon auf `develop`. Neu übertragen und ohne Konflikt eingespielt:
  - PDF-Schriften/Schwärzung: `994b6542` (Schwärzung mit eingebetteten Schriften).
  - Konverter/Importer: `13c1316b` (Signatur, DOCX-Layout), `f903fdc9` (Spreadsheet, iText-7-Ausgabe),
    `a1efd0dc` (arabische Textextraktion), `d93a1487` (lange Tabellen).
  - CI: `0b7b88f4` (Demo- und Beispieltests).
  - Websites: vor allem `websites/PVAD.Demo` (125 Dateien), `tools/demo-samples`, Links aus Doku/Firma.
  - Konflikte gab es nur bei Dokumentation (`main.js`, Pflegeregister, Inventar) und den Handbuch-Hashes.
- [x] Abhängigkeiten (§9): `dotnet list package --vulnerable --include-transitive` im Integrationsbaum: alle 113 Projekte
      ohne anfällige Pakete. Die NU1902/NU1903-Warnungen des Reviews sind durch das Servicing auf `develop` behoben.
      Kein Exploitability-Audit.
- [x] Erhalten: .NET-Servicing (Runtime-Untergrenze 10.0.16), Entfernung des ImageAnalysis-Importers (nicht
      wiederbelebt), veröffentlichte Release-Einträge (`pvad-releases.json` unverändert), VERSION 2.0.0.
- [x] Native Tests im Integrationsbaum (lokal nur Runtime 10.0.8, daher `-p:RuntimeFrameworkVersion=10.0.8`):
      Core 176/176, Export 242/242, iText7 29/29, Spreadsheet 15/15, Importer 737/737, FileImporter 30/30,
      Infrastructure.Pdf 82/82, Persistence mit PostgreSQL 13/13, Api MigrationApproval mit PostgreSQL 15/15,
      Api.Tests gesamt 1487 bestanden / 4 fehlgeschlagen / 106 übersprungen.
  - Korrektur 2026-12-15 (Re-Review): „lokal nur Runtime 10.0.8“ ist veraltet. Installiert sind jetzt SDK 10.0.405 und
    Runtime 10.0.16 (`dotnet --list-sdks/--list-runtimes`). Die Zahlen oben stammen aus Läufen mit Override und sind
    kein Nachweis auf der Runtime-Untergrenze; Läufe ohne Override stehen im Abschnitt „Re-Review“.
- [x] Playwright im Integrationsbaum: `playwright.sites.config.ts` 113 bestanden / 5 übersprungen;
      `playwright.account-policy.config.ts` zuerst 85 / 18 fehlgeschlagen / 45 übersprungen. Ursache: develop (#220)
      zeigt ein Release-Sync-Warnbanner, wenn der Server-Release-Feed nicht zum Build passt; der Mock der Spezifikation
      lieferte `releases: []` (auf develop identisch). Der Mock liefert jetzt den gemeinsamen Eintrag aus
      `product-metadata/pvad-releases.json`, alle Versionen gelesen. Danach 103 bestanden / 45 übersprungen.
- [ ] Die 4 Api-Fehlschläge sind nicht integrationsbedingt:
  - `DotnetDependencyAlignmentTests.Git_build_task_…` ruft `dotnet msbuild` mit dem gepinnten SDK 10.0.405 auf,
    das lokal fehlt.
  - 3 × `ImageConversionControllerTests.ConvertImageToPdf_*` (400 statt 200) schlagen identisch auf
    unverändertem `develop` fehl (Export von `develop`, gleiche Laufzeit-Überschreibung).
  - Nachweis auf Runtime 10.0.16 / SDK 10.0.405 fehlt.
  - Korrektur 2026-12-15: Der SDK-Fehler tritt mit SDK 10.0.405 nicht mehr auf. Ursache der 400 bei den drei
    Bildtests ermittelt (siehe „Re-Review → Bildkonvertierung“): fehlende native OCR-Bibliotheken für macOS arm64;
    auf unverändertem `develop` mit derselben Toolchain identisch. Weiterhin rot, keine Integrationsregression.
- [ ] Beispiel-Manifest `websites/PVAD.Demo/public/examples/try/manifest.json` trägt noch Engine 1.1.0 und den
      Feature-Commit; nach dem Integrations-Commit mit `node tools/demo-samples/generate.mjs` neu erzeugen
      (`samples.test.mjs` 11/12 bis dahin).
- [ ] `pvad-version validate-change --base-ref develop` wertet nur Commits aus; nach dem Commit erneut prüfen.
- [ ] Integrations-Commit/Branch/PR: nur auf ausdrücklichen Auftrag.

## R2 – Kein stiller Datenverlust beim Verlassen

- [x] Bestätigt: „Zurück zur Galerie“ leerte das Dokument sofort; auch bei Auto-Save gingen Änderungen der letzten
      zwei Sekunden verloren; Router-Navigation war ungeschützt.
- [x] `useLeaveGuard` (`components/Editor/LeaveGuard.tsx`): Speichern und verlassen / Änderungen verwerfen / Bleiben;
      Auto-Save speichert erst still, Dialog nur bei Fehler; Speichern verlässt erst nach Server-Bestätigung.
- [x] Router-Blocker (Header-Links, Seitenleiste, Browser-Zurück); Designer auf Data-Router umgestellt (`main.tsx`).
- [x] Auch „Projekt öffnen“ (ersetzt das Dokument) und „Code → Galerie“ laufen durch den Schutz.
- [x] Neues unverändertes Dokument fragt nicht; Code-Entwurfs-Wiederherstellung unverändert; keine neue Speicherung.
- [x] Texte in sechs Sprachen; Tests `leaveGuard.test.tsx` (6), Browserfall „Create PDF: leaving with unsaved changes …“.

## R3 – Gemeinsame Elemente durch die Datenpipeline

- [x] Bestätigt (Kopf/Fuß zeigten `{{customer}}`).
- [x] `DesignLayoutPlanner`: gemeinsame Elemente je Seite durch `ExpandRepeats` (eigene Klone je Seite).
- [x] Tests: Core (Seiten, Fallback, Wiederholtabellen, Diagnose), Word-Export mit zwei Seiten.
- [ ] Grenze: `VisibleExpression` wertet der Planer weder für Seiten- noch für gemeinsame Elemente aus (gleichwertig).

## R4 – Kalenderdaten zeitzonenfest

- [x] Bestätigt (Los Angeles: 13.03. statt 14.03.).
- [x] `parseDateValue`: `YYYY-MM-DD` als lokaler Kalendertag; Werte mit Uhrzeit wie bisher (lokale Lesart wie Server).
- [x] Auch Schema-Typprüfung und Beispieldaten („heute“ lokal statt UTC).
- [x] `npm run test:time-zones`: UTC, Berlin, Los Angeles, Kiritimati (UTC+14), Sommerzeitgrenzen.

## R5 – iText-7-Kontrollfluss

- [x] Bestätigt (frühes Return übersprang `Save`).
- [x] Frühe Austritte (return/throw) → `try { … } finally { document.Save(…) }`, mehrere Dokumente verschachtelt in
      umgekehrter Reihenfolge; lineare Methoden unverändert.
      Korrektur 2026-12-15 (N3): „lineare Methoden unverändert“ gilt nur noch für Methoden ohne mögliche Ausnahme.
      Sobald Code zwischen Anlegen und Speichern werfen kann (Aufrufe, `new`, Indexzugriff), sichert jetzt ein
      finally das Speichern. Das ändert auch das Demo-Beispiel `itext7.after.cs` (try/finally, Info 021), sobald
      die Muster nach einem autorisierten Commit neu erzeugt werden.
- [x] Gleiche Variablennamen in verschiedenen Methoden getrennt (Gültigkeitsbereich je Methode/Lambda).
- [x] Zweites Dokument im selben Bereich bekommt eigene Seitenvariable (vorher doppelte `page`).
- [x] Top-Level-Anweisungen mit frühem Austritt: Warnung `CANMIGITEXT020`.
      Nachtrag 2026-12-15 (N2/N3): Top-Level wird jetzt ebenfalls mit try/finally gesichert; `CANMIGITEXT020` ist nur
      noch der Rückfall, wenn lokale Funktionen nicht konfliktfrei platziert werden können.
- [x] Tests mit echter Kompilierung des erzeugten Codes (6 neu, 29/29).

## R6 – Migration-Anträge atomar

- [x] `Status` als Concurrency-Token: Verlierer bekommt 409; Berechtigung, Audit und Benachrichtigung entfallen mit.
- [x] Eindeutiger offener Antrag je Organisation/Capability/Provider (gefilterter Unique-Index); paralleles Anlegen
      liefert den bestehenden Antrag.
- [x] Migration `EnforceOneOpenMigrationApprovalRequest`: ältere Duplikate werden nicht gelöscht, sondern mit Notiz
      geschlossen (frühester bleibt offen).
- [x] Tests auf echtem PostgreSQL 17 (Testcontainers) mit unabhängigen DbContexts, plus Upgrade mit Duplikaten.

## R7 – Word-Nullfall

- [x] `DesignDataLanguage.ForLanguage` und `ValidateData` behandeln fehlende Seiten/Elemente.
- [x] Export-Suite 242/242 (vorher 240/241), Core-Test für null Seiten/Elemente/gemeinsame Elemente mit Override.

## Kleine Punkte

- [x] `FONT_FAMILIES` ohne Duplikate (Arial Narrow, Source Code Pro), Test `fontCatalog.test.ts`.
- [x] Release-Fragmente: `designer-leave-unsaved-changes`, `data-binding-shared-elements`, `word-export-empty-design`,
      `data-binding-calendar-dates`, `itext7-migration-early-exits`, `migration-approval-concurrent-decisions`,
      `designer-font-list-duplicates`.
- [x] Designer-Referenz und Handbuch (sechs Sprachen): Verlassen mit ungespeicherten Änderungen.
- [x] `Datenbindung-Konzept.md`: vier später umgesetzte Punkte mit Testnachweis abgehakt.

## Offene Arbeiten (Abschnitt 8)

Tatsächlich fehlend (im freigegebenen Plan, Entwurf/Freigabe nach Arbeitsweise nötig):
- [ ] Kontextmenü (Rechtsklick) im Ebenenbaum (`Create-PDF-UI-Verbesserungen.md`).
- [ ] Einfügestelle in der Seitenleiste beim Ziehen von Seitenvorlagen.
- [ ] Datenbindung: SDK-Beispiele, Prüfung aller Beispieldatensätze (statt nur des aktiven).
      Korrektur 2026-12-15 (N5): Feld umbenennen/Typ ändern in der Leiste und JSON-Schema-Import waren hier fälschlich
      als fehlend geführt; sie sind seit Phase 4 umgesetzt (`DataSourcePanel.tsx`, `renameDataField` mit Undo,
      `fieldsFromJsonSchema`), Nachweis `dataBindingSchema.test.ts` 6/6 in beiden Worktrees.
- [ ] Tabellen-Einstellungen zweispaltig, Breite und Ausrichtung je Spalte in einer Zeile: weiterhin zwei getrennte
      Blöcke in `SimplePvadSurface.tsx` (Ausrichtung, dann Breiten).
- [ ] Demo-Codepakete: echte Paket-/API-Angaben nur aus dokumentierter Quelle; keine erfundenen IDs oder Versionen.
- [ ] Refactoring-Kandidaten (`SimplePvadSurface.tsx`, `MigrationsPage.tsx`, Admin `main.js`): bewusst nicht mit den
      Fehlerkorrekturen vermischt.

Dokumentation (§8):
- [x] `pvad-docs report`: Feature 18 verified / 7 review-required / 3 open (wie im Handoff); Integration
      19 / 8 / 3 (develop bringt `platform-servicing-2-0-0` mit). Die review-required-Aufgaben bleiben offen, bis ein
      fachlicher Review gegen die zusammengeführten Quellen vorliegt; kein Schließen allein wegen frischer Hashes.
- [x] `pvad-docs audit --base develop` im Integrationsbaum: 344 Änderungen, 1 nicht zugeordnet:
      `pvad-designer/src/main.tsx`. Nicht-Auswirkung: reine Router-Umstellung (Data-Router für den Verlassen-Schutz),
      keine sichtbare Funktion für sich; die sichtbare Wirkung (Dialog beim Verlassen) ist in
      `saving-versions-and-pdf-workflows` und der Designer-Referenz `document-ops` beschrieben. Der Audit bleibt
      deshalb mit Exit 1, bis ein Reviewer eine Zuordnung ergänzt oder diese Begründung annimmt.
      Nachtrag 2026-12-15: nach den Re-Review-Korrekturen 353 Änderungen (Re-Review zählte 345), weiterhin nur
      `pvad-designer/src/main.tsx` nicht zugeordnet, Exit 1 aus demselben Grund.
- [x] `Documentation-Final-Acceptance.md` (Stand 2026-12-05) um einen datierten Nachtrag ergänzt; historische Aussagen
      unverändert.

Schon umgesetzt, veraltet dokumentiert: siehe die abgehakten Punkte in `Datenbindung-Konzept.md`.

Bewusst zurückgestellt: Area/Circle als Container, Backend für eigene Inhaltsbausteine, Formate als Kacheln,
Cloudanbieter/Produktionsschlüssel, breite Tabellen/PageSetup, Import-Textboxbreiten (W17).

Extern blockiert / eigene Nachweise: verbundener Lauf mit echter API/PostgreSQL und synthetischen Konten,
authentifizierter mehrsprachiger Renderlauf, Firefox (lokaler Startfehler), NPOI-Rechtsprüfung,
Lauf auf der gepinnten Runtime 10.0.16 / SDK 10.0.405 (lokal nur 10.0.8 / 10.0.300).
Korrektur 2026-12-15: Toolchain inzwischen installiert (SDK 10.0.405 / Runtime 10.0.16); Läufe ohne Override im
Abschnitt „Re-Review“. Native OCR-Bibliotheken für macOS arm64 fehlen weiterhin (externer Blocker).

## Re-Review N1–N5 (2026-12-15)

Auftrag: `checklists/AI-Handoff-Create-PDF-ReReview.md`. Toolchain: SDK 10.0.405, Runtime 10.0.16 (dotnetup), ohne
Runtime-Override. Nichts committet. Korrekturen in beiden Worktrees; Integrationsstand ist führend.

- [x] Archivieren (zurückgenommener Befund): Button bleibt bei `autosaveState !== 'saved'` deaktiviert, unverändert;
      jetzt als Regression im Browserfall abgesichert. Datierter Korrekturhinweis in
      `artifacts/reviews/rereview/REVIEW.md` (lokal, ignoriert).
- [x] N1 – Abmelden/Organisationswechsel: Ursache: `DesignerUserMenu` änderte zuerst die Serversitzung, der
      Router-Blocker griff nicht. Korrektur: `sessionLeave.ts` (Registrierung des Verlassen-Schutzes); das Menü fragt
      vor dem API-Aufruf, bei „Bleiben“ geschieht nichts; nach erfolgreicher Sitzungsänderung kein zweiter
      beforeunload-Dialog. Regression: `leaveGuard.test.tsx` (+4, Reihenfolge Speichern → Wechsel), Browserfall
      „Create PDF: sign-out and organization switch …“ (Anfragefolge `[]` → `logout` → `logout, save, switch`).
      Grenze: nur Desktop-Browser; mobil per Konfiguration übersprungen.
- [x] N2/N3 – iText-Lebensdauer: Ursache: lokale Funktionen verloren eingefangene Variablen; Ausnahmen aus Aufrufen
      übersprangen `Save`. Korrektur: `IText7Migration` platziert lokale Funktionen nach Nutzung in/nach dem try,
      sichert jeden möglichen Ausnahmepfad mit finally (auch Top-Level), ersetzt `Close()` einfacher Dokumente an
      derselben Stelle durch `Save`, meldet nie geschlossene Dokumente (`CANMIGITEXT022`) und Konflikte (`020`).
      Regression: `IText7MigrationRuntimeTests` (9, erzeugter Code wird kompiliert und ausgeführt, auch mit echtem
      `PVAD.Pdf`), angepasste Lifetime-Tests; iText 38/38. Reviewer-Probe erzeugt finally ohne Compilerfehler.
      Grenze: statische Analyse; nicht migrierte Aufrufe auf dem Dokument zählen nicht als Ausnahmequelle.
- [x] N4 – Anlegen gegen gleichzeitige Entscheidung: Ursache: nach Unique-Konflikt suchte `Create` einen offenen
      Antrag, der inzwischen entschieden war → „Sequence contains no elements“ (500). Korrektur: neuester Antrag;
      offen/genehmigt/abgelehnt → dessen Stand, zurückgezogen → 409 mit Erklärung. Regression: PostgreSQL-Test mit
      Interceptor (genehmigt, abgelehnt, zurückgezogen); Gegenprobe mit altem Code rot. MigrationApproval 16/16 auf
      PostgreSQL 17 (Testcontainers) in beiden Worktrees.
- [x] N5 – Protokoll: Feldumbenennung/Typ/JSON-Schema als vorhanden eingeordnet (oben und `Datenbindung-Konzept.md`),
      Toolchain-, R5- und Audit-Angaben mit datierten Korrekturen versehen. Offen bleiben SDK-Beispiele und
      Prüfung aller Beispieldatensätze.
- [x] Doku: Verlassen-Anleitung um Abmelden/Organisationswechsel ergänzt (Designer-Referenz und Handbuch, sechs
      Sprachen); Themen-Hashes, Importe, Inventar neu erzeugt; je Aufgabe neue Quell-Fingerabdrücke und ein neuer
      Nachweis, alte Nachweise unverändert (geprüft).
- [x] Release-Fragmente angepasst (`designer-leave-unsaved-changes`, `itext7-migration-early-exits`,
      `migration-approval-concurrent-decisions`), neu `image-ocr-missing-native-libraries`.

### Bildkonvertierung (3 Api-Tests, weiterhin rot)

- [x] Ursache: Antwort-Body zeigte nur „Exception has been thrown by the target of an invocation.“; darunter
      `DllNotFoundException: libleptonica-1.82.0.dylib … x64`. Die Worktrees haben keine lokalen OCR-Bibliotheken,
      vorhanden sind nur x64-Dateien im Hauptcheckout; der Prozess läuft arm64.
- [x] Gegenprobe: unveränderter `develop` (git-archive-Export) mit derselben Toolchain: identisch 32/3/35.
- [x] Korrektur der Diagnose: `EmbeddedTesseractOcrEngine` erkennt die fehlende Bibliothek auch eingewickelt in
      TargetInvocation/TypeInitialization; die API meldet „OCR native binaries could not be loaded …“.
      Tests `OcrNativeDependencyDiagnosticsTests` (3). Erwartungen der Api-Tests unverändert.
- [ ] Externer Blocker: macOS-arm64-OCR-Paket fehlt (`src/Importing/PVAD.FileImporter.ImageOcr/native/README.md`).
      Hinweis: drei ImageOcr-Tests kehren bei fehlenden Bibliotheken bewusst früh zurück (develop-Design) und sind
      daher kein OCR-Nachweis.

### Demo-Manifest

- [ ] `websites/PVAD.Demo/public/examples/try/manifest.json` bleibt Engine 1.1.0 / `5cafacd4`. Neu erzeugen erst nach
      autorisiertem Commit. Eine versehentliche Erzeugung am 2026-12-15 (`generate.mjs --help` führt den Generator
      aus) wurde aus dem Index zurückgeholt; sie zeigte Engine 2.0.0 / `48ebc511` und das geänderte
      `itext7.after.cs` (try/finally, Info 021). `samples.test.mjs` bleibt bis zur Neuerzeugung 11/12.

### Nachweise (jeweiliger Worktree, ungecommitteter Stand)

Integration (`.worktrees/create-pdf-integration`, develop 48ebc511, VERSION 2.0.0):
- Core 176/176, Export 242/242, iText 38/38, Spreadsheet 15/15, Importer 737/737, FileImporter 30/30, ImageOcr 114/114,
  Infrastructure.Pdf 82/82, Persistence mit PostgreSQL 13/13, MigrationApproval mit PostgreSQL 16/16.
- Api.Tests gesamt: 1488 bestanden / 3 fehlgeschlagen (die drei Bildtests) / 107 übersprungen; SDK-Test jetzt grün.
- Designer: Typecheck grün; Jest 1568/1568 (ein Lauf unter Last parallel zu nativen Tests hatte 1 Fehlschlag,
  Wiederholung grün; Test nicht identifiziert); Zeitzonen 4 × 17/17.
- Playwright account-policy 104 bestanden / 46 übersprungen; sites 113 / 5 übersprungen.
- Doku: Tests 80/80, `pvad-docs check` 176/176, Report 19 verified / 8 review-required / 3 open,
  Audit 353 Änderungen / 1 nicht zugeordnet (Exit 1, s. o.). `pvad-version check`: 2.0.0 release-ready.

Feature (`.worktrees/create-pdf-workspace-redesign`, HEAD 874c8f19, VERSION 1.1.0):
- Core 176/176, Export 242/242, iText 38/38, ImageOcr 107/107, MigrationApproval mit PostgreSQL 16/16.
- Designer: Typecheck grün; Jest 1566/1566 (wie oben: ein Lauf unter Last mit 1 Fehlschlag, Wiederholung grün);
  Zeitzonen 4 × 17/17.
- Doku: Tests 79/79, `pvad-docs check` 174/174, Report 18 / 7 / 3. `pvad-version check`: 1.1.0 release-ready.
- Kein Playwright- und kein vollständiger Api-Lauf in diesem Worktree.

`validate-change` wertet nur Commits aus; nach einem autorisierten Commit erneut ausführen.

## Viertes Review F1–F3 (2026-12-16)

Auftrag: Abschnitt „Aktueller Auftrag — 2026-12-16“ in `checklists/AI-Handoff-Create-PDF-ReReview.md`. N1–N5 nicht neu
implementiert. Toolchain SDK 10.0.405 / Runtime 10.0.16 ohne Override. Nichts committet. Korrekturen zuerst im
Integrationsstand, dann in den Feature-Worktree übertragen (Dateien vorher als gleicher Ausgangsstand geprüft; die
Browser-Spezifikation nur um den neuen Fall ergänzt).

- [x] F1 – ungespeicherter Code vor Abmelden/Organisationswechsel: Ursache: nur der Design-Speicherzustand war beim
      Session-Guard angemeldet; `LiveCodeEditor` schützte nur per `beforeunload`, gehaltene Entwürfe
      (`leftCodeDrafts`) gar nicht. Korrektur: `LiveCodeEditor` meldet sich an, solange er gemountet ist (auch
      ausgeblendet hinter der Design-Ansicht), und fragt Speichern / Verwerfen / Bleiben in einem Portal; Speichern
      nutzt `flushDrafts` (liest den Editor direkt, also auch entprellte Eingaben) und geht erst nach Server-Bestätigung
      weiter; 409, fehlendes Template oder Fehler halten Dialog, Code und Sitzung. Neu `KeptCodeSessionGuard` (in
      `AppHeader`): wartet laufende Hintergrund-Speicherungen ab und fragt bei verbleibendem Code Bleiben / „Code
      verwerfen und fortfahren“. Verwerfen löscht nichts vor der tatsächlichen Sitzungsänderung. Reihenfolge: offene
      Editoren vor gehaltenen Entwürfen (`sessionLeave.ts`). Nach bestätigtem Wechsel keine zweite Unload-Warnung.
      Texte in sechs Sprachen (`codeEditor.json`, nur neue Schlüssel). Keine Browser-Speicherung, Schlüssel weiter je
      Nutzer/Organisation/Vorlage.
      Regression: Browserfall „PDF with Code: unsaved code, also hidden or kept …“ (Review-Reproduktion: Dialog vor
      jedem Logout-Request; Bleiben; 409 beim Speichern; Verwerfen + fehlgeschlagener Wechsel erhält Code; ausgeblendeter
      Editor speichert vor dem Logout; gehaltener Entwurf nach 409 fragt); Gegenprobe mit altem Code: „logout request“.
      Jest `codeSessionLeave.test.tsx` (6). Grenze: Browserfall nur Desktop (Code-Arbeitsbereich mobil schreibgeschützt);
      Design- und Code-Änderungen gleichzeitig nur über die Reihenfolge im Jest-Test belegt, nicht im Browser.
- [x] F2 – explizites `Close()` eines using-Dokuments: Ursache: wurde als redundant entfernt, `Save` lief erst im
      finally nach nachfolgendem Dateizugriff. Korrektur: `Close()` als letzte Anweisung entfällt (finally speichert
      dort); sonst wird es an derselben Stelle zu `if (!documentSaved) { documentSaved = true; document.Save(...); }`
      und das finally speichert nur, wenn das nicht lief (genau einmal, auch wenn das Speichern selbst scheitert).
      Gilt auch in Verzweigungen, für `pdf.Close()` und für Stream-Ziele.
- [x] F3 – Lebensdauer unabhängig von der Syntax: Ursache: `MayThrow` erkannte nur bestimmte Syntax. Korrektur:
      Heuristik entfernt; using-Dokumente (auch `using` nur am Writer oder PdfDocument) werden immer mit try/finally
      gesichert wie das Dispose. Nicht platzierbare lokale Funktionen bleiben Warnung `CANMIGITEXT020`.
      Regression F2/F3: `IText7MigrationExplicitCloseTests` (17 Fälle, ausgeführter Code mit schreibender Fassade und
      echter `PVAD.Pdf`): Close vor Lesen, Ausnahme vor/nach Close, Close in Verzweigung, `pdf.Close()`, Stream,
      fehlschlagendes Speichern, Division, Getter, Index, Cast, Overflow, `using` nur am Writer. Gegenprobe mit altem
      Code: 13 der 17 rot (Index, Overflow, fehlschlagendes Speichern und Ausnahme vor Close waren schon grün).
      Review-Probe (MigrationProbe) gegen den neuen Stand: Close-vor-Lesen liefert Ergebnis, Division/Getter schreiben
      die Datei, alle Fälle kompilieren. Bestehende Fixture-Erwartungen (16) per fester Regel angepasst (Code nach der
      Seite in try, Save in finally) und sonst unverändert; Lambda-Test auf „ein finally, Lambda unberührt“ umgestellt.
      Grenze: `using (…) { }`-Anweisungsform wird wie bisher nicht als Dokument erkannt.
- [x] Release-Fragmente `designer-leave-unsaved-changes` und `itext7-migration-early-exits` angepasst. Doku unverändert:
      die Verlassen-Anleitung nennt Abmelden/Organisationswechsel bereits allgemein für ungespeicherte Änderungen.
- [ ] Demo: `itext7.after.cs` und `itext7.migration.json` ändern sich bei der Neuerzeugung (try/finally, neuer Text
      von `CANMIGITEXT021`); Neuerzeugung weiter erst nach autorisiertem Commit.

### Nachweise 2026-12-16 (jeweiliger Worktree, ungecommitteter Stand)

Integration (`.worktrees/create-pdf-integration`, develop 48ebc511, VERSION 2.0.0):
- iText 55/55, MigrationApproval mit PostgreSQL 16/16, Api.Tests gesamt 1488 bestanden / 3 fehlgeschlagen
  (die drei `ConvertImageToPdf_*`) / 107 übersprungen.
- Designer: Typecheck grün, Jest 141 Suites / 1574 Tests, Zeitzonen 4 × 17/17.
- Playwright account-policy 105 bestanden / 47 übersprungen / 0 Fehler; sites 113 / 5 übersprungen.
- Doku: Tests 80/80, `pvad-docs check` 176/176, Report 19 / 8 / 3, Audit 366 Änderungen, 1 nicht zugeordnet
  (`main.tsx`, Begründung oben). `pvad-version check`: 2.0.0 release-ready. `git diff --check` sauber.
- Nicht erneut ausgeführt: übrige native Suiten (Core, Export, Importer usw.; F1–F3 berühren sie nicht).

Feature (`.worktrees/create-pdf-workspace-redesign`, HEAD 874c8f19, VERSION 1.1.0):
- iText 55/55, MigrationApproval mit PostgreSQL 16/16.
- Designer: Typecheck grün, Jest 141 Suites / 1572 Tests, Zeitzonen 4 × 17/17.
- Playwright gezielt (Verlassen, Sitzung Design, Sitzung Code): 3 bestanden Desktop, 3 Mobil übersprungen.
- Doku: Tests 79/79, `pvad-docs check` 174/174, Report 18 / 7 / 3. `pvad-version check`: 1.1.0 release-ready.
- Kein vollständiger Api- oder Playwright-Lauf in diesem Worktree.

Unverändert offen: drei Bildkonvertierungstests (macOS-arm64-OCR-Bibliotheken fehlen; die Diagnose beweist keine OCR),
Demo-Manifest (Engine 1.1.0 / `5cafacd4`, `samples.test.mjs` 11/12), `validate-change` nach Commit, SDK-Beispiele,
Prüfung aller Beispieldatensätze, Kontextmenü im Ebenenbaum, Einfügemarker, kompakte Spaltensteuerung.

## Fünftes Review F4 (2026-12-16)

Auftrag: Abschnitt „nach dem fünften Review“ in `checklists/AI-Handoff-Create-PDF-ReReview.md`. F1–F3 nicht erneut
implementiert. Nichts committet. Migrationsdatei vorher in beiden Worktrees bytegleich geprüft, dann übertragen.

- [x] F4 – Namenskollision der Speichermarkierung: Ursache: `UniqueName` sah nur die Anweisungen des aktuellen Blocks;
      unbenutzte Parameter und Deklarationen äußerer Bereiche fehlten → `var documentSaved = false;` neben einem
      Parameter `documentSaved` (CS0136). Korrektur: der Name wird gegen alle Bezeichner-Token des gesamten
      Deklarationsraums gewählt (umgebender Member mit Parametern, Lambdas, lokalen Funktionen und äußeren Variablen,
      auch unbenutzt oder später deklariert; bei Top-Level-Anweisungen die ganze Datei) plus die bereits erzeugten
      Anweisungen; Ausweichnamen werden ebenso geprüft (`documentSaved2`, `documentSaved3`, …).
      Regression: `IText7MigrationGeneratedNameTests` (7, Output kompiliert und ausgeführt: Close stellt die Datei vor
      dem Lesen fertig, Save genau einmal): unbenutzter Methodenparameter (Review-Reproduktion), äußere lokale Variable,
      später deklarierte äußere Variable, belegte Ausweichnamen, Lambda- und Methodenparameter, Parameter einer lokalen
      Funktion, Top-Level-Anweisungen. Vor der Korrektur 4 der 7 mit CS0136 rot. Review-Probe
      `saved-flag-parameter-collision` gegen den neuen Stand: `documentSaved2`, keine Compilerfehler.
      Grenze: Überapproximation – auch Member- und Typnamen gelten als belegt (nur ein anderer Suffix, kein Fehler).
- [x] Release-Fragment `itext7-migration-early-exits` angepasst; Handoff-Fragment bleibt Impact `none`.

Nachweise 2026-12-16 (SDK 10.0.405 / Runtime 10.0.16, ohne Override): iText 62/62 im Integrations- und im
Feature-Worktree; `pvad-version check` 2.0.0 bzw. 1.1.0 release-ready; `git diff --check` sauber in beiden.
Nur iText betroffen; übrige Suiten in dieser Runde nicht erneut ausgeführt (letzte Zahlen im Abschnitt F1–F3).

## Integrationsabnahme (2026-12-16)

Auftrag: `checklists/AI-Handoff-Create-PDF-Integration-Abnahme.md`. F1–F4 nicht erneut implementiert. Nichts
committet, gepusht oder gemergt. Quellenstand: Integration develop `48ebc511` + uncommittete Änderungen, VERSION 2.0.0;
SDK 10.0.405 / Runtime 10.0.16 (dotnetup), ohne Override. Korrekturhinweis 2026-12-16 zu den offenen Punkten
„Demo-Manifest … Neuerzeugung erst nach autorisiertem Commit“ in den Abschnitten oben: Der neue Auftrag erlaubt die
lokale Neuerzeugung ohne Commit; erledigt wie unten beschrieben, die endgültige Provenienz bleibt offen.

**Gleichzeitige fremde Arbeit:** Während dieser Abnahme (ab etwa 17:00) hat eine andere Sitzung im selben
Integrations-Worktree die drei UI-Nacharbeiten umgesetzt (`checklists/Create-PDF-UI-Abnahme.md`, u. a.
`PageTemplateInsertion.tsx`, `LayerTreePanel.tsx`, `store.ts`, `editor.css`, `account-policy-review.spec.ts`,
Fragment `create-pdf-workspace-ui-controls.json`, Doku-Register/Inventar). Diese Änderungen wurden nicht angefasst.
Die Nachweise unten beziehen sich auf den jeweiligen Zeitpunkt; ein gemeinsamer Endstand ist noch nicht geprüft.

### 1. Demo und generierte Beispiele

- [x] `generate.mjs` schreibt zusätzlich `engine.uncommittedChanges` (git status außerhalb der veröffentlichten
      Beispiele); `samples.test.mjs` verlangt das Feld als Boolean; README erklärt es. Keine Commit-Metadaten erfunden.
- [x] `node tools/demo-samples/generate.mjs` (exit 0) → 10 Dateien geändert. Manifest jetzt
      `{version 2.0.0, commit 48ebc511…, uncommittedChanges: true}` (vorher 1.1.0 / `5cafacd4`). Geprüft:
      `itext7.after.cs` mit try/finally und genau einem `Save`, `itext7.migration.json` mit neuer Info
      `CANMIGITEXT021` (Warnungen unverändert nur `CANMIGITEXT005`); `invoice-template.pvadp`: einziger Inhaltsunterschied
      `minimumPvadVersion` 1.1.0 → 2.0.0 (Folge von VERSION 2.0.0), daher Report +2 Bytes; drei xlsx: nur zufällige
      OPC-Paket-IDs (`.rels`/`.psmdcp`), Arbeitsblätter gleich; `invoice.signed*.pdf`: neue synthetische Schlüssel,
      Seitenzahl 1 und Text gleich. Eingabe-Fingerabdrücke unverändert.
- [x] `generate.mjs --check`: 31 Dateien entsprechen frischem Render. `samples.test.mjs` 12/12 (vorher 11/12).
- [x] Demo-Website: `npm test` zuerst 42/43 – `wave3-demos.test.js` erwartete das alte `Save` am Methodenende.
      Erwartung verschärft (genaue try/finally-Struktur, genau ein `Save`, `CANMIGITEXT021` vorhanden) → 43/43.
      `npm run build` ok. Feature-Worktree: Generator/Test/README bewusst nicht übertragen (Beispiele dort alt).
- [x] Alle 28 veröffentlichten PDFs auf Reste geprüft: nur `booking-summary.pdf` enthält `{{item}}`/`{{amount}}` –
      gewollt (migrierte JRXML-Vorlage ohne Daten, eigener Demo-Test).
- [ ] Endgültige Provenienz: nach einem autorisierten Commit `generate.mjs`, `--check` und `samples.test.mjs` erneut,
      damit das Manifest diesen Commit mit `uncommittedChanges: false` nennt.

### 2. SDK-Beispiele und Beispieldaten

| Beispiel / Datensatz | Parser/Schema | Gerenderte Ausgabe |
| --- | --- | --- |
| `docs/examples/first-pdf` | baut | PDF 1 Seite, „Offer DEMO-001 … EUR 125.00“; Überschreiben und ungültige Lizenz abgelehnt, keine Datei |
| `samples/PVAD.Demo` | baut (6 Warnungen) | **Fehler**: `PvadLicenseException` „A valid native license is required“ in `Program.cs:5` (`Pdf.CreateDocument`); lädt keine Lizenz, seit `fdc9ac41` unverändert (vorbestehend) |
| `tools/demo-samples/input/invoice.{ar,de,en}.json` | gültig | je 1 Seite, Nummer und Verkäufer im Text, 3 Positionen |
| `mail-merge-input/letters.csv` (10 Zeilen, int/Datum/Dezimal) | typisiert geparst | 10 Briefe je 1 Seite, Name/Firma/Anlass/Betrag je Zeile vorhanden, Datum formatiert |
| `wave3-input/invoice-template.design.json` | lädt, 1 Seite, 47 Elemente | gerendert; keine Platzhalter, keine Beispieldaten, `SharedElements` leer |
| `wave3-input/booking-summary.jrxml` | migriert | Platzhalter bleiben absichtlich offen |

- [ ] Offen (Lücke, nicht abgehakt): REST-Client-SDK-Beispiele existieren im Repository nicht; „SDK-Beispiele
      anpassen“ (Datenbindung Phase 3/4) gehört zum nicht begonnenen Plan `checklists/SDK-Beispiele-und-Demo.md`.
      `samples/PVAD.Demo` braucht Lizenzladen wie `first-pdf` (nicht ungefragt geändert).
- [ ] Offen (fehlende Produktfunktion): Prüfung aller Beispieldatensätze statt nur des aktiven im Designer. Kein
      vorhandenes Beispiel hat mehrere Datensätze mit Bindungen, gemeinsamen Kopf-/Fußelementen oder Wiederholungen;
      diese sind nur über Core-/Api-Tests (`TemplateDataRenderingTests`, Shared-Elements-Tests) abgedeckt.

### 3. OCR-Plattformgrenze

- Plattform: macOS arm64 (Prozess arm64). Vorhandene OCR-Bibliotheken sind ausschließlich x86_64
  (`/usr/local/lib/libleptonica-1.82.0.dylib`, `libtesseract.5.dylib`, Bundle laut `native/README.md` nur `x64/`,
  im Worktree nicht vorhanden). Rosetta vorhanden, aber x64-.NET unter `~/.dotnet` nur 8.0 – die Untergrenze
  10.0.16 wird nicht abgesenkt. Docker (arm64) läuft, aber kein WebApi-Image und kein Smoke-Werkzeug; Aufbau eines
  Staging-Stacks wäre eine neue Container-Entscheidung → nicht durchgeführt.
- Betroffen: `ImageConversionControllerTests.ConvertImageToPdf_{Default_ReturnsPdfBytes, TextOnlyMode_…, Debug_…}`
  (fehlgeschlagen). In `PVAD.FileImporter.ImageOcr.Tests` (114 bestanden) kehren ohne native OCR vorzeitig zurück:
  `ConvertAsync_WithEmbeddedTesseractData_RecognizesEnglishText`, `ConvertAsync_RealFailingTableFixture_WhenPresent_…`,
  `LightFooterPreprocessingTests`, `ColumnAlignedTableTests` – kein OCR-Nachweis.
- [ ] Nötiger Nachweis: echte Bild-zu-PDF-OCR mit erkanntem Text auf macOS x64 mit .NET 10.0.16 oder im
      Linux-WebApi-Container (zuletzt dokumentiert 2026-10-26 auf älterem Stand). Keine Freigabe.

### 4. Abschließende Prüfungen (Integration)

- iText 62/62, Core 176/176, Export 242/242, Generator 154/154, FileImporter.ImageOcr 114/114 (siehe OCR-Grenze).
- Api.Tests 1488 bestanden / 3 fehlgeschlagen (die drei `ConvertImageToPdf_*`) / 107 übersprungen;
  MigrationApproval mit `PVAD_RUN_POSTGRES_TESTS=1` 16/16.
- Designer: Typecheck grün (vor und nach der fremden UI-Arbeit), Jest 141 Suites / 1574 Tests (vor der fremden
  UI-Arbeit), Zeitzonen 4 × 17/17.
- Playwright sites 113 bestanden / 5 übersprungen.
- Playwright account-policy **nicht verwertbar**: 73 bestanden / 32 fehlgeschlagen / 47 übersprungen. Ursache: die
  parallele UI-Arbeit änderte Dateien während des Laufs (Vite: „Failed to resolve import `./PageTemplateInsertion`“
  ab 18:00, danach Folgefehler in Ebenenbaum, Gruppen, Hilfslinien, Präzision, Vorschau). Kein Produktbefund
  ableitbar; Wiederholung nach Abschluss der UI-Arbeit nötig.
- Doku: Documentation-Website 80/80, Tooling 53/53, Company 93/93, Shared (JS) 31/31; `pvad-docs check` 176/176;
  Report 19 verified / 8 review-required / 3 open; Audit gegen develop 367 Änderungen, 1 nicht zugeordnet
  (`pvad-designer/src/main.tsx`, wie zuvor).
- `git diff HEAD --check` sauber, unversionierte Dateien sauber. Dazu korrigiert: Leerzeile am Ende von
  `checklists/Try-PVADE-Redesign.md` (aus Feature-Commit `a1efd0dc`, nur im Arbeitsbaum, Index unverändert).
- `pvad-version check`: 2.0.0 release-ready; `pvad-version.test` 23/23, `pvad-release-author.test` 9/9,
  `pvad-build-consistency.test` 8/8. Neues Fragment `demo-samples-uncommitted-provenance` (Impact `none`).
  Kein Versionsbump, veröffentlichte Einträge unverändert.
- [ ] Nach autorisiertem Commit: `pvad-version validate-change --base-ref develop`.
- [x] Nach Abschluss der parallelen UI-Arbeit erneut geprüft: Jest 142 Suites / 1582 Tests; Playwright account-policy 108 bestanden / 50 übersprungen; Doku-Check 176/176, Audit und Report erneut ausgeführt. Bekannte offene Zuordnung `main.tsx` bleibt dokumentiert. Details und Belege im folgenden UI-Abnahmeabschnitt.

PR-Titel und -Beschreibung lokal: `checklists/PR-Create-PDF-Integration.md` (Integration).


## UI-Nacharbeiten und aktuelle Integrationsabnahme (2026-12-16)

Umgesetzt im Integrationsworktree auf develop `48ebc511`, uncommittet. Die drei früher
als offen geführten UI-Punkte sind jetzt implementiert: Ebenen-Kontextmenü mit
Tastaturbedienung und Sperrregeln, Einfügepositionen beim Ziehen von Seitenvorlagen
und zweispaltige Tabellen-Einstellungen mit Breite/Ausrichtung je Spalte in einer Zeile.
Details und Dokumentationsnachweise: `checklists/Create-PDF-UI-Abnahme.md`.

- TypeScript bestanden; vollständige Designer-Jest-Suite 142 Suites / 1582 Tests /
  1 Snapshot bestanden. Nach der letzten Menübeschriftungskorrektur zusätzlich
  die drei betroffenen Jest-Suites erneut geprüft (23 Tests).
- Neue DE/EN/AR-Browserfälle plus bestehende Ebenen-/Inhalte-Fälle: 5 bestanden /
  5 bewusst mobil übersprungen. Echte Drag-Sequenz, Store-Werte und Undo überprüft;
  synthetische HTTP-Antworten, keine neue Backend-Persistenzbehauptung daraus.
- Dokumentationscheck 176/176, öffentliche Doku 80/80; Report 19 verified /
  8 review-required / 3 open. Sprachversionen und alte Belege erhalten; neue
  lokale Dokumentationsevidenz ergänzt. Keine semantische Abnahme aus Hashes allein.
- Versioning-Tests 32/32, Versions-/Fragmentprüfung grün. Release-Impact patch,
  Komponenten Designer und Dokumentation; Fragment `create-pdf-workspace-ui-controls`.
- Audit gegen develop: weiterhin `pvad-designer/src/main.tsx` nicht zugeordnet.
  Bestehende Begründung zur Router-Umstellung gilt; kein neuer unbekannter Produktpfad.
- Vollständiger Account-/Designer-Browserlauf des gemeinsamen finalen Stands:
  **108 bestanden / 50 bewusst übersprungen / 0 Fehler**.
- Verbundener Lauf für Privat-/Organisationskonto mit echter lokaler API und
  PostgreSQL ohne HTTP-Mocks bestanden; echte Code-Speicherung und Worker-Ausführung
  geprüft. Report und erfolgreicher Cleanup:
  `artifacts/connected-account-browser/1797441265636-a93e2925/`.
  Frühere Versuche scheiterten an veralteten Code-Editor-Selektoren; diese sind
  aktualisiert, die echten HTTP-/Datenbank-/Worker-Assertions erhalten.
  Die drei neuen UI-Bedienwege sind durch die gezielten synthetischen Browserfälle
  belegt; der verbundene Lauf deckt die bestehenden realen Abläufe ab.

Für diese UI-Änderung keine Engine-/API-Suite erneut ausgeführt; keine Änderungen
an Engine oder API. Bekannte OCR-Plattformgrenze, SDK-Beispiele und Prüfung aller
Beispieldatensätze bleiben offen. Demo-Neuerzeugung und unabhängiger letzter Review
bestätigten zuvor 31 Dateien im frischen Render und 21 Sample-/Wave-3-Tests; diese
Zahlen sind hier historische Nachweise. Endgültige Manifest-Provenienz und
validate-change erst nach separat autorisiertem Commit erneut prüfen.
Kein Commit, Push oder Merge.


## Lokale Commits und Demo-Herkunft (2026-12-16)

- Vollständige Integration inklusive Review-Fixes, UI-Nacharbeiten und bisheriger
  Abnahmen als `773fc354` auf `integration/create-pdf-workspace` committed.
  Worktree war danach sauber. Kein Push und kein Merge nach develop.
- Aus diesem sauberen Quellenstand `node tools/demo-samples/generate.mjs`
  ausgeführt. Manifest nennt Engine 2.0.0, Quellencommit
  `773fc354b4297b308a51f907f382b939937440bf`, `uncommittedChanges: false`.
- Danach `generate.mjs --check`: 31 Dateien stimmen mit frischer Erzeugung überein;
  `node --test tools/demo-samples/samples.test.mjs`: 12 bestanden, 0 übersprungen.
- `pvad-version validate-change --base-ref develop` nach Hauptcommit: 23 geänderte
  Release-Fragmente akzeptiert. Nach Artefakt-Commit erneut ausführen.
- Nur erzeugte Demo-Dateien und diese Status-/PR-Aktualisierung werden separat
  committed. Das Manifest bezeichnet bewusst den Quellencommit vor der Erzeugung;
  kein selbstreferenzieller Commit-Hash und kein weiterer Produktcode geändert.
- Historische Angaben „uncommittet“ und damalige offene Commit-Prüfungen bleiben als
  damaliger Prüfstand erhalten. OCR-/SDK-/Beispieldatensatz-Grenzen bleiben offen.
