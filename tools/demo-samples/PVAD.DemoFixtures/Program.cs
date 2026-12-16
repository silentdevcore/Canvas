// Build-only helper for the Try PVADE site (tools/demo-samples/generate.mjs). Not part of a code package.
//
// It makes the counter-examples the check demos need and the "Convert to PDF" samples:
//   invoice.signed.changed.pdf  the signed invoice with one signed byte changed afterwards
//   invoice.broken-pdfa.pdf     the PDF/A-3b invoice with its output intent removed, so the PDF/A check fails
//   <source>.pdf                each supplied file converted to PDF the way the PVADE API converts uploads
//                               (images: <source>.on-page.pdf, so the PDF thumbnail does not replace the source)
// and a check report for each, made by the same PVADE checks as the main samples.
//
// Usage: PVAD.DemoFixtures <samples directory> <supplied files directory>
// The samples directory must already contain invoice.signed.pdf and invoice.pdfa-3b.pdf (PVAD.DemoTasks).

using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using PVAD.FileImporter;
using PVAD.Importer;
using PVAD.Importer.Objects;
using PVAD.Importer.Parsing;
using PVAD.Importer.Saving;
using PVAD.Importer.Xref;
using PVAD.Importer.Trust;
using PVAD.Licensing;
using PVAD.Pdf;
using PVAD.WebApi.Infrastructure;

PvadLicense.LoadFromFile(Environment.GetEnvironmentVariable("PVAD_NATIVE_LICENSE_PATH")
    ?? throw new InvalidOperationException("PVAD_NATIVE_LICENSE_PATH is not set."));
var samples = Path.GetFullPath(args[0]);
var supplied = Path.GetFullPath(args[1]);
var json = new JsonSerializerOptions
{
    WriteIndented = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase, Converters = { new JsonStringEnumConverter() },
};

void Save(string name, byte[] bytes)
{
    File.WriteAllBytes(Path.Combine(samples, name), bytes);
    Console.WriteLine(name);
}
void Report(string name, object report) => Save(name, JsonSerializer.SerializeToUtf8Bytes(report, json));

async Task<PdfTrustReport> Inspect(byte[] pdf)
{
    await using var stream = new MemoryStream(pdf, writable: false);
    return await new PdfTrustInspector().InspectAsync(stream);
}

// 1 Changed after signing: one byte inside the signed range is changed (the first letter of the document title).
// Decision E2-4: a later revision that paints another total is only reported as information by the check, so the
// demo uses the byte change, which the check reports as a broken signature.
var signed = File.ReadAllBytes(Path.Combine(samples, "invoice.signed.pdf"));
var changed = Fixtures.ChangeTitleByte(signed);
Save("invoice.signed.changed.pdf", changed);
Report("invoice.signed.changed.report.json", Fixtures.SignatureReport(await Inspect(changed)));

// 2 A PDF/A claim that is not met: drop the output intent the claim requires.
var archived = File.ReadAllBytes(Path.Combine(samples, "invoice.pdfa-3b.pdf"));
var broken = Fixtures.RemoveOutputIntents(archived);
Save("invoice.broken-pdfa.pdf", broken);
Report("invoice.broken-pdfa.report.json", Fixtures.PdfAReport(await Inspect(broken)));

// 3 Supplied files converted like an upload to the PVADE API: importer -> design -> PDF.
var fonts = new PdfFontLoader(Path.Combine(AppContext.BaseDirectory, "fonts"));
var importers = new Dictionary<string, IFileImporter>
{
    [".md"] = new MarkdownFileImporter(),
    [".docx"] = new DocxFileImporter(),
    [".png"] = new ImageFileImporter(),
};
foreach (var path in Directory.GetFiles(supplied).Order(StringComparer.Ordinal))
{
    if (!importers.TryGetValue(Path.GetExtension(path), out var importer))
    {
        continue;
    }
    await using var source = File.OpenRead(path);
    var design = await importer.ImportAsync(source, Path.GetFileName(path));
    var document = DesignJsonMapper.MapToPdfDocument(design, fonts);
    document.Info.Title = Path.GetFileNameWithoutExtension(path);
    document.Info.Creator = "PVADE demo samples";
    document.Info.CreationDate = Fixtures.Stamp;
    document.Info.ModificationDate = Fixtures.Stamp;
    var pdf = document.ToBytes(new PdfSaveOptions { CompressContentStreams = true });
    // An image source keeps its own name, so its PDF (and the PDF's thumbnail) get a different one.
    var stem = Path.GetFileNameWithoutExtension(path) + (importer is ImageFileImporter ? ".on-page" : "");
    Save(stem + ".pdf", pdf);
    Report(stem + ".report.json", new
    {
        source = Path.GetFileName(path),
        pages = design.Pages.Count,
        elements = design.Pages.Sum(page => page.Elements.Count),
        elementTypes = design.Pages.SelectMany(page => page.Elements).GroupBy(element => element.Type)
            .OrderBy(group => group.Key, StringComparer.Ordinal).ToDictionary(group => group.Key, group => group.Count()),
    });
}
return 0;

static class Fixtures
{
    public static readonly DateTimeOffset Stamp = new(2026, 12, 1, 0, 0, 0, TimeSpan.Zero);

    static (PdfObjectGraph Graph, PdfDictionary Trailer) Parse(byte[] pdf)
    {
        var context = new PdfParseContext(pdf, new PdfImporterOptions());
        var table = new PdfCrossReferenceParser().Parse(context);
        var graph = new PdfObjectParser(context, table).ParseDocumentGraph();
        return (graph, graph.Trailer ?? throw new InvalidDataException("No trailer."));
    }

    static PdfDictionary Copy(PdfDictionary? source) =>
        new(source?.Values.ToDictionary(pair => pair.Key, pair => pair.Value, StringComparer.Ordinal));

    static PdfObject? Resolve(PdfObjectGraph graph, PdfObject? value) =>
        value is PdfReference reference ? graph.Resolve(reference.Id)?.Value : value;

    static PdfReference Root(PdfDictionary trailer) =>
        trailer["Root"] as PdfReference ?? throw new InvalidDataException("No catalog reference.");

    public static byte[] ChangeTitleByte(byte[] pdf)
    {
        var marker = Encoding.ASCII.GetBytes("/Title (");
        var at = pdf.AsSpan().IndexOf(marker);
        if (at < 0)
        {
            throw new InvalidDataException("No document title found.");
        }
        var changed = (byte[])pdf.Clone();
        changed[at + marker.Length] ^= 0x20; // switch the case of the title's first letter
        return changed;
    }

    public static byte[] RemoveOutputIntents(byte[] pdf)
    {
        var (graph, trailer) = Parse(pdf);
        var root = Root(trailer);
        var catalog = Copy((PdfDictionary)Resolve(graph, root)!);
        catalog["OutputIntents"] = null;
        return new PdfIncrementalUpdateWriter().Append(pdf, [new(root.Id, catalog)]).Bytes;
    }

    public static object SignatureReport(PdfTrustReport report) => new
    {
        report.Status,
        report.RevisionCount,
        signatures = report.Signatures.Select(s => new
        {
            s.Status, s.IntegrityStatus, s.CoverageStatus, s.CertificateStatus, s.CoversWholeDocument,
            s.PadesProfile, s.DigestAlgorithm, s.SignerSubject, s.SigningTime, s.TimestampStatus, s.FieldName,
        }),
        diagnostics = report.Diagnostics.Select(d => new { d.Code, Severity = d.Severity.ToString(), d.Message }),
    };

    public static object PdfAReport(PdfTrustReport report) => new
    {
        pdfA = new
        {
            report.PdfA.Standard, report.PdfA.Profile, report.PdfA.IsClaimed, Status = report.PdfA.Status.ToString(),
            report.PdfA.Evidence, report.PdfA.Validator,
        },
        diagnostics = report.Diagnostics
            .Where(d => d.Code.StartsWith("PVADPDFTRUST3", StringComparison.Ordinal)) // PDF/A findings
            .Select(d => new { d.Code, Severity = d.Severity.ToString(), d.Message }),
    };
}
