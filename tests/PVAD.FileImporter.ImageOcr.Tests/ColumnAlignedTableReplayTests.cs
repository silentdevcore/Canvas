using System.Text.Json;
using PVAD.FileImporter.ImageOcr;

namespace PVAD.FileImporter.ImageOcr.Tests;

public sealed class ColumnAlignedTableReplayTests
{
    [Theory]
    [InlineData("linux")]
    [InlineData("macos")]
    public void AgencyInvoice_RecordedNativeGeometry_ProducesOnlyTwoLineItemTables(string platform)
    {
        var file = Path.Combine(AppContext.BaseDirectory, "Fixtures", "TableSamples", $"agency-invoice-{platform}-ocr.json");
        var lines = JsonSerializer.Deserialize<List<OcrLine>>(File.ReadAllText(file))!;
        var tables = OcrVisualFusionEngine.DetectColumnAlignedTables(lines);
        Assert.Equal(2, tables.Count);
        Assert.All(tables, table =>
        {
            Assert.Equal(4, table.ColumnAnchors.Count);
            Assert.True(table.RowGroups.Count >= 3);
            Assert.DoesNotContain(table.Lines, line => line.Text.Contains("BILL TO", StringComparison.OrdinalIgnoreCase));
            Assert.Contains(table.Lines, line => line.Text.Contains("AMOUNT", StringComparison.OrdinalIgnoreCase));
        });
    }

    [Fact]
    public void ThreeColumnTable_WithOneMissingCell_RemainsATable()
    {
        var rows = new[]
        {
            Row(20, (20, "Item"), (200, "Qty"), (400, "Price")),
            Row(45, (20, "Pen"), (400, "12.50")),
            Row(70, (20, "Book"), (200, "2"), (400, "25.00")),
        };
        var table = Assert.Single(OcrVisualFusionEngine.DetectColumnAlignedTables(rows));
        Assert.Equal(3, table.ColumnAnchors.Count);
        Assert.Equal(3, table.RowGroups.Count);
    }

    [Fact]
    public void TwoColumnAddress_WithSplitHeaderWords_IsNotATable()
    {
        var rows = new[]
        {
            Row(20, (20, "FROM"), (350, "BILL"), (420, "TO")),
            Row(45, (20, "Studio"), (350, "Client")),
            Row(70, (20, "London"), (350, "Paris")),
        };
        Assert.Empty(OcrVisualFusionEngine.DetectColumnAlignedTables(rows));
    }

    [Fact]
    public void MultiWordHeader_UsesOneColumnForUnitPrice()
    {
        var rows = new[]
        {
            Row(20, (20, "Item"), (200, "Qty"), (400, "Unit"), (445, "Price")),
            Row(45, (20, "Pen"), (200, "2"), (420, "12.50")),
            Row(70, (20, "Book"), (200, "1"), (420, "25.00")),
        };
        Assert.Equal(3, Assert.Single(OcrVisualFusionEngine.DetectColumnAlignedTables(rows)).ColumnAnchors.Count);
    }

    [Fact]
    public void RetainerBesideTotals_DoesNotBecomeAThreeColumnTable()
    {
        var rows = new[]
        {
            Row(20, (20, "Retainer"), (250, "Subtotal"), (450, "£100.00")),
            Row(45, (20, "Support"), (250, "Retainer"), (450, "£20.00")),
            Row(70, (20, "Management"), (250, "VAT"), (450, "£24.00")),
        };
        Assert.Empty(OcrVisualFusionEngine.DetectColumnAlignedTables(rows));
    }

    [Fact]
    public void NumericYearHeaders_AreStillValidColumnLabels()
    {
        var rows = new[]
        {
            Row(20, (20, "Region"), (200, "2025"), (400, "2026")),
            Row(45, (20, "East"), (200, "10"), (400, "20")),
            Row(70, (20, "West"), (200, "30"), (400, "40")),
        };
        Assert.Equal(3, Assert.Single(OcrVisualFusionEngine.DetectColumnAlignedTables(rows)).ColumnAnchors.Count);
    }

    private static OcrLine Row(int y, params (int x, string text)[] cells) => new()
    {
        Text = string.Join(" ", cells.Select(c => c.text)),
        Bounds = new(cells[0].x, y, cells[^1].x + 40 - cells[0].x, 12),
        Words = cells.Select(c => new OcrWord { Text = c.text, Bounds = new(c.x, y, 40, 12), Confidence = 0.99 }).ToArray(),
        Confidence = 0.99,
    };
}
