# AI-Handoff: Review der aktuellen Website-Änderungen

Stand: 2026-12-09. Aktueller Status: ursprüngliche Korrekturen siehe Abschnitte 7–8; im unabhängigen Re-Review bleiben R-01 und R-02 offen (Abschnitt 9). Für diese beiden Befunde wurden noch keine Korrekturen umgesetzt.

## 1. Arbeitsstand und Grenzen

- Worktree: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`
- Branch: `feature/create-pdf-workspace-redesign`
- HEAD beim Review und beim Schreiben dieses Handoffs: `de9d2b57`
- Gegenstand: aktueller lokaler Diff einschließlich neuer Dateien für Company, Account, Admin, Dokumentation, Demo, gemeinsame Komponenten und zugehörige Nachweise/Tests.
- Das Review war kein erneuter vollständiger Audit aller früheren Branch-Commits oder des gesamten Backends.
- Umsetzung erst auf entsprechenden Nutzerauftrag. Dieser Auftrag erlaubt das Schreiben des Handoffs, keine Codekorrekturen.
- Bestehende Änderungen erhalten; keine Resets, pauschalen Reverts, Commits, Pushes oder Merges ohne Nutzerauftrag.
- Vor Umsetzung aktuellen Status und Fundstellen erneut prüfen; Zeilennummern können sich verschieben.
- Ältere Handoffs bleiben erhalten. Der frühere Company-Menübefund F-01 aus `Company-Redesign-Review-AI-Handoff.md` wurde inzwischen behoben und durch die aktuelle Browser-Suite geprüft.
- Cloudanbieter und Produktionsschlüssel bleiben zurückgestellt. Spreadsheet-Arbeiten und XLS nicht beiläufig wieder aufnehmen. `Demo-Experience-Konzept.md` bleibt ein Vorschlag, kein Umsetzungsauftrag.

## 2. Fehler und erforderliche Korrekturen

### F-01 — P1: Admin-Dashboard behält Daten der vorherigen Sitzung

Fundstellen:

- `websites/PVAD.Admin/src/main.js:508`: globaler `overview`-Cache.
- `loadOverview()` übernimmt Ergebnisse ohne Prüfung des aktuellen Benutzer-/Organisationskontexts.
- `dashboardPage()` verwendet den Cache bis zum nächsten vorgesehenen Abruf; die 60-Sekunden-Prüfung wird nur beim Rendern ausgeführt.
- `handleLogout()` und der Session-expired-Handler löschen diesen Cache nicht.
- Organisationswechsel aktualisiert `state.user`, ohne den Overview-Cache zurückzusetzen.

**Mit synthetischen API-Antworten im Browser reproduziert:**

1. Als Systemadministrator das Dashboard laden; Kennzahlen und einen eindeutigen systemweiten Audit-Marker anzeigen.
2. Über die Oberfläche abmelden.
3. Ohne Neuladen derselben SPA als Organisationsadministrator anmelden.
4. Das neue Dashboard zeigt weiter alte Kennzahlen, den Audit-Marker und die zuvor geladenen systemweiten Migrationsfreigaben.

Dies ist eine unzulässige Übernahme bereits geladener Daten im Frontend, kein Nachweis eines neuen Backend-Autorisierungsdurchbruchs.

**Korrektur:** Cache an Benutzer, aktive Organisation und relevante Berechtigungen binden. Bei Abmeldung, Sessionablauf und Kontextwechsel sofort leeren. Jede laufende Antwort vor Übernahme anhand einer Kontext-/Request-Generation prüfen. Ein bloßes Leeren ohne Schutz vor verspäteten Antworten reicht nicht. Systemweite Felder zusätzlich beim Rendern nach aktuellen Rechten begrenzen.

**Abnahme:**

- Systemadministrator → Abmeldung → Organisationsadministrator ohne Seitenneuladen zeigt ausschließlich Daten des neuen Kontexts.
- Ebenso Organisationswechsel und Sessionablauf prüfen.
- Eine vor dem Wechsel gestartete und erst danach abgeschlossene Antwort stellt keine alten Daten wieder her.
- Fehlende Rechte führen zu keinen systemweiten Dashboard-Abrufen oder sichtbaren Altbeständen.

### F-02 — P1: Account-Dashboard übernimmt verspätete Daten der alten Organisation

Fundstelle: `websites/PVAD.Account/src/pages/dashboard.ts:47`, insbesondere `Object.assign(state, …)` nach `Promise.all`.

`registerAccountStateReset()` leert den Zustand beim Kontextwechsel, invalidiert aber den bereits laufenden Abruf nicht.

**Im Browser mit verzögerter Antwort reproduziert:**

1. Dashboard für Organisation A öffnen; deren Subscription-Antwort zurückhalten.
2. Über den Organisationswähler auf B wechseln.
3. B vollständig laden: Überschrift B und korrekt `2 / 100` Plätze.
4. Alte Antwort von A freigeben.
5. Überschrift bleibt B, die Zusammenfassung zeigt nun `77 / 100` von A.

**Korrektur:** Aktuellen Kontext und Request-Generation beim Start erfassen und vor jeder Zustandsübernahme vergleichen. Kontextreset muss auch laufende Abrufe ungültig machen. Alte Abrufe dürfen weder Daten noch `loaded`/`loading` des neuen Kontexts überschreiben. Abbruch eines Requests kann ergänzen, ersetzt aber keine zuverlässige Prüfung.

**Abnahme:** Verzögerte A-Antwort nach vollständig geladenem B sowie umgekehrte Antwortreihenfolge testen. Organisations-, Subscription- und Nutzungsdaten bleiben zusammengehörig. Auch ein Wechsel auf einen Kontext mit weniger Leserechten darf keine alten Felder wiederherstellen.

### F-03 — P2: Mobilmenü verliert beim Rendern seinen Zustand und hinterlässt Scrollsperre

Fundstellen:

- Account: `websites/PVAD.Account/src/shell.ts`, `renderShell()` / `setNavigationOpen()`.
- Admin: `websites/PVAD.Admin/src/main.js`, `renderShell()` / `setAdminSidebarOpen()`.
- Body-Klassen `account-nav-open` und `admin-nav-open` setzen in den zugehörigen Styles `overflow: hidden`.

**In beiden Anwendungen mit mobilem Chromium reproduziert:**

1. Dashboard öffnen und einen Overview-Abruf zurückhalten.
2. Mobilmenü öffnen.
3. Abruf abschließen lassen; der anschließende Render ersetzt die Shell.
4. Sidebar ist geschlossen, Menübutton meldet `aria-expanded="false"`, Body behält jedoch die Open-Klasse und `overflow: hidden`.

Escape räumt dies nicht auf, weil die Close-Funktion wegen der schon geschlossenen Sidebar früh zurückkehrt.

**Korrektur:** Menü-, Fokus-, Backdrop-, `inert`- und Scrollzustand gemeinsam verwalten. Beim Shell-Austausch entweder sauber schließen oder den vollständigen Zustand erhalten. Bereinigung muss auch bei widersprüchlichem DOM-Zustand funktionieren.

**Abnahme:** In Account und Admin ein geöffnetes Menü durch asynchronen Render laufen lassen. Danach stimmen sichtbarer Zustand und ARIA überein; Fokus bleibt sinnvoll, geschlossene Menüs hinterlassen weder `inert` noch Scrollsperre. Navigation, Escape, Abmeldung und Wechsel auf Desktop ebenfalls prüfen.

### F-04 — P2: Admin zählt bald ablaufende Trials unvollständig und mit falscher Zeitgrenze

Fundstellen:

- `websites/PVAD.Admin/src/api.js:562`: nur Seite 1 mit maximal 100 Trials.
- `websites/PVAD.Admin/src/main.js:537`: Zählung nur dieser Items; Prüfung lediglich `trialEndsAt <= now + 14 Tage`.
- Backend-Vertrag geprüft in `PVAD.WebApi/Controllers/AdminSubscriptionsController.cs`: paginierte Liste, maximal 100 Items, Sortierung nach Organisationsname.

Weitere Seiten können relevante Trials enthalten. Außerdem zählen bereits abgelaufene, noch als `Trialing` geführte Einträge mit. Eine synthetische Antwort mit `total: 101` und 100 weit in der Zukunft liegenden Items zeigte im Dashboard `0`; die weitere Seite wurde nicht angefragt. Die Unvollständigkeit folgt zusätzlich aus dem geprüften Backend-Vertrag.

**Korrektur:** Vollständige Aggregation verwenden, möglichst über einen geeigneten serverseitigen Datumsfilter/Zähler. Falls bestehende Endpunkte verwendet werden, alle erforderlichen Seiten berücksichtigen. Den Bereich zwischen jetzt und der festgelegten oberen Grenze prüfen. Bei unvollständigem Abruf keinen vollständigen Nullwert behaupten.

**Abnahme:** Mehr als 100 Trials, ein relevanter Eintrag erst auf Seite 2, vergangene Ablaufdaten, ungültige/leere Daten, Grenzwerte und Abruffehler testen. Zeitzonenbehandlung konsistent halten.

### F-05 — P3: Dokumentationssuche priorisiert Präfixtreffer umgekehrt

Fundstelle: `websites/PVAD.Documentation/src/main.js:5284`.

Der Sortiervergleich schiebt Präfixtreffer hinter Treffer, die das Suchwort erst später enthalten. Browserbeispiel für `text`: „Rich Text“ und „RTL and LTR Text Direction“ erscheinen vor „Text Block“, „Text Area“ und „Text“. Anschließend begrenzt `.slice(0, 10)` die Ergebnisliste.

**Korrektur:** Präfixtreffer nach vorn sortieren; genaue Titelübereinstimmungen sinnvollerweise zuerst. Stabile Reihenfolge für gleichwertige Ergebnisse festlegen.

**Abnahme:** Exakter Titel, Präfix, Teilwort und mehr als zehn Treffer prüfen. Tastaturwahl muss das nach der Sortierung tatsächlich markierte Ergebnis öffnen.

## 3. Unstimmigkeiten

### U-01 — Demo-Reiter „Code“ enthält Metadaten statt Integrationscode

`websites/PVAD.Demo/src/renderers.js:152`, `renderDemoCode()` zeigt überwiegend ID, Status, Dateipfade und Preview-JSON. Das ist kein vollständiger ausführbarer Integrationsweg. Diese bestehende inhaltliche Lücke wurde durch die Gestaltung nicht behoben; sie ist nicht als neu eingeführte Regression darzustellen.

**Vorschlag:** Kurzfristig Inhalt korrekt benennen oder echten Quellcode zeigen. Die umfassende inhaltliche Erweiterung erst im Rahmen eines freigegebenen Demo-Konzepts umsetzen; keine PDF-Erzeugung oder Live-Ausführung behaupten, die nicht vorhanden ist.

### U-02 — Markeninventar beschreibt widersprüchliche aktuelle Zustände

`docs/pvad-brand-asset-inventory.md:144` und `:154` behaupten, Company beziehungsweise Demo behielten die Textkachel; der neuere Abschnitt ab `:156` dokumentiert deren Entfernung.

**Vorschlag:** Frühere Aussagen ausdrücklich als historischen Stand kennzeichnen oder aktuelle Aussagen konsolidieren. Eine eindeutige aktuelle Übersicht erhalten.

## 4. Verbesserungsvorschläge

### V-01 — Regressionstests um Kontextwechsel und Antwortreihenfolge erweitern

Die bestehenden Tests bestehen, prüfen aber die oben reproduzierten Zustandswechsel nicht. Gezielt in `pvad-designer/e2e/account-redesign.spec.ts` und `admin-redesign.spec.ts` ergänzen. Synthetische API-Antworten verwenden, keine echten Benutzer oder Mandanten verändern. Verzögerte Antworten kontrolliert freigeben statt auf zufällige Timings zu hoffen.

### V-02 — Dashboard-Abruffehler von fehlenden Berechtigungen unterscheiden

Aktuell verschwinden nicht verfügbare Kennzahlen weitgehend still. Fehlende Rechte dürfen Felder ausblenden; technische Fehler sollten einen verständlichen Hinweis und eine Wiederholungsmöglichkeit bieten. Keine fehlgeschlagenen Abrufe als Null ausgeben. Wiederholen muss den Kontextschutz aus F-01/F-02 beachten.

## 5. Unabhängig ausgeführte Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| Company-Browser-Suite | 48 bestanden, 10 übersprungen |
| Documentation-/Demo-Browser-Suite | 43 bestanden, 3 übersprungen |
| Account-Browser-Suite | 22 bestanden, 2 übersprungen |
| Admin-Browser-Suite | 14 bestanden, 2 übersprungen |
| Account-Tests | 63 bestanden |
| Admin-Tests | 51 bestanden |
| Company-Tests | 92 bestanden, 1 fehlgeschlagen |
| Documentation-Tests | 79 bestanden |
| Demo-Tests | 7 bestanden |
| Shared-Brand-Tests | 11 bestanden |
| Account-Typecheck | bestanden |
| Dokumentations-Gesamtprüfung | bestanden, darunter 138 Tests |
| Build-Consistency-Tests | 7 bestanden |
| Versionsprüfung / Fragmentauswertung | erfolgreich ausgeführt |
| Website-Builds | alle fünf erfolgreich; Einschränkung unten |
| `git diff --check` | bestanden |

Browserprüfungen: Chromium Desktop und Mobile, keine Firefox-/WebKit-Freigabe. Die zusätzlichen Reproduktionen F-01 bis F-03 wurden separat mit synthetischen Daten ausgeführt und sind noch keine eingecheckten Regressionstests.

**Admin-Build:** `npm run build --prefix websites/PVAD.Admin` scheitert in diesem Checkout mit `vite: command not found`. Der Build bestand anschließend aus `websites/PVAD.Admin` mit `../../pvad-designer/node_modules/.bin/vite build`. Das ist kein bestätigter Quellcodefehler; den regulären Buildpfad mit korrekt installierten Abhängigkeiten vor Abschluss erneut prüfen.

**Offener Company-Test:** `source tree contains no unregistered browser storage access` in `tools/legal/browser-storage-catalog.test.mjs`. Der Validator meldet sieben Designer-Quellen sowie den nicht in seinen registrierten Quellen gefundenen Schlüssel `pvad-designer-recent-content-v1`. Die betroffenen Quellen gehören nicht zum Website-Diff. Separat nachverfolgen und die gesamte Testsuite nicht als erfolgreich melden.

**Review-Logs:** `/tmp/pvad-all-review-*`. Die temporären Reproduktionsskripte `/tmp/pvad-review-deep.cjs` und `/tmp/pvad-review-admin-extra.cjs` sind lokale Hilfen und keine dauerhaften Projektartefakte; nicht auf deren Fortbestand vertrauen.

## 6. Empfohlene Reihenfolge und Abschluss

1. F-01 und F-02 einschließlich deterministischer Regressionstests beheben.
2. F-03 in beiden Portalen beheben und testen.
3. F-04 und F-05 korrigieren und Grenzfälle absichern.
4. U-02 bereinigen; U-01 und V-02 im beauftragten Umfang entscheiden, keine vollständige Demo-Neuentwicklung nebenbei beginnen.
5. Passende Tests und Builds wiederholen, anschließend unabhängiges Re-Review.

Die dedizierten Playwright-Konfigurationen heißen `playwright.company.config.ts`, `playwright.sites.config.ts`, `playwright.account.config.ts` und `playwright.admin.config.ts` im Verzeichnis `pvad-designer`. Sie verwenden separate lokale Testports und überwiegend synthetische API-Daten. Keine regulären vom Nutzer gestoppten Dienste dauerhaft neu starten.

Abschlussbericht muss tatsächliche Korrekturen, geprüfte Fälle, weiterhin offene Befunde und übersprungene Prüfungen getrennt nennen. Dieser Handoff ist keine Merge- oder Produktionsfreigabe.

## 7. Umsetzung — 2026-12-09

Stand: umgesetzt, nicht committet. Auftrag des Nutzers: „schaue dir bitte den AI-Handoff an“.

### Korrekturen

- **F-01 (Admin):** Der Overview-Cache trägt einen Kontext aus Benutzer, aktiver Organisation und Rollen sowie eine
  Generation. `resetOverview()` leert ihn bei Abmeldung, Sessionablauf und Organisationswechsel; `dashboardPage()`
  setzt ihn zurück, sobald der Kontext nicht mehr passt. `loadOverview()` übernimmt eine Antwort nur, wenn Generation
  und Kontext beim Abschluss noch stimmen. Freigaben und Systemstatus werden zusätzlich beim Rendern nur für einen
  aktuellen Systemadministrator angezeigt.
- **F-02 (Account):** `dashboard.ts` zählt bei jedem Kontext-Reset eine Generation hoch und merkt sich Benutzer und
  Organisation des Abrufs. Antworten älterer Generationen oder eines anderen Kontexts ändern weder Daten noch
  `loading`/`loaded`.
- **F-03 (Account, Admin):** `renderShell()` stellt nach dem Austausch den vorherigen Menüzustand vollständig wieder
  her (Klasse, ARIA, `inert`, Backdrop, Scrollsperre); der Fokus bleibt nur dann im Menü, wenn er dort war. Schließen
  räumt auf, sobald Sidebar oder Body „offen“ melden, auch wenn beide sich widersprechen. Admin entfernt die Sperre
  zusätzlich bei Abmeldung, Sessionablauf und jedem Rendern ohne angemeldeten Nutzer.
- **F-04 (Admin):** `adminOverview.trials` liest alle Seiten (je 100, Sicherheitsgrenze 50 Seiten) und meldet
  `complete`. Gezählt werden nur gültige Enddaten zwischen jetzt und +14 Tagen; bei unvollständigem Abruf erscheint
  keine Zahl. Ein serverseitiger Datumsfilter wäre effizienter (Backend-Änderung, nicht Teil dieses Auftrags).
- **F-05 (Doku):** Suchrangfolge exakter Titel → Titel-Präfix → Wortanfang → sonstiger Treffer; stabile Reihenfolge
  bei Gleichstand; erst danach die ersten zehn. Enter öffnet das zuerst markierte Ergebnis.
- **U-02:** `docs/pvad-brand-asset-inventory.md` – die älteren Aussagen zur Textkachel sind als historisch gekennzeichnet,
  der Abschnitt vom 2026-12-08 als aktueller Stand; Account/Admin ergänzt, Tabelle oben aktualisiert.
- **Doku-Nachweise:** Inventar und Zuordnung neu erzeugt (nur Quell-Prüfsummen geändert); 28 Aufgaben mit aktuellem
  Fingerabdruck, 18 verifizierte mit neuem Nachweis.

### Regressionstests (V-01)

Synthetische API-Antworten; zurückgehaltene Antworten werden im Test ausdrücklich freigegeben, gewartet wird auf die
Antwort selbst, nicht auf Zeit.

- `admin-redesign.spec.ts`: Systemadministrator → Abmeldung → Organisationsadministrator ohne Neuladen; verspätete
  Antwort des alten Kontexts; Trials über Seite 2 mit vergangenem, ungültigem und gültigem Datum; unvollständiger
  Trial-Abruf; Menü bei asynchronem Render (offen bleibt konsistent, Escape räumt auf, Abmeldung aus offenem Menü ohne
  Scrollsperre).
- `account-redesign.spec.ts`: verspätete Antwort von A nach vollständig geladenem B; umgekehrte Reihenfolge; Menü bei
  asynchronem Render.
- `docs-redesign.spec.ts`: Rangfolge für „text“ und Enter öffnet den obersten Treffer.
- Gegenprobe mit den Dateien vor dieser Umsetzung: alle neuen F-Tests rot, außer „umgekehrte Reihenfolge“ (sichert
  einen bereits korrekten Fall ab).

### Ergebnisse

| Prüfung | Ergebnis |
| --- | --- |
| Admin-Browser-Suite | 23 bestanden, 3 übersprungen |
| Account-Browser-Suite | 27 bestanden, 3 übersprungen |
| Documentation-/Demo-Browser-Suite | 45 bestanden, 3 übersprungen |
| Company-Browser-Suite | 48 bestanden, 10 übersprungen |
| Admin-Tests | 51 bestanden; Build mit `../../pvad-designer/node_modules/.bin/vite build` ok |
| Account-Tests / Typecheck / Build | 63 bestanden / ok / ok |
| Company-Tests | 92 bestanden, 1 fehlgeschlagen (Speicher-Katalog, siehe oben – unverändert offen) |
| Documentation / Demo | 79 / 7 bestanden, Builds ok |
| Brand- und Build-Consistency-Tests | 18 bestanden |
| Dokumentations-Gesamtprüfung | Code 0, 138 bestanden |
| `git diff --check` | bestanden |

### Weiterhin offen / nicht umgesetzt

- **U-01** und **V-02**: am 2026-12-09 entschieden und umgesetzt, siehe Abschnitt 8.
- `npm run build --prefix websites/PVAD.Admin` braucht installierte Abhängigkeiten im Admin-Ordner (in diesem
  Arbeitsbaum fehlen sie); nicht geprüft.
- Kein Firefox/WebKit; keine Tests gegen echte Server. Dieser Abschnitt ist keine Merge- oder Produktionsfreigabe.

## 8. U-01 und V-02 — 2026-12-09

Stand: umgesetzt, nicht committet. Entscheidung des Nutzers: „ja, setze U-01 und V-02 so um“ (kurzfristig ehrlich
benennen; technischer Fehler mit Hinweis und Wiederholen, fehlende Rechte weiter still).

### Korrekturen

- **U-01 (Demo):** Der Reiter heißt „Data“ statt „Code“ (`renderers.js`, `interactions.js`). Über dem JSON steht:
  „Illustrative demo descriptor: the data behind this example, not integration code. For working code, use the source
  and documentation links.“ Inhalt unverändert; keine neue Behauptung zu Ausführung oder PDF-Erzeugung. Die inhaltliche
  Erweiterung bleibt einem freigegebenen Demo-Konzept vorbehalten.
- **V-02 (Admin, Account):** Ein Abruf, der mit 401, 403 oder 404 endet, blendet die Zahl weiter still aus (401 übernimmt
  der Sitzungsablauf). Jeder andere Fehler (API nicht erreichbar, Serverfehler) wird als technischer Fehler gemerkt.
  Das Dashboard nennt die betroffenen Bereiche in einem Hinweis (`role="status"`) mit „Retry“; nicht geladene Werte
  erscheinen nie als 0. Wiederholen nutzt denselben Generations-/Kontextschutz wie F-01/F-02: eine Antwort, die nach
  Abmeldung oder Organisationswechsel eintrifft, wird verworfen. Bereits sichtbare Werte bleiben während des Wiederholens
  stehen; „Retry“ ist dann `aria-disabled`, damit der Fokus nicht verloren geht. Danach liegt der Fokus wieder auf „Retry“
  (Fehler besteht weiter) oder auf der Seitenüberschrift (alles geladen). Systemweite Bereiche werden für
  Nicht-Systemadministratoren auch im Hinweis nicht genannt.

### Tests

- `admin-redesign.spec.ts`: technischer Fehler mit Hinweis, kein „Users“-Wert, Retry lädt nach (Fokus Überschrift);
  bleibender Fehler (Fokus auf Retry); Retry-Antwort nach Abmeldung/Anmeldung als Organisationsadministrator wird
  verworfen; im bestehenden 403-Test kein Hinweis.
- `account-redesign.spec.ts`: dieselben drei Fälle (Kontextwechsel per Organisationswechsel) plus „fehlende Rechte
  bleiben still“.
- `demo-redesign.spec.ts`: Reiter „Data“ statt „Code“, Hinweistext sichtbar.
- Gegenprobe mit dem Stand vor dieser Umsetzung: alle neuen Tests rot, außer „fehlende Rechte bleiben still“ (sichert
  das bisherige, gewollte Verhalten ab).

### Ergebnisse

| Prüfung | Ergebnis |
| --- | --- |
| Admin-Browser-Suite | 29 bestanden, 3 übersprungen |
| Account-Browser-Suite | 35 bestanden, 3 übersprungen |
| Documentation-/Demo-Browser-Suite | 45 bestanden, 3 übersprungen |
| Admin / Account / Demo / Documentation (Node) | 51 / 63 / 7 / 79 bestanden; Account-Typecheck ok |
| Company-Tests | 92 bestanden, 1 fehlgeschlagen (Speicher-Katalog, unverändert offen) |
| Brand-Tests | 11 bestanden |
| Builds Admin, Account, Demo (pvad-designer-Vite) | ok |
| Dokumentations-Gesamtprüfung | Code 0, 138 bestanden |
| `git diff --check` | bestanden |

Nicht geprüft: Firefox/WebKit, echte Server, `npm run build` im Admin-Ordner (fehlende Abhängigkeiten). Keine Merge-
oder Produktionsfreigabe.

## 9. Unabhängiges Re-Review — zwei verbleibende Fehler

Stand: 2026-12-09. Branch weiterhin `feature/create-pdf-workspace-redesign`, HEAD `de9d2b57`.
Die lokalen Korrekturen wurden erneut gelesen und geprüft. Dieser Abschnitt ergänzt die bisherigen Ergebnisse;
frühere Befunde werden dadurch nicht erneut als unbehoben eingestuft. Die Umsetzung von R-01/R-02 ist noch offen.
Der Nutzerauftrag für diese Ergänzung erlaubt den Handoff, keine Codekorrekturen oder Commits.

### R-01 — P2: Account behandelt einen optionalen Berechtigungsfehler global

**Fundstellen:**

- `websites/PVAD.Account/src/pages/dashboard.ts:70`: optionale Dashboard-Abrufe über `optional()`.
- `websites/PVAD.Account/src/api.ts`, `request()`: 403 löst grundsätzlich `pvad:access-denied` aus, außer bei
  `PVADAPI010` oder explizit unterdrückter Weitergabe (`broadcastAccessDenied: false`).
- `websites/PVAD.Account/src/main.ts`: der globale Access-denied-Handler setzt den gesperrten Seitenzustand.
- `pvad-designer/e2e/account-redesign.spec.ts:305`: `failureRouter()` verwendet für fehlende Rechte
  `403 / PVADAPI010`.
- Backend-Vertrag: `PVAD.WebApi/Infrastructure/PvadApiProblems.cs` definiert `PermissionDenied` als
  `PVADAPI002`; `PVADAPI010` bedeutet `VerificationRequired`. Der Authorization-Middleware-Handler verwendet
  diesen Problemvertrag für verweigerte Berechtigungen.

**Unabhängig mit synthetischen Antworten im Browser reproduziert:**

1. Angemeldetes Konto mit Organisations- und Subscription-Leserechten auf `/dashboard` öffnen.
2. Organisation und Subscription erfolgreich beantworten.
3. Den optionalen Abruf `account/subscription/usage` mit `403`, Content-Type `application/problem+json`
   und Body `{"status":403,"code":"PVADAPI002","title":"Permission denied"}` beantworten.
4. Statt eines Dashboards ohne Usage-Kennzahl erscheint die gesamte Seite als
   „You do not have access to this page“. Die gültige Subscription-Zusammenfassung ist verschwunden.

**Ursache:** Der globale Fehlerzustand wird bereits in `request()` ausgelöst, bevor `optional()` den Fehler
auffängt. Der bestehende Test besteht wegen des speziell ausgenommenen Verifizierungscodes und bildet den
tatsächlichen Berechtigungsfehler nicht ab.

**Erforderliche Korrektur:** Optionale Overview-Lesezugriffe sollen einen normalen 403 lokal behandeln können,
wie für V-02 vorgesehen. Dafür einen begrenzten Request-/API-Weg verwenden, der die globale Access-denied-
Weitergabe nur für diese Abrufe unterdrückt. Nicht pauschal den Schutz aller Account-Seiten deaktivieren.
401 muss weiterhin den Sitzungsablauf auslösen; technische Fehler müssen Hinweis und Retry behalten.

**Abnahme und Tests:**

- Den Test für fehlende Rechte mit dem tatsächlichen Code `PVADAPI002` ausführen.
- Bei verweigerter Usage-Abfrage bleibt das Dashboard mit den erfolgreich geladenen Subscription-Daten sichtbar;
  nur die fehlende Kennzahl entfällt, ohne technischen Fehlerhinweis.
- Einen weiteren optionalen Abruf mit verweigerter Berechtigung prüfen.
- Nicht-optionale geschützte Seiten behandeln fehlende Rechte weiterhin korrekt.
- 401, 503, Retry sowie der bestehende Schutz vor Antworten eines alten Organisationskontexts bleiben wirksam.

### R-02 — P2: Admin zeigt bei teilweise fehlgeschlagenen Maildaten eine irreführende Gesamtsumme

**Fundstelle:** `websites/PVAD.Admin/src/main.js:602`, insbesondere die Berechnung von `mailProblems`
um Zeile 604. Die Formel ersetzt einen fehlenden Teilwert durch 0, solange der andere Teilwert vorhanden ist.
Betroffen sind sowohl die Kennzahl „Mail delivery problems“ als auch der Eintrag im Bereich „Needs attention“.

**Unabhängig mit synthetischen Antworten im Browser reproduziert:**

1. Admin-Dashboard öffnen.
2. Mail-Abfrage mit `status=Failed` mit 503 beantworten.
3. Mail-Abfrage mit `status=DeadLetter` erfolgreich mit `total: 0` beantworten.
4. Das Dashboard zeigt den technischen Fehlerhinweis samt Retry, aber zugleich
   „Mail delivery problems: 0“ und „Mail deliveries failed or undeliverable: 0“.

Der Hinweis behauptet gleichzeitig: „They are hidden, not counted as zero.“ Die tatsächliche Anzahl fehlgeschlagener
Zustellungen ist jedoch unbekannt. Auch eine positive Teilsumme wäre keine vollständige Gesamtzahl.

**Erforderliche Korrektur:** Die Gesamtsumme nur bilden, wenn beide benötigten Teilwerte erfolgreich vorliegen.
Andernfalls beide Gesamtdarstellungen ausblenden oder ausdrücklich als unvollständige Teilinformation kennzeichnen.
Technischen Fehlerhinweis und Retry beibehalten. Einen fehlenden beziehungsweise nicht lesbaren Teilwert nicht
implizit als 0 interpretieren.

**Abnahme und Tests:**

- `Failed` liefert 503, `DeadLetter` liefert 0: keine vollständige Gesamtzahl 0 behaupten.
- Umgekehrten Fehlerfall sowie einen erfolgreichen positiven Teilwert bei fehlender Gegenhälfte prüfen.
- Beide Abrufe erfolgreich: korrekte Summe einschließlich eines echten Ergebnisses 0.
- Retry stellt nach Erfolg die vollständige Summe an beiden Stellen wieder her und entfernt den Hinweis.
- Beide Abrufe fehlgeschlagen sowie fehlende Berechtigung für nur einen Teilwert dürfen keine scheinbar
  vollständige Summe ergeben.

### Unabhängig verifizierter Stand und Prüfungen

- Die bisherigen F-01 bis F-05 sind in den erneut ausgeführten Regressionstests abgesichert.
- U-01: Demo-Reiter heißt jetzt „Data“ und erklärt den illustrativen Inhalt.
- U-02: Historische Markenangaben sind entsprechend gekennzeichnet.
- Die beiden neuen Befunde betreffen die verbleibenden Lücken der V-02-Fehlerbehandlung.

| Prüfung im Re-Review | Ergebnis |
| --- | --- |
| Company-Browser-Suite | 48 bestanden, 10 übersprungen |
| Documentation-/Demo-Browser-Suite | 45 bestanden, 3 übersprungen |
| Account-Browser-Suite | 35 bestanden, 3 übersprungen |
| Admin-Browser-Suite | 29 bestanden, 3 übersprungen |
| Browser gesamt | 157 bestanden, 19 übersprungen |
| Account / Admin / Documentation / Demo (Node) | 63 / 51 / 79 / 7 bestanden |
| Company (Node) | 92 bestanden, 1 fehlgeschlagen: bekannter Speicherkatalog-Befund |
| Shared Brand und Build Consistency | 18 bestanden |
| Account-Typecheck | bestanden |
| Dokumentations-Gesamtprüfung | bestanden, darunter 138 Tests |
| Alle fünf Website-Builds | bestanden über das vorhandene `pvad-designer`-Vite-Binary |
| Versionsprüfung und `git diff --check` | bestanden |

Die zusätzlichen Reproduktionen sind noch keine eingecheckten Regressionstests. Lokale Hilfsdatei:
`/tmp/pvad-rereview-failures.cjs`; ihr Fortbestand ist nicht garantiert. Prüfprotokolle: `/tmp/pvad-rereview-*`.
Keine Prüfung gegen echte Produktionsdaten, Firefox oder WebKit. Der reguläre Admin-npm-Buildpfad bleibt wegen
fehlender lokaler Admin-Abhängigkeiten gesondert zu prüfen.

**Nächster Schritt bei Umsetzungsauftrag:** R-01 und R-02 mit passenden Regressionstests beheben, Account-/Admin-
Browser-Suiten und relevante Prüfungen wiederholen, anschließend Re-Review. Bestehende Änderungen erhalten und
ohne gesonderten Auftrag nichts committen oder pushen.

## 10. Umsetzung R-01 und R-02 — 2026-12-09

Stand: umgesetzt, nicht committet.

### Korrekturen

- **R-01 (Account):** Neuer, begrenzter Lese-Weg `accountOverview` in `websites/PVAD.Account/src/api.ts` mit
  `broadcastAccessDenied: false`, ausschließlich für die sechs optionalen Dashboard-Abrufe (Organisation, Abo, Nutzung,
  Mitglieder, Dienstkonten, Sitzungen). Ein 403 (auch `PVADAPI002`) lässt nur die betroffene Angabe still weg. Alle
  anderen Seiten nutzen unverändert die globale Access-denied-Behandlung; 401 löst weiter den Sitzungsablauf aus;
  technische Fehler behalten Hinweis und Retry.
- **R-02 (Admin):** `mailProblems` wird nur gebildet, wenn `Failed` und `DeadLetter` beide gelesen wurden. Fehlt ein
  Teil (technischer Fehler oder fehlende Berechtigung), entfallen Kennzahl und „Needs attention“-Eintrag; ein fehlender
  Teil wird nie als 0 gezählt. Hinweis und Retry bleiben.

### Tests

- `account-redesign.spec.ts`: der Test für fehlende Rechte nutzt jetzt `403 / PVADAPI002`; zusätzlich verweigerte
  Mitgliederabfrage (Dashboard bleibt, keine Mitgliederzahl, kein Hinweis); nicht-optionale Seite `/subscription`
  zeigt bei `PVADAPI002` weiter „access denied“.
- `admin-redesign.spec.ts`: Failed 503 / DeadLetter 0; DeadLetter 503 / Failed 0; Failed 503 / DeadLetter 4; beide 503;
  Failed 403 / DeadLetter 2 (ohne technischen Hinweis); beide 0 ergibt echte 0; Retry stellt die Summe an beiden Stellen
  her und entfernt den Hinweis.
- Gegenprobe mit dem Stand vor dieser Umsetzung: Admin 5 von 7 R-02-Tests rot (grün bleiben „beide 503“ und „beide 0“,
  die bereits korrekte Fälle absichern); Account beide Dashboard-Tests rot, die Absicherung der nicht-optionalen Seite
  grün.

### Ergebnisse

| Prüfung | Ergebnis |
| --- | --- |
| Admin-Browser-Suite | 43 bestanden, 3 übersprungen |
| Account-Browser-Suite | 39 bestanden, 3 übersprungen |
| Admin / Account (Node) | 51 / 63 bestanden; Account-Typecheck ok |
| Builds Admin, Account (pvad-designer-Vite) | ok |
| Dokumentations-Gesamtprüfung | 138 bestanden |
| `git diff --check` | bestanden |

Nicht erneut ausgeführt (nicht berührt): Company-, Doku-/Demo-Suiten. Nicht geprüft: Firefox/WebKit, echte Server,
`npm run build` im Admin-Ordner. Keine Merge- oder Produktionsfreigabe.

## 11. CI-Namensregister nach Website-Commit — 2026-12-09

Beim angeforderten Commit/Push/Merge stoppte `version-policy` nach Commit `3cb50b1c` im unveränderten
`former-name-guard.mjs`. Die aktualisierten Screenshots enthielten andere zufällige Treffer in den komprimierten
Bytes als die früheren Bilder. Dashboard und Organizations wurden visuell auf die aktuelle Marke geprüft und mit
ihren SHA-256-Werten im bestehenden Register gepinnt; die nicht mehr zutreffenden Ausnahmen für Dashboard Mobile
und Licenses wurden entfernt. Bilddateien und Prüflogik wurden hierfür nicht verändert.

Die generierten Dokumentationsinventare verzeichnen vorhandene historische Native-Projekt-Testdateien und
veröffentlichte PDF-Trust-Nachweise unter ihren tatsächlichen Dateinamen. Ihre beiden exakten Inventarpfade wurden
als `evidence-reference` eingeordnet; weder die historischen Nachweise noch ihre Referenzen wurden umbenannt.
Die Namensprüfung bleibt aktiv und besteht mit dem aktualisierten Register. Diese CI-Korrektur ist keine Aussage,
dass alle übrigen Pflichtprüfungen oder die für develop erforderliche PR-Freigabe erfüllt sind.

## 12. Schema-Register und Release-Vorbereitung — 2026-12-09

Die nächste `version-policy`-Ausführung bestand die Namensprüfung, scheiterte aber an drei fehlenden
Dokumentationsschema-Einträgen. Content-, Maintenance- und Topics-Schema erhielten kanonische `$id`-Annotationen
und Einträge in `docs/schema/schema-aliases.json`. Der begrenzte lokale Validator akzeptiert nun auch diese reine
Metadatenannotation; unbekannte Validierungsschlüssel und ungültige Daten werden weiter abgelehnt. Inventar,
Zuordnung und die drei betroffenen Pflegenachweise wurden nach gezielter Prüfung aktualisiert. Lokal bestanden
185 Konfigurationstests, sechs Schema-Identitätstests, 138 Dokumentationsprüfungen und 29 Versionierungs-/Release-
Author-Tests; Namens-, Versions- und Whitespace-Prüfungen bestanden ebenfalls.

Der Nutzer hat die vorgeschlagene Release-Vorbereitung genehmigt. Der Dry Run ergibt 2.0.0 aufgrund der bestehenden
Major-Fragmente. `docs/plans/pvad-2.0.0-release-draft.md` enthält eine redaktionelle Zusammenfassung, Umstellungshinweise
und noch offene Freigaben. Einige ältere Fragmente enthalten durch den späteren Hard Cut überholte
Kompatibilitätszusagen; vor dem tatsächlichen Vorbereiten des Release-Eintrags ist ein Abgleich erforderlich.
`VERSION` und das veröffentlichte Manifest bleiben bis zum Merge und zur eigentlichen Release-Vorbereitung
unverändert. Es wurde kein Tag, keine GitHub-Veröffentlichung und kein Deployment erstellt.

## 13. Weitere Pflichtprüfungen nach erfolgreicher version-policy — 2026-12-09

Der folgende Frontend-Job scheiterte am Dokumentations-Impact-Audit: BrandLogo sowie die Code-Editor- und
E-Rechnungs-Sprachdateien waren noch keinem Review-Thema zugeordnet. Drei begrenzte Routing-Regeln ordnen sie
jetzt den bestehenden Themen zu; unbekannte Produktpfade bleiben weiterhin Fehler. Die drei betroffenen
Pflegenachweise wurden nach erfolgreichem Impact-Audit und Routing-Tests aktualisiert.

Der bekannte Speicherkatalog-Befund wurde anhand der vorhandenen Leser/Schreiber behoben: Die verschobene
Recent-Content-Konstante erhielt ihre tatsächliche Quelle, und acht bereits vorhandene Präferenzbereiche wurden
mit Schlüsseln beziehungsweise dem tatsächlich verwendeten Schlüsselausdruck, Daten und Lebensdauer erfasst.
Es wurden weder Speicherzugriffe noch Tracking oder optionale Speicherung hinzugefügt.

Der vollständige Designer-Testlauf fand außerdem eine veraltete isolierte Render-Testumgebung: Sie stellte die
inzwischen verwendeten Account-Label-Helfer nicht bereit. Der Test führt jetzt die tatsächlichen Helferdeklarationen
aus, ohne die Account-Shell zu bootstrappen. Danach bestanden alle 1.545 Tests in 137 Suiten und ein Snapshot;
die TypeScript-Prüfung bestand ebenfalls. Alle 93 Company-Tests, neun Routing-/Speicherkatalog-Tests und
138 Dokumentationsprüfungen bestanden.

Die Dependency- und MCP-Container-Prüfungen meldeten dieselbe Windows-Prozessstart-Abhängigkeit. Der bestehende
MCP-Override wurde von cross-spawn 7.1.0 auf den kompatiblen Fix 7.1.1 aktualisiert, einschließlich Lockfile.
Quelle: [offizieller Sicherheitshinweis](https://github.com/advisories/GHSA-w3gc-668g-rf8f).
Nach sauberer Installation bestanden der Produktions-Audit ohne Befunde, MCP-Typecheck, 35 Tests, Build und
Distribution-Smoke-Test. Eine erneute Containerprüfung und die übrigen Remote-Pflichtprüfungen bleiben CI-Aufgabe;
aus diesen lokalen Ergebnissen folgt keine Produktions- oder Mergefreigabe.

## 14. Gemeinsame Auswertung der verbliebenen Remote-Fehler — 2026-12-09

PR #218 war für `ea171a58` freigegeben, blieb aber wegen fehlgeschlagener Pflichtprüfungen blockiert.
Die Protokolle wurden vor einem weiteren Push gemeinsam ausgewertet:

- **dotnet:** Von 1.585 API-Tests bestand nur der hartcodierte Account-Mutationszähler nicht: erwartet 18,
  tatsächlich 19. Die zusätzliche Mutation ist die bereits implementierte freie native Lizenzverlängerung.
  Der Vertrag zählt jetzt bewusst 19 und verlangt ausdrücklich `AccountNativeLicensesController.RenewFree`.
  Die Prüfungen auf Autorisierung, CSRF, Audit-Attribute und eindeutige Audit-Aktionen bleiben unverändert.
- **frontend:** Der Tooling-Smoke-Test suchte noch `.pdf-hero` und `.pdf-tool-card`. Er prüft jetzt die aktuelle
  Startseitenüberschrift, beide Produkt-Werkzeugbereiche und weiterhin mindestens zehn Werkzeuge sowie
  Galeriesuche, Navigation und tatsächliche Spreadsheet-Eingabe. Entwicklung/Preview × Desktop/Mobile bestanden.
- **dependency-security:** Zusätzlich zum bereits korrigierten MCP-Lockfile enthielt der Designer-Lockfile
  betroffene Prozessstart- und WebSocket-Unterabhängigkeiten. Kompatibel auf cross-spawn 7.1.2 und ws 8.23.1
  aktualisiert; keine pauschale Major-Aktualisierung und keine Änderung des Audit-Schwellwerts. Nach sauberer
  Installation bestanden Designer-Typecheck, 1.545 Tests in 137 Suiten, ein Snapshot und der Produktionsbuild.
  Der Audit mit `--audit-level=high` besteht; 24 moderate Meldungen bleiben sichtbar und werden nicht als behoben
  dargestellt. Der geänderte Lockfile wurde im bestehenden Byte-Ausnahmeregister erneut exakt gepinnt.
- **artifact-contract:** Der Upload war erfolgreich, der unmittelbar folgende Namensabruf fand das Artefakt nicht.
  Der Download verwendet jetzt die vom Upload zurückgegebene eindeutige ID. Die abschließende Prüfung aller
  Dateinamen und Hashes bleibt bestehen. 15 lokale Workflow-/Artefakt-Vertragstests und die synthetische
  Fixture-Erstellung/-Prüfung bestanden. Der tatsächliche Action-Transport muss erneut in CI geprüft werden.

Die workflowbezogenen Pflegenachweise wurden nach der gezielten Prüfung aktualisiert. Dokumentations-Gesamtprüfung
(138 Tests), Versionierungs-/Release-Author-Tests (29), Namensprüfung und Whitespace-Prüfung bestanden.

Separat bestehen in der nativen ImageAnalysis-Suite des vorigen Remote-Laufs weiterhin 40 Fehler unter Linux,
27 unter Windows und drei unter macOS, jeweils bei 181 Tests. Das sind keine grünen nativen Gesamtprüfungen.
Es wurden dafür weder OCR-Erwartungen noch Bildreferenzen gelockert oder CI-Prüfungen abgeschaltet.
Neue lokale Resultate ersetzen keine erneute Remote-Pflichtprüfung und keine Freigabe des letzten Pushs.

Der isolierte Account-Vertragstest bestand nach dem vollständigen Build mit 19 geschützten Mutationen;
temporäre Testschlüssel und Builds wurden bereinigt, Quell-Truststore und reguläre Lizenz-Builds blieben unverändert.
Beim Vorabprüfen der nachfolgenden Frontend-Schritte wurden außerdem die synthetischen Admin-Dashboard-Antworten,
der neue Hilfe-Einstieg für die Markenprüfung und die konfigurationsabhängige Account-Testadresse angepasst.
Die Account-Rechtstext-Testidentität erhält nur die für diesen Test benötigte Profilberechtigung, damit der
nachfolgende Dashboard-Aufbau keine nicht simulierten Nebenabfragen an einen echten API-Server sendet.
Produktcode und rechtliche Bestätigungsanforderungen wurden dafür nicht verändert.

Zusätzlich bestanden: 12 Markenfälle plus 12 lokalisierte Designer-Zugriffsverweigerungen, alle vier Designer-
Tooling-Varianten, 12 React-Komponentenfälle, alle vier Admin-Tooling-Varianten und beide geschützten Handbuch-
Smoke-Läufe, die Diagramm-Smokes in Entwicklung/Preview auf Desktop/Mobil sowie 28 Rechtstext-Browserfälle.
Die Account-Auth-Konfiguration wurde separat auf die weiterhin passende Testadresse geprüft.
