using PVAD.Core.Contracts;

namespace PVAD.Migration.Report;

/// <summary>How an image of a converted report is available in PVAD.</summary>
public enum ReportImageStatus
{
    /// <summary>The report contained the picture data; it is embedded.</summary>
    Embedded,
    /// <summary>An uploaded or packaged file was matched and embedded.</summary>
    Provided,
    /// <summary>The report refers to a file path or URL that PVAD does not fetch.</summary>
    External,
    /// <summary>The picture comes from a data field at render time.</summary>
    Bound,
    /// <summary>No picture data was found; the design shows an empty placeholder.</summary>
    Missing,
}

/// <summary>One image element of a converted report.</summary>
/// <param name="Key">Name to upload a replacement under (element name, falling back to its id).</param>
/// <param name="ElementId">Design element id.</param>
/// <param name="Status">How the picture is available.</param>
/// <param name="Reference">External path/URL or data-field expression from the report, if any.</param>
/// <param name="ProvidedBy">Resource key that supplied the picture when <paramref name="Status"/> is Provided.</param>
public sealed record ReportImageReference(
    string Key,
    string ElementId,
    ReportImageStatus Status,
    string? Reference = null,
    string? ProvidedBy = null);

/// <summary>
/// Lists the images of a converted report and embeds uploaded or packaged files for images the
/// report could not carry itself. A resource matches an image by element name, by the referenced
/// path, or by the referenced file name (case-insensitive). Only real image bytes are embedded.
/// </summary>
public static class ReportImageResolver
{
    /// <summary>Lists every image element and embeds matching resources into image elements without picture data.</summary>
    /// <param name="design">Converted design; matched images are updated in place.</param>
    /// <param name="resources">Uploaded and packaged resources: key → Base64 bytes or image data URL.</param>
    /// <returns>The images in design order.</returns>
    public static IReadOnlyList<ReportImageReference> Resolve(DesignExportDto design, IReadOnlyDictionary<string, string>? resources)
    {
        var lookup = new Dictionary<string, (string Key, string Value)>(StringComparer.OrdinalIgnoreCase);
        foreach (var (key, value) in resources ?? new Dictionary<string, string>())
        {
            if (string.IsNullOrWhiteSpace(key) || string.IsNullOrWhiteSpace(value)) continue;
            lookup.TryAdd(key.Trim(), (key, value));
            lookup.TryAdd(FileName(key), (key, value));
        }

        var images = new List<ReportImageReference>();
        foreach (var element in design.Pages.SelectMany(static page => page.Elements).Concat(design.SharedElements))
        {
            if (!string.Equals(element.Type, "image", StringComparison.OrdinalIgnoreCase)) continue;
            var key = string.IsNullOrWhiteSpace(element.Name) ? element.Id : element.Name!;
            var content = element.Content?.Trim();

            if (content is not null && content.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            {
                images.Add(new(key, element.Id, ReportImageStatus.Embedded));
                continue;
            }
            if (!string.IsNullOrEmpty(element.Binding) || !string.IsNullOrEmpty(element.Expression) || content?.Contains("{{", StringComparison.Ordinal) == true)
            {
                images.Add(new(key, element.Id, ReportImageStatus.Bound, content ?? element.Expression ?? element.Binding));
                continue;
            }

            var reference = string.IsNullOrEmpty(content) ? null : content;
            var match = Find(lookup, key) ?? (reference is null ? null : Find(lookup, reference) ?? Find(lookup, FileName(reference)));
            if (match is { } resource && ToDataUrl(resource.Value) is { } dataUrl)
            {
                element.Content = dataUrl;
                images.Add(new(key, element.Id, ReportImageStatus.Provided, reference, resource.Key));
                continue;
            }
            images.Add(new(key, element.Id, reference is null ? ReportImageStatus.Missing : ReportImageStatus.External, reference));
        }
        return images;
    }

    private static (string Key, string Value)? Find(Dictionary<string, (string Key, string Value)> lookup, string name) =>
        lookup.TryGetValue(name.Trim(), out var value) ? value : null;

    private static string FileName(string reference)
    {
        var trimmed = reference.Trim().Split('?', '#')[0];
        var slash = Math.Max(trimmed.LastIndexOf('/'), trimmed.LastIndexOf('\\'));
        return slash >= 0 ? trimmed[(slash + 1)..] : trimmed;
    }

    /// <summary>Base64 picture bytes (or an image data URL) to a data URL; anything else is not an image.</summary>
    internal static string? ToDataUrl(string value)
    {
        var trimmed = value.Trim();
        if (trimmed.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase)) return trimmed;
        byte[] bytes;
        try { bytes = Convert.FromBase64String(trimmed); }
        catch (FormatException) { return null; }
        var mediaType = SniffImage(bytes);
        return mediaType is null ? null : $"data:{mediaType};base64,{Convert.ToBase64String(bytes)}";
    }

    private static string? SniffImage(ReadOnlySpan<byte> bytes)
    {
        if (bytes.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47])) return "image/png";
        if (bytes.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF])) return "image/jpeg";
        if (bytes.StartsWith("GIF8"u8)) return "image/gif";
        if (bytes.Length > 12 && bytes.StartsWith("RIFF"u8) && bytes[8..12].SequenceEqual("WEBP"u8)) return "image/webp";
        if (bytes.StartsWith("BM"u8)) return "image/bmp";
        var head = System.Text.Encoding.UTF8.GetString(bytes[..Math.Min(bytes.Length, 512)]).TrimStart('﻿', ' ', '\r', '\n', '\t');
        return head.StartsWith("<svg", StringComparison.OrdinalIgnoreCase)
            || head.StartsWith("<?xml", StringComparison.OrdinalIgnoreCase) && head.Contains("<svg", StringComparison.OrdinalIgnoreCase)
            ? "image/svg+xml" : null;
    }
}
