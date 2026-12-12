namespace PVAD.Migration.Pdf.Viewer.Nutrient.Tests;

public sealed class NutrientViewerDiagnosticLineTests
{
    private static int LineOf(string source, string text) =>
        Array.FindIndex(source.Split('\n'), line => line.Contains(text, StringComparison.Ordinal)) + 1;

    [Fact]
    public void Viewer_source_findings_point_at_the_configuration_keys_and_calls()
    {
        var source = """
            import NutrientViewer from "@nutrient-sdk/viewer";

            const config = {
              container: "#viewer",
              document: "https://cdn.example.com/a.pdf",
              licenseKey: "SECRET",
              toolbarItems: [
                { type: "zoom-in" },
                { type: "pager" }
              ],
              theme: getTheme(),
            };
            NutrientViewer.load(config).then(instance => {
              instance.addEventListener("annotations.change", () => {});
            });
            """;

        var diagnostics = new NutrientViewerSourceConverter().Convert(source).Diagnostics;

        Assert.Equal(LineOf(source, "document:"), Assert.Single(diagnostics, item => item.Code == "CANMIGNUTWEB030").Line);
        Assert.Equal(LineOf(source, "licenseKey:"), Assert.Single(diagnostics, item => item.Code == "CANMIGNUTWEB031").Line);
        var toolbar = Assert.Single(diagnostics, item => item.Code == "CANMIGNUTWEB033");
        Assert.Equal((LineOf(source, "toolbarItems:"), LineOf(source, "],")), (toolbar.Line, toolbar.EndLine));
        Assert.Equal(LineOf(source, "theme:"), Assert.Single(diagnostics, item => item.Code == "CANMIGNUTWEB021").Line);
        Assert.Equal(LineOf(source, "addEventListener"), Assert.Single(diagnostics, item => item.Code == "CANMIGNUTWEB034").Line);
    }

    [Fact]
    public void Transpiled_typescript_findings_have_no_lines_because_they_refer_to_compiler_output()
    {
        const string source = "const config: Configuration = {\n  licenseKey: 'SECRET' as string,\n};\nNutrientViewer.load(config);";
        const string transpiled = "const config = {\n  licenseKey: 'SECRET',\n};\nNutrientViewer.load(config);";

        var diagnostics = new NutrientViewerSourceConverter().ConvertTranspiledTypeScript(source, transpiled).Diagnostics;

        Assert.Null(Assert.Single(diagnostics, item => item.Code == "CANMIGNUTWEB031").Line);
    }

    [Fact]
    public void Instant_json_findings_point_at_the_annotation_or_form_entry()
    {
        var source = """
            {
              "format": "https://pspdfkit.com/instant-json/v1",
              "annotations": [
                { "id": "ok", "type": "pspdfkit/shape/rectangle", "pageIndex": 0, "bbox": [1, 1, 5, 5] },
                {
                  "id": "polygon",
                  "type": "pspdfkit/shape/polygon",
                  "pageIndex": 0,
                  "bbox": [1, 1, 5, 5]
                }
              ],
              "formFields": [
                { "name": "total", "type": "pspdfkit/form-field/text", "additionalActions": { "onChange": {} } }
              ],
              "comments": [
                { "id": "c1", "text": "hello" }
              ]
            }
            """;

        var diagnostics = new NutrientInstantJsonConverter().Convert(source, [new NutrientPageGeometry(100, 100)]).Diagnostics;

        var polygon = Assert.Single(diagnostics, item => item.Code == "CANMIGNUTJSON011");
        // The whole annotation object: from its opening brace to its closing brace.
        var opening = LineOf(source, "\"id\": \"polygon\"") - 1;
        Assert.Equal((opening, opening + 5), (polygon.Line, polygon.EndLine));
        Assert.Equal(LineOf(source, "\"name\": \"total\""), Assert.Single(diagnostics, item => item.Code == "CANMIGNUTJSON041").Line);
        var comments = Assert.Single(diagnostics, item => item.Code == "CANMIGNUTJSON032");
        Assert.Equal((LineOf(source, "\"comments\""), LineOf(source, "\"comments\"") + 2), (comments.Line, comments.EndLine));
    }
}
