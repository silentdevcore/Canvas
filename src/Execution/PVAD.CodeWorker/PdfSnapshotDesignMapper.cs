using PVAD.Core.Contracts;
using PVAD.Pdf;

namespace PVAD.CodeWorker;

internal static class PdfSnapshotDesignMapper
{
    public static DesignExportDto Map(PdfDesignSnapshot snapshot, string source, int maximumElements,
        List<PvadCodeDiagnosticDto> diagnostics, List<PvadCodeSourceMapEntryDto> sourceMap)
    {
        var elementIds = ParseElementIds(source);
        var design = new DesignExportDto { Id = "code-design", Name = "Generated from C# PDF" };
        var sequence = 0;
        foreach (var (page, pageIndex) in snapshot.Pages.Select((value, index) => (value, index)))
        {
            var outputPage = new PageDto
            {
                Id = $"page-{pageIndex + 1}",
                Layout = new PageLayoutDto
                {
                    Width = page.Width,
                    Height = page.Height,
                    Orientation = page.Width > page.Height ? "landscape" : "portrait",
                },
            };
            foreach (var element in page.Elements)
            {
                if (++sequence > maximumElements)
                    throw new InvalidOperationException($"PVADCODE021: The result exceeds {maximumElements} elements.");
                var mapped = MapElement(element, page.Height, elementIds.ElementAtOrDefault(sequence - 1)?.Id ?? $"el-{pageIndex}-{element.OperationIndex}");
                if (mapped is null)
                {
                    diagnostics.Add(new PvadCodeDiagnosticDto
                    {
                        Code = "PVADCODE022", Severity = "warning",
                        Message = $"The PDF operation '{element.Kind}' is preserved in the PDF but cannot be edited visually.",
                    });
                    continue;
                }
                if (element.Transform is { Length: 6 } matrix)
                    mapped.LayoutTransform = [matrix[0], -matrix[1], -matrix[2], matrix[3], matrix[2]*page.Height+matrix[4], page.Height*(1-matrix[3])-matrix[5]];
                outputPage.Elements.Add(mapped);
                var sourceId = elementIds.ElementAtOrDefault(sequence - 1);
                if (sourceId is not null)
                    sourceMap.Add(new PvadCodeSourceMapEntryDto
                    {
                        ElementId = mapped.Id, Language = PvadCodeLanguages.CSharpPdf,
                        StartLine = sourceId.Line, StartColumn = 1, EndLine = sourceId.Line, EndColumn = 1,
                    });
            }
            design.Pages.Add(outputPage);
            if (pageIndex == 0)
                design.PageSettings = new PageSettingsDto { Width = page.Width, Height = page.Height };
        }
        return design;
    }

    private static ElementDto? MapElement(PdfDesignElementSnapshot value, double pageHeight, string id)
    {
        var y = pageHeight - value.Y - value.Height;
        var style = new Dictionary<string, object>();
        if (value.FillColor is not null) style["backgroundColor"] = value.FillColor;
        if (value.StrokeColor is not null) style[value.Kind == "text" ? "color" : "borderColor"] = value.StrokeColor;
        if (value.StrokeWidth > 0) style["borderWidth"] = value.StrokeWidth;
        if (value.FontSize > 0) style["fontSize"] = value.FontSize;
        if (value.CornerRadius > 0) style["borderRadius"] = value.CornerRadius;
        return value.Kind switch
        {
            "text" => New("text", value.X, pageHeight - value.Y - value.FontSize, value.Width, value.Height, value.Text, style, id,
                value.Language, value.TextDirection),
            "rectangle" => New("rect", value.X, y, value.Width, value.Height, null, style, id),
            "line" => New("line", value.X, pageHeight - value.Y, value.Width, value.Height, null, style, id),
            "circle" => New("circle", value.X, y, value.Width, value.Height, null, style, id),
            "polygon" or "path" => New("shape", value.X, y, value.Width, value.Height, null, style, id),
            "image" => New("image", value.X, y, value.Width, value.Height, null,
                new Dictionary<string, object> { ["codeWorkerAssetRequired"] = true }, id),
            _ => null,
        };
    }

    private static ElementDto New(string type, double x, double y, double width, double height,
        string? content, Dictionary<string, object> style, string id, string? language = null, string? direction = null) => new()
    {
        Id = id, Type = type, X = x, Y = y, Width = Math.Max(width, 1), Height = Math.Max(height, 1),
        Content = content, Style = style, Language = language, TextDirection = direction,
    };

    private static List<SourceElementId> ParseElementIds(string source)
    {
        var result = new List<SourceElementId>();
        var lines = source.Replace("\r\n", "\n", StringComparison.Ordinal).Split('\n');
        for (var index = 0; index < lines.Length; index++)
        {
            var id = PvadCodeElementMarker.Read(lines[index]);
            if (id is not null)
                result.Add(new SourceElementId(id, index + 1));
        }
        return result;
    }

    private sealed record SourceElementId(string Id, int Line);
}
