using PVAD.Core.Contracts;
using PVAD.Core.ProjectFormats;

namespace PVAD.Core.Tests;

public sealed class PvadLayerTreeTests
{
    private static DesignExportDto Design() => new()
    {
        Id = "doc", Name = "Layers", Pages = [new() { Id = "page", Elements = [
            new() { Id = "a", Type = "text", Width = 10, Height = 10 },
            new() { Id = "b", Type = "text", Width = 10, Height = 10 }],
            LayerTree = [new() { Kind = "group", Id = "g", Name = "Group", Children = [
                new() { Kind = "element", ElementId = "a" },
                new() { Kind = "group", Id = "nested", Name = "Nested", Children = [
                    new() { Kind = "element", ElementId = "b" }]}]}]}]
    };

    [Fact]
    public void Archive_roundtrip_preserves_nested_groups_and_declares_feature()
    {
        var package = PvadProjectArchive.ReadPdf(new MemoryStream(PvadProjectArchive.WritePdf(Design())));
        Assert.Equal("1.1", package.Manifest.DocumentSchemaVersion);
        Assert.Equal("g", package.Document.Pages[0].LayerTree![0].Id);
        Assert.Equal("b", package.Document.Pages[0].LayerTree![0].Children![1].Children![0].ElementId);
        Assert.Contains(PvadProjectCapabilities.PdfLayerGroups, package.Manifest.RequiredFeatures);
    }

    [Fact]
    public void Collision_resolution_updates_groups_and_leaf_references_together()
    {
        var design = Design();
        PvadProjectIdCollisionResolver.Resolve(design, ["g", "nested", "a", "b"]);
        var group = design.Pages[0].LayerTree![0];
        Assert.NotEqual("g", group.Id);
        Assert.NotEqual("nested", group.Children![1].Id);
        Assert.Equal(design.Pages[0].Elements[0].Id, group.Children[0].ElementId);
        Assert.Equal(design.Pages[0].Elements[1].Id, group.Children[1].Children![0].ElementId);
        PvadLayerTree.Validate(design);
    }

    [Fact]
    public void Mismatched_order_and_cycles_are_rejected()
    {
        var design = Design();
        design.Pages[0].Elements.Reverse();
        Assert.Throws<ArgumentException>(() => PvadLayerTree.Validate(design));
        design = Design();
        var group = design.Pages[0].LayerTree![0];
        group.Children!.Add(group);
        Assert.Throws<ArgumentException>(() => PvadLayerTree.Validate(design));
    }
}
