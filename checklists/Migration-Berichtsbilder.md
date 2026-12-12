# Migration – Fehlende Bilder in Berichten

## Ziel

Nach einer Report-Migration sieht man jedes Bild des Berichts mit seinem Zustand und kann fehlende oder extern
referenzierte Bilder hochladen; sie werden eingebettet und erscheinen sofort in der Vorschau.

## Umfang

- [x] `ReportImageResolver` (PVAD.Migration.Report): Bildliste aus dem umgewandelten Design mit Status
      `embedded` (im Bericht), `provided` (hochgeladen/aus Paket), `external` (Pfad/URL, wird nicht abgerufen),
      `bound` (Datenfeld) und `missing` (Platzhalter).
- [x] Zuordnung hochgeladener bzw. im Paket enthaltener Dateien über Elementname, referenzierten Pfad oder Dateiname
      (ohne Groß-/Kleinschreibung); eingebettet werden nur echte Bilddaten (PNG, JPEG, GIF, WebP, BMP, SVG oder Bild-Data-URL).
- [x] Gilt für alle 8 Berichtsformate, weil es nach der Umwandlung im `ReportMigrationService` läuft; Bilder aus
      `.trdp`/`.rdlx`-Paketen werden dadurch automatisch eingebettet, wenn der Dateiname passt.
- [x] API: `metadata.images` in der Antwort der Report-Umwandlung; OpenAPI beschreibt das Feld.
- [x] Designer: Liste „Bilder im Bericht“ im Bereich „Bilder und Ressourcen“, Zähler „N Bilder fehlen“, Eintrag
      „Bilder“ in der Zusammenfassung; „Bild hochladen“ bei fehlenden/externen Bildern wandelt automatisch neu um.
      Freie Ressourcen (z. B. vor der ersten Umwandlung) bleiben als Liste darunter.
- [x] Texte in 6 Sprachen.
- [x] Tests: `ReportImageResolverTests` (3), API-Test `CanonicalReportConvert_ListsImagesAndEmbedsAnUploadedFile`,
      Jest (Liste, Upload, erneute Umwandlung), Playwright Desktop/Mobil.

## Stand (2026-12-01)

- Migration.Report.Tests 24/24, Api-Tests Migration/Report/OpenAPI 215 bestanden (jeweils mit Testlizenz-Sitzung),
  Jest 1247/1247, Playwright 71 bestanden / 39 übersprungen.

## Später

- [ ] Ursprünglicher Bildpfad für Formate, die bei fehlenden Bilddaten keinen Pfad ins Design übernehmen
      (FastReport, Telerik, Stimulsoft, RPX): dort steht derzeit nur der Elementname.
