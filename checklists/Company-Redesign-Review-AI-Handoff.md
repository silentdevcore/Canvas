# AI-Handoff: Company-Redesign – mobiles Menü

Stand: 2026-12-08. Status: offen; nur Review und Handoff, keine Fehlerkorrektur erfolgt.

## Arbeitsstand und Umfang

- Worktree: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`
- Branch: `feature/create-pdf-workspace-redesign`
- HEAD beim Review: `de9d2b57`
- Gegenstand: uncommittete Änderungen am Company-Redesign einschließlich neuer Tests und gemeinsamer Logo-Assets.
- Bestehende Änderungen erhalten. Keine Commits, Pushes oder Merges ohne Nutzerauftrag.
- Dieser Handoff ergänzt ältere Review-Handoffs; er ersetzt deren Arbeitsstände nicht.
- Vor Umsetzung Branch, Status und aktuelle Fundstellen erneut prüfen. Die Umsetzung benötigt einen entsprechenden Nutzerauftrag.

## F-01 – P2: Tastaturfokus verlässt das geöffnete mobile Menü

Fundstellen:

- `websites/PVAD.Company/src/main.js`, `renderHeader()`: Navigation steht im DOM vor dem Menübutton.
- Dieselbe Datei, `bindHeader()` / `setNav()` um Zeile 605: Öffnen setzt Klassen und ARIA-Attribute, verschiebt den Fokus aber nicht und verhindert keinen Fokus auf verdeckte Seiteninhalte.
- `websites/PVAD.Company/src/site.css`: Unter 1100 px überlagert `.co-nav.is-open` den Seiteninhalt; `body.co-nav-open` sperrt das Scrollen.
- `pvad-designer/e2e/company-redesign.spec.ts`: Der bestehende Mobiltest prüft Öffnen und Escape, deckt diesen Tab-Ablauf jedoch nicht ab.

### Bestätigte Reproduktion

In Chromium mit Viewport 390 × 844 auf der Company-Startseite:

1. Den Button „Menu“ per Tastatur fokussieren.
2. Mit Enter öffnen.
3. Tab drücken.

Beobachtung: Der Fokus landet auf dem „Start free trial“-Link im Hero-Bereich, während das Menü weiterhin geöffnet ist. Dieser Link liegt hinter dem Menü. Die Browserprüfung bestätigte zugleich `menuOpen: true` und `insideNav: false`.

Auswirkung: Die normale Tab-Reihenfolge führt nach dem Öffnen zu verdeckten Inhalten statt zu den sichtbaren Navigationszielen.

### Vorgeschlagene Korrektur

- Beim Öffnen den Fokus auf das erste bedienbare Navigationselement verschieben.
- Während der überlagernden mobilen Navigation verhindern, dass Tab oder Shift+Tab zu verdeckten Inhalten wechseln. Die konkrete Lösung soll zum verwendeten Overlay-Modell passen; keine Dialog-Rolle ohne dazugehöriges Verhalten ergänzen.
- Menübutton zum Schließen erreichbar halten und beim Schließen den Fokus sinnvoll zum Auslöser zurückführen.
- Bestehendes Escape-Verhalten erhalten: zuerst das offene Products-Untermenü schließen, anschließend die mobile Navigation.
- Beim Wechsel auf Desktop und zurück keine Fokusblockade, Scrollsperre oder zurückgelassenen `inert`-Zustände erzeugen.
- Desktop-Products-Menü und Account-Aktionen erhalten.

### Abnahmekriterien und Regressionstests

- Enter auf „Menu“ öffnet die Navigation und fokussiert ein sichtbares Navigationselement.
- Tab und Shift+Tab erreichen sichtbare Menüziele und den Schließauslöser, ohne hinter das Overlay zu gelangen.
- Products-Untermenü lässt sich per Tastatur öffnen, bedienen und mit Escape schließen.
- Escape schließt danach die mobile Navigation und fokussiert den Menübutton.
- Nach dem Schließen sind Seitenlinks wieder erreichbar; Scrollen funktioniert wieder.
- Ein Wechsel zwischen mobiler und Desktop-Breite hinterlässt keine Bedienblockade.
- Den bisherigen Mobiltest um echte Tastaturabläufe ergänzen. Nicht nur ARIA-Attribute oder CSS-Klassen prüfen.

## Prüfergebnisse aus dem Review

- Company-Produktionsbuild: bestanden.
- Company-Browser-Suite: 45 bestanden, sieben übersprungen; Chromium Desktop und Mobile. Keine Aussage zu Firefox oder WebKit.
- Shared-Brand-Tests: 11 bestanden.
- Dokumentationsprüfungen: bestanden.
- Company-Tests: 92 von 93 bestanden.
- Keine weiteren bestätigten Fehler im geprüften Diff; dies ist keine vollständige Produkt- oder Produktionsfreigabe.

Der fehlgeschlagene Company-Test ist `source tree contains no unregistered browser storage access` in `tools/legal/browser-storage-catalog.test.mjs`. Gemeldet wurden sieben Designer-Dateien sowie der nicht mehr in seinen registrierten Quellen gefundene Schlüssel `pvad-designer-recent-content-v1`. Diese Quellen gehören nicht zum Company-Diff. Den Fehler separat nachverfolgen; nicht als neu eingeführte Company-Regression darstellen und die gesamte Testsuite nicht als erfolgreich melden.

## Befehle zur erneuten Prüfung

Im genannten Worktree:

```bash
npm test --prefix websites/PVAD.Company
npm run build --prefix websites/PVAD.Company
node --test websites/shared/brand.test.js
node tools/documentation/pvad-docs.mjs check
git diff --check
```

Im Unterverzeichnis `pvad-designer`:

```bash
./node_modules/.bin/playwright test -c playwright.company.config.ts --reporter=list
```

Die dedizierte Company-Testkonfiguration nutzt einen temporären Server auf Port 5292. Die vom Nutzer gestoppten regulären Company-, Admin-, Account-, Dokumentations- und Demo-Server nicht dauerhaft neu starten.

## Umsetzung F-01 – 2026-12-08

Stand: umgesetzt, nicht committet.

- Korrektur in `websites/PVAD.Company/src/main.js` (`bindHeader`). Solange das Telefonmenü offen ist, sind die verdeckten Bereiche `inert`: Skip-Link, `#co-main` und Fußzeile. Tab und Shift+Tab bleiben dadurch auf sichtbaren Zielen (Menüeinträge, Kopf-Aktionen, Schließen-Knopf).
- Beim Öffnen erhält der erste Menüeintrag den Fokus.
- Escape schließt zuerst das Produkt-Untermenü. Ein zweites Escape schließt das Menü und gibt den Fokus an den Menü-Knopf zurück.
- Wird das Fenster über das Telefon-Layout (`max-width: 1099px`) hinaus verbreitert, schließt das Menü. Danach bleiben weder `inert` noch die Scroll-Sperre zurück.
- Kein Dialog-Muster und kein eigener Fokus-Trap. Texte, Links und das Layout sind unverändert.
- Neue Tests in `pvad-designer/e2e/company-redesign.spec.ts`:
  - „F-01: Tab and Shift+Tab stay on visible menu targets…“ (mobil);
  - „F-01: products sub-menu by keyboard, Escape twice, then the page is usable again“ (mobil);
  - „F-01: widening the window past the phone layout…“ (Desktop).
- Gegenprobe: Ohne die Korrektur schlagen alle drei Tests fehl. Fehlt nur das Schließen beim Verbreitern, schlägt der Verbreiterungstest fehl. Die Korrektur ist wiederhergestellt; der Dateivergleich ist identisch.

Ergebnisse nach der Umsetzung:

- Company-Browser-Suite: 48 bestanden, 10 übersprungen (Chromium Desktop und Mobile).
- Company-Tests: 92 von 93 bestanden. Unverändert schlägt nur `source tree contains no unregistered browser storage access` fehl; die Ursache liegt in den Designer-Quellen (siehe oben) und ist keine Company-Regression.
- Produktionsbuild: bestanden.
- Shared-Brand-Tests: 11 bestanden.
- Dokumentationsprüfungen: 137 bestanden.
- `git diff --check`: sauber.
