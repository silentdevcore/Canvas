using System.IO.Compression;
using System.Text.Json;
using PVAD.Core.Contracts;
using PVAD.Core.Primitives;
using PVAD.Pdf;
using PVAD.WebApi.Controllers;
using PVAD.WebApi.Infrastructure;

namespace PVAD.WebApi.Services.Templates;

/// <summary>One document language of a template render: the design for that language and its data issues.</summary>
public sealed record PreparedTemplateLanguage(string? Language, DesignExportDto Design, IReadOnlyList<DataBindingIssue> Issues);

/// <summary>Result of rendering a stored template with data: a PDF (one language) or a ZIP of PDFs, plus data issues.</summary>
public sealed record TemplateDataRenderResult(byte[] Content, string ContentType, string FileName, IReadOnlyList<DataBindingIssue> Issues);

/// <summary>
/// Renders a stored Designer template with an API payload: the payload becomes the document's data (the same path the
/// Designer uses for its sample data), each requested language is rendered with its own translations and formats, and
/// every value that cannot be resolved is reported instead of silently leaving "{{…}}" unexplained.
/// </summary>
public static class PvadTemplateDataRendering
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    /// <summary>Reads a stored draft or version (Designer snapshot or plain design JSON) as an export design.</summary>
    public static DesignExportDto ReadStoredDesign(string storedJson) =>
        JsonSerializer.Deserialize<DesignExportDto>(DesignerCodeWorkspacesController.CanonicalFromStoredDesign(storedJson), JsonOptions)
        ?? throw new InvalidOperationException("The stored template design is invalid.");

    /// <summary>
    /// Applies the payload as data and prepares one design per language. Without languages the design's target
    /// language, else its standard language is used. The payload must be a JSON object.
    /// </summary>
    public static IReadOnlyList<PreparedTemplateLanguage> Prepare(DesignExportDto design, JsonElement payload, IReadOnlyList<string>? languages)
    {
        ArgumentNullException.ThrowIfNull(design);
        if (payload.ValueKind != JsonValueKind.Object)
            throw new ArgumentException("The payload must be a JSON object.", nameof(payload));

        design.PageSettings ??= new PageSettingsDto();
        var source = design.PageSettings.DataSource ?? new DataSourceDto();
        source.Samples = [new DataSampleDto { Name = "payload", Data = payload.Clone() }];
        source.ActiveSample = 0;
        source.ApplySample = true;
        design.PageSettings.DataSource = source;
        if (design.Pages.Count == 0)
            design.Pages.Add(new PageDto { Id = "p1" });

        var requested = (languages ?? [])
            .Where(language => !string.IsNullOrWhiteSpace(language))
            .Select(language => language.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
        if (requested.Count == 0)
            requested.Add(design.PageSettings.TargetLanguage ?? design.PageSettings.SystemLanguage ?? "");

        return requested.Select(language =>
        {
            var target = string.IsNullOrEmpty(language) ? null : language;
            var localized = DesignDataLanguage.ForLanguage(design, target);
            if (ReferenceEquals(localized, design))
                localized = JsonSerializer.Deserialize<DesignExportDto>(JsonSerializer.SerializeToUtf8Bytes(design, JsonOptions), JsonOptions)!;
            return new PreparedTemplateLanguage(target, localized, DesignLayoutPlanner.ValidateData(localized));
        }).ToList();
    }

    /// <summary>Renders the prepared languages: a single PDF, or a ZIP with one PDF per language.</summary>
    public static TemplateDataRenderResult Render(IReadOnlyList<PreparedTemplateLanguage> prepared, string baseName, PdfFontLoader? fontLoader)
    {
        var files = prepared.Select(item =>
        {
            var document = DesignJsonMapper.MapToPdfDocument(item.Design, fontLoader, item.Language);
            var bytes = document.ToBytes(DesignJsonMapper.BuildSaveOptions(item.Design));
            var suffix = string.IsNullOrEmpty(item.Language) ? "" : $"-{item.Language}";
            return (Name: $"{baseName}{suffix}.pdf", Bytes: bytes);
        }).ToList();
        var issues = prepared.SelectMany(item => item.Issues).ToList();
        if (files.Count == 1)
            return new TemplateDataRenderResult(files[0].Bytes, "application/pdf", files[0].Name, issues);

        using var buffer = new MemoryStream();
        using (var zip = new ZipArchive(buffer, ZipArchiveMode.Create, leaveOpen: true))
            foreach (var file in files)
            {
                var entry = zip.CreateEntry(file.Name, CompressionLevel.Optimal);
                using var stream = entry.Open();
                stream.Write(file.Bytes);
            }
        return new TemplateDataRenderResult(buffer.ToArray(), "application/zip", $"{baseName}.zip", issues);
    }

    /// <summary>Job diagnostics: data issues per language (empty list when everything resolved).</summary>
    public static string DiagnosticsJson(IReadOnlyList<PreparedTemplateLanguage> prepared) => JsonSerializer.Serialize(new
    {
        languages = prepared.Select(item => item.Language).ToArray(),
        dataIssues = prepared.SelectMany(item => item.Issues).Select(issue => new { issue.Language, issue.Kind, issue.Path, issue.ElementId }).ToArray(),
    }, JsonOptions);
}
