using System.IO.Compression;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using PVAD.Core.Contracts;
using PVAD.Generator;
using PVAD.Infrastructure.Spreadsheet;
using PVAD.Infrastructure.Word;
using PVAD.Licensing;
using PVAD.Pdf;
using PdfFacade = PVAD.Generator.Pdf;

if (args.Length != 1) throw new ArgumentException("Expected an isolated synthetic license fixture directory.");
var directory = args[0];
var checks = new List<string>();
void Check(bool condition, string name)
{
    if (!condition) throw new InvalidOperationException("SDK security check failed: " + name);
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
    throw new InvalidOperationException("Expected license denial: " + name);
}
string Fixture(string name) => Path.Combine(directory, name + ".json");
void Load(string name) => PvadLicense.LoadFromFile(Fixture(name));
void InvalidCapability(Action action, string name)
{
    try { action(); }
    catch (ArgumentException) { checks.Add(name); return; }
    throw new InvalidOperationException("Expected invalid capability denial: " + name);
}

var design = new DesignExportDto
{
    Id = "synthetic", Name = "SDK security",
    PageSettings = new PageSettingsDto { Width = 595, Height = 842 },
    Pages = [new PageDto { Id = "page", Elements =
        [new ElementDto { Id = "text", Type = "text", Content = "SDK security", X = 30, Y = 40, Width = 300, Height = 30 }] }],
};
var options = new PvadEInvoiceOptions
{
    Standard = PvadEInvoiceStandard.FacturX, Version = EInvoice.CurrentFacturXVersion, Profile = "EN 16931",
};
var invoice = new PvadEInvoiceDocument
{
    InvoiceNumber = "SDK-001", IssueDate = new DateOnly(2026, 12, 19), Currency = "EUR",
    Seller = new("Seller", "SELLER", "DE123456789", "seller@example.test", new("Street 1", "Berlin", "10115", "DE")),
    Buyer = new("Buyer", "BUYER", null, "buyer@example.test", new("Street 2", "Berlin", "10115", "DE")),
    Lines = [new("1", "Synthetic service", 1, "C62", 100m, 19m)],
};

Check(PvadLicense.GetStatus().State == PvadLicenseState.Unlicensed, "explicit-activation");
var internalXlsx = typeof(ExcelWorkbookExporter).GetMethods(BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.DeclaredOnly)
    .Single(method => method.ReturnType == typeof(byte[]) &&
        method.GetParameters().Select(parameter => parameter.ParameterType).SequenceEqual([typeof(SpreadsheetDto), typeof(bool)]));
var internalCsv = typeof(CsvSheetIo).GetMethods(BindingFlags.Static | BindingFlags.NonPublic | BindingFlags.DeclaredOnly)
    .Single(method => method.ReturnType == typeof(string) &&
        method.GetParameters().Select(parameter => parameter.ParameterType).SequenceEqual([typeof(SheetDto), typeof(char)]));
void ContinuationDenied(MethodInfo method, object? target, object[] arguments, string name)
{
    try { method.Invoke(target, arguments); }
    catch (TargetInvocationException exception) when (exception.InnerException is InvalidOperationException)
    {
        checks.Add(name);
        return;
    }
    throw new InvalidOperationException("An unadmitted internal continuation succeeded: " + name);
}
ContinuationDenied(internalXlsx, new ExcelWorkbookExporter(), [new SpreadsheetDto(), false], "reflected-xlsx-continuation-unlicensed-denied");
ContinuationDenied(internalCsv, null, [new SheetDto(), ','], "reflected-csv-continuation-unlicensed-denied");
Denied(() => PdfFacade.CreateDocument(), "PVADLIC001", "unlicensed-pdf");
Denied(() => Word.Export(design), "PVADLIC001", "unlicensed-word");
Denied(() => Spreadsheet.CreateWorkbook(), "PVADLIC001", "unlicensed-spreadsheet");
Denied(() => EInvoice.GenerateXml(invoice, options), "PVADLIC001", "unlicensed-invoice");
Denied(() => new WordDocumentExporter().Export(design), "PVADLIC001", "unlicensed-direct-word");
Denied(() => new ExcelWorkbookExporter().Export(new SpreadsheetDto()), "PVADLIC001", "unlicensed-direct-xlsx");

foreach (var product in new[] { "pdf", "word", "spreadsheet", "importer" })
{
    Load(product);
    if (product != "pdf")
    {
        Denied(() => PdfFacade.CreateDocument(), "PVADLIC012", product + "-pdf-denied");
#pragma warning disable PVAD0001
        Denied(() => new PdfDocument(), "PVADLIC012", product + "-direct-pdf-denied");
#pragma warning restore PVAD0001
        Denied(() => EInvoice.GenerateXml(invoice, options), "PVADLIC012", product + "-invoice-generation-denied");
        Denied(() => EInvoice.Validate(ReadOnlyMemory<byte>.Empty, options), "PVADLIC012", product + "-invoice-validation-denied");
    }
    if (product != "word")
        Denied(() => new WordDocumentExporter().Export(design), "PVADLIC012", product + "-word-denied");
    if (product != "spreadsheet")
    {
        Denied(() => Spreadsheet.CreateWorkbook(), "PVADLIC012", product + "-spreadsheet-denied");
        Denied(() => new ExcelWorkbookExporter().Export(new SpreadsheetDto()), "PVADLIC012", product + "-direct-xlsx-denied");
        Denied(() => CsvSheetIo.ToCsv(new SheetDto()), "PVADLIC012", product + "-csv-denied");
    }
}

Load("pdf");
InvalidCapability(() => PvadLicense.RequireCapability("pdf", "export.docx"), "mismatched-product-capability-denied");
InvalidCapability(() => PvadLicense.RequireCapability("pdf", "unknown"), "unknown-capability-denied");
InvalidCapability(() => PvadLicense.RequireCapability("pdf", "export.pdf", "pdf.e-invoice.attach"), "unrelated-extra-capability-denied");
var document = PdfFacade.CreateDocument();
document.AddPage(300, 180).DrawText("SDK security", 20, 100, 12);
Check(document.ToBytes().AsSpan().StartsWith("%PDF-"u8), "pdf-only-output");
var generated = EInvoice.GenerateXml(invoice, options);
Check(generated.IsGenerated, "pdf-only-invoice-generation");
Check(EInvoice.Validate(generated.Xml, options).IsStructurallyValid, "pdf-only-invoice-validation");
Load("word");
Denied(() => document.ToBytes(), "PVADLIC012", "retained-pdf-denied");
Denied(() => EInvoice.Attach(document, generated.Xml, options), "PVADLIC012", "retained-pdf-attachment-denied");
using (var archive = new ZipArchive(new MemoryStream(Word.Export(design))))
    Check(archive.GetEntry("word/document.xml") is not null, "word-only-output");
Load("spreadsheet");
ContinuationDenied(internalXlsx, new ExcelWorkbookExporter(), [new SpreadsheetDto(), false], "reflected-xlsx-continuation-without-scope-denied");
ContinuationDenied(internalCsv, null, [new SheetDto(), ','], "reflected-csv-continuation-without-scope-denied");
var workbook = Spreadsheet.CreateWorkbook();
var sheet = workbook.AddSheet("Data");
sheet.Cell("A1").Value(2);
sheet.Cell("A2").Formula("=A1*2");
using (var archive = new ZipArchive(new MemoryStream(workbook.ToXlsx())))
    Check(archive.GetEntry("xl/worksheets/sheet1.xml") is not null, "spreadsheet-only-output");

var releaseContinuation = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
Task? descendant = null;
var callbackWorkbook = new SpreadsheetDto
{
    Sheets = [new SheetDto { Name = "Callback", Cells =
        [new CellDto { Row = 0, Col = 0, Type = "text", Value = new CallbackValue(() =>
        {
            if (descendant is not null) return;
            ContinuationDenied(internalCsv, null, [new SheetDto(), ','], "different-capability-continuation-denied");
            descendant = Task.Run(async () =>
            {
                await releaseContinuation.Task;
                ContinuationDenied(internalXlsx, new ExcelWorkbookExporter(), [new SpreadsheetDto(), false], "closed-descendant-continuation-denied");
            });
            Load("word");
            Denied(() => Spreadsheet.CreateWorkbook(), "PVADLIC012", "callback-public-authoring-rechecks-license");
        }) }] }],
};
try
{
    Check(new ExcelWorkbookExporter().Export(callbackWorkbook).Length > 0, "admitted-export-finishes-after-license-switch");
    Check(descendant is not null, "callback-executed");
}
finally { releaseContinuation.TrySetResult(true); }
await descendant!.WaitAsync(TimeSpan.FromSeconds(10));
Load("pdf");
Denied(() => workbook.ToXlsx(), "PVADLIC012", "retained-workbook-denied");
Denied(() => workbook.Name = "unauthorized", "PVADLIC012", "retained-workbook-rename-denied");
Denied(() => sheet.Name = "unauthorized", "PVADLIC012", "retained-sheet-rename-denied");

var active = PvadLicense.GetStatus().LicenseId;
Denied(() => PvadLicense.LoadFromFile(Fixture("expired")), "PVADLIC009", "expired-replacement-denied");
Denied(() => PvadLicense.LoadFromFile(Fixture("sdk-future")), "PVADLIC008", "future-replacement-denied");
using (var malformed = new MemoryStream("not a license"u8.ToArray()))
    Denied(() => PvadLicense.LoadFromStream(malformed), "PVADLIC004", "malformed-replacement-denied");
var envelope = JsonNode.Parse(File.ReadAllText(Fixture("pdf")))!.AsObject();
var signature = Convert.FromBase64String(envelope["signature"]!.GetValue<string>());
signature[0] ^= 1;
envelope["signature"] = Convert.ToBase64String(signature);
using (var tampered = new MemoryStream(JsonSerializer.SerializeToUtf8Bytes(envelope)))
    Denied(() => PvadLicense.LoadFromStream(tampered), "PVADLIC007", "tampered-signature-denied");
envelope["keyId"] = "untrusted-synthetic-issuer";
using (var untrusted = new MemoryStream(JsonSerializer.SerializeToUtf8Bytes(envelope)))
    Denied(() => PvadLicense.LoadFromStream(untrusted), "PVADLIC006", "untrusted-issuer-denied");
Check(PvadLicense.GetStatus().LicenseId == active, "invalid-replacement-preserves-active-license");

using (var source = File.OpenRead(Fixture("pdf")))
{
    PvadLicense.LoadFromStream(source);
    Check(source.CanRead, "license-stream-left-open");
}
var pdfId = PvadLicense.GetStatus().LicenseId;
Parallel.For(0, 80, index =>
{
    Load(index % 2 == 0 ? "pdf" : "word");
    try
    {
        var admitted = PvadLicense.RequireCapability("pdf", "export.pdf");
        if (admitted.LicenseId != pdfId || admitted.Product != "pdf")
            throw new InvalidOperationException("Concurrent license replacement returned an inconsistent admission.");
    }
    catch (PvadLicenseException exception) when (exception.Code == "PVADLIC012") { }
});
checks.Add("concurrent-replacement-admission-consistent");

Load("sdk-export-only");
Denied(() => PdfFacade.CreateDocument(), "PVADLIC016", "scoped-create-pdf-denied");
Denied(() => Spreadsheet.CreateWorkbook(), "PVADLIC016", "scoped-create-workbook-denied");
Check(document.ToBytes().Length > 0 && workbook.ToXlsx().Length > 0, "scoped-export-retained-model-admitted");
Denied(() => workbook.Name = "unauthorized", "PVADLIC016", "export-only-workbook-rename-denied");
Denied(() => sheet.Name = "unauthorized", "PVADLIC016", "export-only-sheet-rename-denied");
Check(workbook.Name == "Workbook" && sheet.Name == "Data", "denied-renames-preserve-model");
Load("sdk-create-edit");
workbook.Name = "Authorized";
sheet.Name = "Licensed";
Check(workbook.Name == "Authorized" && sheet.Name == "Licensed", "scoped-rename-admitted");

Load("sdk-scoped");
var scopedPdf = PdfFacade.CreateDocument();
scopedPdf.AddPage();
Check(scopedPdf.ToBytes().Length > 0, "scoped-pdf-admitted");
Denied(() => scopedPdf.ToBytes(new PdfSaveOptions { ComplianceProfile = PdfComplianceProfile.PdfA2B }),
    "PVADLIC016", "scoped-archival-denied");
Denied(() => EInvoice.GenerateXml(invoice, options), "PVADLIC016", "scoped-invoice-denied");
Denied(() => CsvSheetIo.ToCsv(new SheetDto()), "PVADLIC016", "scoped-csv-denied");
var scopedWorkbook = Spreadsheet.CreateWorkbook();
Denied(() => scopedWorkbook.AddSheet(), "PVADLIC016", "scoped-authoring-mutation-denied");
Check(scopedWorkbook.ToXlsx().Length > 0, "scoped-xlsx-admitted");
Check(Word.Export(design).Length > 0, "scoped-docx-admitted");

Load("pdf");
PvadLicense.ImportRevocationsFromFile(Fixture("revocations"));
Check(PvadLicense.GetStatus().State == PvadLicenseState.Revoked, "active-license-revoked");
Denied(() => document.ToBytes(), "PVADLIC014", "revoked-retained-pdf-denied");
Denied(() => Load("pdf"), "PVADLIC014", "revoked-replacement-denied");
Load("integrated");
Check(document.ToBytes().Length > 0 && workbook.ToXlsx().Length > 0 && Word.Export(design).Length > 0, "independent-renewal-admitted");

var forwarded = Assembly.Load("PVAD.Generator").GetForwardedTypes().Where(type => !type.IsNested).ToArray();
Check(forwarded.Length == 31 && forwarded.Contains(typeof(PdfFacade)) &&
    forwarded.Contains(typeof(Word)) && forwarded.Contains(typeof(Spreadsheet)), "bundle-type-forwarding-preserved");
var licensing = typeof(PvadLicense).Assembly;
var pdfEngine = typeof(PdfDocument).Assembly;
Check(!licensing.GetCustomAttributes<InternalsVisibleToAttribute>().Any(), "licensing-no-friends");
Check(!pdfEngine.GetCustomAttributes<InternalsVisibleToAttribute>().Any(), "pdf-engine-no-friends");
Check(!typeof(PvadWorkbook).Assembly.GetCustomAttributes<InternalsVisibleToAttribute>().Any(), "spreadsheet-no-friends");
var references = ((string)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES")!).Split(Path.PathSeparator)
    .Append(licensing.Location).Append(pdfEngine.Location).Distinct(StringComparer.Ordinal)
    .Select(path => MetadataReference.CreateFromFile(path)).ToArray();
foreach (var identity in new[] { "PVAD.Licensing.Tests", "PVAD.LicenseIssuer", "PVAD.WebApi", "PVAD.Pdf",
    "PVAD.Infrastructure.Pdf", "PVAD.Infrastructure.Spreadsheet", "PVAD.Infrastructure.Word", "PVAD.Generator.Pdf" })
{
    bool Compiles(string expression) => !CSharpCompilation.Create(identity,
        [CSharpSyntaxTree.ParseText("public class Fake { public object Run() => " + expression + "; }")],
        references, new CSharpCompilationOptions(OutputKind.DynamicallyLinkedLibrary))
        .GetDiagnostics().Any(diagnostic => diagnostic.Severity == DiagnosticSeverity.Error);
    Check(Compiles("PVAD.Licensing.PvadLicense.GetStatus()"), "spoof-public-control:" + identity);
    Check(!Compiles("new PVAD.Licensing.PvadLicenseOperation(System.Guid.Empty, \"pdf\", null, false)"), "spoof-admission-constructor-denied:" + identity);
    Check(!Compiles("new PVAD.Licensing.PvadLicenseAuthority(null!, null!, default)"), "spoof-authority-denied:" + identity);
}

Console.WriteLine(JsonSerializer.Serialize(new { checks, syntheticOnly = true, creationProducts = new[] { "pdf", "word", "spreadsheet" } }));


sealed class CallbackValue(Action callback)
{
    public override string ToString()
    {
        callback();
        return "synthetic callback";
    }
}
