using System.Text.RegularExpressions;
using PVAD.Migration.Abstractions;

namespace PVAD.Migration.Report;

/// <summary>
/// Gives report diagnostics a source line. Report converters name the element a finding is about
/// (<c>'Title' (Textbox) → …</c>); the element is located where exactly that name is declared,
/// e.g. <c>Name="Title"</c>, <c>&lt;Name&gt;Title&lt;/Name&gt;</c>, <c>"Name": "Title"</c>, <c>Name = "Title"</c>,
/// or in C# reports <c>class Invoice</c> / <c>this.xrTitle = new XRLabel()</c>. Diagnostics without a unique declaration stay whole-document findings.
/// </summary>
internal static partial class ReportDiagnosticLocator
{
    internal static IReadOnlyList<MigrationDiagnostic> Locate(string? source, IReadOnlyList<MigrationDiagnostic> diagnostics)
    {
        if (string.IsNullOrEmpty(source) || diagnostics.Count == 0) return diagnostics;
        var cache = new Dictionary<string, int?>(StringComparer.Ordinal);
        return diagnostics.Select(diagnostic =>
        {
            if (diagnostic.Line is not null) return diagnostic;
            var match = QuotedName().Match(diagnostic.Message);
            if (!match.Success) return diagnostic;
            var name = match.Groups[1].Value;
            if (!cache.TryGetValue(name, out var line)) cache[name] = line = DeclarationLine(source, name);
            return line is null ? diagnostic : new MigrationDiagnostic
            {
                Id = diagnostic.Id,
                Message = diagnostic.Message,
                Severity = diagnostic.Severity,
                Line = line,
                EndLine = line,
            };
        }).ToArray();
    }

    private static int? DeclarationLine(string source, string name)
    {
        var escaped = Regex.Escape(name);
        // Most specific declaration first; the first pattern with exactly one match wins.
        string[] patterns =
        [
            $"\\b(?:Name|name|key)\"?\\s*[=:]\\s*\"{escaped}\"|<Name>\\s*{escaped}\\s*</Name>",
            $"\\bclass\\s+{escaped}\\b",
            $"\\bthis\\.{escaped}\\s*=\\s*new\\b",
        ];
        foreach (var pattern in patterns)
        {
            var matches = Regex.Matches(source, pattern, RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(200));
            if (matches.Count == 0) continue;
            // Ambiguous names (declared more than once) are not guessed.
            if (matches.Count != 1) return null;
            var line = 1;
            for (var position = 0; position < matches[0].Index; position++)
                if (source[position] == '\n') line++;
            return line;
        }
        return null;
    }

    [GeneratedRegex("'([^'\\r\\n]{1,120})'", RegexOptions.CultureInvariant)]
    private static partial Regex QuotedName();
}
