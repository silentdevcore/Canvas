using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.Json;
#if SDK_WORD || SDK_SPREADSHEET
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Validation;
#endif
using PVAD.Core.Contracts;
using PVAD.Licensing;
#if SDK_PDF
using PdfFacade = PVAD.Generator.Pdf;
using PVAD.Infrastructure.Pdf.Charts;
#endif
#if SDK_WORD
using WordFacade = PVAD.Generator.Word;
#endif
#if SDK_SPREADSHEET
using SpreadsheetFacade = PVAD.Generator.Spreadsheet;
using PVAD.Infrastructure.Spreadsheet;
#endif

#if SDK_HOSTED
if (args.Length == 2 && args[1] == "--hosted")
{
    await SdkHostedProbe.RunAsync(args[0]);
    return;
}
#endif
#if SDK_PDF && SDK_WORD && SDK_SPREADSHEET
if (args.Length == 2 && args[1] == "--load")
{
    SdkLoadProbe.Run(args[0]);
    return;
}
#endif

if (args.Length != 1) throw new ArgumentException("Expected synthetic license fixture directory.");
var checks = new List<string>();
string? iccProfileSha256 = null;
void Check(bool condition, string name)
{
    if (!condition) throw new InvalidOperationException("SDK consumer check failed: " + name);
    checks.Add(name);
}
void Denied(Action action, string code, string name)
{
    try { action(); }
    catch (PvadLicenseException exception) when (exception.Code == code)
    {
        checks.Add(name);
        return;
    }
    throw new InvalidOperationException("Expected native license denial: " + name);
}
void Load(string name) => PvadLicense.LoadFromFile(Path.Combine(args[0], name + ".json"));

var design = new DesignExportDto
{
    Id = "package-test", Name = "SDK package test",
    PageSettings = new PageSettingsDto { Width = 595, Height = 842 },
    Pages = [new PageDto { Id = "page", Elements =
        [new ElementDto { Id = "text", Type = "text", Content = "SDK package test", X = 30, Y = 40, Width = 300, Height = 30 }] }],
};
var products = new Dictionary<string, Action>();
#if SDK_PDF
products.Add("pdf", () => { _ = PdfFacade.CreateDocument(); });
#endif
#if SDK_WORD
products.Add("word", () => { _ = WordFacade.Export(design); });
#endif
#if SDK_SPREADSHEET
products.Add("spreadsheet", () => { _ = SpreadsheetFacade.CreateWorkbook(); });
#endif

Check(PvadLicense.GetStatus().State == PvadLicenseState.Unlicensed, "explicit-activation");
foreach (var (product, create) in products) Denied(create, "PVADLIC001", "unlicensed:" + product);
Load("importer");
foreach (var (product, create) in products) Denied(create, "PVADLIC012", "importer-grant-denied:" + product);
foreach (var (product, create) in products)
{
    Load(product);
    create();
    checks.Add("single-product-admitted:" + product);
    foreach (var (other, otherCreate) in products.Where(entry => entry.Key != product))
        Denied(otherCreate, "PVADLIC012", product + "-denied:" + other);
}

#if SDK_PDF
Load("pdf");
var pdf = PdfFacade.CreateDocument();
var page = pdf.AddPage(300, 180);
page.DrawText("SDK package test", 20, 100, 12);
var chart = new ElementDto
{
    Id = "package-chart", Type = "chart",
    Chart = new ChartDefinitionDto
    {
        Type = PvadChartTypes.Bar, Categories = ["A", "B"],
        Series = [new ChartSeriesDto { Id = "series", Name = "Series", Values = [1, 2] }],
    },
};
// Small bounds deliberately select the chart's native Skia raster fallback.
var chartResult = new PvadChartPdfRenderer().Render(page, chart, 20, 30, 39, 29);
Check(chartResult.Mode == ChartRenderMode.RasterFallback, "native-chart-raster-fallback");
using var pdfStream = new MemoryStream();
pdf.Save(pdfStream);
Check(pdfStream.CanWrite && pdfStream.ToArray().AsSpan().StartsWith("%PDF-"u8), "pdf-output-and-stream-ownership");
Check(System.Text.Encoding.Latin1.GetString(pdfStream.ToArray()).Contains("/Subtype /Image", StringComparison.Ordinal),
    "native-chart-embedded-in-pdf");
var callerFonts = new PVAD.Pdf.PdfFontLoader(Path.Combine(args[0], "caller-fonts"));
Check(callerFonts.TryLoad("en", out _) && callerFonts.TryLoad("ar", out _), "caller-supplied-latin-arabic-fonts");
var archival = PdfFacade.CreateDocument();
archival.FontLoader = callerFonts;
archival.Language = "en";
archival.Info.Title = "SDK font and color-profile fixture";
var archivalPage = archival.AddPage(300, 180);
archivalPage.DrawText("SDK font evidence", 20, 120, new PVAD.Pdf.PdfDrawTextOptions { Language = "en" });
archivalPage.DrawText("مرحبا", 20, 90, new PVAD.Pdf.PdfDrawTextOptions { Language = "ar", TextDirection = "rtl" });
var archivalBytes = archival.ToBytes(new PVAD.Pdf.PdfSaveOptions { ComplianceProfile = PVAD.Pdf.PdfComplianceProfile.PdfA2B });
var archivalText = System.Text.Encoding.Latin1.GetString(archivalBytes);
Check(archivalText.Contains("/FontFile2", StringComparison.Ordinal), "caller-fonts-embedded");
Check(archivalText.Contains("/DestOutputProfile", StringComparison.Ordinal), "generated-icc-output-intent");
var profileSignature = archivalBytes.AsSpan().IndexOf("acsp"u8);
Check(profileSignature >= 36, "icc-profile-header-present");
var profileStart = profileSignature - 36;
var profileLength = checked((int)System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(archivalBytes.AsSpan(profileStart)));
Check(profileLength >= 128 && profileStart + profileLength <= archivalBytes.Length, "icc-profile-bounds");
iccProfileSha256 = Convert.ToHexStringLower(SHA256.HashData(archivalBytes.AsSpan(profileStart, profileLength)));

var accessible = PdfFacade.CreateDocument();
accessible.FontLoader = callerFonts;
accessible.Language = "en-US";
accessible.Info.Title = "SDK accessible fixture";
var accessiblePage = accessible.AddPage(300, 180);
accessiblePage.DrawText("Accessible heading", 20, 120, new PVAD.Pdf.PdfDrawTextOptions { Language = "en" });
accessiblePage.TagLastElement(new PVAD.Pdf.PdfAccessibilityProperties
{
    Role = PVAD.Pdf.PdfStructureRole.H1, ElementId = "heading", Language = "en-US"
});
var accessibleBytes = accessible.ToBytes(new PVAD.Pdf.PdfSaveOptions { AccessibilityProfile = PVAD.Pdf.PdfAccessibilityProfile.PdfUa1 });
Check(System.Text.Encoding.Latin1.GetString(accessibleBytes).Contains("/StructTreeRoot", StringComparison.Ordinal), "pdfua-structure");
var validationDirectory = Environment.GetEnvironmentVariable("PVAD_SDK_VALIDATION_OUTPUT");
if (!string.IsNullOrEmpty(validationDirectory))
{
    File.WriteAllBytes(Path.Combine(validationDirectory, "sdk-pdfa2b.pdf"), archivalBytes);
    File.WriteAllBytes(Path.Combine(validationDirectory, "sdk-pdfua1.pdf"), accessibleBytes);
}

var invoice = new PVAD.Generator.PvadEInvoiceDocument
{
    InvoiceNumber = "SDK-INV-001", IssueDate = new DateOnly(2026, 12, 19),
    DueDate = new DateOnly(2027, 1, 19), Currency = "EUR", BuyerReference = "04011000-12345-34",
    Seller = new("Synthetic seller", TaxIdentifier: "DE123456789", Address: new("Street 1", "Berlin", "10115", "DE")),
    Buyer = new("Synthetic buyer", TaxIdentifier: "DE987654321", Address: new("Street 2", "Berlin", "10115", "DE")),
    Lines = [new("1", "Synthetic service", 1, "C62", 100m, 19m)]
};
foreach (var (standard, version, profile) in new[]
{
    (PVAD.Generator.PvadEInvoiceStandard.FacturX, PVAD.Generator.EInvoice.CurrentFacturXVersion, "EN 16931"),
    (PVAD.Generator.PvadEInvoiceStandard.Zugferd, PVAD.Generator.EInvoice.CurrentZugferdVersion, "EN 16931"),
    (PVAD.Generator.PvadEInvoiceStandard.XRechnung, PVAD.Generator.EInvoice.CurrentXRechnungVersion, "XRECHNUNG")
})
{
    var options = new PVAD.Generator.PvadEInvoiceOptions { Standard = standard, Version = version, Profile = profile };
    var created = PVAD.Generator.EInvoice.CreatePdf(invoice, options, callerFonts);
    Check(created.IsGenerated && created.Pdf.Span.StartsWith("%PDF-"u8) && !created.Xml.IsEmpty,
        "invoice-pdfa3b-" + standard);
    var report = PVAD.Generator.EInvoice.Validate(created.Xml, options);
    Check(report.IsStructurallyValid && !report.IsConformanceValidated, "invoice-structural-validation-" + standard);
    if (!string.IsNullOrEmpty(validationDirectory))
        File.WriteAllBytes(Path.Combine(validationDirectory, "sdk-invoice-" + standard + ".pdf"), created.Pdf.ToArray());
}

Load("importer");
Denied(() => pdf.ToBytes(), "PVADLIC012", "retained-pdf-denied");
#endif
#if SDK_WORD
Load("word");
var wordBytes = WordFacade.Export(design);
using (var docx = new ZipArchive(new MemoryStream(wordBytes)))
    Check(docx.GetEntry("word/document.xml") is not null, "docx-output");
using (var document = WordprocessingDocument.Open(new MemoryStream(wordBytes), false))
    Check(!new OpenXmlValidator().Validate(document).Any(), "docx-openxml-validation");
#endif
#if SDK_SPREADSHEET
Load("spreadsheet");
var workbook = SpreadsheetFacade.CreateWorkbook();
var sheet = workbook.AddSheet("Data");
sheet.Cell("A1").Value(7);
sheet.Cell("A2").Formula("=A1*2");
var spreadsheetBytes = workbook.ToXlsx();
using (var xlsx = new ZipArchive(new MemoryStream(spreadsheetBytes)))
    Check(xlsx.GetEntry("xl/worksheets/sheet1.xml") is not null, "xlsx-output");
using (var document = SpreadsheetDocument.Open(new MemoryStream(spreadsheetBytes), false))
    Check(!new OpenXmlValidator().Validate(document).Any(), "xlsx-openxml-validation");
var folder = Directory.CreateTempSubdirectory("pvad-sdk-package-");
try
{
    foreach (var extension in new[] { ".csv", ".tsv" })
    {
        var output = Path.Combine(folder.FullName, "output" + extension);
        workbook.Save(output);
        Check(File.ReadAllText(output).Contains('7'), extension + "-output");
    }
    var legacy = Path.Combine(folder.FullName, "output.xls");
    try { workbook.Save(legacy); throw new InvalidOperationException("XLS was unexpectedly enabled."); }
    catch (NotSupportedException) { Check(!File.Exists(legacy), "xls-excluded"); }
}
finally { folder.Delete(recursive: true); }
Load("word");
Denied(() => workbook.ToXlsx(), "PVADLIC012", "retained-workbook-denied");
#endif

var hashes = new SortedDictionary<string, string>(StringComparer.Ordinal);
foreach (var file in Directory.GetFiles(AppContext.BaseDirectory, "PVAD.*.dll"))
{
    var assembly = Assembly.LoadFrom(file);
    Check(assembly.GetCustomAttributes<AssemblyMetadataAttribute>().Any(attribute =>
        attribute.Key == "PVAD.SdkPackageCandidate" && attribute.Value == "not-for-publication"),
        "synthetic-assembly-marker:" + assembly.GetName().Name);
    hashes.Add(Path.GetFileName(file), Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(file))));
}
Console.WriteLine(JsonSerializer.Serialize(new { checks, products = products.Keys.ToArray(), hashes, iccProfileSha256 }));
