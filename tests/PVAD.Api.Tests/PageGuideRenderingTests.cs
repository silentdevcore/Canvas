using PVAD.Core.ProjectFormats;
using PVAD.WebApi.Infrastructure;

namespace PVAD.Api.Tests;

public sealed class PageGuideRenderingTests
{
    [Fact]
    public void Native_project_preserves_guides_with_the_required_schema()
    {
        var document = GroupTransformRenderingTests.Fixture();
        document.Pages[0].Guides = [new() { Id = "guide", Axis = "x", Position = 101.125, Locked = true }];
        var package = PvadProjectArchive.ReadPdf(new MemoryStream(PvadProjectArchive.WritePdf(document)));
        Assert.Equal("1.3", package.Manifest.DocumentSchemaVersion);
        Assert.Contains(PvadProjectCapabilities.PdfLayoutGuides, package.Manifest.RequiredFeatures);
        var guide = Assert.Single(package.Document.Pages[0].Guides!);
        Assert.Equal(101.125, guide.Position); Assert.True(guide.Locked);
    }
    [Fact]
    public void Guides_never_create_pdf_drawing_operations()
    {
        var document = GroupTransformRenderingTests.Fixture();
        var without = DesignJsonMapper.MapToPdfDocument(document).CreateDesignSnapshot().Pages[0].Elements;
        document.Pages[0].Guides = [new() { Id = "guide", Axis = "y", Position = 75 }];
        var withGuides = DesignJsonMapper.MapToPdfDocument(document).CreateDesignSnapshot().Pages[0].Elements;
        Assert.Equal(without.Count, withGuides.Count);
        Assert.Equal(without.Select(element => (element.Kind, element.X, element.Y)), withGuides.Select(element => (element.Kind, element.X, element.Y)));
    }
    [Fact]
    public void Colliding_guide_ids_are_remapped_and_invalid_guides_are_rejected()
    {
        var document = GroupTransformRenderingTests.Fixture();
        document.Pages[0].Guides = [new() { Id = "guide", Axis = "x", Position = 75 }];
        PvadProjectIdCollisionResolver.Resolve(document, ["guide"]);
        Assert.NotEqual("guide", document.Pages[0].Guides[0].Id);
        document.Pages[0].Guides[0].Position = double.NaN;
        Assert.Throws<ArgumentException>(() => PvadLayerTree.Validate(document));
    }
}
