namespace PVAD.Migration.Report.Tests;

public sealed class ReportDiagnosticLineTests
{
    private static int LineOf(string source, string text) =>
        Array.FindIndex(source.Split('\n'), line => line.Contains(text, StringComparison.Ordinal)) + 1;

    [Fact]
    public void Report_findings_point_at_the_element_declaring_their_name()
    {
        var source = """
            <?xml version="1.0" encoding="utf-8"?>
            <Report xmlns="http://schemas.microsoft.com/sqlserver/reporting/2016/01/reportdefinition" Name="Invoice">
              <ReportSections><ReportSection><Body><ReportItems>
                <Textbox Name="title">
                  <Paragraphs><Paragraph><TextRuns><TextRun><Value>Invoice</Value></TextRun></TextRuns></Paragraph></Paragraphs>
                  <Top>0in</Top><Left>0in</Left><Height>0.4in</Height><Width>3in</Width>
                </Textbox>
                <Textbox Name="customer">
                  <Paragraphs><Paragraph><TextRuns><TextRun><Value>=Fields!CustomerName.Value</Value></TextRun></TextRuns></Paragraph></Paragraphs>
                  <Top>0.5in</Top><Left>0in</Left><Height>0.3in</Height><Width>3in</Width>
                </Textbox>
              </ReportItems><Height>2in</Height></Body><Page><PageHeight>11in</PageHeight><PageWidth>8.5in</PageWidth></Page></ReportSection></ReportSections>
            </Report>
            """;

        var diagnostics = ReportMigrationProviders.Create("rdl").Convert(source).Diagnostics;

        Assert.Contains(diagnostics, item => item.Message.StartsWith("'title'", StringComparison.Ordinal)
            && item.Line == LineOf(source, "Name=\"title\""));
        Assert.All(diagnostics.Where(item => item.Message.StartsWith("'customer'", StringComparison.Ordinal)),
            item => Assert.Equal(LineOf(source, "Name=\"customer\""), item.Line));
    }
}
