using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using PVAD.Core.Contracts;

namespace PVAD.Core.Primitives;

public sealed record PlannedPage(string PageId, IReadOnlyList<ElementDto> Elements, PageLayoutDto Layout)
{
    public PlannedPage(string pageId, IReadOnlyList<ElementDto> elements)
        : this(pageId, elements, PageLayoutResolver.Resolve(null, null))
    {
    }
}

/// <summary>A data problem found for one language (see <see cref="DesignLayoutPlanner.ValidateData"/>).</summary>
public sealed record DataBindingIssue(string Language, string Kind, string Path, string ElementId);

public static class DesignLayoutPlanner
{
    /// <summary>Target and standard language of the design being planned (values are localized for it).</summary>
    private static readonly AsyncLocal<(string? Target, string? Standard)> Languages = new();

    public static IReadOnlyList<PlannedPage> BuildPages(
        DesignExportDto design,
        Func<ElementDto, int>? zIndexSelector = null)
    {
        ArgumentNullException.ThrowIfNull(design);
        var original = design;
        design = DesignDataLanguage.ForLanguage(design, null);
        var previousLanguages = Languages.Value;
        Languages.Value = (design.PageSettings?.TargetLanguage ?? design.PageSettings?.SystemLanguage, design.PageSettings?.SystemLanguage);
        try
        {
            var planned = BuildPagesForLanguage(design, zIndexSelector);
            if (!ReferenceEquals(original, design)) original.ImportDiagnostics = design.ImportDiagnostics;
            return planned;
        }
        finally
        {
            Languages.Value = previousLanguages;
        }
    }

    /// <summary>
    /// Checks the design's data for its target language with the same resolution as the export: placeholders without a
    /// value (<c>missing</c>), translated values without this language (<c>untranslated</c>, the standard language is shown),
    /// values that do not fit their format (<c>type</c>) and repeat sources that are not lists (<c>list</c>).
    /// Fields of repeated entries are not checked against the document root.
    /// </summary>
    public static IReadOnlyList<DataBindingIssue> ValidateData(DesignExportDto design)
    {
        ArgumentNullException.ThrowIfNull(design);
        design = DesignDataLanguage.ForLanguage(design, null);
        var language = design.PageSettings?.TargetLanguage ?? design.PageSettings?.SystemLanguage ?? "";
        var payload = BuildPayload(design);
        // Translated properties are resolved by the PDF mapper; they count as present.
        var translatedKeys = (design.PageSettings?.LocalizedProperties ?? [])
            .Select(property => property.Key).Where(key => !string.IsNullOrWhiteSpace(key))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        // Field types declared in the data schema; placeholders of a field are checked against its type.
        var fieldTypes = (design.PageSettings?.DataSource?.Fields ?? [])
            .Where(field => !string.IsNullOrWhiteSpace(field.Path) && !field.Path.Contains("[]", StringComparison.Ordinal))
            .GroupBy(field => field.Path, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(group => group.Key, group => group.First().Type, StringComparer.OrdinalIgnoreCase);
        var issues = new List<DataBindingIssue>();
        void Add(string kind, string path, ElementDto element)
        {
            if (!issues.Any(issue => issue.Kind == kind && issue.Path == path && issue.ElementId == element.Id))
                issues.Add(new DataBindingIssue(language, kind, path, element.Id));
        }
        foreach (var element in (design.Pages ?? []).SelectMany(page => page.Elements ?? []).Concat(design.SharedElements ?? []))
        {
            if (element.Repeat?.DataPath is { Length: > 0 } listPath)
            {
                if (ResolveDataPath(payload, listPath) is not System.Collections.IList)
                    Add("list", listPath, element);
                continue;
            }
            var texts = new[] { element.Content, element.HtmlContent }
                .Concat(element.CellData?.SelectMany(row => row) ?? [])
                .Where(text => !string.IsNullOrEmpty(text));
            foreach (var text in texts)
            foreach (Match match in BindingTokenRegex.Matches(text!))
            {
                var path = match.Groups[1].Value;
                if (path.StartsWith("doc.", StringComparison.OrdinalIgnoreCase) && translatedKeys.Contains(path[4..]))
                    continue;
                if (translatedKeys.Contains(path))
                    continue;
                var raw = ResolveToken(payload, path);
                if (raw is null) { Add("missing", path, element); continue; }
                if (DesignDataLanguage.IsTranslated(raw) && !DesignDataLanguage.HasTranslation(raw, language))
                    Add("untranslated", path, element);
                var value = DesignDataLanguage.Localize(raw, language, design.PageSettings?.SystemLanguage);
                if (value is not null && match.Groups[2].Success && !DesignDataLanguage.FitsFormat(value, match.Groups[2].Value))
                    Add("type", path, element);
                else if (fieldTypes.TryGetValue(path, out var fieldType) && !DesignDataLanguage.FitsType(raw, fieldType))
                    Add("type", path, element);
            }
        }
        return issues;
    }

    private static IReadOnlyList<PlannedPage> BuildPagesForLanguage(DesignExportDto design, Func<ElementDto, int>? zIndexSelector)
    {
        var groupHidden = PVAD.Core.ProjectFormats.PvadLayerTree.HiddenElementIds(design);
        var sharedElements = (design.SharedElements ?? []).Where(element => !groupHidden.Contains(element.Id)).ToList();
        var pages = design.Pages ?? [];
        var allPages = pages.Count > 0
            ? pages
            : [new PageDto { Id = "p1", Elements = sharedElements }];

        var planned = new List<PlannedPage>(allPages.Count);
        for (var pageIndex = 0; pageIndex < allPages.Count; pageIndex++)
        {
            var page = allPages[pageIndex];
            var pageElements = page.Elements ?? [];
            // Shared elements (headers, footers) follow the same data rules as page elements. Every page expands
            // its own clones, so no state carries from one page to the next.
            var pageShared = sharedElements.Where(s => !pageElements.Any(e => e.Id == s.Id)).ToList();
            var expanded = ExpandRepeats(pageElements.Where(element => !groupHidden.Contains(element.Id)).ToList(), design)
                .Concat(ExpandRepeats(pageShared, design))
                .Where(e => e.Hidden != true);
            // An explicit hierarchy owns paint order. Legacy documents retain their existing layout order.
            var visible = page.LayerTree is not null || design.SharedLayerTree is not null
                ? expanded.ToList()
                : expanded.OrderBy(e => e.Y).ThenBy(e => e.X).ThenBy(zIndexSelector ?? (_ => 0))
                    .ThenBy(e => e.Id, StringComparer.Ordinal).ToList();

            var source = $"page:{page.Id}";
            foreach (var diagnostic in PageLayoutResolver.Validate(design.PageSettings, page.Layout, source))
            {
                design.ImportDiagnostics ??= [];
                if (!design.ImportDiagnostics.Any(existing => existing.Code == diagnostic.Code && existing.Source == source))
                    design.ImportDiagnostics.Add(diagnostic);
            }
            planned.Add(new PlannedPage(page.Id, visible, PageLayoutResolver.Resolve(design.PageSettings, page.Layout)));
        }

        return planned;
    }

    private static IEnumerable<ElementDto> ExpandRepeats(IEnumerable<ElementDto> elements, DesignExportDto design)
    {
        var payload = BuildPayload(design);
        foreach (var element in elements)
        {
            var dataPath = element.Repeat?.DataPath;
            if (string.IsNullOrWhiteSpace(dataPath) || ResolveDataPath(payload, dataPath) is not { } data)
            {
                yield return ApplyStaticData(ApplyDynamicData(element, payload), payload);
                continue;
            }

            var items = ApplyRdlFilters(ToEnumerable(data), element.Style, payload).ToList();
            if (element.Type == "table" && element.Repeat?.RowTemplateMode == true && element.CellData is { Length: > 0 })
            {
                // A table repeats its template row per entry instead of repeating the whole table.
                yield return ApplyStaticData(ExpandTableRows(element, items), payload);
                continue;
            }
            if (items.Count == 0)
                continue;

            // Group band: render once per distinct group key, exposing that group's row subset as $group
            // so group-scoped aggregates ($sum($group, "Total")) compute per-group totals.
            if (TryGetGroupField(element, out var groupField))
            {
                var index = 0;
                foreach (var (key, rows) in PartitionByGroup(items, groupField))
                {
                    var clone = CloneElement(element);
                    clone.Id = $"{element.Id}__group_{index}";
                    clone.Name = string.IsNullOrWhiteSpace(element.Name) ? element.Name : $"{element.Name} {index + 1}";
                    clone.Y = element.Y + element.Height * index;
                    clone.Repeat = null;
                    ApplyGroupItem(clone, groupField, key, rows, payload, index);
                    yield return ApplyDynamicData(clone, payload);
                    index++;
                }
                continue;
            }

            for (var index = 0; index < items.Count; index++)
            {
                var clone = CloneElement(element);
                clone.Id = $"{element.Id}__repeat_{index}";
                clone.Name = string.IsNullOrWhiteSpace(element.Name) ? element.Name : $"{element.Name} {index + 1}";
                clone.Y = element.Y + element.Height * index;
                clone.Repeat = null;
                ApplyRepeatItem(clone, items[index], index);
                yield return ApplyDynamicData(clone, payload);
            }
        }
    }

    // A group band carries a group field (DevExpress devExpressGroup.fields, or a generic "groupField").
    private static bool TryGetGroupField(ElementDto element, out string groupField)
    {
        groupField = "";
        if (element.Style is not { } style) return false;

        if (style.TryGetValue("groupField", out var direct) && direct?.ToString() is { Length: > 0 } gf)
        {
            groupField = gf;
            return true;
        }
        if (style.TryGetValue("devExpressGroup", out var groupObj) && AsStringDictionary(groupObj) is { } group
            && group.TryGetValue("fields", out var fieldsObj) && FirstString(fieldsObj) is { Length: > 0 } field)
        {
            // Strip a trailing " (SortOrder)" annotation if present.
            var paren = field.IndexOf(" (", StringComparison.Ordinal);
            groupField = paren >= 0 ? field[..paren] : field;
            return true;
        }
        return false;
    }

    // Partition rows into ordered distinct groups by the group field value (stable first-seen order).
    private static IEnumerable<(object? Key, List<object?> Rows)> PartitionByGroup(IEnumerable<object?> items, string groupField)
    {
        var order = new List<string>();
        var groups = new Dictionary<string, (object? Key, List<object?> Rows)>();
        foreach (var item in items)
        {
            var key = ResolveToken(ItemValues(item), groupField);
            var k = key?.ToString() ?? "";
            if (!groups.TryGetValue(k, out var g)) { g = (key, new List<object?>()); groups[k] = g; order.Add(k); }
            g.Rows.Add(item);
        }
        foreach (var k in order) yield return groups[k];
    }

    // Bind the group key as a scalar and expose the group's rows as $group, then evaluate the element.
    private static void ApplyGroupItem(ElementDto element, string groupField, object? key, List<object?> rows,
        Dictionary<string, object?> payload, int index)
    {
        var values = new Dictionary<string, object?>(payload, StringComparer.OrdinalIgnoreCase)
        {
            [groupField] = key,
            ["$group"] = rows,
            ["index"] = index,
        };
        if (!TryApplyExpression(element, values))
            element.Content = Substitute(element.Content, values);
        element.HtmlContent = Substitute(element.HtmlContent, values);
        element.Binding = Substitute(element.Binding, values);
        element.Expression = Substitute(element.Expression, values);
        if (element.CellData is not null)
        {
            element.CellData = element.CellData
                .Select(row => row.Select(cell => Substitute(cell, values) ?? "").ToArray())
                .ToArray();
        }
    }

    private static IReadOnlyDictionary<string, object?>? AsStringDictionary(object? value) => value switch
    {
        IReadOnlyDictionary<string, object?> d => d,
        IDictionary<string, object?> d => new Dictionary<string, object?>(d),
        _ => null
    };

    private static string? FirstString(object? value) => value switch
    {
        string s => s,
        IEnumerable<string> ss => ss.FirstOrDefault(),
        System.Collections.IEnumerable e => e.Cast<object?>().FirstOrDefault()?.ToString(),
        _ => value?.ToString()
    };

    private static ElementDto ApplyDynamicData(ElementDto element, Dictionary<string, object?> payload)
    {
        if (element.Type != "chart" || element.ChartData is null)
            return element;

        if (ReadChartString(element.ChartData, "rdlDataSetName") is not { Length: > 0 } dataSetName
            || ResolveDataPath(payload, dataSetName) is not { } data
            || ToEnumerable(data).ToList() is not { Count: > 0 } rows)
            return element;

        var categoryExpression = ReadChartString(element.ChartData, "rdlCategoryExpression");
        var categoryField = RdlFieldName(categoryExpression);
        var labels = categoryField is null
            ? Enumerable.Range(1, rows.Count).Select(i => i.ToString()).ToArray()
            : rows.Select(row => ResolveToken(ItemValues(row), categoryField)?.ToString() ?? "").ToArray();

        var series = ReadChartSeries(element.ChartData).ToList();
        if (series.Count == 0 && ReadChartString(element.ChartData, "rdlValueExpression") is { Length: > 0 } valueExpression)
            series.Add(new Dictionary<string, object?> { ["name"] = "Data", ["y"] = valueExpression });

        if (series.Count == 0)
            return element;

        var clone = CloneElement(element);
        clone.ChartData ??= [];
        clone.ChartData["labels"] = labels;
        clone.ChartData["datasets"] = series.Select((seriesItem, index) =>
        {
            var field = RdlFieldName(DictString(seriesItem, "y"));
            var values = field is null
                ? Enumerable.Repeat(0d, rows.Count).ToArray()
                : rows.Select(row => NumericValue(ResolveToken(ItemValues(row), field))).ToArray();
            return new Dictionary<string, object>
            {
                ["label"] = DictString(seriesItem, "name") ?? $"Series {index + 1}",
                ["data"] = values,
                ["backgroundColor"] = ChartColor(index)
            };
        }).ToArray();
        clone.ChartData["rdlSampleDataSource"] = dataSetName;
        return clone;
    }

    /// <summary>
    /// Header row (when <see cref="ElementDto.HeaderRow"/>), one row per entry from the template row after it,
    /// then any remaining rows (totals). The height grows with the rows; an empty list keeps header and totals.
    /// </summary>
    private static ElementDto ExpandTableRows(ElementDto element, IReadOnlyList<object?> items)
    {
        var clone = CloneElement(element);
        var rows = element.CellData!;
        var headerCount = element.HeaderRow == true && rows.Length > 1 ? 1 : 0;
        var template = rows[Math.Min(headerCount, rows.Length - 1)];
        var expanded = new List<string[]>(rows.Take(headerCount));
        for (var index = 0; index < items.Count; index++)
        {
            var values = ItemValues(items[index]);
            values["index"] = index;
            expanded.Add(template.Select(cell => Substitute(cell, values) ?? "").ToArray());
        }
        expanded.AddRange(rows.Skip(headerCount + 1));
        var rowHeight = rows.Length > 0 ? element.Height / rows.Length : element.Height;
        clone.CellData = expanded.ToArray();
        clone.Height = Math.Max(rowHeight, rowHeight * expanded.Count);
        clone.Repeat = null;
        if (clone.Style is not null && clone.Style.ContainsKey("rows"))
            clone.Style["rows"] = expanded.Count;
        return clone;
    }

    private static Dictionary<string, object?> BuildPayload(DesignExportDto design)
    {
        var payload = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        // Document properties are also available under "doc." (the Designer only offers that form);
        // the bare names stay for documents saved before the namespace existed.
        var documentValues = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        foreach (var property in design.PageSettings?.CustomProperties ?? [])
            if (!string.IsNullOrWhiteSpace(property.Name))
                documentValues[property.Name] = ParsePayloadValue(property.Value);
        // Translated document properties (Languages, "Eigenschaften") for the language being planned, as in the PDF:
        // global ones in every language with the standard language as fallback, "own" ones only in their language.
        var (target, standard) = Languages.Value;
        target ??= design.PageSettings?.TargetLanguage ?? design.PageSettings?.SystemLanguage;
        standard ??= design.PageSettings?.SystemLanguage;
        foreach (var property in design.PageSettings?.LocalizedProperties ?? [])
        {
            if (string.IsNullOrWhiteSpace(property.Key)) continue;
            var own = string.Equals(property.Scope, "own", StringComparison.OrdinalIgnoreCase);
            if (own && DesignDataLanguage.NormalizeTag(property.OwnerLanguage) != DesignDataLanguage.NormalizeTag(target))
                continue;
            var values = property.LocalizedValues.ToDictionary(pair => pair.Key, pair => (object?)pair.Value, StringComparer.OrdinalIgnoreCase);
            var text = values.Count == 0 ? "" : DesignDataLanguage.Localize(values, own ? property.OwnerLanguage : target, own ? null : standard)?.ToString() ?? "";
            documentValues[property.Key] = text;
            // Bare names like {{SUBJECT}} keep working for documents written before "doc.".
            payload.TryAdd(property.Key, text);
        }
        payload["doc"] = documentValues;
        // The Designer's preview and export use the active sample as data; its values win over legacy bare properties.
        var sampleValues = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        if (design.PageSettings?.DataSource is { ApplySample: true, Samples: { Count: > 0 } samples } source
            && samples.ElementAtOrDefault(Math.Clamp(source.ActiveSample, 0, samples.Count - 1)) is { Data: { ValueKind: JsonValueKind.Object } data })
            foreach (var property in data.EnumerateObject())
                if (!string.Equals(property.Name, "doc", StringComparison.OrdinalIgnoreCase))
                    sampleValues[property.Name] = ParsePayloadValue(property.Value.GetRawText());
        foreach (var property in design.PageSettings?.CustomProperties ?? [])
        {
            if (string.IsNullOrWhiteSpace(property.Name))
                continue;

            var value = ParsePayloadValue(property.Value);
            payload[property.Name] = value;
            if (value is Dictionary<string, object?> nested)
            {
                foreach (var pair in nested)
                    payload.TryAdd(pair.Key, pair.Value);
            }
        }
        foreach (var (key, value) in sampleValues)
            payload[key] = value;
        AddRdlReportParameterDefaults(payload);
        return payload;
    }

    private static void AddRdlReportParameterDefaults(Dictionary<string, object?> payload)
    {
        if (!payload.TryGetValue("rdlReportParameters", out var value) || value is not List<object?> parameters)
            return;

        foreach (var item in parameters)
        {
            if (item is not IReadOnlyDictionary<string, object?> parameter
                || !parameter.TryGetValue("Name", out var nameValue)
                || nameValue?.ToString() is not { Length: > 0 } name)
                continue;

            if (!parameter.TryGetValue("DefaultValue", out var defaultValue) || defaultValue is null)
                continue;

            var text = defaultValue.ToString();
            payload.TryAdd(name, text);
            payload.TryAdd($"Parameters.{name}", text);
            payload.TryAdd($"Parameters!{name}.Value", text);
        }
    }

    private static object? ParsePayloadValue(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return value;

        try
        {
            using var doc = JsonDocument.Parse(value);
            return FromJson(doc.RootElement);
        }
        catch (JsonException)
        {
            return value;
        }
    }

    private static object? FromJson(JsonElement element) => element.ValueKind switch
    {
        JsonValueKind.Object => element.EnumerateObject()
            .ToDictionary(p => p.Name, p => FromJson(p.Value), StringComparer.OrdinalIgnoreCase),
        JsonValueKind.Array => element.EnumerateArray().Select(FromJson).ToList(),
        JsonValueKind.String => element.GetString(),
        JsonValueKind.Number => element.TryGetInt64(out var l) ? l : element.GetDouble(),
        JsonValueKind.True => true,
        JsonValueKind.False => false,
        _ => null
    };

    private static object? ResolveDataPath(Dictionary<string, object?> payload, string dataPath)
    {
        object? current = payload;
        foreach (var part in dataPath.Split('.', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            current = current switch
            {
                Dictionary<string, object?> dict when dict.TryGetValue(part, out var value) => value,
                IReadOnlyDictionary<string, object?> dict when dict.TryGetValue(part, out var value) => value,
                IReadOnlyDictionary<string, object> dict when dict.TryGetValue(part, out var value) => value,
                _ => null
            };
            if (current is null)
                return null;
        }
        return current;
    }

    private static IEnumerable<object?> ToEnumerable(object data)
    {
        if (data is string)
            yield break;
        if (data is System.Collections.IEnumerable enumerable)
        {
            foreach (var item in enumerable)
                yield return item;
            yield break;
        }
        yield return data;
    }

    private static IEnumerable<object?> ApplyRdlFilters(
        IEnumerable<object?> items,
        Dictionary<string, object>? style,
        IReadOnlyDictionary<string, object?> payload)
    {
        var filters = ReadDictionaryArray(style, "rdlFilters").ToList();
        if (filters.Count == 0)
            return items;

        return items.Where(item => filters.All(filter => MatchesRdlFilter(item, filter, payload)));
    }

    private static IEnumerable<IReadOnlyDictionary<string, object?>> ReadDictionaryArray(
        Dictionary<string, object>? style,
        string key)
    {
        if (style is null || !style.TryGetValue(key, out var value) || value is null)
            yield break;

        if (value is JsonElement { ValueKind: JsonValueKind.Array } jsonArray)
        {
            foreach (var item in jsonArray.EnumerateArray())
            {
                if (FromJson(item) is IReadOnlyDictionary<string, object?> dict)
                    yield return dict;
            }
            yield break;
        }

        if (value is System.Collections.IEnumerable enumerable and not string)
        {
            foreach (var item in enumerable)
            {
                if (item is IReadOnlyDictionary<string, object?> nullableDict)
                    yield return nullableDict;
                else if (item is IReadOnlyDictionary<string, object> dict)
                    yield return dict.ToDictionary(k => k.Key, v => (object?)v.Value, StringComparer.OrdinalIgnoreCase);
            }
        }
    }

    private static string? ReadChartString(Dictionary<string, object> chartData, string key) =>
        chartData.TryGetValue(key, out var value) ? value?.ToString() : null;

    private static IEnumerable<IReadOnlyDictionary<string, object?>> ReadChartSeries(Dictionary<string, object> chartData)
    {
        if (!chartData.TryGetValue("rdlSeries", out var value) || value is null)
            yield break;

        if (value is JsonElement { ValueKind: JsonValueKind.Array } jsonArray)
        {
            foreach (var item in jsonArray.EnumerateArray())
            {
                if (FromJson(item) is IReadOnlyDictionary<string, object?> dict)
                    yield return dict;
            }
            yield break;
        }

        if (value is System.Collections.IEnumerable enumerable and not string)
        {
            foreach (var item in enumerable)
            {
                if (item is IReadOnlyDictionary<string, object?> nullableDict)
                    yield return nullableDict;
                else if (item is IReadOnlyDictionary<string, object> dict)
                    yield return dict.ToDictionary(k => k.Key, v => (object?)v.Value, StringComparer.OrdinalIgnoreCase);
            }
        }
    }

    private static bool MatchesRdlFilter(
        object? item,
        IReadOnlyDictionary<string, object?> filter,
        IReadOnlyDictionary<string, object?> payload)
    {
        var expression = DictString(filter, "FilterExpression");
        var op = DictString(filter, "Operator") ?? "Equal";
        var values = DictValues(filter, "FilterValues")
            .Select(value => ResolveRdlValue(value, payload)?.ToString() ?? value)
            .Where(value => !string.IsNullOrWhiteSpace(value))
            .ToList();

        if (string.IsNullOrWhiteSpace(expression) || values.Count == 0)
            return true;

        var actual = ResolveRdlValue(expression, item)?.ToString();
        return op switch
        {
            "Equal" => values.Any(value => string.Equals(actual ?? "", value, StringComparison.OrdinalIgnoreCase)),
            "Like" => values.Any(value => Like(actual ?? "", value)),
            "NotEqual" => values.All(value => !string.Equals(actual ?? "", value, StringComparison.OrdinalIgnoreCase)),
            _ => true
        };
    }

    private static string? DictString(IReadOnlyDictionary<string, object?> dict, string key) =>
        dict.TryGetValue(key, out var value) ? value?.ToString() : null;

    private static string? RdlFieldName(string? expression)
    {
        if (string.IsNullOrWhiteSpace(expression))
            return null;
        var match = Regex.Match(expression, @"Fields!(?<name>\w+)\.Value", RegexOptions.IgnoreCase);
        return match.Success ? match.Groups["name"].Value : null;
    }

    private static double NumericValue(object? value)
    {
        if (value is null)
            return 0;
        if (value is double d)
            return d;
        if (value is float f)
            return f;
        if (value is int i)
            return i;
        if (value is long l)
            return l;
        return double.TryParse(value.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var parsed) ? parsed : 0;
    }

    private static string ChartColor(int index) =>
        new[] { "#2563eb", "#16a34a", "#dc2626", "#9333ea", "#ea580c", "#0891b2" }[index % 6];

    private static IEnumerable<string> DictValues(IReadOnlyDictionary<string, object?> dict, string key)
    {
        if (!dict.TryGetValue(key, out var value) || value is null)
            yield break;

        if (value is string text)
        {
            yield return text;
            yield break;
        }

        if (value is System.Collections.IEnumerable enumerable)
        {
            foreach (var item in enumerable)
                if (item?.ToString() is { Length: > 0 } itemText)
                    yield return itemText;
        }
    }

    private static object? ResolveRdlValue(string expression, object? source)
    {
        var field = Regex.Match(expression, @"^\s*=?\s*Fields!(?<name>\w+)\.Value\s*$", RegexOptions.IgnoreCase);
        if (field.Success)
            return ResolveToken(ItemValues(source), field.Groups["name"].Value);

        var parameter = Regex.Match(expression, @"^\s*=?\s*Parameters!(?<name>\w+)\.Value\s*$", RegexOptions.IgnoreCase);
        if (parameter.Success && source is IReadOnlyDictionary<string, object?> payload)
            return ResolveToken(payload, parameter.Groups["name"].Value)
                ?? ResolveToken(payload, $"Parameters.{parameter.Groups["name"].Value}");

        return expression.TrimStart('=');
    }

    private static bool Like(string value, string pattern)
    {
        var regex = "^" + Regex.Escape(pattern).Replace("\\*", ".*", StringComparison.Ordinal) + "$";
        return Regex.IsMatch(value, regex, RegexOptions.IgnoreCase);
    }

    private static ElementDto CloneElement(ElementDto element) =>
        JsonSerializer.Deserialize<ElementDto>(JsonSerializer.Serialize(element))!;

    private static void ApplyRepeatItem(ElementDto element, object? item, int index)
    {
        var values = ItemValues(item);
        values["index"] = index;
        // Evaluate a translated expression against the row; only token-substitute Content when it has none.
        if (!TryApplyExpression(element, values))
            element.Content = Substitute(element.Content, values);
        element.HtmlContent = Substitute(element.HtmlContent, values);
        element.Binding = Substitute(element.Binding, values);
        element.Expression = Substitute(element.Expression, values);
        if (element.CellData is not null)
        {
            element.CellData = element.CellData
                .Select(row => row.Select(cell => Substitute(cell, values) ?? "").ToArray())
                .ToArray();
        }
    }

    // Compute a translated PVAD expression grammar Expression against the data and write the result to the
    // element's value, so exports show the computed value rather than the literal template. Returns false
    // (caller falls back to token substitution) when there's no expression or it can't be evaluated.
    private static bool TryApplyExpression(ElementDto element, IReadOnlyDictionary<string, object?> data)
    {
        if (string.IsNullOrWhiteSpace(element.Expression)) return false;
        if (!PvadExpressionEvaluator.TryEvaluate(element.Expression, data, out var value)) return false;

        var text = PvadExpressionEvaluator.FormatValue(value);
        if (element.Type == "barcode") element.BarcodeValue = text;
        else element.Content = text;
        return true;
    }

    private static bool HasToken(string? value) => !string.IsNullOrEmpty(value) && BindingTokenRegex.IsMatch(value);

    // Static (non-repeat) elements: evaluate a translated Expression and/or substitute {{tokens}} from the
    // top-level payload (report-parameter defaults etc.). Clones first so the source design isn't mutated.
    private static ElementDto ApplyStaticData(ElementDto element, IReadOnlyDictionary<string, object?> payload)
    {
        var hasExpr = !string.IsNullOrWhiteSpace(element.Expression);
        var hasTokens = HasToken(element.Content) || HasToken(element.HtmlContent) || HasToken(element.Binding)
            || (element.CellData?.Any(row => row.Any(HasToken)) ?? false);
        if (!hasExpr && !hasTokens) return element;

        var clone = CloneElement(element);
        if (!TryApplyExpression(clone, payload))
            clone.Content = Substitute(clone.Content, payload);
        clone.HtmlContent = Substitute(clone.HtmlContent, payload);
        clone.Binding = Substitute(clone.Binding, payload);
        if (clone.CellData is not null)
            clone.CellData = clone.CellData
                .Select(row => row.Select(cell => Substitute(cell, payload) ?? "").ToArray())
                .ToArray();
        // A value that could not be resolved shows the element's replacement text instead of "{{…}}".
        if (clone.Type != "date" && !string.IsNullOrEmpty(clone.FallbackText) && HasToken(clone.Content))
            clone.Content = clone.FallbackText;
        return clone;
    }

    private static Dictionary<string, object?> ItemValues(object? item)
    {
        if (item is Dictionary<string, object?> nullableDict)
            return new Dictionary<string, object?>(nullableDict, StringComparer.OrdinalIgnoreCase);
        if (item is IReadOnlyDictionary<string, object?> readNullable)
            return new Dictionary<string, object?>(readNullable, StringComparer.OrdinalIgnoreCase);
        if (item is IReadOnlyDictionary<string, object> readDict)
            return readDict.ToDictionary(k => k.Key, v => (object?)v.Value, StringComparer.OrdinalIgnoreCase);
        return new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase) { ["value"] = item };
    }

    // {{path}} or {{path | format}} or {{path | format:argument}}
    private static readonly Regex BindingTokenRegex = new(
        @"\{\{\s*([A-Za-z_][A-Za-z0-9_.]*)\s*(?:\|\s*([A-Za-z]+)\s*(?::\s*([^}]*?))?\s*)?\}\}", RegexOptions.Compiled);

    private static string? Substitute(string? value, IReadOnlyDictionary<string, object?> item)
    {
        if (string.IsNullOrEmpty(value))
            return value;

        var (target, standard) = Languages.Value;
        return BindingTokenRegex.Replace(value, match =>
        {
            var resolved = DesignDataLanguage.Localize(ResolveToken(item, match.Groups[1].Value), target, standard);
            if (resolved is null)
                return match.Value;
            return match.Groups[2].Success
                ? DesignDataLanguage.Format(resolved, match.Groups[2].Value, match.Groups[3].Success ? match.Groups[3].Value : null, target)
                : resolved.ToString() ?? "";
        });
    }

    private static object? ResolveToken(IReadOnlyDictionary<string, object?> item, string key)
    {
        object? current = item;
        foreach (var part in key.Split('.', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            current = current switch
            {
                IReadOnlyDictionary<string, object?> dict when dict.TryGetValue(part, out var value) => value,
                IReadOnlyDictionary<string, object> dict when dict.TryGetValue(part, out var value) => value,
                _ => null
            };
            if (current is null)
                return null;
        }
        return current;
    }
}
