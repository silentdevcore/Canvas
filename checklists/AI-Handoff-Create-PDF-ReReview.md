# AI-Handoff: Restfehler aus dem Create-PDF-Re-Review beheben

**Nach dem sechsten Review überholt:** F1–F4 sind in ihren konkreten
Reproduktionen korrigiert. Der aktuelle Folgeauftrag steht in
[AI-Handoff-Create-PDF-Integration-Abnahme.md](AI-Handoff-Create-PDF-Integration-Abnahme.md).
Die folgenden Reparaturaufträge bleiben als Historie erhalten.

## Aktueller Auftrag nach dem fünften Review — 2026-12-16

**Offen ist F4 (P2): Namenskollision der generierten Speichermarkierung.**
Die konkreten F1–F3-Reproduktionen sind inzwischen behoben. Den folgenden alten
F1–F3-Auftrag und N1–N5 nur als Kontext verwenden, nicht blind erneut implementieren.
Dieser Abschnitt hat Vorrang vor allen älteren Aufträgen und Statusangaben.

### Arbeitsstand und Grenzen

- Feature: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`,
  HEAD `874c8f19`.
- Integration: `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-integration`,
  detached HEAD `48ebc511`, VERSION 2.0.0.
- Beide Worktrees enthalten umfangreiche uncommittete Änderungen. Vor Beginn
  HEAD, Branch, Status und Diff prüfen. Nicht im Root-Worktree arbeiten; fremde
  Änderungen erhalten, kein Reset/Clean und kein pauschales Überschreiben von Dateien.
- Repository-Anweisungen und PVAD-Release-/Dokumentations-Skills anwenden.
  Dieses Handoff autorisiert keinen Commit, Push, tatsächlichen Merge oder Deployment.

### F4 reproduzieren und beheben

Datei: `src/Migrations/PDF/PVAD.Migration.Pdf.Code.IText7/IText7Migration.cs`.
`KeepExplicitClose` ruft um Zeile 264 `UniqueName` nur mit den Anweisungen des
aktuellen Blocks auf. `UniqueName` (um Zeilen 300–317) sieht unbenutzte
Methodenparameter und Deklarationen in äußeren Gültigkeitsbereichen nicht.

Gültiger iText-Ausgangscode:

```csharp
using iText.Kernel.Pdf;
using iText.Layout;
using iText.Layout.Element;

public static class Sample
{
    public static int Write(string path, bool documentSaved)
    {
        using var writer = new PdfWriter(path);
        using var pdf = new PdfDocument(writer);
        using var document = new Document(pdf);
        document.Add(new Paragraph("Hello"));
        document.Close();
        return System.IO.File.ReadAllBytes(path).Length;
    }
}
```

Die tatsächliche Migration erzeugt zusätzlich `var documentSaved = false;` im
Methodenrumpf. Roslyn bestätigt **CS0136**: lokale Variable kollidiert mit dem
Parameter. Der Parameter muss dafür nicht verwendet werden. Die betroffene
Migrationsdatei war beim Review zwischen Feature und Integration bytegleich.

**Umsetzung und Abnahme:**

1. Namen für generierte Variablen unter Berücksichtigung aller relevanten
   Deklarationsräume bestimmen. Nicht nur den Beispielnamen umbenennen oder
   lediglich weitere Identifier-Verwendungen sammeln: unbenutzte Deklarationen
   müssen ebenfalls zählen. Methoden-/Lambda-/lokale Funktionsparameter und
   äußere lokale Variablen bei der Lösung berücksichtigen.
2. Regression mit obigem unbenutzten Methodenparameter ergänzen. Zusätzlich einen
   gültigen Fall mit äußerer lokaler Variable gleichen Namens und einen Fall mit
   bereits belegtem Ausweichnamen prüfen. Die weiteren Scope-Fälle gezielt testen,
   soweit die Migration diese unterstützt.
3. Den tatsächlich migrierten Output kompilieren und ausführen. Close muss die
   Datei weiterhin vor dem anschließenden Lesen fertigstellen; Save bleibt genau
   einmal. Kein Fix allein durch String-Vergleich oder Unterdrücken der Diagnose.
4. Bestehende explizite Close-, Ausnahme-, Capture- und Lebensdauertests erhalten.
   Fix gezielt in beide Worktrees übertragen, Integration erneut prüfen.
5. Ergebnis und tatsächliche Nachweise datiert in
   `checklists/Create-PDF-Branch-Review-Fixes.md` ergänzen. Passendes bestehendes
   iText-Release-Fragment für den implementierten Fix prüfen/anpassen. Dieses
   Handoff selbst ändert kein Produktverhalten und hat Release-Impact `none`.

### Unabhängig bestätigter Ausgangsstand des fünften Reviews

| Prüfung | Ergebnis |
| --- | --- |
| Integration TypeScript | bestanden |
| Integration LeaveGuard + CodeSessionLeave Jest | 2 Suites, 16 Tests bestanden |
| Integration vollständige iText-Suite | 55 bestanden, 0 übersprungen |
| Integration Chromium Desktop, neuer Code-Sitzungstest | 1 bestanden |
| Migration Close vor Dateilesen | Datei vorhanden, Rückgabewert geliefert |
| Migration Division/werfender Getter | erwartete Ausnahme, Datei jetzt gespeichert |
| Neue Namenskollisionsprobe | Compilerfehler CS0136 bestätigt |

Browserantworten waren synthetisch: Nachweis für Dialog und Request-Reihenfolge,
keine echte Backend-Sitzungsmutation. Erste Browser-/VSTest-Versuche waren wegen
Sandbox-Portbeschränkungen blockiert; Wiederholungen mit freigegebenen lokalen
Ports bestanden. Daraus keinen Produktfehler ableiten.

Prüfbefehle ab Integrations-Root:

```bash
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Migration.Pdf.Code.IText7.Tests/PVAD.Migration.Pdf.Code.IText7.Tests.csproj --verbosity minimal
```

Im Unterordner `pvad-designer`:

```bash
npm run type-check
npm test -- --runInBand src/__tests__/codeSessionLeave.test.tsx src/__tests__/leaveGuard.test.tsx
npx playwright test --config playwright.account-policy.config.ts --project chromium-desktop --grep 'unsaved code, also hidden' --reporter list
```

Für einen reinen F4-Fix ist die vollständige iText-Suite mit den neuen
Kompilierungs-/Laufzeitregressionen die zentrale Abnahme. Andere Prüfungen bei
betroffenen Dateien oder neuen Auffälligkeiten ergänzen. Keine alten Zähler als
neue Ergebnisse ausgeben.

Nicht erneut geprüft im fünften Review: vollständige API-, Account-Browser-,
Sites- und Designer-Jest-Suites, PostgreSQL, OCR und Dokumentations-Gesamtabnahme.
Die bekannten drei OCR-API-Fehler, das veraltete Demo-Manifest und übrige fachliche
Abnahmegrenzen bleiben offen; Details stehen im älteren Abschnitt und in der
Umsetzungsliste. Kein Commit als Voraussetzung für lokale Vorbereitungen
unterstellen; keine erfundenen Manifest-Metadaten, keine Generierung per `--help`.
Der Archivieren-Verlustbefund bleibt zurückgenommen.

Ergänzende lokale, ignorierte Artefakte:
`artifacts/reviews/rereview/FIFTH-REVIEW.md`, `pvad-fifth-review-probe.txt` und
`MigrationProbe/Program.cs` (Fall `saved-flag-parameter-collision`). Diese können
im frischen Checkout fehlen; die obige Reproduktion ist deshalb vollständig.

**Startprompt:**

> Behebe F4 aus dem aktuellen Abschnitt „nach dem fünften Review“ in
> checklists/AI-Handoff-Create-PDF-ReReview.md. Prüfe zuerst die beiden
> uncommitteten Worktrees und erhalte vorhandene Änderungen. Reproduziere CS0136,
> korrigiere die Namenswahl unter Berücksichtigung der Deklarationsräume und
> ergänze Kompilierungs-/Laufzeitregressionen. Prüfe die vollständige iText-Suite
> im Integrationsstand und dokumentiere aktuelle Ergebnisse und offene Grenzen.
> F1–F3 nicht erneut implementieren. Kein Commit, Push, Merge oder Deployment.

---

## Historischer F1–F3-Auftrag — 2026-12-16, durch den fünften Review überholt

Behebe die nach dem letzten Review verbleibenden **F1–F3** und vervollständige die
Abnahmen. Das folgende Handoff enthält die wesentlichen Belege auch ohne lokale,
ignorierte Artefakte. Die weiter unten erhaltenen N1–N5 sind historischer Kontext,
keine unverändert offene Aufgabenliste. Die bisherigen konkreten Closure- und
Methodenaufruf-Reproduktionen, der Antrags-Race und die beanstandeten Statusangaben
sind inzwischen korrigiert. Diese Arbeit erhalten und nicht erneut implementieren.

Arbeitsstände: Feature-Worktree
`/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`
auf `874c8f19`; Integrationsworktree
`/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-integration`
auf detached `48ebc511` (develop, VERSION 2.0.0). Beide enthalten umfangreiche
uncommittete Arbeit. Vor Beginn Branch, HEAD, Status und Diff erneut lesen.
Nicht im Root-Worktree arbeiten. Keine bestehenden Änderungen überschreiben;
kein Reset/Clean, kein Commit, Push, Merge oder Deployment. Fixes gezielt zwischen
den unterschiedlichen Basisständen übertragen und die Integration erneut prüfen.
Repository-Anweisungen und beide PVAD-Dokumentations-/Release-Skills beachten.

### F1 — P1: Ungespeicherte Codequellen vor Sitzungswechsel schützen

`pvad-designer/src/components/Editor/LeaveGuard.tsx` registriert nur den
Design-Speicherzustand bei `sessionLeave.ts`. `CodeEditor/LiveCodeEditor.tsx`
kennt ungespeicherte Quellen, schützt sie aber nur per `beforeunload`.
Auch gehaltene Entwürfe in `CodeEditor/leftCodeDrafts.ts` fehlen beim Session-Guard.
`Layout/DesignerUserMenu.tsx` kann deshalb den Logout/Organisationswechsel bereits
auslösen, obwohl Codeänderungen noch nicht gespeichert sind. Ein nachträglicher
Browserdialog stellt die vorherige Sitzung nicht wieder her.

Unabhängig im echten Monaco/Chromium reproduziert: gespeichertes Design unter
`/pdf/create?templateId=…&mode=code` öffnen, JSON um gültiges Whitespace ändern,
Code-Speicherung mit HTTP 409 scheitern lassen, bei Status `Changed` abmelden.
Die Probe erwartete den Bestätigungsdialog, erhielt zuerst den Logout-Request.
Logout war absichtlich mit HTTP 503 beantwortet; nachgewiesen ist die falsche
Request-Reihenfolge, kein tatsächlich abgemeldeter Kundenzugang.

**Abnahme:** Aktiver Code einschließlich noch debouncter Eingaben und gehaltener
Entwürfe wird vor jeder Sitzungsmutation berücksichtigt. Speichern, Verwerfen und
Bleiben funktionieren; fehlgeschlagenes Speichern/409 oder Abbruch erhält Sitzung
und Entwürfe. Design-Speichern darf ungespeicherten Code nicht nebenbei verwerfen.
Auch ausgeblendeten Editor, ungespeichertes Template sowie fehlgeschlagenen
Logout/Organisationswechsel testen. Nutzer-/Organisationsbindung erhalten, keine
neuen dauerhaften Browserkopien. Browserregression muss nachweisen, dass vor der
Entscheidung kein Logout-/Switch-Request erfolgt.

### F2 — P2: Expliziten Abschlusszeitpunkt eines using-Dokuments erhalten

`src/Migrations/PDF/PVAD.Migration.Pdf.Code.IText7/IText7Migration.cs:203–209`
entfernt explizites `Close()` bei using-Dokumenten als redundant. Reproduktion:

```csharp
using var writer = new PdfWriter(path);
using var pdf = new PdfDocument(writer);
using var document = new Document(pdf);
document.Add(new Paragraph("Hello"));
document.Close();
return System.IO.File.ReadAllBytes(path).Length;
```

Die tatsächliche Migration verschiebt `Save(path)` ins finally hinter den
Dateizugriff. Kompilierter Migrationsoutput mit schreibender Recording-Fassade
warf `FileNotFoundException`; erst danach existierte die Ausgabedatei.

**Abnahme:** Explizites Close finalisiert vor nachfolgendem Lesen/Versenden.
Abschluss erfolgt gemäß Lebensdauer genau einmal; implizites Dispose, vorzeitige
Exceptions, verschachtelte Ressourcen und Streams berücksichtigen. Ausgeführten
Migrationsoutput auf Reihenfolge und Dateizugriff testen, zusätzlich mit echter
PDF-API prüfen. Ein reiner Texttest auf das Vorkommen von Save reicht nicht.

### F3 — P2: using-Lebensdauer unabhängig von MayThrow-Heuristik erhalten

`IText7Migration.cs:280–290` erkennt nur bestimmte Syntax als potentiell werfend.
Zwei ausgeführte Reproduktionen verloren weiterhin Save und Ausgabedatei:

- Nach dem ersten Paragraphen `var ratio = 10 / divisor;`, aufgerufen mit 0:
  `DivideByZeroException`, kein Save.
- `document.Add(new Paragraph(Source.Text));` mit werfendem Property-Getter:
  `InvalidOperationException`, kein Save.

**Abnahme:** Lebensdauer strukturell für alle Ausnahmeausgänge erhalten, statt
nur weitere Syntaxarten zur Liste hinzuzufügen. Scope, lokale Funktionen/Captures,
Dispose-Reihenfolge und F2 gemeinsam behandeln. Division, Getter und weitere
Ausnahmequellen innerhalb von Zeichenaufrufen mit ausgeführtem Output testen;
Save-Anzahl, Reihenfolge und Ausnahmeverhalten prüfen. Nicht unterstützte Fälle
explizit diagnostizieren statt scheinbar erfolgreiche unsichere Ausgabe liefern.
Die bereits reparierten Closure-/Methodenaufruf-Fälle müssen grün bleiben.

### Verifizierter Ausgangsstand und verbleibende Abnahme

Unabhängig am 2026-12-15 geprüft, vor F1–F3-Fixes:

| Prüfung | Ergebnis |
| --- | --- |
| Feature TypeScript | bestanden |
| Feature gezielte Jest-Suites LeaveGuard/DataBindingSchema/FontCatalog | 17 Tests bestanden |
| Feature vollständige iText-Suite | 38 bestanden, 0 übersprungen |
| Integration vollständige Designer-Jest-Suite | 140 Suites, 1.568 Tests, 1 Snapshot bestanden |
| Integration MigrationApproval mit echtem PostgreSQL 17 | 16 bestanden, 0 übersprungen |
| Integration Dokumentationscheck | 176 Tests bestanden |
| Integration OCR-Diagnosetests | 3 bestanden; keine echte OCR-Ausführung |
| Gezielte Code-Abmelden-Browserprobe | wegen F1 fehlgeschlagen |
| Erweiterte Migration-Laufzeitprobe | F2/F3 bestätigt |

Die vollständigen Account-Browserzahlen 104/46 und API-Zahlen 1488/3/107 aus
`Create-PDF-Branch-Review-Fixes.md` wurden in dieser Runde **nicht** erneut
ausgeführt. Die aktuelle Browser-JSON wurde von einem gezielten Lauf überschrieben
und belegt diese Gesamtzahlen nicht. Sites-JSON enthält 113 bestanden/5 übersprungen.
Nach Änderungen aktuelle Befehle, Quellenstände, Ergebnisse und übersprungene
Prüfungen festhalten; keine alten Zähler als neue Abnahme übernehmen.

Für PostgreSQL ist `PVAD_RUN_POSTGRES_TESTS=1` erforderlich. Beispiel ab Repo-Root:

```bash
PVAD_RUN_POSTGRES_TESTS=1 node tools/native-licensing/with-test-license.mjs test tests/PVAD.Api.Tests/PVAD.Api.Tests.csproj --verbosity minimal --filter FullyQualifiedName~MigrationApproval
node tools/documentation/pvad-docs.mjs check
node tools/documentation/pvad-docs.mjs report
```

Weitere Grenzen ausdrücklich erhalten:

- Drei rote Bildkonvertierungs-API-Tests sind laut Umsetzungsprotokoll auf fehlende
  native OCR-Bibliotheken für macOS arm64 zurückgeführt und gegen develop geprüft.
  Dieser vollständige API-/OCR-Lauf wurde im letzten Review nicht wiederholt.
  Bessere Exception-Diagnose oder früh zurückkehrende Tests beweisen keine OCR.
- SDK 10.0.405 und Runtime 10.0.16 sind inzwischen installiert. Alte Aussagen zu
  ausschließlich 10.0.8/.300 sind überholt; keine Runtime-Overrides als Abnahme.
- Demo-Manifest zeigt noch Engine 1.1.0/Commit `5cafacd4`; Muster ehrlich aus dem
  endgültigen Stand regenerieren und prüfen. `samples.test.mjs` bisher 11/12.
  Generator-`--help` führt tatsächlich die Generierung aus: nicht beiläufig starten.
  Keine erfundenen Commit-Metadaten und keine fremden generierten Dateien ersetzen.
- SDK-Beispiele/Gesamtmuster und fachliche Integrationsnachweise bleiben offen.
  Kontextmenü im Layer-Baum, Einfügemarker und kompakte Spaltensteuerung sind
  benannte Ausbaupunkte; echte Container/Area/Circle bleiben zurückgestellt.
  Feldumbenennung/-typ und Schemaimport sind bereits implementiert.
- Archivieren-Verlustbefund bleibt zurückgenommen: der Button ist bei
  `autosaveState !== 'saved'` deaktiviert. Keinen Fix aus dem alten Befund ableiten.
- Entfernten ImageAnalysis-Importer und veröffentlichte Release-Einträge erhalten;
  keine Produktionshosting-/Schlüsselentscheidung oder NPOI-Freigabe ableiten.

Lokale ergänzende Belege liegen in `artifacts/reviews/rereview/CURRENT-REVIEW.md`,
`MigrationProbe/`, `pvad-fourth-review-*.txt` und `code-session-browser-evidence/`.
Browserquellen: `code-session.spec.ts`, `helpers.ts`, `review.config.ts`; ursprünglicher
Ausführungsort Integration `pvad-designer/test-results/session-review/`.
Diese ignorierten Dateien können in einem frischen Checkout fehlen. Die obigen
Reproduktionen dann als neue Regressionstests anlegen, nicht auf Artefakte warten.

Abschließend F1–F3 und Abnahmebelege in
`checklists/Create-PDF-Branch-Review-Fixes.md` datiert aktualisieren, passende
Release-Fragmente für tatsächlich implementierte Produktfixes pflegen und
verbleibende Grenzen ehrlich benennen. Keine automatische Freigabe aus grünen Zählern.

**Startprompt für die nächste AI:**

> Lies zuerst den aktuellen Abschnitt vom 2026-12-16 in
> checklists/AI-Handoff-Create-PDF-ReReview.md und die Umsetzungsliste.
> Prüfe beide uncommitteten Worktrees, reproduziere und behebe F1–F3,
> ergänze aussagekräftige Regressionstests und prüfe den Integrationsstand.
> Erhalte bestehende Korrekturen und dokumentiere aktuelle Nachweise und offene
> Grenzen. Implementiere die historischen N1–N5 nicht blind erneut.
> Kein Commit, Push, tatsächlicher Merge oder Deployment.

---

## Historischer Auftrag vom 2026-12-15 — durch den aktuellen Abschnitt überholt

Stand: 2026-12-15. Dieses Folge-Handoff ergänzt
[AI-Handoff-Create-PDF-Branch-Review.md](AI-Handoff-Create-PDF-Branch-Review.md).
Aktualisiert nach dem erneuten Abgleich von `checklists/Create-PDF-Branch-Review-Fixes.md` mit Code,
Ergebnisdateien und gezielten Reproduktionen. Bei Widersprüchen zu älteren Handoffs oder Review-Berichten
gilt diese Fassung. Die Umsetzungsliste ist zu prüfen und darf nicht allein als Abschlussnachweis dienen.

**Wichtige Review-Korrektur:** Der zuvor behauptete normale Archivieren-Verlustpfad wird zurückgenommen.
Der Archivieren-Button ist bei `autosaveState !== 'saved'` deaktiviert. Dieser Aufrufschutz war im
vorherigen Review übersehen worden. Kein unbelegter Archivierungs-Fix auf Basis des alten Handoffs.
Offen bleiben der Schutz bei Abmelden/Organisationswechsel, die beiden iText-Probleme, der Antrags-Race,
veraltete Statusangaben sowie die drei Bildkonvertierungsfehler.

## Auftrag und Arbeitsstand

Nach Beauftragung N1–N5 korrigieren, die drei weiterhin roten Bildkonvertierungstests untersuchen
und die Integrationsabnahme mit aktuellen Nachweisen vervollständigen. Erfolgreiche bestehende
Korrekturen erhalten. Nicht bei einer neuen Maßnahmenliste stehen bleiben.

Dieses Dokument erteilt keine Freigabe für Commit, Push, tatsächlichen Merge, Release oder Deployment.

| Arbeitsstand beim Re-Review | Pfad und Basis |
| --- | --- |
| Feature mit uncommitteten Korrekturen | `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-workspace-redesign`, Branch `feature/create-pdf-workspace-redesign`, HEAD `874c8f19` |
| Vorbereiteter Integrationsstand, ebenfalls uncommittet | `/Users/mannheimer/Development/Codes/Canvas/.worktrees/create-pdf-integration`, detached HEAD `48ebc511` (`develop`) |

- Beide Worktrees sind absichtlich **nicht sauber**. Vor Änderungen Status, Diff und HEAD lesen;
  bestehende Arbeit und neue parallele Änderungen erhalten. Kein Reset, Clean oder ungefragtes Stash.
- Die Integration überträgt die gegenüber `develop` fehlenden Änderungen. Bereits integrierte
  Funktionen nicht erneut übernehmen, den entfernten ImageAnalysis-Importer nicht wiederherstellen.
- Den endgültigen Integrationsstand als führenden Abnahmestand verwenden. Wenn ein Fix zunächst
  im Feature erfolgt, ihn gezielt in die Integration übertragen und dort erneut prüfen.
  Kein pauschales Kopieren ganzer Dateien über unterschiedliche Basisstände.
- `.agents/skills/pvad-release-author/SKILL.md` und bei Dokumentationsänderungen
  `.agents/skills/pvad-documentation-maintainer/SKILL.md` anwenden.
- VERSION 2.0.0 und veröffentlichten Release-Verlauf der Integrationsbasis erhalten.
- Keine neuen Container-/OCR-/Hosting- oder Produktionsschlüsselentscheidungen ableiten.
- Nur synthetische Daten, isolierte Testlizenzen und lokale Testdatenbanken verwenden.
  Nutzer-Ports 5173–5178 und 5086 freihalten.

## Belege

- Maßgeblicher aktueller Abgleich: `artifacts/reviews/rereview/CHECKLIST-RECHECK.md` im Feature-Worktree.
- Zweiter Bericht: `artifacts/reviews/rereview/REVIEW.md`; dessen Archivieren-Befund ist wie oben korrigiert.
- Reproduktionen: `artifacts/reviews/rereview/MigrationProbe/` und
  `pvad-rereview-migration.txt` im gleichen Review-Ordner.
- Weitere Logs dort: `pvad-rereview-integration-api.txt`, `pvad-rereview-browser.txt`,
  `pvad-rereview-core.txt`, `pvad-rereview-itext.txt`, `pvad-rereview-timezones.txt`.
- Umsetzungsliste: `checklists/Create-PDF-Branch-Review-Fixes.md`.
- Jüngste Logs im gleichen Artefaktordner: `pvad-third-review-migration.txt`,
  `pvad-third-review-integration-api.txt`, `pvad-third-review-feature-doc-report.json`,
  `pvad-third-review-integration-doc-report.json`, `pvad-third-review-integration-doc-audit.json`.

Der Artefaktordner ist lokal und wird nicht zwingend mitgeliefert. Deshalb stehen Reproduktion,
Priorität und Abnahme für jeden Befund auch in diesem Dokument. Zeilennummern sind historische Einstiegspunkte.

## N1 / P1 — Schutz vor Abmelden und Organisationswechsel anwenden

Dateien: `pvad-designer/src/pages/CreatePage.tsx`,
`components/Editor/LeaveGuard.tsx`, `hooks/useDesignerTemplateAutosave.ts`,
`components/Layout/DesignerUserMenu.tsx` unter `pvad-designer/src/`.

**Codepfadbefund:** Abmelden und Organisationswechsel ändern zunächst die Serversitzung, löschen lokalen Kontext und
führen anschließend `location.replace`/`reload` aus. Der Router-Blocker schützt diese Vorgänge nicht.
Ein Browser-Unload-Dialog kommt zu spät, um die bereits geänderte Sitzung bei „Bleiben“ wiederherzustellen.
Zuerst mit gezielten Regressionen bestätigen; es liegt noch kein neuer Browsernachweis dieser beiden Abläufe vor.

Umsetzen:

1. Gemeinsame Schutzentscheidung **vor** Abmelde- oder Organisationswechsel-Mutation.
2. Speichern / ausdrücklich Verwerfen / Bleiben mit bestehender LeaveGuard-Logik konsistent behandeln.
3. „Bleiben“ darf keine Sitzungsänderung oder Kontextlöschung auslösen.
4. Bei Speicherfehler, Offline oder Konflikt Dokument erhalten und Mutation unterlassen.
5. Den bisherigen Archivieren-Aufrufschutz erhalten und gezielt testen, dass bei ungespeichertem Zustand
   der Button deaktiviert bleibt. Einen zusätzlichen Handler-Schutz nur bei nachgewiesenem weiteren Aufrufpfad ergänzen.
6. Bestehende Code-Draft-Recovery und Mandantentrennung erhalten; keine neue persistente Speicherung einführen.

**Abnahme:** Tests für Abmelden und Organisationswechsel mit unsaved data, erfolgreiches und fehlgeschlagenes Speichern,
Verwerfen und Bleiben. Assertieren, dass die jeweilige API vor erfolgreicher Entscheidung nicht aufgerufen
wird. Auch API-Fehler nach erfolgreicher Schutzentscheidung dürfen keinen unnötigen Datenverlust auslösen.
Bestehende Galerie-/Router-/Browser-Zurück-Fälle und die Archivieren-Sperre bleiben grün.

## N2 / P2 — Lokale Funktionen und eingefangene Variablen bei iText erhalten

Datei: `src/Migrations/PDF/PVAD.Migration.Pdf.Code.IText7/IText7Migration.cs`, beim Review Zeilen 232–241.

**Reproduziert:** Der finally-Umbau verschiebt lokale Variablen in einen try-Block, zieht lokale
Funktionen aber heraus. Damit werden deren eingefangene Variablen unsichtbar.

```csharp
using var writer = new PdfWriter(path);
using var pdf = new PdfDocument(writer);
using var document = new Document(pdf);
var label = "Hello";
string Text() => label;
document.Add(new Paragraph(Text()));
if (early) return;
```

Tatsächlicher Output: `label` im try, `Text()` außerhalb → **CS0103**.

- Scope und Lebensdauer gemeinsam mit N3 korrigieren. Das Herausziehen lokaler Funktionen nicht
  pauschal durch eine andere Verschiebung ersetzen, die Aufrufe vor der Dokumentdeklaration kaputtmacht.
- Lokale Funktionen mit Captures, gegenseitige Aufrufe, mehrere Dokumente sowie unterschiedliche
  Deklarationsreihenfolgen testen. Nicht sicher migrierbare Fälle ausdrücklich diagnostizieren.

**Abnahme:** Der tatsächliche Migrationsoutput kompiliert; zusätzlich Laufzeitnachweis für korrekte
Ausgabe/Speicherreihenfolge. Der bisherige Compilation-Facade-Test allein beweist keine PDF-Erzeugung.

## N3 / P2 — Speichern auch bei indirekten Exceptions sichern

Gleiche Datei, beim Review Zeilen 210–224. Die neue Implementierung setzt finally nur bei
syntaktisch sichtbarem return/throw ein. Methodenaufrufe und Konstruktoren können ebenfalls werfen.

```csharp
using var writer = new PdfWriter(path);
using var pdf = new PdfDocument(writer);
using var document = new Document(pdf);
document.Add(new Paragraph(ReadText()));
// ReadText() wirft in einer anderen Methode.
```

**Nachgewiesener Output:** `DrawTextFromTop(ReadText(), ...)` und danach `Save(path)`, ohne finally.
Das Save wird bei der Exception nicht erreicht. Ursprüngliches `using var` hätte trotzdem disposed.
Die Probe belegt den erzeugten Kontrollfluss; ein separater PDF-Lauf wurde dafür noch nicht ausgeführt.

- Die tatsächliche ursprüngliche Lebensdauer abbilden, nicht nur sichtbare Throw-Knoten suchen.
- Explizite Returns, indirekte Exceptions, Konstruktorfehler, verschachtelte Bereiche und mehrere
  Dokumente abdecken. Gewöhnliche Deklarationen nicht ungeprüft wie using-Deklarationen behandeln.
- Kein doppeltes Save; Reihenfolge verschachtelter Ressourcen erhalten. Ausnahmeverhalten beim
  Save selbst berücksichtigen.

**Abnahme:** Ausführbarer Regressionstest mit deterministisch werfender Hilfsmethode und beobachtbarem
Save/Dispose-Verhalten; anschließend Test gegen die echte öffentliche PDF-API. Bestehende 29 Tests erhalten.

## N4 / P2 — Create-vs-Decision/Cancel nach Unique-Konflikt behandeln

Datei: `PVAD.WebApi/Controllers/DesignerMigrationApprovalsController.cs`, beim Review Zeilen 90–98.

**Statischer Befund:** Nach Unique-Verletzung wird per `SingleAsync` ein weiterhin Pending-Antrag geladen.
Wurde der Gewinner inzwischen genehmigt oder zurückgezogen, gibt es keinen Treffer mehr und eine
`InvalidOperationException` führt zu HTTP 500. Der neue Parallel-Create-Test hält den Gewinner während
des Nachladens offen und erfasst diesen Ablauf nicht.

- Mit unabhängigem DbContext und kontrollierter Synchronisierung auf echtem PostgreSQL reproduzieren.
- Fehlenden Pending-Datensatz fachlich behandeln, etwa anhand der inzwischen erfolgten Entscheidung
  oder mit kontrolliertem Konflikt. Einen neuen Antrag nicht ungeprüft nach Genehmigung anlegen.
- Keine endlose Wiederholung. Status, Entitlement, Audit und Benachrichtigung müssen konsistent bleiben.
- Bestehenden Concurrency-Token und Unique-Index sowie Rechte und Mandantentrennung erhalten.

**Abnahme:** deterministische Create-vs-Approve-, Create-vs-Decline- und Create-vs-Cancel-Tests;
keine ungefangene Exception, kein falscher Pending-Status, keine doppelten Audit-Einträge/offenen Anträge.

## N5 / P2 — Abschlussprotokoll und tatsächlichen Funktionsstand abgleichen

`checklists/Create-PDF-Branch-Review-Fixes.md` (im jüngsten Review Zeilen 126–127) nennt Feldumbenennung, Typänderung und
JSON-Schema-Import fälschlich als fehlend. Vorhanden sind:

- `DataSourcePanel.tsx`: `importSchema`, Feldeditor, `onRename`, Typauswahl.
- `SimplePvadSurface.tsx`: Verbindung zu `renameDataField` und Store/Undo.
- `utils/dataBinding.ts`: Schema-Import und Umbenennungsfunktionen.

Diese Funktionen prüfen und mit aktuellem Nachweis korrekt einordnen; nicht erneut implementieren.
SDK-Beispiele und Prüfung aller Beispieldatensätze bleiben getrennte offene Aufgaben.
Historische Checkboxen in `Datenbindung-Konzept.md` ebenfalls mit späteren Phasen abgleichen.

Die frühere Aussage „lokal nur Runtime 10.0.8 / SDK 10.0.300“ ist inzwischen veraltet.
Im Re-Review zeigten `dotnet --list-sdks` und `dotnet --list-runtimes` **SDK 10.0.405** sowie
**Microsoft.NETCore.App und Microsoft.AspNetCore.App 10.0.16**. Vor dem nächsten Lauf erneut prüfen.
Keine Runtime-Untergrenze durch Testüberschreibungen herabsetzen und damit Abnahme behaupten.

**Abnahme:** Jede offene/abgeschlossene Zeile entspricht aktuellem Code und konkretem Nachweis;
alte Evidenzen nicht umschreiben oder deren Quellenhashes nachträglich aktualisieren.
Den zurückgenommenen Archivieren-Befund auch in der aktiven Arbeitsplanung richtigstellen.
Historische Berichte mit einem datierten Korrekturhinweis versehen, statt ihre damaligen Aussagen still zu überschreiben.
Testgrün für die vorhandenen 29 iText-Fälle schließt die reproduzierten N2/N3-Fälle nicht.

## Weiter offen: Bildkonvertierung und Integrationsnachweise

Im Integrationsworktree wurde ohne Runtime-Override ausgeführt:

```bash
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Api.Tests/PVAD.Api.Tests.csproj --verbosity minimal --filter 'FullyQualifiedName~DotnetDependencyAlignmentTests|FullyQualifiedName~ImageConversionControllerTests'
```

Ergebnis mit SDK 10.0.405 / Runtime 10.0.16: **32 bestanden, 3 Fehler, 35 gesamt, keine Skips**.
Die drei `ConvertImageToPdf_*`-Tests erhalten BadRequest statt OK; der vorherige SDK-Fehler tritt
in dieser Auswahl nicht mehr auf.

1. Tatsächlichen 400-Response einschließlich Diagnose auswerten; HTTP-Status allein erklärt die Ursache nicht.
2. Auf einer isolierten unveränderten develop-Basis unter derselben Toolchain gegenprüfen.
   Das wurde auch im jüngsten Review nicht wiederholt; deshalb noch keine Integrationsregression behaupten.
3. Ursache beheben oder einen konkret belegten externen Blocker dokumentieren. Kein Abschwächen der
   Erwartung, Überspringen des Tests oder Umgehen von Admission/Authentifizierung/Lizenzprüfung.
4. Danach betroffene API-Suite und finalen Integrationsstand prüfen.

Das Demo-Manifest im Integrationsbaum trägt weiter Engine 1.1.0 / Commit `5cafacd4`.
Musterdateien und Manifest aus dem endgültigen Quellenstand prüfen/neu erzeugen; keinen künstlichen
Commit- oder Versionswert eintragen. Ein notwendiger späterer Commit bleibt gesondert zu autorisieren.

## Prüfläufe und bekannte Ausgangswerte

Vom jeweiligen Worktree aus; Browserbefehle aus `pvad-designer/`:

```bash
git status --short
git log -1 --oneline
dotnet --list-sdks
dotnet --list-runtimes
npm --prefix pvad-designer run type-check
npm --prefix pvad-designer test -- --runInBand leaveGuard dataBindingTimeZones dataBinding fontCatalog
npm --prefix pvad-designer run test:time-zones
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Migration.Pdf.Code.IText7.Tests/PVAD.Migration.Pdf.Code.IText7.Tests.csproj --verbosity minimal
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Export.Tests/PVAD.Export.Tests.csproj --verbosity minimal
node tools/documentation/pvad-docs.mjs check
node tools/documentation/pvad-docs.mjs report
node tools/versioning/pvad-version.mjs check
```

```bash
npx playwright test --config playwright.account-policy.config.ts --grep 'Create PDF: leaving with unsaved changes'
```

Neue Browserfälle müssen Abmelden und Organisationswechsel vor der Sitzungsmutation abdecken.
Den bestehenden deaktivierten Archivieren-Button zusätzlich als Regression absichern.
`MigrationApprovalConcurrencyTests` gemäß den dokumentierten PostgreSQL-Testoptionen mit echten
isolierten Testcontainern ausführen; InMemory beweist den Race nicht. Weitere Testbefehle und
vollständige Regressionsebenen stehen im ersten Handoff.

Unabhängiger zweiter Review-Lauf: TypeScript grün; Jest-Auswahl 30/30; vier Zeitzonen je 17/17;
iText 29/29; Core 176/176; Doku 174/174; neuer Verlassen-Browserfall Desktop bestanden,
Mobil ausdrücklich übersprungen. Diese grünen Tests decken N1–N4 noch nicht ausreichend ab.
Die zwei MigrationProbe-Fälle zeigen weiterhin CS0103 bzw. fehlendes finally.

Im jüngsten Review unabhängig abgeglichen:

| Aktueller Beleg | Ergebnis |
| --- | --- |
| Integration: Account-/Designer-Browser, Ergebnis-JSON | 103 bestanden, 45 übersprungen, keine unerwarteten Fehler oder Flaky-Tests |
| Integration: Demo-/Doku-Browser, Ergebnis-JSON | 113 bestanden, 5 übersprungen |
| Feature-Dokumentationsreport, erneut ausgeführt | 18 verified, 7 review-required, 3 open |
| Integrations-Dokumentationsreport, erneut ausgeführt | 19 verified, 8 review-required, 3 open |
| Integrations-Dokumentationsaudit | 345 Änderungen, weiterhin ein nicht zugeordneter Pfad `pvad-designer/src/main.tsx`; die Checkliste nennt den älteren Zähler 344 |
| API-Auswahl mit SDK 10.0.405 / Runtime 10.0.16, erneut ohne Override ausgeführt | 32 bestanden, 3 Fehler, 35 gesamt, keine Skips |
| iText-Probe erneut ausgeführt | CS0103 und fehlender finally-Pfad weiterhin bestätigt |

Die Browserzahlen sind aus vorhandenen Ergebnisdateien bestätigt; die vollständigen Browser-Suites
wurden in diesem letzten Abgleich nicht erneut ausgeführt. Der vollständige API-Lauf
1487 bestanden / 4 Fehler / 106 Skips ist historisch. **32/3/35 ist eine Auswahl und ersetzt ihn nicht.**
Die weiteren nativen Gesamtzahlen der Umsetzungsliste wurden in dieser Runde nicht vollständig neu geprüft.
Jeden neuen Abschlussnachweis mit Worktree, Quellenstand, Befehl, Toolchain, Fehlern und Skips erfassen.

Die relevanten Dateien CreatePage, LeaveGuard, DesignerUserMenu, DesignerMigrationApprovalsController
und IText7Migration waren im letzten Review zwischen Feature und Integration bytegleich. Die offenen
Codebefunde waren also nicht lediglich noch nicht übertragene Feature-Korrekturen.

## Abschluss und Startprompt

Für N1–N5 jeweils Ursache, konkrete Korrektur, Regression und verbleibende Grenze berichten.
Die drei API-Fehler und das Manifest separat ausweisen. Feature- und Integrationsworktree eindeutig
benennen; Tests des einen nicht als Nachweis des anderen ausgeben. Aktuelle Release-Fragmente und
Dokumentation an die tatsächlich umgesetzten Fixes anpassen; dieses Handoff ist selbst keine Fehlerbehebung.

> Lies `checklists/AI-Handoff-Create-PDF-ReReview.md`, das erste Handoff und die Repository-Regeln.
> Behebe N1–N5 mit Regressionstests und untersuche die drei weiterhin roten Bildkonvertierungstests
> mit der gepinnten Toolchain. Beachte die zurückgenommene Archivieren-Beanstandung; der vorhandene
> deaktivierte Button ist zu erhalten und nicht als bestätigter Datenverlustfehler umzubauen.
> Erhalte die uncommitteten Arbeiten beider Worktrees und bringe die
> Korrekturen nachvollziehbar in den vorbereiteten Integrationsstand. Prüfe Code, Doku und Statusangaben
> gegen aktuelle Belege. Arbeite bis zu einem überprüfbaren Ergebnis weiter. Noch nichts committen,
> pushen, tatsächlich mergen oder veröffentlichen. Berichte verbleibende Fehler und Nachweisgrenzen klar.
