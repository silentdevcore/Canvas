using System.Text;
using System.Text.Json;
using PVAD.Migration.Abstractions;

namespace PVAD.Migration.Pdf.Viewer.Nutrient;

/// <summary>
/// 1-based source lines of the top-level Instant JSON properties and of each entry of their arrays,
/// so findings about an annotation or form field can point at it.
/// </summary>
internal sealed class InstantJsonLineMap
{
    private readonly Dictionary<string, (int Start, int End)> properties = new(StringComparer.Ordinal);
    private readonly Dictionary<string, List<(int Start, int End)>> entries = new(StringComparer.Ordinal);

    public static InstantJsonLineMap Build(string json)
    {
        var map = new InstantJsonLineMap();
        var bytes = Encoding.UTF8.GetBytes(json);
        var newlines = new List<long>();
        for (var index = 0; index < bytes.Length; index++)
            if (bytes[index] == (byte)'\n') newlines.Add(index);
        int LineAt(long offset)
        {
            var found = newlines.BinarySearch(offset);
            return (found >= 0 ? found : ~found) + 1;
        }

        var reader = new Utf8JsonReader(bytes, new JsonReaderOptions { MaxDepth = 64 });
        string? property = null;
        long propertyStart = 0, entryStart = 0;
        try
        {
            while (reader.Read())
            {
                var depth = reader.CurrentDepth;
                switch (reader.TokenType)
                {
                    case JsonTokenType.PropertyName when depth == 1:
                        property = reader.GetString();
                        propertyStart = reader.TokenStartIndex;
                        break;
                    case JsonTokenType.StartObject or JsonTokenType.StartArray when depth == 2 && property is not null:
                        entryStart = reader.TokenStartIndex;
                        break;
                    case JsonTokenType.EndObject or JsonTokenType.EndArray when depth == 2 && property is not null:
                        map.AddEntry(property, LineAt(entryStart), LineAt(reader.TokenStartIndex));
                        break;
                    case JsonTokenType.EndObject or JsonTokenType.EndArray when depth == 1 && property is not null:
                        map.properties.TryAdd(property, (LineAt(propertyStart), LineAt(reader.TokenStartIndex)));
                        property = null;
                        break;
                    case JsonTokenType.String or JsonTokenType.Number or JsonTokenType.True or JsonTokenType.False or JsonTokenType.Null:
                        if (depth == 2 && property is not null) map.AddEntry(property, LineAt(reader.TokenStartIndex), LineAt(reader.TokenStartIndex));
                        else if (depth == 1 && property is not null)
                        {
                            map.properties.TryAdd(property, (LineAt(propertyStart), LineAt(reader.TokenStartIndex)));
                            property = null;
                        }
                        break;
                }
            }
        }
        catch (JsonException)
        {
            // The converter reports invalid JSON itself; lines are best effort.
        }
        return map;
    }

    private void AddEntry(string property, int start, int end)
    {
        if (!entries.TryGetValue(property, out var list)) entries[property] = list = [];
        list.Add((start, end));
    }

    /// <summary>Makes the <paramref name="index"/>-th (0-based) entry of a top-level array the current location.</summary>
    public IDisposable Entry(string property, int index) =>
        entries.TryGetValue(property, out var list) && index >= 0 && index < list.Count
            ? MigrationSourceScope.Enter(list[index].Start, list[index].End)
            : MigrationSourceScope.Enter(0);

    /// <summary>Makes a whole top-level property the current location.</summary>
    public IDisposable Property(string property) =>
        properties.TryGetValue(property, out var lines)
            ? MigrationSourceScope.Enter(lines.Start, lines.End)
            : MigrationSourceScope.Enter(0);
}
