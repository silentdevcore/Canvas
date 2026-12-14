using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace PVAD.Infrastructure.Spreadsheet;

/// <summary>
/// Turns a cell value into the text a sheet shows, independent of the machine's culture (W18). Numbers use the
/// invariant culture; without a number format they show like Excel's "General" (at most 15 significant digits, so
/// binary noise such as 330.21999999999997 shows as 330.22). Simple Excel number formats are applied: <c>0</c>,
/// <c>0.00</c>, <c>#,##0</c>, <c>#,##0.00</c>, percentages such as <c>0%</c> or <c>0.0%</c>, with optional literal
/// text before or after (for example <c>"€ "#,##0.00</c> or <c>0.00 "kg"</c>). Other formats (dates, fractions,
/// scientific notation, conditions, colours) fall back to "General".
/// </summary>
internal static partial class SpreadsheetCellText
{
    public static string Format(object? value, string? numberFormat = null)
    {
        var number = AsNumber(value);
        if (number is null) return Text(value);
        if (!string.IsNullOrWhiteSpace(numberFormat) && TryApply(number.Value, numberFormat, out var formatted)) return formatted;
        return General(number.Value);
    }

    private static string General(double value)
    {
        if (double.IsNaN(value) || double.IsInfinity(value)) return value.ToString(CultureInfo.InvariantCulture);
        return value.ToString("G15", CultureInfo.InvariantCulture);
    }

    private static bool TryApply(double value, string format, out string text)
    {
        text = "";
        // Only the first section (positive numbers) is used; a minus sign is added for negative values.
        var section = format.Split(';')[0].Trim();
        if (section.Equals("General", StringComparison.OrdinalIgnoreCase)) { text = General(value); return true; }
        var match = SimpleFormat().Match(section);
        if (!match.Success) return false;
        if (!TryLiteral(match.Groups["pre"].Value, out var pre) || !TryLiteral(match.Groups["post"].Value, out var post)) return false;
        var percent = match.Groups["pct"].Success;
        var decimals = match.Groups["dec"].Value.Length;
        var grouped = match.Groups["int"].Value.StartsWith("#,", StringComparison.Ordinal);
        var shown = percent ? value * 100 : value;
        var body = Math.Abs(shown).ToString((grouped ? "#,##0" : "0") + (decimals > 0 ? "." + new string('0', decimals) : ""), CultureInfo.InvariantCulture);
        var negative = shown < 0 && body.Any(ch => ch is >= '1' and <= '9');
        text = (negative ? "-" : "") + pre + body + (percent ? "%" : "") + post;
        return true;
    }

    // Literal parts: quoted text, escaped characters and the usual currency signs and spaces.
    private static bool TryLiteral(string part, out string literal)
    {
        var builder = new StringBuilder();
        for (var i = 0; i < part.Length; i++)
        {
            var ch = part[i];
            if (ch == '"')
            {
                var end = part.IndexOf('"', i + 1);
                if (end < 0) { literal = ""; return false; }
                builder.Append(part, i + 1, end - i - 1);
                i = end;
            }
            else if (ch == '\\' && i + 1 < part.Length) builder.Append(part[++i]);
            else if (ch is ' ' or '$' or '€' or '£' or '¥' or '-' or '+' or '(' or ')' or ':' or '/') builder.Append(ch);
            else { literal = ""; return false; }
        }
        literal = builder.ToString();
        return true;
    }

    private static double? AsNumber(object? value) => value switch
    {
        null or bool or string => null,
        JsonElement { ValueKind: JsonValueKind.Number } je => je.GetDouble(),
        JsonElement => null,
        double d => d,
        float f => double.Parse(f.ToString("R", CultureInfo.InvariantCulture), CultureInfo.InvariantCulture),
        decimal m => (double)m,
        byte or sbyte or short or ushort or int or uint or long or ulong => System.Convert.ToDouble(value, CultureInfo.InvariantCulture),
        _ => null,
    };

    private static string Text(object? value) => value switch
    {
        null => "",
        JsonElement je => je.ValueKind switch
        {
            JsonValueKind.Null or JsonValueKind.Undefined => "",
            JsonValueKind.String => je.GetString() ?? "",
            _ => je.ToString(),
        },
        IFormattable formattable => formattable.ToString(null, CultureInfo.InvariantCulture),
        _ => value.ToString() ?? "",
    };

    [GeneratedRegex(@"^(?<pre>[^#0.%]*?)(?<int>#,##0|0)(?:\.(?<dec>0+))?(?<pct>%)?(?<post>[^#0.%]*)$")]
    private static partial Regex SimpleFormat();
}
