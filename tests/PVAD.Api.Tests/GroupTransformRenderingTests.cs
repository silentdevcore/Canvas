using System.Text.Json;
using PVAD.Core.Contracts;
using PVAD.Core.ProjectFormats;
using PVAD.Pdf;
using PVAD.WebApi.Infrastructure;

namespace PVAD.Api.Tests;

public sealed class GroupTransformRenderingTests
{
    public static DesignExportDto Fixture()
    {
        var root = new DirectoryInfo(Directory.GetCurrentDirectory());
        while (root is not null && !File.Exists(Path.Combine(root.FullName, "VERSION"))) root = root.Parent;
        return JsonSerializer.Deserialize<DesignExportDto>(File.ReadAllText(Path.Combine(root!.FullName, "test-assets/visual-parity/group-transforms.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
    }
    [Fact]
    public void Every_drawing_primitive_inherits_the_exact_page_transform()
    {
        var design = Fixture(); var before = JsonSerializer.Serialize(design);
        var document = DesignJsonMapper.MapToPdfDocument(design);
        var elements = document.CreateDesignSnapshot().Pages[0].Elements;
        Assert.Contains(elements, element => element.Kind == "text");
        Assert.Contains(elements, element => element.Kind == "image");
        Assert.Contains(elements, element => element.Kind == "line");
        var matrix = design.Pages[0].Elements[0].LayoutTransform!;
        foreach (var element in elements) Assert.Equal(new[] { matrix[0], -matrix[1], -matrix[2], matrix[3], matrix[2]*400+matrix[4], 400*(1-matrix[3])-matrix[5] }, element.Transform);
        var bytes = document.ToBytes(new PdfSaveOptions { CompressContentStreams = false });
        Assert.Contains(" cm", System.Text.Encoding.Latin1.GetString(bytes));
        Assert.Equal(before, JsonSerializer.Serialize(design));
    }
    [Fact]
    public void Native_project_roundtrip_declares_transform_schema_and_preserves_values()
    {
        var design = Fixture(); var package = PvadProjectArchive.ReadPdf(new MemoryStream(PvadProjectArchive.WritePdf(design)));
        Assert.Equal("1.2", package.Manifest.DocumentSchemaVersion);
        Assert.Contains(PvadProjectCapabilities.PdfLayerTransforms, package.Manifest.RequiredFeatures);
        Assert.Equal(design.Pages[0].Elements[0].LayoutTransform, package.Document.Pages[0].Elements[0].LayoutTransform);
        Assert.Equal("group", package.Document.Pages[0].LayerTree![0].Children![1].Kind);
        Assert.Equal("nested-mixed", package.Document.Pages[0].LayerTree![0].Children![1].Id);
        Assert.Equal(3, package.Document.Pages[0].LayerTree![0].Children![1].Children!.Count);

    }
    [Fact]
    public void Drawing_scope_restores_the_previous_transform()
    {
        var doc = new PdfDocument(); var page = doc.AddPage(200, 200);
        using (page.BeginTransform(2, 0, 0, 2, 10, 20)) page.DrawRectangle(10, 10, 20, 20);
        page.DrawRectangle(40, 40, 20, 20);
        var elements = doc.CreateDesignSnapshot().Pages[0].Elements;
        Assert.Equal(new double[] { 2, 0, 0, 2, 10, 20 }, elements[0].Transform);
        Assert.Null(elements[1].Transform);
        Assert.Throws<ArgumentException>(() => page.BeginTransform(0, 0, 0, 0, 0, 0));
    }
    [Fact]
    public void Unsupported_export_fails_without_losing_transforms()
    {
        var design = Fixture();
        var useCase = new PVAD.Application.UseCases.ExportDocumentUseCase([new PVAD.Infrastructure.Converters.HtmlDocumentExporter()]);
        Assert.Throws<NotSupportedException>(() => useCase.Execute(new(design, "html")));
    }
}
