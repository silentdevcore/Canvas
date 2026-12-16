# Documentation- und Demo-Website neu gestalten

Stand: 2026-12-08. Auftrag des Nutzers: „Wir machen weiter mit Documentation und Demo pages“.
Entwürfe: eigene Design-Datei **„PVADE Documentation & Demo – Neugestaltung“**
(https://claude.ai/artifact/R8SWD7MgrRVyz2BN1ENc7c; Tafeln *Documentation – Startseite*, *Kapitelansicht*,
*Demo – Galerie*). Vorgehen wie bei Company: heute → Entwurf → Freigabe → Einbau → Prüfung → Commit nur auf Auftrag.
Lokale Vorschau aus dem Arbeitsbaum: Docs 5293, Demo 5294, Company 5292 (Dienste des Nutzers auf 5173–5178 unberührt).

## Befunde heute

- Doku ist eine einzige Seite: 170.780 px hoch (Telefon 200.246 px) – Start, Versionshinweise, Handbuch,
  Referenz aller Elemente, SDKs und Migration untereinander.
- Doku und Demo haben die alte Kopf- und Fußzeile; Demo zeigt noch die Text-Kachel „PVADE Demo“.
- Demo zeigt internen Projektstatus öffentlich („1 ready · 5 preview · 2 planned“, geplante Demos als Karten,
  Abschnitte „Status model“ und „Source context“ mit internen Regeln).
- Versionshinweise stehen mitten auf der Doku-Startseite.
- Externe Sprungziele in die Doku (Designer, Company, Account): `#migration`, `#code-path`, `#pdf-viewer-details`,
  `#history`, `#editor-path`, `#api-reference` – müssen erhalten bleiben.

## Regeln

- Doku-Texte, Beispiele und Referenzen inhaltlich unverändert; nur Rahmen, Aufbau, Typografie.
- Alle bestehenden Sprungziele der Doku bleiben gültig.
- Änderungen an `PVAD.Documentation/src/main.js` berühren die Doku-Nachweise
  (`product-metadata/documentation-maintenance.json`) und das Inventar – bewusst und begrenzt nachtragen.
- Gleiches Erscheinungsbild wie Company (Logo, Farben, Kopf/Fuß); Icons der Feather-Familie.

## Entscheidungen (freigegeben 2026-12-08: „ja, du hast meine Freigabe“)

- [x] K → **K1**. Doku-Aufbau: K1 Kapitelansicht auf derselben Seite (empfohlen) / K2 eigene Seiten je Kapitel / K3 nur neu gestalten.
- [x] L → **nur fertige/Vorschau-Demos, interner Status entfernt**. Demo: nur fertige und Vorschau-Demos, interner Status entfernt (empfohlen) / alles wie heute.
      Abhängigkeit: Company-Seite „Import“ verlinkt die heute geplante Demo „File importer flow“.
- [x] M → **gemeinsamer Baustein**. Gemeinsamer Kopf-/Fußzeilen-Baustein für Company, Doku und Demo (empfohlen) / je Seite eigene Variante.

## Schritte nach Freigabe

- [x] 1 Gemeinsame Kopf-/Fußzeile (M), Company darauf umstellen, Tests. (2026-12-08)
  - Neu: `websites/shared/siteChrome.js` – Kopfzeile mit Produktmenü und Telefonmenü (inkl. F-01-Fokusregeln),
    Fußzeile, Feather-Icons, Werkzeugliste, Brotkrumen, Abschluss „Try PVADE for 30 days“ (Wortlaut der Company-Seite).
  - Neu: `websites/shared/styles/site-chrome.css` – Farbwerte, Kopf, Fuß, Knöpfe, Seitenkopf, Abschnitte, Speicherhinweis-Leiste.
  - Company nutzt beides; sichtbar unverändert (Company-Suite 48 bestanden, 10 übersprungen).
  - `bindSiteHeader()` darf erneut aufgerufen werden (alte Listener werden entfernt).
  - Quelltext-Tests in `websites/shared/brand.test.js` prüfen Logo-Link und Rechtslinks jetzt im gemeinsamen Baustein.
- [x] 2 Demo-Galerie, Tests. (2026-12-08)
  - Gemeinsamer Kopf/Fuß, „Demos“ aktiv, Logo statt Text-Kachel, Favicon und Theme-Farbe wie Company.
  - Nur „Ready“/„Preview“-Demos; geplante Demos weder gelistet noch per `#demo/<id>` erreichbar (→ „Demo not found“).
    Statuskasten, „Status model“, „Source context“ und Checklisten-Namen (auch im Code-Tab) entfernt.
  - Filter nach Company-Produktnamen (nur Bereiche mit öffentlicher Demo), Suche, Hinweis bei leerem Ergebnis,
    kurze Erklärung zu „Preview“. Karten mit Links zu Demo, passender Doku-Stelle und Quelle.
  - Detail: Eingabe, Ausgabe, Dateien, „Read the guide“, „Download example“; Reiter nach WAI-ARIA (Pfeiltasten).
    Beim Wechsel der Demo bleiben Filter und Suche, Fokus springt auf den Titel.
  - Company „Import“: „Open demo“ und „See it working“ entfallen, solange die Import-Demo geplant ist; Test prüft,
    dass Company nur öffentliche Demos verlinkt.
  - Tests: `websites/PVAD.Demo/tests/branding-navigation.test.js` (Demo 7/7);
    `pvad-designer/playwright.sites.config.ts` + `e2e/demo-redesign.spec.ts` (eigener Server auf 5295): 15 bestanden,
    1 übersprungen. Gegenprobe: ohne Ausblenden geplanter Demos schlagen 2 Tests fehl.
- [x] 3 Doku: Startseite, Kapitelansicht (K), Lesetypografie, Sprungziele, Doku-Nachweise, Tests. (2026-12-08)
  - Gemeinsamer Kopf/Fuß, „Documentation“ aktiv; darunter eine Doku-Leiste mit sieben Kapiteln
    (Start, Editor guide, Element reference, Code & SDKs, Migration, API & reference, Release notes) und Suche („/“).
  - K1: Alles bleibt auf einer Seite mit allen bisherigen IDs; sichtbar ist nur das Kapitel mit dem angefragten Ziel.
    Jedes alte Sprungziel (auch `#handbook-…`) öffnet sein Kapitel und springt an die Stelle; ohne Ziel → Start.
    Seitentitel je Kapitel, „Previous/Next“ zwischen Kapiteln, Zurück-Taste funktioniert (Hash-Navigation).
  - Start: Überschrift und Einleitung wie bisher, große Suche, vier Einstiege, Übersicht, Schnellstarts,
    Verweis auf die Versionshinweise (die jetzt ein eigenes Kapitel sind). Höhe ca. 3.000 px statt 170.780 px.
  - Links die Abschnitte des Kapitels (Telefon: aufklappbar „In this chapter“), rechts „On this page“.
  - Umbau ohne Textänderung: Elementreferenz als eigenes Kapitel aus dem Editor-Abschnitt gelöst;
    API-Referenz vor das Kochbuch gezogen. Inventar: alle Sammlungen inhaltlich gleich (nur Zeilennummern), keine
    ID entfallen, keine doppelten IDs, keine unaufgelösten Links.
  - Suche: über alle Kapitel (Navigation, „On this page“, Kapitel), Pfeiltasten/Enter/Escape, Kapitelangabe je Treffer;
    ersetzt die alte Suche, die nur die Seitenleiste gefiltert hat.
  - Lesetypografie: Zeilenabstand 1,7, Lesebreite für Fließtext, Überschriften und Navigation im Company-Stil.
  - Doku-Nachweise: Inventar und Zuordnung neu erzeugt; 28 Aufgaben mit aktuellen Fingerabdrücken, 18 verifizierte
    mit neuem Nachweis (`node tools/documentation/pvad-docs.mjs check`, Code 0, 138 bestanden).
    Platzhalter für die neuen Importe in `tools/documentation/inventory-current.mjs`.
  - Tests: `pvad-designer/e2e/docs-redesign.spec.ts` (Server 5296). Gegenprobe ohne Kapitelsteuerung: 14 rot.
- [x] Nebenbefunde behoben (2026-12-08)
  - Kopfzeile von Company, Doku und Demo blieb beim Scrollen nicht stehen: `overflow-x: hidden` auf html und body
    (shared base.css) machte body zum Scroll-Container. Für diese drei Seiten `overflow-x: clip` (Account/Admin unberührt).
  - Fußzeilen-Link „Release notes“ zeigte auf `#history` (Checklisten-Historie) → jetzt `#release-notes`.
  - Alte gemeinsame Fußzeile `websites/shared/footer.js` entfernt; Tests prüfen jetzt `siteChrome.js`.

## Ergebnisse (2026-12-08)

- Company: Node-Tests 92/93 (nur der bekannte Speicher-Test, Ursache in Designer-Quellen), Build ok,
  Browser-Suite 48 bestanden / 10 übersprungen.
- Demo: Node-Tests 7/7, Build ok. Documentation: Node-Tests 79/79, Build ok.
- Demo + Doku Browser-Suite (`playwright.sites.config.ts`): 43 bestanden, 3 übersprungen (Chromium Desktop und Mobil).
- Shared: `brand.test.js` 11/11. `statusPages.test.js` lässt sich mit `node --test` nicht laden (.ts-Datei,
  unverändert, nicht Teil dieses Umbaus).
- Doku-Prüfung 138 bestanden (Code 0); Werkzeug-Tests (Versionierung, Recovery, Monitoring, Aktivierung) 50/50;
  `git diff --check` sauber.

## Später

- [x] `websites/shared/templates/*.html` (alte statische Vorlagen) und `.pvad-brand__mark` aufgeräumt (2026-12-16, Branch `feature/remaining-pages-redesign`): Vorlagen gelöscht, ungenutzte Regeln für alten Header, Footer, Wortmarken-Kasten und Hero aus `shared/styles/layouts.css` entfernt.
- Import-Demo veröffentlichen, sobald fertig; dann Company „Import“ wieder mit „Open demo“ (Test erzwingt Abgleich).
- Original-E2E für Doku/Demo auf 5174/5175 (`legal-storage-notice.spec.ts`) wurde nicht ausgeführt (fremde Ports).
