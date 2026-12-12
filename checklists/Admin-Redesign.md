# PVADE Admin neu gestalten

Stand: 2026-12-08. Auftrag des Nutzers: „Jetzt machen wir weiter mit admin pages“.
Entwürfe: eigene Design-Datei **„PVADE Admin – Neugestaltung“** (https://claude.ai/artifact/Xr2nAqyMvtYCPRS7nQro5d;
Tafeln *Plan und Entscheidungen*, *Rahmen und Dashboard*, *Listen*).
Vorgehen wie bei Company, Doku/Demo und Account: heute → Entwurf → Freigabe → Einbau → Prüfung → Commit nur auf Auftrag.
Lokale Vorschau aus dem Arbeitsbaum: Admin auf 5299, API-Proxy auf einen geschlossenen Port (Dienst des Nutzers auf
5177 und die API auf 5086 unberührt). Screenshots mit den synthetischen Daten aus
`websites/PVAD.Admin/scripts/capture-documentation-screenshots.mjs` (Kopie im Scratchpad, die Bilder im Repo wurden
nicht überschrieben).

## Umfang

- 17 Bereiche: Dashboard, Nutzer (+ Detail), Organisationen, Rollen, Abos, Lizenzen, Native Lizenzen,
  Migrationsfreigaben, Dienstkonten, Mail, Audit, Systemstatus, Settings, Rechtsdokumente, Abhängigkeiten,
  Release Notes, Admin-Doku; dazu Anmeldung und öffentliche Aktionsseiten (Einladung, Passwort, E-Mail-Wechsel).

## Befunde heute

- Eigene Optik (Schiefer-Blau, blaue Knöpfe), Logo oben angeschnitten.
- Dashboard zeigt internen Entwicklungsstand („Persistent identity – PostgreSQL-backed …“, „Mail and recovery:
  Planned“, obwohl „Mail delivery“ existiert) statt Betriebslage; Kacheln „Organizations / Assigned roles / Last login“.
- Abo-, Lizenz- und Organisationsseiten beginnen mit großen Anlegeformularen, die Liste steht darunter.
- „Settings“ ist ein Platzhalter („Settings API not connected yet“, gesperrter Knopf) in der Navigation.
- Nutzer-Tabelle eng; Produktzugriff als acht Einzel-Chips je Zeile.
- Telefon: Textknopf „Menu“, Menü endet mitten im Bildschirm; 17 Punkte ohne Icons.
- Die Bilder der Admin-Dokumentation (`PVAD.WebApi/AdminDocumentation/images`) entstehen aus diesen Seiten.

## Regeln

- Abläufe, Rechte (inkl. „nur Systemadministrator“), Audit-Pflichten, API-Aufrufe und Formular-Texte bleiben.
- Gleiche Farben und Knöpfe wie Company/Account; Feather-Icons.
- Keine erfundenen Zahlen; Dashboard-Werte nur aus vorhandenen Schnittstellen und nur mit Berechtigung.

## Entscheidungen (freigegeben 2026-12-09: „ja, du hast meine Freigabe“)

- [x] R → **wie empfohlen**. Rahmen wie Account (Navy, Gruppen, Icons, Person unten, Kennzeichen „Operator console“) (empfohlen) / nur Farben.
- [x] S → **wie empfohlen**. Dashboard: S1 Betriebslage – Kennzahlen, „Needs attention“, letzte Aktivität, Schnellaktionen (empfohlen) /
      S2 nur neu gestalten.
- [x] T → **wie empfohlen**. Listen: Liste zuerst, Anlegen hinter einem Knopf; kompakte Nutzerzeilen (empfohlen) / Reihenfolge wie heute.
- [x] U → **wie empfohlen**. „Settings“-Platzhalter aus der Navigation nehmen, bis die Schnittstelle existiert (empfohlen) / sichtbar lassen.
- [x] V → **wie empfohlen**. Doku-Bilder nach dem Umbau mit dem vorhandenen Skript neu aufnehmen (überschreibt Repo-Bilder; empfohlen) / lassen.

## Schritte nach Freigabe

- [x] 1 Rahmen (R), Navigation (U), Telefon; Tests. (2026-12-09)
  - Navy-Seitenleiste wie Account: Navigation in Gruppen mit Feather-Icons, aktive Organisation oben, Person mit
    Initialen und Rolle, „Sign out“ und Version unten. Obere Leiste mit „Operator console“, Admin documentation, Account.
  - „Settings“ nicht mehr in der Navigation; `/settings` zeigt weiter den Hinweis (Dokumentations-Routen unverändert).
  - Telefon: Navy-Kopfleiste mit Logo und Menü-Knopf; Menü darunter, Seite dahinter `inert`, Fokus im Menü, Escape
    gibt den Fokus zurück, Verbreitern schließt. Seitenleiste und Kopf bleiben beim Scrollen stehen.
  - Die Merkmale aus `tests/accessibility-contract.test.js` (Skip-Link, Navigationsname, Menü-Attribute) sind wörtlich erhalten.
- [x] 2 Dashboard (S1). (2026-12-09)
  - Kennzahlen Nutzer, Organisationen, Abos (davon aktiv), Mail-Probleme (Failed + DeadLetter); „Needs attention“
    (offene Migrationsfreigaben, Trials mit Ende in 14 Tagen, Mail-Probleme, Systemstatus); letzte 5 Audit-Ereignisse;
    Schnellaktionen. Freigaben und Systemstatus nur für Systemadministratoren (und nur dann abgefragt).
  - Neue Lesefunktionen `adminOverview` in `src/api.js` mit `localForbidden`: ein 403 blendet nur die betroffene Zahl
    aus, statt die Seite auf „Access denied“ umzuschalten. Nicht lesbare Werte erscheinen nicht (nie als 0).
  - Der frühere interne Entwicklungsstand („Persistent identity …“, „Mail and recovery: Planned“) ist entfernt.
- [x] 3 Listen (T). (2026-12-09)
  - Anlegen bei Nutzern, Organisationen, Abos, Lizenzen und Dienstkonten als aufklappbarer Bereich mit Knopf oben rechts;
    Liste zuerst. Auf/Zu übersteht Neu-Renderings; `#create` öffnet den Bereich (Schnellaktionen des Dashboards).
  - Nutzerzeile: E-Mail und Benutzername unter dem Namen, Spalten „Email“ und „Organization“ entfallen (Organisation
    steht in der Seitenleiste); Produktzugriff als „3 products“ mit Tooltip und vollständiger Liste für Screenreader.
- [x] 4 Doku-Bilder (V), Prüfungen. (2026-12-09)
  - `websites/PVAD.Admin/scripts/capture-documentation-screenshots.mjs` gegen den Arbeitsbaum (5299) ausgeführt:
    12 Bilder in `PVAD.WebApi/AdminDocumentation/images/` neu. `native-licenses.png` und `native-licenses-mobile.png`
    erzeugt das Skript nicht; sie zeigen noch den alten Rahmen.
  - Doku-Texte (`admin-documentation.json`) geprüft: beschreiben Abläufe allgemein, keine Änderung nötig.

## Tests (2026-12-09)

- `pvad-designer/playwright.admin.config.ts` (eigener Server 5300, API-Proxy auf geschlossenen Port, alle Antworten
  simuliert) + `e2e/admin-redesign.spec.ts`: 14 bestanden, 2 übersprungen (Chromium Desktop/Mobil).
  Gegenprobe mit dem alten Admin-Stand: alle 7 Desktop-Tests rot.
- Admin-Node-Tests 51/51, Build ok. `websites/shared/brand.test.js`: Logo-Anzahl in Admin 3 → 4 (Telefon-Kopfleiste).
- Übrige Seiten unverändert grün: Account 63/63 + 22 Browser-Tests, Company 92/93 (bekannter Speicher-Test) + 48,
  Demo/Doku 7 + 79 + 43 Browser-Tests, Doku-Prüfung 138 (Code 0), Brand 11/11, `git diff --check` sauber.

## Später

- `native-licenses.png` / `native-licenses-mobile.png` mit dem Werkzeug neu aufnehmen, das sie erzeugt hat.
- Systemstatus-Seite mit vollständigen synthetischen Daten prüfen (die Daten des Doku-Skripts decken sie nicht ab).
