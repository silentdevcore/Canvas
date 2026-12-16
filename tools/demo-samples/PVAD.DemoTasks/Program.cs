// Generates the "Try PVADE" PDF task samples: an e-invoice, redacted, signed and PDF/A copies of the sample
// invoice, and a check report for each. This program is also the downloadable code package for those demos:
// the files on the demo site are exactly what this code produces from the files in the input folder.
//
// Usage: dotnet run -- <input directory> <output directory>
// Requires a PVADE license file; its path is read from PVAD_NATIVE_LICENSE_PATH.
// The demo certificate is created with a new key on every run and never saved. It is self-issued, so nobody
// trusts it; sign real documents with a certificate from a trusted provider.

using System.Globalization;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json;
using PVAD.Generator;
using PVAD.Importer.Graphics;
using PVAD.Importer.Redaction;
using PVAD.Importer.Signing;
using PVAD.Importer.Trust;
using PVAD.Licensing;
using PVAD.Pdf;

if (args.Length != 2)
{
    Console.Error.WriteLine("Usage: PVAD.DemoTasks <input directory> <output directory>");
    return 64;
}

var licensePath = Environment.GetEnvironmentVariable("PVAD_NATIVE_LICENSE_PATH");
if (string.IsNullOrWhiteSpace(licensePath) || !File.Exists(licensePath))
{
    Console.Error.WriteLine("Set PVAD_NATIVE_LICENSE_PATH to your PVADE license file.");
    return 78;
}
PvadLicense.LoadFromFile(licensePath);

var input = Path.GetFullPath(args[0]);
var output = Path.GetFullPath(args[1]);
Directory.CreateDirectory(output);
var fonts = new PdfFontLoader(Path.Combine(AppContext.BaseDirectory, "fonts"));
var invoicePdf = File.ReadAllBytes(Path.Combine(input, "invoice.en.pdf"));
var invoiceData = JsonSerializer.Deserialize<InvoiceInput>(
    File.ReadAllText(Path.Combine(input, "invoice.en.json")), new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
    ?? throw new InvalidDataException("invoice.en.json is empty.");

void Save(string name, ReadOnlySpan<byte> bytes)
{
    File.WriteAllBytes(Path.Combine(output, name), bytes.ToArray());
    Console.WriteLine(name);
}

void Report(string name, object report) => Save(name, JsonSerializer.SerializeToUtf8Bytes(report, Tasks.Json));

// 1 E-invoice: the sample invoice as Factur-X (EN 16931), with the structure check of its XML.
var einvoice = Tasks.CreateEInvoice(invoiceData, fonts);
Save("einvoice.facturx.pdf", einvoice.Pdf.Span);
Save("einvoice.facturx.xml", einvoice.Xml.Span);
Report("einvoice.facturx.report.json", await Tasks.EInvoiceReport(einvoice));

// 2 Redaction: three versions of the sample invoice with names, amounts or both removed.
foreach (var (variant, regions) in Tasks.RedactionVariants)
{
    var redacted = await Tasks.Redact(invoicePdf, regions);
    Save($"invoice.redacted.{variant}.pdf", redacted.Bytes);
    Report($"invoice.redacted.{variant}.report.json", Tasks.RedactionReport(redacted));
}

// 3 Signature: the sample invoice signed with the demo certificate, then checked like any received file.
var signed = Tasks.Sign(invoicePdf);
Save("invoice.signed.pdf", signed);
Report("invoice.signed.report.json", Tasks.SignatureReport(await Tasks.Inspect(signed)));

// 4 PDF/A: the sample invoice converted to PDF/A-3b, and the PDF/A check of the converted and the original file.
var archived = await Tasks.ConvertToPdfA(invoicePdf);
Save("invoice.pdfa-3b.pdf", archived.Bytes);
Report("invoice.pdfa-3b.report.json", Tasks.PdfAReport(await Tasks.Inspect(archived.Bytes)));
Report("invoice.en.pdfa-report.json", Tasks.PdfAReport(await Tasks.Inspect(invoicePdf)));
return 0;

static class Tasks
{
    public static readonly JsonSerializerOptions Json = new()
    {
        WriteIndented = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() },
    };

    // demo-excerpt:einvoice
    public static PvadEInvoicePdfGenerationResult CreateEInvoice(InvoiceInput data, PdfFontLoader fonts)
    {
        var invoice = new PvadEInvoiceDocument
        {
            InvoiceNumber = data.Number,
            IssueDate = DateOnly.Parse(data.Date, CultureInfo.InvariantCulture),
            DueDate = DateOnly.Parse(data.Due, CultureInfo.InvariantCulture),
            Currency = data.Currency,
            Seller = new(data.Seller.Name, TaxIdentifier: "DE000000000",
                Address: new("1 Sample Street", "Berlin", "10115", "DE")),
            Buyer = new(data.Buyer.Name, Address: new("22 Placeholder Road", "Hamburg", "20095", "DE")),
            Lines = data.Items.Select((item, index) => new PvadEInvoiceDocumentLine(
                (index + 1).ToString(CultureInfo.InvariantCulture), item.Description, item.Quantity, "C62",
                item.UnitPrice, data.TaxRate * 100)).ToList(),
            PaymentReference = data.Number,
        };
        var options = new PvadEInvoiceOptions
        {
            Standard = PvadEInvoiceStandard.FacturX,
            Version = EInvoice.CurrentFacturXVersion,
            Profile = "EN 16931",
        };
        var result = EInvoice.CreatePdf(invoice, options, fonts);
        if (!result.IsGenerated)
        {
            throw new InvalidOperationException(string.Join("; ", result.Diagnostics.Select(d => d.Message)));
        }
        return result;
    }
    // end-excerpt

    public static async Task<object> EInvoiceReport(PvadEInvoicePdfGenerationResult einvoice)
    {
        var options = new PvadEInvoiceOptions
        {
            Standard = PvadEInvoiceStandard.FacturX, Version = EInvoice.CurrentFacturXVersion, Profile = "EN 16931",
        };
        var validation = EInvoice.Validate(einvoice.Xml, options);
        var pdfA = (await Inspect(einvoice.Pdf.ToArray())).PdfA;
        return new
        {
            standard = "Factur-X", version = EInvoice.CurrentFacturXVersion, profile = options.Profile,
            generationDiagnostics = einvoice.Diagnostics.Select(Diagnostic),
            validation.IsStructurallyValid, validation.IsConformanceValidated, validation.ConformanceStatus,
            validation.Syntax, validation.GuidelineIdentifier,
            validationDiagnostics = validation.Diagnostics.Select(Diagnostic),
            pdfA = PdfAClaim(pdfA),
        };
    }

    // Regions in PDF points (x, y from the bottom left, width, height) on page 1, measured on invoice.en.pdf.
    // Each region encloses its text completely and stays clear of table rules, so everything in it can be removed.
    static PdfRedactionRegion Region(double x, double y, double width, double height) =>
        new(1, new PdfRectangle(x, y, width, height));
    static readonly PdfRedactionRegion[] Customer = [Region(46, 574, 132, 74)];
    static readonly PdfRedactionRegion[] Amounts =
    [
        Region(413, 494, 59, 13), Region(413, 469, 59, 13), Region(413, 444, 59, 13), // unit prices
        Region(480, 494, 59, 13), Region(480, 469, 59, 13), Region(480, 444, 59, 13), // line amounts
        Region(472, 403, 67, 13), Region(480, 383, 59, 13), // subtotal, VAT
        Region(333, 348, 214, 33), // the total row with its background band: a shape must lie wholly inside a region
    ];

    public static readonly (string Variant, PdfRedactionRegion[] Regions)[] RedactionVariants =
    [
        ("names", Customer),
        ("amounts", Amounts),
        ("names-amounts", [.. Customer, .. Amounts]),
    ];

    // demo-excerpt:redact
    public static async Task<PdfRedactionApplyResult> Redact(byte[] pdf, IReadOnlyList<PdfRedactionRegion> regions)
    {
        var applier = new PdfRedactionApplier(new PdfRedactionPreflight());
        await using var source = new MemoryStream(pdf, writable: false);
        try
        {
            // Removes text, images and shapes inside the regions. A preflight runs first: content that only
            // partly lies inside a region blocks the redaction instead of being left half-removed.
            var result = await applier.ApplyAsync(source, regions);
            // The applier checks its own result: nothing readable may remain inside the regions,
            // and the text outside them must be unchanged.
            return result.Verification.Passed
                ? result
                : throw new InvalidOperationException(string.Join("; ", result.Verification.Findings.Select(f => f.Message)));
        }
        catch (PdfRedactionBlockedException blocked)
        {
            var partly = blocked.Preflight.Regions.SelectMany(region => region.Covered
                .Where(content => content.Capability != PdfRedactionCapability.Removable)
                .Select(content => $"region {region.RegionIndex}: {content.Kind}"));
            throw new InvalidOperationException($"{blocked.Message} Partly covered: {string.Join(", ", partly)}", blocked);
        }
    }
    // end-excerpt

    public static object RedactionReport(PdfRedactionApplyResult result) => new
    {
        regions = result.Preflight.Regions.Select(region => new
        {
            page = region.PageNumber, x = region.Bounds.X, y = region.Bounds.Y,
            width = region.Bounds.Width, height = region.Bounds.Height,
        }),
        removedElements = result.RemovedElementCount,
        result.Verification.Passed,
        result.Verification.ResidualCoveredElementCount,
        result.Verification.ResidualExtractableMatches,
        findings = result.Verification.Findings.Select(f => new { f.Code, f.Message }),
    };

    // demo-excerpt:sign
    public static byte[] Sign(byte[] pdf)
    {
        using var key = new PdfPkcs12SigningKey(DemoCertificate(), "demo");
        var signed = new PdfPadesSigningService().Sign(pdf, key, new PdfSigningOptions
        {
            FieldName = "DemoSignature",
            // A fixed time keeps the sample reproducible; leave it out to use the current time.
            SigningTime = new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero),
            Appearance = new PdfSignatureAppearanceOptions
            {
                PageNumber = 1, X = 297, Y = 220, Width = 250, Height = 60, Title = "Demo signature",
            },
        });
        return signed.Bytes.ToArray();
    }

    // A self-issued certificate with a new key on every run, kept only in memory. Not trusted by anyone.
    static byte[] DemoCertificate()
    {
        using var rsa = RSA.Create(2048);
        var request = new CertificateRequest(
            "CN=Try PVADE demo certificate - not trusted, O=Synthetic demo data", rsa,
            HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        request.CertificateExtensions.Add(new X509KeyUsageExtension(
            X509KeyUsageFlags.DigitalSignature | X509KeyUsageFlags.NonRepudiation, critical: true));
        using var certificate = request.CreateSelfSigned(
            new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero), new DateTimeOffset(2036, 12, 31, 0, 0, 0, TimeSpan.Zero));
        return certificate.Export(X509ContentType.Pkcs12, "demo");
    }

    public static async Task<PdfTrustReport> Inspect(byte[] pdf)
    {
        await using var stream = new MemoryStream(pdf, writable: false);
        return await new PdfTrustInspector().InspectAsync(stream);
    }
    // end-excerpt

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

    // demo-excerpt:pdfa
    public static async Task<PdfA2bConversionResult> ConvertToPdfA(byte[] pdf)
    {
        var converter = new PdfA2bConverter(new PdfTrustInspector());
        await using var source = new MemoryStream(pdf, writable: false);
        return await converter.ConvertAsync(source, new PdfA2bConversionOptions { Profile = PdfArchiveProfile.PdfA3b });
    }
    // end-excerpt

    public static object PdfAReport(PdfTrustReport report) => new
    {
        pdfA = PdfAClaim(report.PdfA),
        diagnostics = report.Diagnostics
            .Where(d => d.Code.StartsWith("PVADPDFTRUST3", StringComparison.Ordinal)) // PDF/A findings
            .Select(d => new { d.Code, Severity = d.Severity.ToString(), d.Message }),
    };

    static object PdfAClaim(PdfComplianceClaim claim) => new
    {
        claim.Standard, claim.Profile, claim.IsClaimed, Status = claim.Status.ToString(), claim.Evidence, claim.Validator,
    };

    static object Diagnostic(PvadEInvoiceDiagnostic d) => new { d.Code, d.Severity, d.Message };
}

sealed record InvoiceInput(string Number, string Date, string Due, string Currency, decimal TaxRate,
    Party Seller, Party Buyer, IReadOnlyList<Item> Items);
sealed record Party(string Name);
sealed record Item(string Description, decimal Quantity, decimal UnitPrice);
