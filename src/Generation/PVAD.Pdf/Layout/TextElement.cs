using System.Text;

namespace PVAD.Pdf.Layout;

internal sealed record TextElement(
    string Text,
    double X,
    double Y,
    double FontSize,
    PdfStandardFont Font,
    PdfEmbeddedFont? EmbeddedFont = null,
    string? Language = null,
    string? TextDirection = null,
    double WordSpacing = 0,
    IPdfColor? FillColor = null,
    double RotationDegrees = 0,
    bool Underline = false,
    bool Strikethrough = false,
    double CharacterSpacing = 0,
    double HorizontalScalingPercent = 100,
    double Opacity = 1) : PdfPageElement
{
    internal IEnumerable<PdfEmbeddedFont> UsedEmbeddedFonts()
    {
        if (EmbeddedFont is not { } font)
            yield break;
        yield return font;
        if (font.FallbackFont is { } fallback && font.IsRtlCapable
            && font.Shape(Text).Any(glyph => ReferenceEquals(glyph.Font, fallback)))
            yield return fallback;
    }

    internal bool HasMissingGlyphs() => EmbeddedFont is { } font &&
        (font.IsRtlCapable
            ? font.Shape(Text).Any(glyph => glyph.Id == 0)
            : Text.EnumerateRunes().Any(rune => font.GetGlyphId(rune.Value) == 0));
}
