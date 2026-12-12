# Migration – Übersicht und Freigabe anfordern

## Ziel

Migration bekommt einen eigenen Einstieg mit Übersicht aller Bereiche. Ohne Freigabe endet man nicht mehr in einer
Sackgasse: Nutzer fordern die Freigabe im Designer an, der PVAD-Hersteller-Admin entscheidet im Admin-Portal, und
eine Genehmigung schaltet das Abo-Recht `migration.*` direkt frei.

Design: Artboards `MigrationHub` und `MigrationStates` im Design-Artefakt (Version 32).

## Entscheidungen

- [x] Anfragen werden auf dem Server gespeichert und im Admin-Portal bearbeitet (nicht nur Mail, nicht nur UI).
- [x] Genehmigen setzt ein `SubscriptionEntitlement` (`NegotiatedOverride`) mit der Fähigkeit der Anfrage; das ist der
      vorhandene Weg, über den `PvadAccountPolicyService` Migrationsfreigaben liest.
- [x] Eigener Punkt „Migration“ in der oberen Navigation (bereits umgesetzt).
- [x] Freigabe pro Framework (Entscheidung 2026-12-01): Anfrage nennt Bereich und Framework; Genehmigen setzt
      `migration.<bereich>.provider.<framework>`. Eine Bereichsfreigabe (`migration.pdf.code`) deckt weiterhin alle Frameworks.
- [x] Kein eigener Punkt „Migration“ oben; die Übersicht liegt in den Seitenleisten (`/pdf/migrations`, `/spreadsheet/migrations`).
- [ ] Verlauf der letzten Migrationen: Browser oder Server (offen, nicht Teil dieses Schritts).

## Backend

- [x] Entität `MigrationApprovalRequest` (Organisation, Anfragender, Fähigkeit, Nachricht, Status, Entscheidung, Notiz).
- [x] EF-Konfiguration (Schema Administration), `DbSet`, EF-Migration.
- [x] Designer-API `api/pvad/v1/designer/migration-approvals`: Liste, Anfrage stellen, eigene Anfrage zurückziehen.
      Nur für Nutzer mit Migrationsrolle; doppelte offene Anfrage je Fähigkeit wird verhindert.
- [x] Admin-API `api/pvad/v1/admin/migration-approvals`: Liste (nach Status), genehmigen, ablehnen.
      Genehmigen setzt das Abo-Recht; beides schreibt Audit-Ereignis und Designer-Benachrichtigung an den Anfragenden.
- [x] Datenverarbeitungs-Inventar ergänzt.
- [x] API-Tests.

## Admin-Portal

- [x] Bereich „Migrationsfreigaben“: offene und entschiedene Anfragen, Genehmigen/Ablehnen mit Notiz.
- [x] Test.

## Designer

- [x] Übersicht `/migrations` mit 4 Bereichskarten (PDF-Code, Spreadsheet-Code, Report-Designer, PDF-Viewer),
      Anbieter aus dem Katalog, Status: freigegeben / Freigabe nötig / angefragt / abgelehnt / keine Berechtigung.
- [x] Dialog „Freigabe anfordern“ mit optionaler Nachricht; Anfrage zurückziehen; erneut anfragen nach Ablehnung.
- [x] Gesperrte Migrationsseiten zeigen statt der Sackgasse Freigabe anfordern und den Weg zur Übersicht.
- [x] Navigation: oberer Punkt, Seitenleisten und „← Migrationen“ führen zur Übersicht (keine Schleife mehr).
- [x] Texte in allen 6 Sprachen.
- [x] Jest- und Playwright-Tests.

## Stand (2026-12-01)

- Backend: Tabelle `administration.migration_approval_requests` (EF-Migration `AddMigrationApprovalRequests`),
  `DesignerMigrationApprovalsController`, `AdminMigrationApprovalsController`, 5 API-Tests grün;
  `AdminMutationContractTests` auf 54 Mutationen angehoben.
- Admin-Portal: Bereich „Migration approvals“ (Commercial, nur System-Admin), Handbuch-Eintrag mit Screenshot, 51/51 Tests.
- Designer: Übersicht (jetzt `/pdf/migrations` und `/spreadsheet/migrations`), Freigabe-Dialog, gesperrte Seiten mit Anfrage, Navigation; Jest 1227/1227,
  Playwright 65 bestanden / 39 übersprungen.
- Bereits vorher rot und nicht Teil dieser Änderung: `AccountMutationContractTests` (erwartet 18, seit `RenewFree` 19)
  und die bekannten Tests ohne native Lizenz.
- `migration.pdf.viewer` (geklärt 2026-12-01): kein toter Code, sondern das eigenständig lizenzierte Produkt für
  Nutrient-Viewer-Code → PVAD-Viewer-Paket (SDK `NutrientViewerSourceConverter`/`NutrientInstantJsonConverter`,
  API `POST /api/pvad/v1/migrations/pdf/viewer/nutrient-viewer/convert`). Entscheidung: behalten und anfragbar machen.
  Die PVADP-Übersicht hat dafür die Karte „Viewer-Integration (API/SDK)“ mit Freigabe-Anfrage pro Framework und Link
  zur Anleitung (`#nutrient-viewer-migration`), ohne Designer-Arbeitsbereich. Die Karte „PDF-Viewer“ (Nutrient Viewer →
  Vorlage) bleibt bei `migration.pdf.designer`. Admin-Portal benennt beide eindeutig.
  Tests: Jest 1248/1248, Playwright 71 bestanden / 39 übersprungen, Admin 51/51, Freigabe-API 12/12.

## Freigabe pro Framework

- [x] `PvadAccountCapabilityContext` trägt Framework-Freigaben; `PvadLicenseAuthority.Begin/Require` prüft das Framework
      jeder Umwandlung (Web, Jobs, Worker); Weitergabe an Worker kann den Umfang nicht erweitern.
- [x] Middleware lehnt `POST /api/pvad/v1/migrations/{domain}/{kind}/{framework}/…` für nicht freigegebene Frameworks mit 403 ab.
- [x] `PvadAccountPolicyService` liest Bereichs- und Framework-Rechte aus den Abo-Rechten.
- [x] Designer: Dropdown aller Frameworks des Bereichs, Liste der Anfragen je Framework, „Weiteres Framework anfordern“,
      Arbeitsbereich bietet nur freigegebene Frameworks an.
- [x] Admin-Portal zeigt Framework je Anfrage; Handbuch und Screenshot aktualisiert.
- [x] Tests: Licensing 241/241, Freigabe-API 9/9, Admin 51/51, Jest 1228/1228, Playwright 65 bestanden / 39 übersprungen.

## Später

- [ ] Ablagefläche mit automatischer Erkennung der Quelle.
- [ ] Letzte Migrationen (nach Entscheidung Verlauf).
- [ ] Arbeitsbereich nach Artboard `MigrationWorkspace`.

## Echt-Server-Prüfung (2026-12-01)

- Maßgeblich ist `node tools/native-licensing/connected-account-browser.mjs` (isolierter Host, frische PostgreSQL in Docker,
  echter API-Server, temporäre Testlizenz-Schlüssel, eigene Account-/Designer-Seiten; keine lokalen Dienste betroffen).
- Neu im Runner: Steuerbefehl `approve-migration` (genehmigt offene Anfragen über `AdminMigrationApprovalsController`),
  Szenario-Schritte `migration-approval-request` und `migration-approved-framework-conversion` (Pflicht-Checks) für
  Privat- und Firmenkonto: Anfrage im gesperrten Arbeitsbereich → Genehmigung → nur das freigegebene Framework wird
  angeboten und wandelt um (Hinweise mit `line`) → anderes Framework bleibt 403.
- Veraltete Runner-Schritte angepasst: Ebenen-Panel nur öffnen, wenn es zu ist (Umschaltknopf); Rückweg aus der Vorschau
  über „Workspace views → Design“.
- Ergebnis: vollständiger Lauf erfolgreich (beide Kontoarten), Aufräumprotokoll ohne Rückstände.
- `pvad-designer/e2e/account-designer-flow.spec.ts` (alter Dev-Stack-Test) teilweise auf die heutige Oberfläche gebracht;
  er braucht eine native Lizenz im lokalen Dev-Server und scheitert ohne sie am PDF-Export (HTTP 503) – durch den
  Runner ersetzt.
