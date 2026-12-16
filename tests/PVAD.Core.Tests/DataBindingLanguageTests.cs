using PVAD.Core.Contracts;
using PVAD.Core.Primitives;

namespace PVAD.Core.Tests;

public sealed class DataBindingLanguageTests
{
    private static DesignExportDto Design(string? language, params ElementDto[] elements) => new()
    {
        Pages = [new PageDto { Id = "p1", Elements = [.. elements] }],
        PageSettings = new PageSettingsDto
        {
            SystemLanguage = "de",
            TargetLanguage = language,
            CustomProperties =
            [
                new CustomDocumentPropertyDto { Name = "product", Value = """{"name":{"de":"Beratung","en":"Consulting"},"price":1284.5,"date":"2026-03-14"}""" },
                new CustomDocumentPropertyDto { Name = "items", Value = """[{"label":{"de":"Lizenz","en":"License"},"qty":2},{"label":"Support","qty":1}]""" },
                new CustomDocumentPropertyDto { Name = "subject", Value = "Angebot" },
            ],
        },
    };

    private static ElementDto Text(string id, string content) => new() { Id = id, Type = "text", Content = content, Width = 100, Height = 20 };

    private static string? Content(DesignExportDto design, string id) =>
        DesignLayoutPlanner.BuildPages(design)[0].Elements.Single(element => element.Id == id).Content;

    [Fact]
    public void TranslatedValues_FollowTheTargetLanguageAndFallBackToTheStandardLanguage()
    {
        Assert.Equal("Consulting", Content(Design("en", Text("t", "{{product.name}}")), "t"));
        Assert.Equal("Beratung", Content(Design("de", Text("t", "{{product.name}}")), "t"));
        // No Arabic translation: the document's standard language is used.
        Assert.Equal("Beratung", Content(Design("ar", Text("t", "{{product.name}}")), "t"));
    }

    [Fact]
    public void PlaceholderFormats_UseTheCultureOfTheTargetLanguage()
    {
        Assert.Equal("1.284,50 €", Content(Design("de", Text("t", "{{product.price | currency:EUR}}")), "t"));
        Assert.Equal("€1,284.50", Content(Design("en", Text("t", "{{product.price | currency:EUR}}")), "t"));
        Assert.Equal("14.03.2026", Content(Design("de", Text("t", "{{product.date | date}}")), "t"));
        Assert.Equal("3/14/2026", Content(Design("en", Text("t", "{{product.date | date}}")), "t"));
        Assert.Equal("2026-03", Content(Design("en", Text("t", "{{product.date | date:yyyy-MM}}")), "t"));
        Assert.Equal("1.284,5", Content(Design("de", Text("t", "{{product.price | number:1}}")), "t"));
        Assert.Equal("CONSULTING", Content(Design("en", Text("t", "{{product.name | upper}}")), "t"));
    }

    [Fact]
    public void DocumentPropertiesAreAvailableUnderDocAndByTheirBareName()
    {
        Assert.Equal("Angebot / Angebot", Content(Design("de", Text("t", "{{doc.subject}} / {{subject}}")), "t"));
    }

    [Fact]
    public void PerLanguageDataOverridesReplaceTheBindingForThatLanguageOnly()
    {
        ElementDto Element() => new()
        {
            Id = "t", Type = "text", Content = "{{product.name}}", Width = 100, Height = 20,
            DataOverrides = new() { ["en"] = new DataOverrideDto { Content = "Product: {{product.name | upper}}" } },
        };
        Assert.Equal("Product: CONSULTING", Content(Design("en-GB", Element()), "t"));
        Assert.Equal("Beratung", Content(Design("de", Element()), "t"));
        var planned = DesignLayoutPlanner.BuildPages(Design("en", Element()))[0].Elements.Single();
        Assert.Null(planned.DataOverrides);
    }

    [Fact]
    public void FallbackTextReplacesUnresolvedPlaceholders()
    {
        var element = Text("t", "{{customer.vatId}}");
        element.FallbackText = "–";
        Assert.Equal("–", Content(Design("de", element), "t"));
        Assert.Equal("{{customer.vatId}}", Content(Design("de", Text("u", "{{customer.vatId}}")), "u"));
    }

    [Fact]
    public void TablesRepeatTheirTemplateRowPerEntryAndKeepHeaderAndTotals()
    {
        var table = new ElementDto
        {
            Id = "tbl", Type = "table", Width = 300, Height = 60, HeaderRow = true,
            Repeat = new RepeatDto { DataPath = "items", TemplateId = "tbl", RowTemplateMode = true },
            CellData = [["Item", "Qty"], ["{{label}}", "{{qty}}"], ["Total", "{{doc.subject}}"]],
            Style = new() { ["rows"] = 3 },
        };
        var planned = DesignLayoutPlanner.BuildPages(Design("en", table))[0].Elements.Single();
        Assert.Equal("tbl", planned.Id);
        Assert.Equal([["Item", "Qty"], ["License", "2"], ["Support", "1"], ["Total", "Angebot"]], planned.CellData);
        Assert.Equal(80, planned.Height);
        Assert.Equal("4", planned.Style!["rows"].ToString());
        Assert.Null(planned.Repeat);
    }

    [Fact]
    public void BuildPagesLeavesTheCallersDesignUnchanged()
    {
        var element = Text("t", "{{product.name}}");
        element.DataOverrides = new() { ["en"] = new DataOverrideDto { Content = "x" } };
        var design = Design("en", element);
        DesignLayoutPlanner.BuildPages(design);
        Assert.NotNull(design.Pages[0].Elements[0].DataOverrides);
        Assert.Equal("{{product.name}}", design.Pages[0].Elements[0].Content);
    }

    [Fact]
    public void TheActiveSampleIsTheDataWhenTheDesignerAppliesIt()
    {
        var design = Design("en", Text("t", "{{customer.name}} / {{product.name}}"));
        design.PageSettings!.DataSource = new DataSourceDto
        {
            Samples =
            [
                new DataSampleDto { Name = "A", Data = System.Text.Json.JsonDocument.Parse("""{"customer":{"name":"Alpha"}}""").RootElement },
                new DataSampleDto { Name = "B", Data = System.Text.Json.JsonDocument.Parse("""{"customer":{"name":"Beta"},"product":{"name":{"de":"Probe","en":"Trial"}}}""").RootElement },
            ],
            ActiveSample = 1,
        };
        Assert.Equal("{{customer.name}} / Consulting", Content(design, "t"));
        design.PageSettings.DataSource.ApplySample = true;
        Assert.Equal("Beta / Trial", Content(design, "t"));
    }

    [Fact]
    public void ValidateData_ReportsMissingUntranslatedWrongTypeAndNonListSourcesForTheTargetLanguage()
    {
        var design = Design("ar",
            Text("a", "{{product.name}} {{customer.vatId}} {{product.name | currency:EUR}} {{doc.subject}} {{doc.TITLE}}"),
            new ElementDto { Id = "r", Type = "text", Content = "{{qty}}", Width = 10, Height = 10, Repeat = new RepeatDto { DataPath = "product" } },
            new ElementDto { Id = "ok", Type = "text", Content = "{{label}}", Width = 10, Height = 10, Repeat = new RepeatDto { DataPath = "items" } });
        design.PageSettings!.LocalizedProperties = [new LocalizedPropertyDto { Key = "TITLE", Scope = "global", LocalizedValues = new() { ["de"] = "Titel" } }];

        var issues = DesignLayoutPlanner.ValidateData(design);

        Assert.Equal(
            ["ar:list:product:r", "ar:missing:customer.vatId:a", "ar:type:product.name:a", "ar:untranslated:product.name:a"],
            issues.Select(issue => $"{issue.Language}:{issue.Kind}:{issue.Path}:{issue.ElementId}").OrderBy(value => value, StringComparer.Ordinal));
        Assert.Empty(DesignLayoutPlanner.ValidateData(Design("en", Text("b", "{{product.name}} {{product.price | number}}"))));
    }
    [Fact]
    public void TranslatedDocumentPropertiesResolveUnderDocForEveryExporter()
    {
        DesignExportDto WithProperties(string language)
        {
            var design = Design(language, Text("t", "{{doc.TITLE}} | {{doc.NOTE}} | {{TITLE}}"));
            design.PageSettings!.LocalizedProperties =
            [
                new LocalizedPropertyDto { Key = "TITLE", LocalizedValues = new() { ["de"] = "Angebot", ["en"] = "Quote" } },
                new LocalizedPropertyDto { Key = "NOTE", Scope = "own", OwnerLanguage = "en", LocalizedValues = new() { ["en"] = "English only" } },
            ];
            return design;
        }
        Assert.Equal("Quote | English only | Quote", Content(WithProperties("en"), "t"));
        // "own" properties exist only in their language; global ones fall back to the standard language.
        Assert.Equal("Angebot | {{doc.NOTE}} | Angebot", Content(WithProperties("de"), "t"));
        Assert.Equal("Angebot | {{doc.NOTE}} | Angebot", Content(WithProperties("fr"), "t"));
    }

    [Fact]
    public void ValidateData_ChecksValuesAgainstTheFieldTypesOfTheSchema()
    {
        var design = Design("de",
            Text("price", "{{product.price}}"),
            Text("name", "{{product.name}}"),
            Text("date", "{{product.date}}"),
            Text("subject", "{{subject}}"));
        design.PageSettings!.DataSource = new DataSourceDto
        {
            Fields =
            [
                new DataFieldDto { Path = "product.price", Type = "number" },
                new DataFieldDto { Path = "product.name", Type = "number" },
                new DataFieldDto { Path = "product.date", Type = "date" },
                new DataFieldDto { Path = "subject", Type = "boolean" },
            ],
        };
        var issues = DesignLayoutPlanner.ValidateData(design).Where(issue => issue.Kind == "type").Select(issue => issue.ElementId).Order().ToArray();
        Assert.Equal(["name", "subject"], issues);
    }

    [Theory]
    [InlineData(12.5, "number", true)]
    [InlineData("12.5", "number", true)]
    [InlineData("zwölf", "number", false)]
    [InlineData(true, "number", false)]
    [InlineData("2026-03-14", "date", true)]
    [InlineData(3, "date", false)]
    [InlineData(true, "boolean", true)]
    [InlineData("yes", "boolean", false)]
    [InlineData("anything", "text", true)]
    public void FitsType_FollowsTheSchemaTypes(object value, string type, bool fits) =>
        Assert.Equal(fits, DesignDataLanguage.FitsType(value, type));
    [Fact]
    public void ObjectsWithShortFieldNamesAreDataNotTranslations()
    {
        Assert.False(DesignDataLanguage.IsTranslated(new Dictionary<string, object?> { ["net"] = 100, ["vat"] = 19 }));
        Assert.True(DesignDataLanguage.IsTranslated(new Dictionary<string, object?> { ["de"] = "Lizenz", ["pt-BR"] = "Licença" }));
        var design = Design("en", Text("t", "{{totals.net}} + {{totals.vat}}"));
        design.PageSettings!.CustomProperties!.Add(new CustomDocumentPropertyDto { Name = "totals", Value = """{"net":100,"vat":19}""" });
        Assert.Equal("100 + 19", Content(design, "t"));
    }
    [Fact]
    public void SharedElementsFollowTheSameDataRulesAsPageElementsOnEveryPage()
    {
        var footer = Text("footer", "{{product.name}} / {{product.price | currency:EUR}}");
        var fallback = Text("fallback", "{{unknown.field}}");
        fallback.FallbackText = "-";
        var design = Design("en", Text("body", "{{product.name}}"));
        design.Pages.Add(new PageDto { Id = "p2", Elements = [Text("body2", "{{subject}}")] });
        design.SharedElements = [footer, fallback];

        var pages = DesignLayoutPlanner.BuildPages(design);

        Assert.Equal(2, pages.Count);
        foreach (var page in pages)
        {
            Assert.Equal("Consulting / €1,284.50", page.Elements.Single(element => element.Id == "footer").Content);
            Assert.Equal("-", page.Elements.Single(element => element.Id == "fallback").Content);
        }
        // Each page gets its own copy and the caller's design is not changed.
        Assert.NotSame(pages[0].Elements.Single(e => e.Id == "footer"), pages[1].Elements.Single(e => e.Id == "footer"));
        Assert.Equal("{{product.name}} / {{product.price | currency:EUR}}", design.SharedElements[0].Content);
        Assert.Equal(DesignLayoutPlanner.ValidateData(design).Where(issue => issue.ElementId == "fallback").Select(issue => issue.Kind), ["missing"]);
    }

    [Fact]
    public void SharedTablesRepeatTheirRowsOncePerPage()
    {
        var table = new ElementDto
        {
            Id = "lines", Type = "table", Width = 200, Height = 40, HeaderRow = true,
            CellData = [["Item", "Qty"], ["{{label}}", "{{qty}}"]],
            Repeat = new RepeatDto { DataPath = "items", RowTemplateMode = true },
        };
        var design = Design("de", Text("body", "x"));
        design.Pages.Add(new PageDto { Id = "p2", Elements = [] });
        design.SharedElements = [table];

        var pages = DesignLayoutPlanner.BuildPages(design);

        foreach (var page in pages)
        {
            var rows = page.Elements.Single(element => element.Id == "lines").CellData!;
            Assert.Equal(["Item", "Lizenz", "Support"], rows.Select(row => row[0]));
        }
    }

    [Fact]
    public void NullPagesAndElementsArePlannedAsAnEmptyDocument()
    {
        var design = Design("en");
        design.Pages = null!;
        design.SharedElements = null!;
        var withOverride = Text("t", "{{product.name}}");
        withOverride.DataOverrides = new() { ["en"] = new DataOverrideDto { Content = "{{subject}}" } };

        Assert.Single(DesignLayoutPlanner.BuildPages(design));
        Assert.Empty(DesignLayoutPlanner.ValidateData(design));

        design.SharedElements = [withOverride];
        Assert.Equal("Angebot", DesignLayoutPlanner.BuildPages(design)[0].Elements.Single().Content);

        design.Pages = [new PageDto { Id = "p1", Elements = null! }];
        Assert.Equal("Angebot", DesignLayoutPlanner.BuildPages(design)[0].Elements.Single().Content);
    }
}
