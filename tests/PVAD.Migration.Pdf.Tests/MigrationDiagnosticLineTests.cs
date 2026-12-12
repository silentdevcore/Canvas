using PVAD.Migration.Abstractions;

namespace PVAD.Migration.Pdf.Tests;

public sealed class MigrationDiagnosticLineTests
{
    private static int LineOf(string source, string text) =>
        Array.FindIndex(source.Split('\n'), line => line.Contains(text, StringComparison.Ordinal)) + 1;

    [Fact]
    public void Visited_statements_give_diagnostics_their_source_lines()
    {
        var source = """
            using iText.Kernel.Pdf;
            using iText.Layout;
            using iText.Layout.Element;

            using var writer = new PdfWriter(outputPath);
            using var pdf = new PdfDocument(writer);
            using var document = new Document(pdf);
            document.SetMargins(72, 72, 72, 72);
            document.Add(new Paragraph("Hello"));
            """;

        var diagnostics = PdfMigrationProviders.Migrate("itext7", source).Diagnostics;

        Assert.Equal(LineOf(source, "new PdfWriter"), Assert.Single(diagnostics, item => item.Id == "CANMIGITEXT001").Line);
        Assert.Equal(LineOf(source, "SetMargins"), Assert.Single(diagnostics, item => item.Id == "CANMIGITEXT017").Line);
        Assert.Equal(LineOf(source, "document.Add"), Assert.Single(diagnostics, item => item.Id == "CANMIGITEXT003").Line);
        Assert.All(diagnostics.Where(item => item.Line is not null), item => Assert.True(item.EndLine >= item.Line));
    }

    [Fact]
    public void Converters_that_loop_over_statements_locate_each_statement_and_span_multiple_lines()
    {
        var source = """
            using GrapeCity.Documents.Pdf;
            using GrapeCity.Documents.Text;

            var doc = new GcPdfDocument();
            var page = doc.NewPage();
            page.Graphics.DrawString(
                "Invoice",
                new TextFormat { FontSize = 18 },
                new PointF(72, 72));
            doc.Save(outputPath);
            """;

        var diagnostics = PdfMigrationProviders.Migrate("dspdf", source).Diagnostics;

        Assert.Equal(LineOf(source, "new GcPdfDocument"), Assert.Single(diagnostics, item => item.Id == "CANMIGDSPDF001").Line);
        var drawString = Assert.Single(diagnostics, item => item.Id == "CANMIGDSPDF003");
        Assert.Equal(LineOf(source, "DrawString("), drawString.Line);
        Assert.Equal(LineOf(source, "new PointF"), drawString.EndLine);
        Assert.Equal(LineOf(source, "doc.Save"), Assert.Single(diagnostics, item => item.Id == "CANMIGDSPDF007").Line);
    }

    [Fact]
    public void Whole_document_findings_have_no_line_and_scopes_restore_the_outer_location()
    {
        Assert.Null(new MigrationDiagnostic { Id = "X", Message = "whole document" }.Line);
        using (MigrationSourceScope.Enter(4, 6))
        {
            using (MigrationSourceScope.Enter(5))
                Assert.Equal(5, new MigrationDiagnostic { Id = "X", Message = "inner" }.Line);
            var outer = new MigrationDiagnostic { Id = "X", Message = "outer" };
            Assert.Equal((4, 6), (outer.Line, outer.EndLine));
            using (MigrationSourceScope.Suspend())
                Assert.Null(new MigrationDiagnostic { Id = "X", Message = "suspended" }.Line);
        }
        Assert.Null(MigrationSourceScope.CurrentLine);
    }
}
