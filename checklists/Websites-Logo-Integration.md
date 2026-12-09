# Logo in Account, Admin and Documentation

Stand: 2026-12-07. Auftrag des Nutzers: Punkt 6 der Nächste-Schritte-Liste („Logo in Account, Admin und Docs“).
Grundlage: das im Designer freigegebene Logo PVADᵉ (`output/pvad-logo/superscript-v2`, Laufzeitdateien in
`pvad-designer/public/brand/`) und die Design-Tafel „Logo: alle Formate“ (Abschnitt 5: Wortmarke + Klartext).

## Rahmen

- Nur Account, Admin und Documentation. **Company und Demo bleiben außerhalb** (keine allgemeinen
  Company-Designänderungen). Die gemeinsame Klasse `.pvad-brand` in `shared/styles/layouts.css` wird auch
  von Company und Demo genutzt und bleibt deshalb unverändert; Documentation bekommt eigene Regeln.
- Diese Seiten bekommen **kein eigenes Zeichen**: PVADᵉ-Wortmarke plus Klartext (Account, Administration,
  Documentation). Kein PVADᵖ/ˢ.
- Technische Namen, Titel, aria-Namen („PVADE Documentation home“ usw.), Routen und `brand.json` bleiben.
- Nur flache SVGs aus dem freigegebenen Satz; keine externen Bilddienste, keine neuen Farben für die UI.

## Schritte

- [x] Wortmarke (Farbe, Weiß/Orange) in `websites/shared/brand/` mit README; Favicon/ICO/Apple-Touch-Icon in
      `public/brand/` jeder Seite, weil der bestehende Einstiegs-Vertrag in `shared/brand.test.js` das verlangt.
- [x] Account: Anmeldeseite (dunkle Fläche), Seitenleiste (dunkel) und mobile Leiste (hell).
- [x] Admin: Anmelde- und öffentliche Seiten, Seitenleiste (dunkel).
- [x] Documentation: Kopfzeile (hell), eigene Regeln statt `.pvad-brand__mark`.
- [x] Favicon und Apple-Touch-Icon in den drei `index.html`.
- [x] Zugängliche Namen: Bild mit `alt="PVADE"` nur, wenn der Link nicht schon beschriftet ist; sonst `alt=""`.
- [x] Tests: Quelltext-Verträge (keine Text-Kachel „PVADE“ mehr, Bild + Klartext, Favicon-Links, Dateien vorhanden),
      Gegenprobe; bestehende Tests der drei Seiten und `shared`.
- [x] Build der drei Seiten; Bilder im Build vorhanden.
- [x] Sichtprüfung per Screenshot (Desktop und Telefon), eigener Vite-Port, laufende Dienste nicht anfassen.
- [x] Doku: `docs/pvad-brand-asset-inventory.md`, Dokumentationsinventar prüfen.

## Ergebnis 2026-12-07

- `websites/shared/brandLogo.js` (`pvadeLogo({ background, alt, className })`), Bild mit festen Maßen.
- Account: Anmeldeseite und Seitenleiste mit der Weiß/Orange-Fassung, mobile Leiste mit der Farbfassung,
  jeweils „PVADᵉ Account“; doppeltes „PVADE PVADE“ auf der Anmeldeseite entfällt.
- Admin: Anmelde- und öffentliche Seiten sowie Seitenleiste; „PVADᵉ Administration“. Das Logo behält auf der
  Anmeldung seine natürliche Breite (Sichtprüfung fand zuerst ein auf 371 px gestrecktes, mittiges Bild).
- Documentation: Kopfzeile „PVADᵉ Documentation“; Link-Name „PVADE Documentation home“ bleibt, Bild dekorativ.
- Prüfungen: Account-Typprüfung; Tests Account 63, Admin 51, Documentation 79, shared 40 (mit
  `--experimental-strip-types`) bestanden; zwei neue Verträge in `shared/brand.test.js`, Gegenprobe
  (alter Admin-Stand, veränderte Favicon-Kopie) jeweils rot; Builds der drei Seiten ok, Favicons im Build,
  Wortmarke als eingebettete Daten-URL; Screenshots Desktop und Telefon auf eigenen Ports 5288–5290.

## Später / außerhalb

- Company- und Demo-Seiten, E-Mails, PDF-Ausgaben, Installer.
- Markenrechtliche Prüfung (siehe `checklists/PVAD-Trademark-Clearance-Preparation.md`).
