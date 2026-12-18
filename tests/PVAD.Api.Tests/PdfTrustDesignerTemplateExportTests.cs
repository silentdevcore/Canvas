using System.Text;
using System.Text.Json;
using PVAD.Core.Contracts;
using PVAD.Core.ProjectFormats;
using PVAD.Pdf;
using PVAD.WebApi.Infrastructure;

namespace PVAD.Api.Tests;

/// <summary>
/// Renders the Designer's PDF Trust starter templates (PDF/A-2b archive report, PDF/UA-1 short report) in all six
/// languages with the same exporter as POST /templates/render-design. The input is the Designer's own export payload
/// (test-assets/pdf-trust/designer-templates.json, kept current by pdfTrustTemplateExportFixture.test.ts).
/// Set PVAD_PDF_TRUST_TEMPLATE_OUTPUT to a folder to keep the PDFs for an independent validator such as veraPDF.
/// </summary>
public sealed class PdfTrustDesignerTemplateExportTests
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static TheoryData<string, string> Cases()
    {
        var data = new TheoryData<string, string>();
        foreach (var item in LoadCases())
            data.Add(item.TemplateId, item.Locale);
        return data;
    }

    [Theory]
    [MemberData(nameof(Cases))]
    public void Template_ExportsWithItsPresetProfile(string templateId, string locale)
    {
        var design = LoadCases().Single(item => item.TemplateId == templateId && item.Locale == locale).Design;

        var bytes = Render(design);
        var pdf = Encoding.Latin1.GetString(bytes);

        Assert.StartsWith("%PDF-", pdf);
        Assert.Equal(locale, design.PageSettings!.SystemLanguage);
        Assert.Equal(locale, design.PageSettings.TargetLanguage);
        if (templateId == "report-pdf-a-archive")
        {
            Assert.Equal("PdfA2B", design.PageSettings.ComplianceProfile);
            Assert.Contains("<pdfaid:part>2</pdfaid:part>", pdf);
            Assert.Contains("<pdfaid:conformance>B</pdfaid:conformance>", pdf);
            Assert.Null(design.PageSettings.Encryption);
        }
        else
        {
            Assert.Equal("PdfUa1", design.PageSettings.AccessibilityProfile);
            Assert.Contains("<pdfuaid:part>1</pdfuaid:part>", pdf);
            Assert.Contains("/Type /StructTreeRoot", pdf);
            Assert.Contains("/H1", pdf);
            Assert.Contains("/Figure", pdf);
            Assert.Contains("/Alt <FEFF", pdf);
            Assert.Contains($"/MarkInfo << /Marked true >> /Lang {PdfHex(locale)}", pdf);
        }

        var output = Environment.GetEnvironmentVariable("PVAD_PDF_TRUST_TEMPLATE_OUTPUT");
        if (!string.IsNullOrWhiteSpace(output))
        {
            Directory.CreateDirectory(output);
            File.WriteAllBytes(Path.Combine(output, $"{templateId}.{locale}.pdf"), bytes);
        }
    }

    [Fact]
    public void AccessibleTemplate_WithoutAlternativeText_IsBlockedByTheExportPreflight()
    {
        var design = LoadCases().Single(item => item.TemplateId == "report-pdf-ua-accessible" && item.Locale == "en").Design;
        var figure = design.Pages.SelectMany(page => page.Elements).Single(element => element.Type == "image");
        figure.Accessibility!.AlternateText = null;

        var error = Assert.Throws<PdfAccessibilityException>(() => Render(design));

        Assert.Contains(error.Report.Diagnostics, diagnostic => diagnostic.Code == "PVADPDFUA007");
    }

    [Fact]
    public void AccessibleTemplate_KeepsAnExplicitlyChosenExportLanguage()
    {
        var design = LoadCases().Single(item => item.TemplateId == "report-pdf-ua-accessible" && item.Locale == "en").Design;
        design.PageSettings!.ActiveLanguages = ["en", "de"];
        design.PageSettings.TargetLanguage = "de";

        var pdf = Encoding.Latin1.GetString(Render(design));

        Assert.Contains($"/MarkInfo << /Marked true >> /Lang {PdfHex("de")}", pdf);
    }

    [Theory]
    [InlineData("report-pdf-a-archive", "PVADPDFA003")]
    [InlineData("report-pdf-ua-accessible", "PVADPDFUA006")]
    public void TrustTemplate_RejectsCharactersMissingFromAllPackagedFonts(string templateId, string code)
    {
        var design = LoadCases().Single(item => item.TemplateId == templateId && item.Locale == "ar").Design;
        design.Pages[0].Elements.Single(element => element.Id.StartsWith("title-", StringComparison.Ordinal))
            .Content += " 😀";

        var error = Assert.ThrowsAny<ArgumentException>(() => Render(design));
        Assert.Contains(code, error.Message);
    }

    [Theory]
    [InlineData("report-pdf-a-archive", "de")]
    [InlineData("report-pdf-ua-accessible", "ar")]
    public void Template_SavedAsPvadpProject_ReopensWithProfileLanguageAndSemantics(string templateId, string locale)
    {
        var design = LoadCases().Single(item => item.TemplateId == templateId && item.Locale == locale).Design;
        var heading = design.Pages[0].Elements.Single(element => element.Id.StartsWith("title-", StringComparison.Ordinal));
        heading.Content += " (2027)";

        var reopened = PvadProjectArchive.ReadPdf(new MemoryStream(PvadProjectArchive.WritePdf(design))).Document;

        Assert.Equal(design.PageSettings!.ComplianceProfile, reopened.PageSettings!.ComplianceProfile);
        Assert.Equal(design.PageSettings.AccessibilityProfile, reopened.PageSettings.AccessibilityProfile);
        Assert.Equal(locale, reopened.PageSettings.SystemLanguage);
        Assert.Equal(design.PageSettings.Metadata!.Title, reopened.PageSettings.Metadata!.Title);
        Assert.EndsWith(" (2027)", reopened.Pages[0].Elements.Single(element => element.Id == heading.Id).Content);
        var before = design.Pages[0].Elements.Select(element => (element.Id, element.Accessibility?.Role, element.Accessibility?.ReadingOrder, element.Accessibility?.AlternateText));
        var after = reopened.Pages[0].Elements.Select(element => (element.Id, element.Accessibility?.Role, element.Accessibility?.ReadingOrder, element.Accessibility?.AlternateText));
        Assert.Equal(before, after);
        var bytes = Render(reopened);
        var pdf = Encoding.Latin1.GetString(bytes);
        Assert.StartsWith("%PDF-", pdf);
        if (locale == "ar")
        {
            Assert.Contains("/BaseFont /NotoSansArabicRegular", pdf);
            Assert.Contains("/BaseFont /LiberationSans", pdf);
            Assert.Contains("<0028>", pdf);
            Assert.Contains("<0029>", pdf);
        }
        var output = Environment.GetEnvironmentVariable("PVAD_PDF_TRUST_TEMPLATE_OUTPUT");
        if (!string.IsNullOrWhiteSpace(output))
        {
            Directory.CreateDirectory(output);
            File.WriteAllBytes(Path.Combine(output, $"{templateId}.{locale}.edited.pdf"), bytes);
        }
    }

    private static byte[] Render(DesignExportDto design)
    {
        var document = DesignJsonMapper.MapToPdfDocument(design, new PdfFontLoader(Path.Combine(AppContext.BaseDirectory, "fonts")));
        return document.ToBytes(DesignJsonMapper.BuildSaveOptions(design));
    }

    private static string PdfHex(string value) => $"<FEFF{Convert.ToHexString(Encoding.BigEndianUnicode.GetBytes(value))}>";

    private static IReadOnlyList<FixtureCase> LoadCases()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null)
        {
            var candidate = Path.Combine(directory.FullName, "test-assets", "pdf-trust", "designer-templates.json");
            if (File.Exists(candidate))
                return JsonSerializer.Deserialize<Fixture>(File.ReadAllText(candidate), JsonOptions)!.Cases;
            directory = directory.Parent;
        }

        throw new FileNotFoundException("test-assets/pdf-trust/designer-templates.json was not found.");
    }

    private sealed record Fixture(IReadOnlyList<FixtureCase> Cases);

    private sealed record FixtureCase(string TemplateId, string Locale, DesignExportDto Design);
}
