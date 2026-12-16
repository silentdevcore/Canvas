using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using PVAD.Core.Contracts;

namespace PVAD.Core.Primitives;

/// <summary>
/// Language rules for data binding, shared by every exporter:
/// per-language element overrides, translated values (<c>{"de": …, "en": …}</c>) with fallback to the
/// document's standard language, and culture-aware placeholder formats (<c>{{total | currency:EUR}}</c>).
/// </summary>
public static class DesignDataLanguage
{
    private static readonly Regex LanguageKeyPattern = new("^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$", RegexOptions.Compiled);
    private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, bool> KnownLanguages = new(StringComparer.OrdinalIgnoreCase);

    /// <summary>
    /// A key that names a real language ("de", "pt-BR"). Short field names that only look like tags ("net", "vat",
    /// "qty") are not languages, so an object like <c>{"net": 100, "vat": 19}</c> stays data.
    /// </summary>
    public static bool IsLanguageKey(string key) => LanguageKeyPattern.IsMatch(key) && KnownLanguages.GetOrAdd(key, static tag =>
    {
        try
        {
            var culture = CultureInfo.GetCultureInfo(tag);
            // Unknown tags come back with the tag itself as their name and no ISO language.
            return !string.IsNullOrEmpty(culture.ThreeLetterISOLanguageName) && !string.Equals(culture.EnglishName, tag, StringComparison.OrdinalIgnoreCase);
        }
        catch (CultureNotFoundException) { return false; }
    });

    /// <summary>Base tag ("de" for "de-CH"), lower case; null when empty.</summary>
    public static string? NormalizeTag(string? tag) =>
        string.IsNullOrWhiteSpace(tag) ? null : tag.Split('-')[0].Trim().ToLowerInvariant();

    /// <summary>
    /// Copy of the design for one language: per-language data overrides are applied to every element and removed,
    /// and <see cref="PageSettingsDto.TargetLanguage"/> is set so later steps localize values for it.
    /// Returns the same instance when nothing changes.
    /// </summary>
    public static DesignExportDto ForLanguage(DesignExportDto design, string? language)
    {
        ArgumentNullException.ThrowIfNull(design);
        var hasOverrides = (design.Pages ?? []).SelectMany(page => page.Elements ?? []).Concat(design.SharedElements ?? [])
            .Any(element => element.DataOverrides is { Count: > 0 });
        var target = string.IsNullOrWhiteSpace(language) ? design.PageSettings?.TargetLanguage : language;
        var languageChanges = !string.IsNullOrWhiteSpace(target) && !string.Equals(target, design.PageSettings?.TargetLanguage, StringComparison.OrdinalIgnoreCase);
        if (!hasOverrides && !languageChanges)
            return design;

        var copy = JsonSerializer.Deserialize<DesignExportDto>(JsonSerializer.SerializeToUtf8Bytes(design))
            ?? throw new InvalidOperationException("Cannot copy the design for a language.");
        if (languageChanges)
        {
            copy.PageSettings ??= new PageSettingsDto();
            copy.PageSettings.TargetLanguage = target;
        }
        var effective = target ?? copy.PageSettings?.SystemLanguage;
        foreach (var page in copy.Pages ?? [])
            page.Elements = (page.Elements ?? []).Select(element => ApplyOverride(element, effective)).ToList();
        copy.SharedElements = (copy.SharedElements ?? []).Select(element => ApplyOverride(element, effective)).ToList();
        return copy;
    }

    /// <summary>Applies the element's data override for <paramref name="language"/> and drops all overrides.</summary>
    public static ElementDto ApplyOverride(ElementDto element, string? language)
    {
        if (element.DataOverrides is not { Count: > 0 } overrides)
            return element;
        var match = FindOverride(overrides, language);
        element.DataOverrides = null;
        if (match is null)
            return element;
        if (match.Content is not null) element.Content = match.Content;
        if (match.HtmlContent is not null) element.HtmlContent = match.HtmlContent;
        if (match.Expression is not null) element.Expression = match.Expression.Length == 0 ? null : match.Expression;
        if (match.VisibleExpression is not null) element.VisibleExpression = match.VisibleExpression.Length == 0 ? null : match.VisibleExpression;
        if (match.FallbackText is not null) element.FallbackText = match.FallbackText;
        if (match.CellData is not null) element.CellData = match.CellData;
        return element;
    }

    private static DataOverrideDto? FindOverride(Dictionary<string, DataOverrideDto> overrides, string? language)
    {
        if (string.IsNullOrWhiteSpace(language)) return null;
        if (overrides.TryGetValue(language, out var exact)) return exact;
        var tag = NormalizeTag(language);
        return overrides.FirstOrDefault(pair => NormalizeTag(pair.Key) == tag).Value;
    }

    /// <summary>
    /// A value whose keys are all language tags is a translated value: the target language wins,
    /// then the standard language, then the first non-empty translation. Other values pass through.
    /// </summary>
    public static object? Localize(object? value, string? language, string? standardLanguage)
    {
        var map = value switch
        {
            IReadOnlyDictionary<string, object?> dictionary => dictionary,
            _ => null,
        };
        if (map is null || map.Count == 0 || !map.Keys.All(key => IsLanguageKey(key)))
            return value;
        foreach (var candidate in new[] { language, NormalizeTag(language), standardLanguage, NormalizeTag(standardLanguage) })
        {
            if (string.IsNullOrWhiteSpace(candidate)) continue;
            var hit = map.FirstOrDefault(pair => string.Equals(pair.Key, candidate, StringComparison.OrdinalIgnoreCase));
            if (hit.Value is not null && hit.Value.ToString() is { Length: > 0 }) return hit.Value;
        }
        return map.Values.FirstOrDefault(item => item?.ToString() is { Length: > 0 });
    }

    /// <summary>True for a value keyed by language tags (a translated value).</summary>
    public static bool IsTranslated(object? value) =>
        value is IReadOnlyDictionary<string, object?> { Count: > 0 } map && map.Keys.All(key => IsLanguageKey(key));

    /// <summary>A translated value that has a non-empty entry for <paramref name="language"/> (or its base tag).</summary>
    public static bool HasTranslation(object? value, string? language)
    {
        if (value is not IReadOnlyDictionary<string, object?> map || string.IsNullOrWhiteSpace(language)) return true;
        var tag = NormalizeTag(language);
        return map.Any(pair => (string.Equals(pair.Key, language, StringComparison.OrdinalIgnoreCase) || NormalizeTag(pair.Key) == tag)
            && pair.Value?.ToString() is { Length: > 0 });
    }

    /// <summary>Whether the value can be shown with the format (numbers for number/currency, dates for date).</summary>
    public static bool FitsFormat(object value, string? format)
    {
        var text = value is JsonElement { ValueKind: JsonValueKind.String } json ? json.GetString() ?? "" : Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";
        return (format ?? "").Trim().ToLowerInvariant() switch
        {
            "number" or "currency" => TryNumber(value, text, out _),
            "date" => TryDate(value, text, out _),
            _ => true,
        };
    }

    /// <summary>
    /// Whether a value fits the field type declared in the data schema (<see cref="DataFieldDto.Type"/>):
    /// numbers (also numeric text) for <c>number</c>, dates for <c>date</c>, true/false for <c>boolean</c>, lists for
    /// <c>list</c>. Text accepts any single value; translated values are checked per translation.
    /// </summary>
    public static bool FitsType(object? value, string? type)
    {
        if (value is null) return true;
        if (IsTranslated(value))
            return ((IReadOnlyDictionary<string, object?>)value).Values.All(item => FitsType(item, type));
        var text = value is JsonElement { ValueKind: JsonValueKind.String } json ? json.GetString() ?? "" : Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";
        return (type ?? "text").Trim().ToLowerInvariant() switch
        {
            "number" => value is not bool && TryNumber(value, text, out _),
            "date" => value is not bool && !IsNumeric(value) && TryDate(value, text, out _),
            "boolean" => value is bool || text.Equals("true", StringComparison.OrdinalIgnoreCase) || text.Equals("false", StringComparison.OrdinalIgnoreCase),
            "list" => value is System.Collections.IList,
            "object" => value is IReadOnlyDictionary<string, object?>,
            _ => value is not System.Collections.IList && value is not IReadOnlyDictionary<string, object?>,
        };
    }

    private static bool IsNumeric(object value) => value is decimal or double or float or int or long;

    public static CultureInfo CultureFor(string? language)
    {
        if (string.IsNullOrWhiteSpace(language)) return CultureInfo.InvariantCulture;
        try { return CultureInfo.GetCultureInfo(language); }
        catch (CultureNotFoundException) { return CultureInfo.InvariantCulture; }
    }

    /// <summary>
    /// Formats a placeholder value: <c>date</c>, <c>date:dd.MM.yyyy</c>, <c>number</c>, <c>number:2</c>,
    /// <c>currency:EUR</c>, <c>upper</c>, <c>lower</c>. Unknown formats and unparsable values pass through unchanged.
    /// </summary>
    public static string Format(object value, string? format, string? argument, string? language)
    {
        var text = value switch
        {
            JsonElement json when json.ValueKind == JsonValueKind.String => json.GetString() ?? "",
            _ => Convert.ToString(value, CultureInfo.InvariantCulture) ?? "",
        };
        if (string.IsNullOrWhiteSpace(format)) return text;
        var culture = CultureFor(language);
        switch (format.Trim().ToLowerInvariant())
        {
            case "upper": return text.ToUpper(culture);
            case "lower": return text.ToLower(culture);
            case "date":
                if (!TryDate(value, text, out var date)) return text;
                return date.ToString(string.IsNullOrWhiteSpace(argument) ? "d" : argument.Trim(), culture);
            case "number":
                if (!TryNumber(value, text, out var number)) return text;
                return number.ToString(int.TryParse(argument, out var decimals) ? $"N{decimals}" : "N", culture);
            case "currency":
                if (!TryNumber(value, text, out var amount)) return text;
                var info = (NumberFormatInfo)culture.NumberFormat.Clone();
                info.CurrencySymbol = CurrencySymbol(argument);
                return amount.ToString("C2", info);
            default:
                return text;
        }
    }

    private static bool TryNumber(object value, string text, out decimal number)
    {
        switch (value)
        {
            case decimal d: number = d; return true;
            case double d: number = (decimal)d; return true;
            case int i: number = i; return true;
            case long l: number = l; return true;
        }
        return decimal.TryParse(text, NumberStyles.Number, CultureInfo.InvariantCulture, out number);
    }

    private static bool TryDate(object value, string text, out DateTime date)
    {
        if (value is DateTime dateTime) { date = dateTime; return true; }
        if (value is DateTimeOffset offset) { date = offset.DateTime; return true; }
        return DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AllowWhiteSpaces, out date);
    }

    private static string CurrencySymbol(string? code) => (code ?? "").Trim().ToUpperInvariant() switch
    {
        "EUR" => "€",
        "USD" => "$",
        "GBP" => "£",
        "JPY" => "¥",
        "" => "¤",
        var other => other,
    };
}
