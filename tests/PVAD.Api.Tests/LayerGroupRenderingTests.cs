using System.Text.Json;
using PVAD.Core.Contracts;
using PVAD.Importer;
using PVAD.WebApi.Infrastructure;

namespace PVAD.Api.Tests;

public sealed class LayerGroupRenderingTests
{
    private static DesignExportDto Design(bool grouped) => new()
    {
        Id = "group-render", Name = "Group rendering", PageSettings = new() { Width = 300, Height = 300 },
        Pages = [new() { Id = "page", Elements = [
            new() { Id = "a", Type = "text", X = 40, Y = 50, Width = 120, Height = 30, Content = "First" },
            new() { Id = "b", Type = "text", X = 40, Y = 100, Width = 120, Height = 30, Content = "Second" }],
            LayerTree = grouped ? [new() { Kind = "group", Id = "g", Name = "Offer", Children = [
                new() { Kind = "element", ElementId = "a" },
                new() { Kind = "group", Id = "nested", Name = "Nested", Children = [new() { Kind = "element", ElementId = "b" }] }]}] : null }]
    };

    [Fact]
    public void Nested_groups_preserve_native_render_geometry()
    {
        var flat = DesignJsonMapper.MapToPdfDocument(Design(false)).CreateDesignSnapshot().Pages[0].Elements;
        var grouped = DesignJsonMapper.MapToPdfDocument(Design(true)).CreateDesignSnapshot().Pages[0].Elements;
        Assert.Equal(flat.Select(e => (e.Kind, e.X, e.Y, e.Width, e.Height)), grouped.Select(e => (e.Kind, e.X, e.Y, e.Width, e.Height)));
    }

    [Fact]
    public async Task Group_visibility_affects_actual_pdf_without_mutating_child_flags()
    {
        var design = Design(true);
        design.Pages[0].LayerTree![0].Children![1].Hidden = true;
        var before = JsonSerializer.Serialize(design);
        var bytes = DesignJsonMapper.MapToPdfDocument(design).ToBytes();
        var imported = await new PdfImporter().LoadAsync(new MemoryStream(bytes));
        var text = imported.Pages.SelectMany(page => page.TextObjects).Select(value => value.Text).ToArray();
        Assert.Contains("First", text); Assert.DoesNotContain("Second", text);
        Assert.Equal(before, JsonSerializer.Serialize(design));
    }
    [Fact]
    public void Group_visibility_is_respected_by_other_exporters_without_changing_the_source()
    {
        var design = Design(true);
        design.Pages[0].LayerTree![0].Hidden = true;
        var before = JsonSerializer.Serialize(design);
        var useCase = new PVAD.Application.UseCases.ExportDocumentUseCase([new PVAD.Infrastructure.Converters.HtmlDocumentExporter()]);
        var result = useCase.Execute(new(design, "html"));
        var html = System.Text.Encoding.UTF8.GetString(result.Data);
        Assert.DoesNotContain("First", html); Assert.DoesNotContain("Second", html);
        Assert.Equal(before, JsonSerializer.Serialize(design));
    }

    [Fact]
    public void Grouped_projects_use_explicit_paint_order_instead_of_position_sorting()
    {
        var design = Design(true);
        design.Pages[0].Elements[0].Y = 150;
        Assert.Equal(new[] { "a", "b" }, PVAD.Core.Primitives.DesignLayoutPlanner.BuildPages(design)[0].Elements.Select(element => element.Id));
    }

    [Fact]
    public void Project_roundtrip_retains_group_flags_and_individual_child_preferences()
    {
        var design = Design(true);
        design.Pages[0].LayerTree![0].Hidden = true;
        design.Pages[0].LayerTree![0].Locked = true;
        var bytes = PVAD.Core.ProjectFormats.PvadProjectArchive.WritePdf(design);
        var reopened = PVAD.Core.ProjectFormats.PvadProjectArchive.ReadPdf(new MemoryStream(bytes)).Document;
        Assert.True(reopened.Pages[0].LayerTree![0].Hidden);
        Assert.True(reopened.Pages[0].LayerTree![0].Locked);
        Assert.Null(reopened.Pages[0].Elements[0].Hidden);
    }

}
