# Create PDF: Abnahme der drei UI-Nacharbeiten

Stand: 2026-12-16. Integrationsworktree auf develop `48ebc511`, uncommittete Änderungen.
Historischer UI-Prüfstand vor Commit. Nachtrag: Hauptintegration inzwischen als
`773fc354` auf `integration/create-pdf-workspace` committed; keine Pushes oder Merges.

## Umsetzung

- Ebenenbaum: Kontextmenü für Elemente und Gruppen, per Rechtsklick,
  Kontextmenütaste oder Umschalt+F10. Umbenennen, Duplizieren, Reihenfolge,
  Sichtbarkeit, Sperre, Gruppieren/Aufheben und Löschen verwenden bestehende
  Aktionen. Geerbte Sperren werden berücksichtigt. Escape schließt das Menü und
  gibt den Fokus zurück; Pfeiltasten navigieren zwischen verfügbaren Aktionen.
- Seitenvorlagen: Beim Ziehen aus Inhalte erscheinen Einfügepositionen vor,
  zwischen und nach den vorhandenen Seiten direkt in der Seitenleiste. Die
  Bibliothek bleibt während des Ziehens gemountet. Die gesamte Einfügung ist ein
  Undo-Schritt, die erste eingefügte Seite wird aktiv.
- Tabellen: Allgemeine Einstellungen zweispaltig; Breite und Ausrichtung jeder
  Spalte stehen in einer gemeinsamen Zeile. Leere Breite bleibt automatisch.
  Eingaben und Ausrichtungsbuttons sind für Screenreader benannt.
- Neue UI-Texte und Workflow-Dokumentation in allen sechs Sprachen. Technische
  DTOs, Dateiformate und API-Verträge bleiben unverändert.

## Lokale Nachweise

- TypeScript: bestanden.
- Designer Jest: 142 Suites, 1.582 Tests und 1 Snapshot bestanden.
- Neue UI-Browserfälle auf Englisch, Deutsch und Arabisch sowie vorhandene
  Ebenen-/Inhalte-Regressionsfälle: 5 bestanden (Chromium Desktop).
  Echte Maus-Drag-Sequenz, Einfügung vor der ersten Seite, Undo, Menü per Maus/
  Tastatur, Duplizieren sowie persistierte Store-Werte für Breite/Ausrichtung.
  Layout auf einer Zeile und ohne Überlauf geprüft, Screenshots unter
  `artifacts/ui-improvements/browser/` visuell angesehen.
- Öffentliche Dokumentation: `node --test websites/PVAD.Documentation/tests/*.test.js`,
  80 bestanden. Handbook-Import- und Designer-Suchprüfung bestanden.
- Alle 78 lokalisierten Handbook-Quellobjekte mit ihren aktuellen JSON-Pointern
  verglichen: Inhalte identisch. Nur die beiden Workflow-Artikel wurden bewusst
  ergänzt; Quellhashes der unveränderten Artikel wegen gemeinsamer docs.json
  ebenfalls aktualisiert. Historische Prüfbelege bleiben erhalten.

Die Browserfälle verwenden synthetische HTTP-Antworten und beweisen keine echte
Backend-Persistenz der neuen Bedienwege. Die neue Store-Schnittstelle besitzt
zusätzliche Tests für erste, mittlere und letzte Einfügeposition mit Undo/Redo.

## Offene Gesamtabnahme

Der vollständige Account-/Designer-Browserlauf auf dem gemeinsamen finalen Stand
besteht: **108 bestanden / 50 bewusst übersprungen / 0 Fehler**. Davon sind die
visuellen Bearbeitungsfälle mobil bewusst übersprungen, da Bearbeitung am Desktop
stattfindet. Log: `artifacts/ui-improvements/account-full.txt`.

Der verbundene Lauf besteht ebenfalls für Privat- und Organisationskonto, mit
echter lokaler Kestrel-API, PostgreSQL und ohne HTTP-Antwort-Mocks. Er prüft die
bestehenden Workspace-/Speicher-/Exportabläufe sowie echte Code-Konvertierung,
Code-Speicherung und C#-Worker-Ausführung. Die drei neuen Bedienwege sind gezielt
im synthetischen Browserlauf geprüft, nicht als neue eigene Backend-Szenarien.
Nachweis: `artifacts/connected-account-browser/1797441265636-a93e2925/report.json`.
`cleanup.json` bestätigt Entfernung temporärer Schlüssel, isolierter Builds und
eigener Container sowie unveränderten Quell-Trust und regulären Lizenz-Build.

Die ersten verbundenen Versuche scheiterten an veralteten Code-Editor-Selektoren
(„Conversion target“). Das Prüfskript verwendet jetzt das vorhandene Menü
„Convert to …“, die aktuellen Dialog-/Tabnamen und den aktuellen Run-Button.
HTTP-, Persistenz- und Worker-Assertions wurden erhalten. Die vorherigen
Fehlschläge werden nicht als erfolgreicher Lauf gezählt.

Abschließend: Dokumentationscheck 176/176, Report 19 verified / 8 review-required /
3 open, Versions-/Fragmentprüfung und git diff --check bestanden. Versioning-Tests
32/32. Kein gesamter API-/OCR-Neulauf für diese UI-Änderungen.

Im vollständigen Browserlog erschienen CDN-Ladefehler eines Monaco-JSON-Workers;
die Tests bestanden trotzdem. Eine vollständig netzunabhängige Monaco-Ausführung
ist damit nicht bewiesen; diese UI-Änderung verändert den Editor-Loader nicht.

Unverändert separat: native OCR unter macOS arm64, SDK-Beispiele, Prüfung aller
Beispieldatensätze, Manifest-Provenienz nach Commit und validate-change nach
separat autorisiertem Commit. Keine Freigabe für Cloud/Produktionsschlüssel oder
NPOI-Rechtsprüfung.
