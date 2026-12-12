using System.Text.Json;
using PVAD.Core.Primitives;
using PVAD.WebApi.Services.Templates;

namespace PVAD.Api.Tests;

public sealed class TemplateDataRenderingTests
{
    // A Designer draft as the Designer saves it: { template, pageSettings, ... }.
    private const string Draft = """
        {
          "template": { "id": "offer", "name": "Offer", "pages": [ { "id": "p1", "elements": [
            { "id": "t", "type": "text", "x": 10, "y": 10, "width": 200, "height": 20, "content": "{{product.name}} – {{total | currency:EUR}}" },
            { "id": "v", "type": "text", "x": 10, "y": 40, "width": 200, "height": 20, "content": "{{customer.vatId}}", "fallbackText": "–" },
            { "id": "e", "type": "text", "x": 10, "y": 70, "width": 200, "height": 20, "content": "{{product.name}}",
              "dataOverrides": { "en": { "content": "Product: {{product.name | upper}}" } } }
          ] } ], "sharedElements": [] },
          "pageSettings": { "width": 595, "height": 842, "systemLanguage": "de", "activeLanguages": ["de", "en"],
            "dataSource": { "fields": [], "samples": [ { "name": "Designer sample", "data": { "product": { "name": "Sample" } } } ], "activeSample": 0 } }
        }
        """;

    private static readonly JsonElement Payload = JsonDocument.Parse("""
        { "product": { "name": { "de": "Beratung", "en": "Consulting" } }, "total": 1284.5 }
        """).RootElement;

    private static string? Content(PreparedTemplateLanguage prepared, string id) =>
        DesignLayoutPlanner.BuildPages(prepared.Design)[0].Elements.Single(element => element.Id == id).Content;

    [Fact]
    public void Prepare_UsesThePayloadAsDataForEveryRequestedLanguage()
    {
        var prepared = PvadTemplateDataRendering.Prepare(PvadTemplateDataRendering.ReadStoredDesign(Draft), Payload, ["de", "en", "EN"]);

        Assert.Equal(["de", "en"], prepared.Select(item => item.Language));
        Assert.Equal("Beratung – 1.284,50 €", Content(prepared[0], "t"));
        Assert.Equal("Consulting – €1,284.50", Content(prepared[1], "t"));
        Assert.Equal("–", Content(prepared[0], "v"));
        Assert.Equal("Beratung", Content(prepared[0], "e"));
        Assert.Equal("Product: CONSULTING", Content(prepared[1], "e"));
        // The payload replaces the Designer's sample data.
        Assert.All(prepared, item => Assert.Equal("payload", item.Design.PageSettings!.DataSource!.Samples!.Single().Name));
    }

    [Fact]
    public void Prepare_ReportsMissingValuesPerLanguageInTheJobDiagnostics()
    {
        var prepared = PvadTemplateDataRendering.Prepare(PvadTemplateDataRendering.ReadStoredDesign(Draft), Payload, ["de", "fr"]);

        using var diagnostics = JsonDocument.Parse(PvadTemplateDataRendering.DiagnosticsJson(prepared));
        var issues = diagnostics.RootElement.GetProperty("dataIssues").EnumerateArray()
            .Select(issue => $"{issue.GetProperty("language").GetString()}:{issue.GetProperty("kind").GetString()}:{issue.GetProperty("path").GetString()}")
            .ToList();
        Assert.Contains("de:missing:customer.vatId", issues);
        Assert.Contains("fr:untranslated:product.name", issues);
        Assert.DoesNotContain("de:untranslated:product.name", issues);
        Assert.Equal(["de", "fr"], diagnostics.RootElement.GetProperty("languages").EnumerateArray().Select(value => value.GetString()));
    }

    [Fact]
    public void Prepare_DefaultsToTheTemplateLanguageAndRejectsNonObjectPayloads()
    {
        var design = PvadTemplateDataRendering.ReadStoredDesign(Draft);
        Assert.Equal(["de"], PvadTemplateDataRendering.Prepare(design, Payload, null).Select(item => item.Language));
        Assert.Throws<ArgumentException>(() => PvadTemplateDataRendering.Prepare(
            PvadTemplateDataRendering.ReadStoredDesign(Draft), JsonDocument.Parse("[1,2]").RootElement, null));
    }

    [Fact]
    public void Prepare_AddsAPageWhenTheStoredDesignHasNone()
    {
        var prepared = PvadTemplateDataRendering.Prepare(PvadTemplateDataRendering.ReadStoredDesign("""{"pages":[]}"""), Payload, null);
        Assert.Single(prepared.Single().Design.Pages);
    }
}
