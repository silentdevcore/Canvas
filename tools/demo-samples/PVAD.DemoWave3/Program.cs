// Build-only helper for the Try PVADE site (tools/demo-samples/generate.mjs), wave 3. Not part of a code package.
// Decisions: checklists/Try-PVADE-Alle-Produktbereiche.md, W6–W8, W17 and E5-2-1 to E5-2-8.
//
// It makes, from the synthetic files in ../wave3-input and the rendered invoice:
//   <workbook>.xlsx/.pdf/.image.png/.workbook.json/.report.json  a workbook calculated by PVADE
//   <example>.before.cs/.after.cs/.report.json                   code converted by the PVADE migration
//   booking-summary.design.json/.pdf/.report.json                a JasperReports file converted to a PVADE design
//   invoice.imported.design.json/.pdf/.report.json               the sample invoice imported into a design (unedited)
//   invoice-template.pvadp/.pdf/.report.json                      the invoice template as a Designer project
//
// Usage: PVAD.DemoWave3 <samples directory> <wave3-input directory>
// Runs inside the synthetic native test session (PVAD_NATIVE_TEST_SESSION); loads the session license each step needs.

using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using PVAD.Core.Contracts;
using PVAD.Core.ProjectFormats;
using PVAD.FileImporter;
using PVAD.Infrastructure.Converters;
using PVAD.Infrastructure.Spreadsheet;
using PVAD.Licensing;
using PVAD.Migration.Pdf.Code.IText7;
using PVAD.Migration.Report.Designer.JasperReports;
using PVAD.Migration.Spreadsheet.Code.Aspose;
using PVAD.Pdf;
using PVAD.WebApi.Infrastructure;

// One culture for every machine, so the files are the same everywhere (spreadsheet numbers are culture-independent since W18).
CultureInfo.DefaultThreadCurrentCulture = CultureInfo.DefaultThreadCurrentUICulture = CultureInfo.InvariantCulture;
CultureInfo.CurrentCulture = CultureInfo.CurrentUICulture = CultureInfo.InvariantCulture;
var samples = Path.GetFullPath(args[0]);
var input = Path.GetFullPath(args[1]);
var session = JsonDocument.Parse(File.ReadAllText(Environment.GetEnvironmentVariable("PVAD_NATIVE_TEST_SESSION")
    ?? throw new InvalidOperationException("PVAD_NATIVE_TEST_SESSION is not set."))).RootElement.GetProperty("files");
void UseLicense(string name) => PvadLicense.LoadFromFile(session.GetProperty(name).GetString()!);
var fonts = new PdfFontLoader(Path.Combine(AppContext.BaseDirectory, "fonts"));
var stamp = new DateTimeOffset(2026, 12, 1, 0, 0, 0, TimeSpan.Zero);
var report = new JsonSerializerOptions
{
    WriteIndented = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase, Converters = { new JsonStringEnumConverter() },
    Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
};
var design = new JsonSerializerOptions(JsonSerializerDefaults.Web)
{
    WriteIndented = true, DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
};

void Save(string name, byte[] bytes) { File.WriteAllBytes(Path.Combine(samples, name), bytes); Console.WriteLine(name); }
void Text(string name, string text) => Save(name, System.Text.Encoding.UTF8.GetBytes(text.ReplaceLineEndings("\n")));
void Json(string name, object value, JsonSerializerOptions options) => Text(name, JsonSerializer.Serialize(value, options) + "\n");
byte[] Pdf(DesignExportDto source, string title)
{
    var document = DesignJsonMapper.MapToPdfDocument(source, fonts);
    document.Info.Title = title;
    document.Info.Creator = "PVADE demo samples";
    document.Info.CreationDate = stamp;
    document.Info.ModificationDate = stamp;
    return document.ToBytes(new PdfSaveOptions { CompressContentStreams = true });
}
object Diagnostic(string id, object severity, string message) => new { id, severity = severity.ToString(), message };

// 1 Spreadsheets (W6, E5-2-2, E5-2-3): build, calculate, write XLSX with stored results, PDF, image and Workbook JSON.
// Number formats show in the PDF and the image since W18; a long sheet continues on further pages since W19.
UseLicense("integrated");
foreach (var (id, workbook) in new[] { ("budget", Workbooks.Budget()), ("price-list", Workbooks.PriceList()), ("order-lines", Workbooks.OrderLines()) })
{
    // Fixed ids instead of random ones, so the files are the same on every run.
    workbook.ToWorkbook().Id = id;
    for (var index = 0; index < workbook.ToWorkbook().Sheets.Count; index++) workbook.ToWorkbook().Sheets[index].Id = $"{id}-sheet-{index + 1}";
    var calculated = new SpreadsheetCalculator().Calculate(workbook.ToWorkbook());
    Save($"{id}.xlsx", workbook.ToXlsx(recalculate: true));
    var page = new SpreadsheetToDesignConverter().Convert(calculated, 0, gridlines: true);
    var pdf = Pdf(page, workbook.Name);
    Save($"{id}.pdf", pdf);
    // The image shows the first page (more pages would make a zip of images).
    Save($"{id}.image.png", new ImageDocumentExporter().Export(new DesignExportDto { Id = page.Id, Name = page.Name, Pages = [page.Pages[0]], PageSettings = page.PageSettings }));
    Json($"{id}.workbook.json", workbook.ToWorkbook(), design);
    var sheet = calculated.Sheets[0];
    var cells = sheet.Cells.ToDictionary(cell => (cell.Row, cell.Col));
    var rows = sheet.Cells.Max(cell => cell.Row) + 1;
    var cols = sheet.Cells.Max(cell => cell.Col) + 1;
    // The text the PDF and the image show for a cell, number format applied (W18).
    // Later pages repeat the header row (W19); skip it to get each sheet row once.
    var shown = page.Pages.SelectMany((p, index) => p.Elements[0].CellData!.Skip(index == 0 ? 0 : 1)).ToArray();
    string Shown(CellDto? cell) => cell is null ? "" : shown[cell.Row][cell.Col];
    Json($"{id}.report.json", new
    {
        name = workbook.Name,
        sheet = sheet.Name,
        rows,
        columns = cols,
        pages = page.Pages.Count,
        formulas = sheet.Cells.Count(cell => cell.Formula is not null),
        // The first 30 rows as the website shows them: the calculated value and the formula of each cell.
        grid = Enumerable.Range(0, Math.Min(rows, 30)).Select(row => Enumerable.Range(0, cols).Select(col =>
        {
            cells.TryGetValue((row, col), out var cell);
            return new { text = Shown(cell), formula = cell?.Formula, format = cell?.NumberFormat, number = cell?.Value is JsonElement { ValueKind: JsonValueKind.Number } or double or int or long or decimal };
        })),
        totals = sheet.Cells.Where(cell => cell.Formula is not null).Select(cell => new { cell = $"{(char)('A' + cell.Col)}{cell.Row + 1}", cell.Formula, value = Shown(cell) }),
    }, report);
}

// 2 Code migration (W7, E5-2-4): two short synthetic examples, providers as named on the Company site.
UseLicense("migration-code");
foreach (var (id, file, provider, target, migrate) in new (string, string, string, string, Func<string, PVAD.Migration.Abstractions.MigrationResult>)[]
{
    ("itext7", "order-confirmation.itext7.cs", "iText 7", "PVADE PDF", code => new IText7Migration().Migrate(code)),
    ("aspose-cells", "budget.aspose-cells.cs", "Aspose.Cells", "PVADE Spreadsheet", code => new AsposeCellsMigration().Migrate(code)),
})
{
    var before = File.ReadAllText(Path.Combine(input, file));
    var result = migrate(before);
    Text($"{id}.before.cs", before);
    Text($"{id}.after.cs", result.MigratedCode);
    Json($"{id}.migration.json", new
    {
        source = file, provider, target,
        diagnostics = result.Diagnostics.Select(item => Diagnostic(item.Id, item.Severity, item.Message)),
    }, report);
}

// 3 Report designer migration (W7, E5-2-5): JasperReports -> design -> PDF; data fields stay placeholders.
UseLicense("migration-report");
var converted = new JrxmlToDesignConverter().Convert(File.ReadAllText(Path.Combine(input, "booking-summary.jrxml")));
UseLicense("integrated");
converted.Design.Id = "booking-summary";
Json("booking-summary.design.json", converted.Design, design);
Save("booking-summary.pdf", Pdf(converted.Design, "Booking summary"));
Json("booking-summary.report.json", new
{
    source = "booking-summary.jrxml",
    pages = converted.Design.Pages.Count,
    elements = converted.Design.Pages.Sum(item => item.Elements.Count),
    placeholders = converted.Design.Pages.SelectMany(item => item.Elements).Select(item => item.Content ?? "")
        .SelectMany(content => System.Text.RegularExpressions.Regex.Matches(content, @"\{\{\w+\}\}").Select(match => match.Value)).Distinct(),
    diagnostics = converted.Diagnostics.Select(item => Diagnostic(item.Id, item.Severity, item.Message)),
}, report);

// 4 Import a PDF (W7, W17, E5-2-6): the sample invoice imported as it is, nothing corrected by hand.
DesignExportDto imported;
await using (var stream = File.OpenRead(Path.Combine(samples, "invoice.en.pdf")))
{
    imported = await new PdfFileImporter().ImportAsync(stream, "invoice.en.pdf");
}
imported.Id = "invoice-imported";
Json("invoice.imported.design.json", imported, design);
Save("invoice.imported.pdf", Pdf(imported, "Invoice (imported)"));
var elements = imported.Pages[0].Elements;
Json("invoice.imported.report.json", new
{
    source = "invoice.en.pdf",
    pages = imported.Pages.Count,
    pageWidth = imported.PageSettings?.Width ?? 595,
    pageHeight = imported.PageSettings?.Height ?? 842,
    elementTypes = imported.Pages.SelectMany(item => item.Elements).GroupBy(item => item.Type)
        .OrderBy(group => group.Key, StringComparer.Ordinal).ToDictionary(group => group.Key, group => group.Count()),
    // Boxes in PDF points from the top left of the page, as the importer placed them.
    boxes = elements.Select(item => new { type = item.Type, x = item.X, y = item.Y, width = item.Width, height = item.Height, text = item.Content }),
    diagnostics = (imported.ImportDiagnostics ?? []).Select(item => Diagnostic(item.Code, item.Severity, item.Message)),
}, report);

// 5 Designer handoff (W8, E5-2-7): the invoice template as a Designer project, read back once to prove it opens.
var template = JsonSerializer.Deserialize<DesignExportDto>(File.ReadAllText(Path.Combine(input, "invoice-template.design.json")))
    ?? throw new InvalidDataException("invoice-template.design.json is empty.");
var project = PvadProjectArchive.WritePdf(template);
Save("invoice-template.pvadp", project);
Save("invoice-template.pdf", Pdf(template, "Invoice template"));
var reopened = PvadProjectArchive.ReadPdf(new MemoryStream(project));
Json("invoice-template.report.json", new
{
    source = "invoice-template.design.json",
    pages = reopened.Document.Pages.Count,
    elements = template.Pages.Sum(item => item.Elements.Count),
    bytes = project.Length,
}, report);
return 0;

static class Workbooks
{
    static void Header(PvadWorksheet sheet, params string[] titles)
    {
        for (var col = 0; col < titles.Length; col++) sheet.Cell(0, col).Value(titles[col]).Style(style => style.Bold());
    }
    static string Column(int index) => ((char)('A' + index)).ToString();

    // demo-excerpt:budget
    public static PvadWorkbook Budget()
    {
        var workbook = new PvadWorkbook("Quarterly budget");
        var sheet = workbook.AddSheet("Budget");
        sheet.Column(0).Width(12);
        Header(sheet, "Item", "Q1", "Q2", "Q3", "Q4", "Total");
        const string amount = "#,##0";
        (string Item, int[] Amounts)[] rows = [("Venue", [1200, 900, 1500, 800]), ("Catering", [640, 720, 580, 910]), ("Travel", [300, 450, 380, 520])];
        for (var row = 0; row < rows.Length; row++)
        {
            sheet.Cell(row + 1, 0).Value(rows[row].Item);
            for (var col = 0; col < 4; col++) sheet.Cell(row + 1, col + 1).Value(rows[row].Amounts[col]).NumberFormat(amount);
            sheet.Cell(row + 1, 5).Formula($"=SUM(B{row + 2}:E{row + 2})").NumberFormat(amount);
        }
        sheet.Cell(4, 0).Value("Total").Style(style => style.Bold());
        for (var col = 1; col <= 5; col++)
            sheet.Cell(4, col).Formula($"=SUM({Column(col)}2:{Column(col)}4)").NumberFormat(amount).Style(style => style.Bold());
        return workbook;
    }
    // end-excerpt

    // demo-excerpt:pricelist
    public static PvadWorkbook PriceList()
    {
        var workbook = new PvadWorkbook("Price list with VAT");
        var sheet = workbook.AddSheet("Prices");
        sheet.Column(0).Width(20);
        sheet.Column(1).Width(6);
        for (var col = 2; col <= 5; col++) sheet.Column(col).Width(10);
        Header(sheet, "Item", "Qty", "Unit price", "Net", "VAT 19 %", "Gross");
        (string Item, int Quantity, double Price)[] rows = [("Conference room", 1, 840), ("Catering package", 24, 19), ("Service and setup", 1, 180),
            ("Projector", 2, 65), ("Name badges", 40, 1.5), ("Parking", 6, 12)];
        for (var row = 0; row < rows.Length; row++)
        {
            var at = row + 2;
            sheet.Cell(row + 1, 0).Value(rows[row].Item);
            sheet.Cell(row + 1, 1).Value(rows[row].Quantity);
            sheet.Cell(row + 1, 2).Value(rows[row].Price).NumberFormat("#,##0.00");
            sheet.Cell(row + 1, 3).Formula($"=B{at}*C{at}").NumberFormat("#,##0.00");
            sheet.Cell(row + 1, 4).Formula($"=ROUND(D{at}*0.19,2)").NumberFormat("#,##0.00");
            sheet.Cell(row + 1, 5).Formula($"=D{at}+E{at}").NumberFormat("#,##0.00");
        }
        var total = rows.Length + 1;
        sheet.Cell(total, 0).Value("Total").Style(style => style.Bold());
        foreach (var col in new[] { 3, 4, 5 })
            sheet.Cell(total, col).Formula($"=SUM({Column(col)}2:{Column(col)}{total})").NumberFormat("#,##0.00").Style(style => style.Bold());
        return workbook;
    }
    // end-excerpt

    // demo-excerpt:orderlines
    public static PvadWorkbook OrderLines()
    {
        var workbook = new PvadWorkbook("Order lines");
        var sheet = workbook.AddSheet("Lines");
        sheet.Column(0).Width(10);
        sheet.Column(1).Width(8);
        sheet.Column(2).Width(10);
        sheet.Column(3).Width(12);
        Header(sheet, "Item", "Qty", "Unit price", "Amount");
        const int lines = 120;
        for (var line = 1; line <= lines; line++)
        {
            var at = line + 1;
            sheet.Cell(line, 0).Value($"A-{line:000}");
            sheet.Cell(line, 1).Value(line % 7 + 1);
            sheet.Cell(line, 2).Value(4.5 + line % 9 * 2.25).NumberFormat("#,##0.00");
            sheet.Cell(line, 3).Formula($"=B{at}*C{at}").NumberFormat("#,##0.00");
        }
        sheet.Cell(lines + 1, 0).Value("Total").Style(style => style.Bold());
        sheet.Cell(lines + 1, 3).Formula($"=SUM(D2:D{lines + 1})").NumberFormat("#,##0.00").Style(style => style.Bold());
        return workbook;
    }
    // end-excerpt
}
