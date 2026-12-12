# PVADE Account neu gestalten

Stand: 2026-12-08. Auftrag des Nutzers: „Jetzt machen wir weiter mit Account pages“.
Entwürfe: eigene Design-Datei **„PVADE Account – Neugestaltung“** (https://claude.ai/artifact/AqtYHapKnApskSN7sijwgc;
Tafeln *Plan und Entscheidungen*, *Anmeldung*, *Rahmen und Übersicht*, *Unterseiten*).
Vorgehen wie bei Company und Doku/Demo: heute → Entwurf → Freigabe → Einbau → Prüfung → Commit nur auf Auftrag.
Lokale Vorschau aus dem Arbeitsbaum: Account auf 5297 (Dienst des Nutzers auf 5178 unberührt). Screenshots und
Tests nutzen eine im Browser simulierte API mit synthetischen Daten (Alex Example, Example GmbH); es werden keine
echten Konten angelegt und kein laufender API-Server angefragt.

## Umfang

- 10 öffentliche Seiten: `/login`, `/register`, `/registration-pending`, `/verify-email`, `/forgot-password`,
  `/reset-password`, `/accept-invitation`, `/confirm-email`, `/designer-authorize` (+ `/` leitet weiter).
- 11 Kontoseiten: Übersicht, Profil, Organisation, Abo, Nutzung, Lizenzen, Entwicklerzugang, Sicherheit,
  Rechtliche Updates, Support, Schließung; dazu Rechtsprüfung (`/legal-review`) und „Kein Zugriff“.

## Befunde heute

- Eigene Optik (Schiefer-Blau, hellblaue Knöpfe) statt Navy/Orange wie Company, Doku und Demo.
- Anmeldung: Überschrift doppelt (linkes Feld und Formular); am Telefon füllt das Navy-Feld den ersten Bildschirm;
  keine Rechtslinks auf der Anmeldeseite.
- Übersicht fast leer; interner Satz „Application access remains separate from product entitlements“; keine
  Trial-Restlaufzeit.
- Fehler: Abzeichen „Trial workspace“ steht fest im Code (`dashboard.ts`) bei jeder Organisation.
- Rohwerte sichtbar: „Trialing“, „None billing“, „Pdf Generate“.
- Jedes Profilfeld mit eigenem, seitenbreitem Speichern-Knopf; zerstörerische Aktionen sehen aus wie andere.
- Kicker „Customer workspace“ auf jeder Seite; Navigation ohne Gruppen; „Menu“ als Textknopf am Telefon.

## Regeln

- Abläufe, Rechte, API-Aufrufe, Fehlermeldungen, Rechtstexte und die 6 Übersetzungen der Anmeldeseiten bleiben.
- Gleiche Farben und Knöpfe wie Company (site-chrome.css); Icons nur aus der Feather-Familie.
- Keine erfundenen Zahlen; Werte der Übersicht nur aus vorhandenen Schnittstellen und nur mit Berechtigung.

## Entscheidungen (freigegeben 2026-12-08: „ja, du hast meine Freigabe“)

- [x] N → **N1**. Rahmen: N1 Navy-Seitenleiste mit Gruppen + schmale Leiste oben (empfohlen) / N2 Company-Kopfzeile im Konto.
- [x] O → **O1**. Übersicht: O1 Abo-Status, Trial-Ende, Sitze, Nutzung, Abkürzungen (empfohlen) / O2 nur neu gestalten.
- [x] P → **wie empfohlen**. Anmeldeseiten: doppelte Überschrift weg, Rechtslinks, „Create account“ als Textlink (empfohlen) / nur Farben.
- [x] Q → **lesbare Werte**. Lesbare Werte für Rohwerte (empfohlen) / unverändert.
- [x] Fehler „Trial workspace“ → beheben; Schließungs-Link zusätzlich im Profil (Zusatzvorschlag freigegeben): aus dem Abo lesen, ohne Abo-Recht kein Abzeichen (unabhängig von N–Q).

## Schritte nach Freigabe

- [x] 1 Rahmen (N) und gemeinsame Bausteine; Anmeldeseiten (P); Tests. (2026-12-08)
  - `src/shell.ts`: Navy-Seitenleiste, Navigation in Gruppen (Your account · Organization · Help) mit Feather-Icons,
    Organisation oben (Umschalter bei mehreren), unten Person mit Initialen, „Sign out“, Version. Obere Leiste mit
    Documentation, Company site und „Open Designer“ (bei Konten ohne Organisation „Your licenses“ wie bisher).
  - Telefon: Navy-Leiste mit Logo und Menü-Knopf; Menü liegt darunter, Seite dahinter `inert`, Fokus auf dem ersten
    Eintrag, Escape schließt und gibt den Fokus zurück, Verbreitern schließt. Produkt-Links im Menü.
  - Seitenleiste und obere Leiste bleiben beim Scrollen stehen (`overflow-x: clip` statt `hidden`).
  - Anmeldeseiten: Formular ohne wiederholten Kicker/Untertitel (am Telefon sichtbar, weil das Feld dort nur eine
    schmale Leiste ist); „Forgot password?“ neben „Keep me signed in“; „Create account“ als Textlink; neue Rechtslinks
    (Terms, Privacy, Imprint, Storage settings) in allen 6 Sprachen – Übersetzungen der vier Wörter bitte prüfen lassen.
  - Gleiche Farben und Knöpfe wie Company (site-chrome.css); Fehlende Feather-Icons in `websites/shared/siteChrome.js`
    ergänzt, Typdatei `siteChrome.d.ts` neu.
- [x] 2 Übersicht (O) und Fehler „Trial workspace“; Tests. (2026-12-08)
  - Abzeichen aus dem Abo: z. B. „Trial · 12 days left“, „Active“; ohne Abo-Recht keines; ohne Organisation weiter
    „Personal account“ (und keine Anfragen, wie bisher getestet).
  - Kennzahlen (Trial-Ende bzw. Periodenende, Sitze mit Balken, Nutzung) und „Your workspace“ mit Zahlen aus den
    vorhandenen Schnittstellen – jede nur mit Berechtigung und optional (Fehler → Abschnitt fehlt).
  - Entfernt: Kacheln „Role“/„Organizations“ und der interne Satz zu „application access“.
- [x] 3 Unterseiten nach Muster, lesbare Werte (Q); Telefon; Tests. (2026-12-08)
  - `src/labels.ts`: Bezeichnungen für Abo-Status, Abrechnung, Bereitstellung, Kontoart, Mitgliedschaft, Lizenz und
    Schließung (Schlüssel = Backend-Enums); unbekannte Werte erscheinen unverändert. Fähigkeiten einheitlich formatiert
    („migration.pdf.code“ → „Migration · PDF · Code“) statt einer handgeschriebenen Namensliste.
  - Kicker „Customer workspace“ entfernt; Speichern-Knöpfe rechts statt seitenbreit; zerstörerische Aktionen
    (Schlüssel/Dienstkonto widerrufen, Mitglied entfernen, Sitzungen abmelden, Schließung) rot umrandet.
  - Profil: Abschnitt „Account or organization closure“ mit Link zu `/closure` (Support-Link bleibt).
  - Nicht umgesetzt: Profilfelder zu einem Formular zusammenlegen – das würde Abläufe ändern (je Feld eigener Aufruf).

## Tests (2026-12-08)

- `pvad-designer/playwright.account.config.ts` (eigener Server 5298, API-Proxy auf geschlossenen Port, alle Antworten
  simuliert): `e2e/account-redesign.spec.ts` + vorhandene `account-accessibility.spec.ts` (Zugriffsverbot) und
  `legal-account-admin.spec.ts` (Rechtsprüfung) → 22 bestanden, 2 übersprungen (Chromium Desktop/Mobil).
  Beide vorhandenen Specs lesen die Adresse jetzt aus `PVAD_ACCOUNT_URL` (Standard weiter 5178).
  Der vorhandene Registrierungs-Tastaturtest braucht eine laufende API; er ist ausgenommen und mit simulierter
  Richtlinie in `account-redesign.spec.ts` wiederholt.
- Gegenprobe mit dem alten Account-Stand: 8 von 9 neuen Desktop-Tests rot (der neunte prüft unverändertes Verhalten).
- Account: Node-Tests 63/63, Typprüfung ok, Build ok. Company 92/93 (bekannter Speicher-Test), Demo 7/7, Doku 79/79,
  Builds ok; Brand 11/11; Doku-Prüfung 138 (Code 0); Company-Suite 48, Demo/Doku-Suite 43; `git diff --check` sauber.
- Nicht ausgeführt: Tests gegen echte Server (`account-designer-flow`, `rename-account-designer`, `company-account-flow`).

## Später

- Übersetzungen „Terms/Privacy/Imprint/Storage settings“ (de/fr/es/it/ar) fachlich prüfen lassen.
- Sitzungsstatus („Active“/„Revoked“) und Nutzungs-Operation („render“) sind weiterhin Rohwerte aus der API.
