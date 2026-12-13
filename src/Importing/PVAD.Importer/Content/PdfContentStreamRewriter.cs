using System.Globalization;
using System.Text;
using PVAD.Importer.Document;
using PVAD.Importer.Graphics;
using PVAD.Importer.Objects;
using PVAD.Licensing;

namespace PVAD.Importer.Content;

public sealed class PdfContentStreamRewriter
{
    public ReadOnlyMemory<byte> Rewrite(PdfPageModel page)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.PdfEditing);
        return RewriteAdmitted(page);
    }

    internal ReadOnlyMemory<byte> RewriteAdmitted(PdfPageModel page)
    {
        PvadLicense.DemandContinuation(PvadLicenseProducts.Importer);
        return RewriteAdmitted(page.GraphicsObjects);
    }

    public ReadOnlyMemory<byte> Rewrite(IEnumerable<PdfGraphicsElement> elements)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.PdfEditing);
        return RewriteAdmitted(elements);
    }

    internal ReadOnlyMemory<byte> RewriteAdmitted(IEnumerable<PdfGraphicsElement> elements)
    {
        PvadLicense.DemandContinuation(PvadLicenseProducts.Importer);
        using var stream = new MemoryStream();
        foreach (var element in elements.Where(element => !element.IsDeleted).OrderBy(element => element.ZOrder))
        {
            WriteElement(stream, element);
        }

        return stream.ToArray();
    }

    private static void WriteElement(Stream stream, PdfGraphicsElement element)
    {
        switch (element)
        {
            case PdfTextElement text:
                WriteTextElement(stream, text);
                break;
            case PdfPathElement path:
                WriteWrappedGraphicsElement(stream, path.Transform, path.ClippingPath, wrappedStream =>
                {
                    WriteColor(wrappedStream, path.FillColor, stroke: false,
                        path.FillColorSpaceResourceName, path.FillPatternResourceName, path.FillPatternComponents);
                    WriteColor(wrappedStream, path.StrokeColor, stroke: true,
                        path.StrokeColorSpaceResourceName, path.StrokePatternResourceName, path.StrokePatternComponents);
                    WriteNumberOperator(wrappedStream, path.LineWidth, "w");
                    WritePathSegments(wrappedStream, path.Segments);
                    WriteOperator(wrappedStream, path.SourceCommand.Operator.Name);
                });
                break;
            case PdfImageElement image:
                WriteWrappedGraphicsElement(stream, image.Transform, image.ClippingPath, wrappedStream =>
                {
                    if (!string.IsNullOrEmpty(image.ResourceName))
                    {
                        WriteName(wrappedStream, image.ResourceName);
                        WriteOperator(wrappedStream, "Do");
                        return;
                    }

                    var inlineImage = image.ReplacementStream ??
                        image.SourceCommand.Operands.FirstOrDefault() as PdfStreamObject;
                    if (inlineImage is not null)
                    {
                        WriteInlineImage(wrappedStream, inlineImage);
                    }
                });
                break;
            case PdfShadingElement shading:
                WriteWrappedGraphicsElement(stream, shading.Transform, shading.ClippingPath, wrappedStream =>
                {
                    WriteName(wrappedStream, shading.ResourceName);
                    WriteOperator(wrappedStream, "sh");
                });
                break;
            case PdfGroupElement group:
                WriteGroup(stream, group);
                break;
        }
    }

    private static void WriteTextElement(Stream stream, PdfTextElement text)
    {
        if (text.ReplacementRuns is { } replacementRuns)
        {
            foreach (var run in replacementRuns)
            {
                // Glyph bytes are already decoded from the source string token. The writer
                // serializes them as a new hexadecimal token below.
                WriteTextRun(stream, text, run.Transform, new PdfString(run.Bytes, IsHex: false));
            }

            return;
        }

        WriteTextRun(stream, text, text.Transform, null);
    }

    private static void WriteTextRun(
        Stream stream,
        PdfTextElement text,
        PdfMatrix transform,
        PdfString? replacement)
    {
        WriteAscii(stream, "BT\n");
        if (!string.IsNullOrEmpty(text.FontResourceName))
        {
            WriteName(stream, text.FontResourceName);
            WriteAscii(stream, " ");
            WriteNumber(stream, text.FontSize);
            WriteOperator(stream, "Tf");
        }

        WriteColor(stream, text.FillColor, stroke: false,
            text.FillColorSpaceResourceName, text.FillPatternResourceName, text.FillPatternComponents);
        WriteColor(stream, text.StrokeColor, stroke: true,
            text.StrokeColorSpaceResourceName, text.StrokePatternResourceName, text.StrokePatternComponents);
        WriteTextState(stream, text);
        WriteMatrixOperator(stream, transform, "Tm");
        if (replacement is not null)
        {
            WriteObject(stream, replacement);
            WriteAscii(stream, " ");
            WriteOperator(stream, "Tj");
        }
        else if (text.Glyphs.Count > 0 && Math.Abs(text.FontSize * text.HorizontalScaling) > 1e-9)
        {
            // Write the original glyph codes, not the decoded text: for a CID font (Identity-H) or a simple font with
            // its own encoding, re-encoding the Unicode text selects different glyphs. Gaps the source made with TJ
            // numbers come back as TJ numbers, so every glyph keeps its position.
            WriteGlyphArray(stream, text);
            WriteOperator(stream, "TJ");
        }
        else
        {
            WriteString(stream, text.Text);
            WriteOperator(stream, "Tj");
        }

        WriteAscii(stream, "ET\n");
    }

    private static void WriteTextState(Stream stream, PdfTextElement text)
    {
        WriteNumber(stream, text.CharacterSpacing);
        WriteOperator(stream, "Tc");
        WriteNumber(stream, text.WordSpacing);
        WriteOperator(stream, "Tw");
        WriteNumber(stream, text.HorizontalScaling * 100);
        WriteOperator(stream, "Tz");
    }

    private static void WriteGlyphArray(Stream stream, PdfTextElement text)
    {
        var scale = text.FontSize * text.HorizontalScaling;
        var expected = 0d;
        var pending = new List<byte>();
        WriteAscii(stream, "[");
        foreach (var glyph in text.Glyphs)
        {
            var gap = glyph.Offset - expected;
            if (Math.Abs(gap) > 1e-6)
            {
                FlushGlyphBytes(stream, pending);
                WriteNumber(stream, -gap / scale * 1000);
            }

            pending.AddRange(glyph.Bytes.ToArray());
            expected = glyph.Offset + glyph.Advance;
        }

        FlushGlyphBytes(stream, pending);
        WriteAscii(stream, "] ");
    }

    private static void FlushGlyphBytes(Stream stream, List<byte> pending)
    {
        if (pending.Count == 0)
        {
            return;
        }

        WriteAscii(stream, "<");
        foreach (var value in pending)
        {
            WriteAscii(stream, value.ToString("X2", CultureInfo.InvariantCulture));
        }

        WriteAscii(stream, "> ");
        pending.Clear();
    }

    private static void WriteGroup(Stream stream, PdfGroupElement group)
    {
        if (group.IsCompatibilitySection)
        {
            WriteOperator(stream, "BX");
            foreach (var child in group.Children.Where(child => !child.IsDeleted).OrderBy(child => child.ZOrder))
            {
                WriteElement(stream, child);
            }

            WriteOperator(stream, "EX");
            return;
        }

        if (!string.IsNullOrEmpty(group.MarkedContentTag))
        {
            WriteName(stream, group.MarkedContentTag);
            if (group.Children.Count == 0)
            {
                if (group.Properties is not null)
                {
                    WriteAscii(stream, " ");
                    WriteObject(stream, group.Properties);
                    WriteOperator(stream, "DP");
                }
                else
                {
                    WriteOperator(stream, "MP");
                }

                return;
            }

            if (group.Properties is not null)
            {
                WriteAscii(stream, " ");
                WriteObject(stream, group.Properties);
                WriteOperator(stream, "BDC");
            }
            else
            {
                WriteOperator(stream, "BMC");
            }

            foreach (var child in group.Children.Where(child => !child.IsDeleted).OrderBy(child => child.ZOrder))
            {
                WriteElement(stream, child);
            }

            WriteOperator(stream, "EMC");
            return;
        }

        foreach (var child in group.Children.Where(child => !child.IsDeleted).OrderBy(child => child.ZOrder))
        {
            WriteElement(stream, child);
        }
    }

    private static void WriteWrappedGraphicsElement(Stream stream, PdfMatrix transform, PdfClippingPath? clippingPath, Action<Stream> writer)
    {
        WriteOperator(stream, "q");
        WriteMatrixOperator(stream, transform, "cm");
        if (clippingPath is not null)
        {
            WritePathSegments(stream, clippingPath.Segments);
            WriteOperator(stream, clippingPath.UsesEvenOddRule ? "W*" : "W");
            WriteOperator(stream, "n");
        }

        writer(stream);
        WriteOperator(stream, "Q");
    }

    private static void WriteInlineImage(Stream stream, PdfStreamObject inlineImage)
    {
        WriteAscii(stream, "BI\n");
        foreach (var entry in inlineImage.Dictionary.Values)
        {
            WriteName(stream, entry.Key);
            WriteAscii(stream, " ");
            WriteObject(stream, entry.Value);
            WriteAscii(stream, "\n");
        }

        WriteAscii(stream, "ID\n");
        stream.Write(inlineImage.EncodedBytes.Span);
        WriteAscii(stream, "\nEI\n");
    }

    private static void WritePathSegments(Stream stream, IReadOnlyList<PdfPathSegment> segments)
    {
        foreach (var segment in segments)
        {
            switch (segment)
            {
                case MoveToSegment moveTo:
                    WritePointOperator(stream, moveTo.Point, "m");
                    break;
                case LineToSegment lineTo:
                    WritePointOperator(stream, lineTo.Point, "l");
                    break;
                case CurveToSegment curveTo:
                    WriteNumber(stream, curveTo.Control1.X);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, curveTo.Control1.Y);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, curveTo.Control2.X);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, curveTo.Control2.Y);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, curveTo.End.X);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, curveTo.End.Y);
                    WriteOperator(stream, "c");
                    break;
                case ClosePathSegment:
                    WriteOperator(stream, "h");
                    break;
                case RectangleSegment rectangle:
                    WriteNumber(stream, rectangle.Rectangle.X);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, rectangle.Rectangle.Y);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, rectangle.Rectangle.Width);
                    WriteAscii(stream, " ");
                    WriteNumber(stream, rectangle.Rectangle.Height);
                    WriteOperator(stream, "re");
                    break;
            }
        }
    }

    private static void WriteColor(
        Stream stream,
        PdfColor color,
        bool stroke,
        string? colorSpaceResourceName,
        string? patternResourceName,
        IReadOnlyList<double> patternComponents)
    {
        if (color.ColorSpace == PdfColorSpace.Pattern && !string.IsNullOrEmpty(patternResourceName))
        {
            WriteName(stream, string.IsNullOrEmpty(colorSpaceResourceName) ? "Pattern" : colorSpaceResourceName);
            WriteOperator(stream, stroke ? "CS" : "cs");
            foreach (var component in patternComponents)
            {
                WriteNumber(stream, component);
                WriteAscii(stream, " ");
            }

            WriteName(stream, patternResourceName);
            WriteOperator(stream, stroke ? "SCN" : "scn");
            return;
        }

        switch (color.ColorSpace)
        {
            case PdfColorSpace.DeviceGray:
                WriteNumberOperator(stream, color.C1, stroke ? "G" : "g");
                break;
            case PdfColorSpace.DeviceRgb:
                WriteNumbersOperator(stream, [color.C1, color.C2, color.C3], stroke ? "RG" : "rg");
                break;
            case PdfColorSpace.DeviceCmyk:
                WriteNumbersOperator(stream, [color.C1, color.C2, color.C3, color.C4], stroke ? "K" : "k");
                break;
            default:
                WriteName(stream, ColorSpaceName(color.ColorSpace));
                WriteOperator(stream, stroke ? "CS" : "cs");
                WriteNumbersOperator(stream, [color.C1, color.C2, color.C3, color.C4], stroke ? "SCN" : "scn");
                break;
        }
    }

    private static string ColorSpaceName(PdfColorSpace colorSpace)
    {
        return colorSpace switch
        {
            PdfColorSpace.Pattern => "Pattern",
            PdfColorSpace.Indexed => "Indexed",
            PdfColorSpace.IccBased => "ICCBased",
            PdfColorSpace.Separation => "Separation",
            PdfColorSpace.DeviceN => "DeviceN",
            _ => "DeviceGray"
        };
    }

    private static void WriteMatrixOperator(Stream stream, PdfMatrix matrix, string operatorName)
    {
        WriteNumbersOperator(stream, [matrix.A, matrix.B, matrix.C, matrix.D, matrix.E, matrix.F], operatorName);
    }

    private static void WritePointOperator(Stream stream, PdfPoint point, string operatorName)
    {
        WriteNumbersOperator(stream, [point.X, point.Y], operatorName);
    }

    private static void WriteNumberOperator(Stream stream, double value, string operatorName)
    {
        WriteNumber(stream, value);
        WriteOperator(stream, operatorName);
    }

    private static void WriteNumbersOperator(Stream stream, IReadOnlyList<double> values, string operatorName)
    {
        for (var index = 0; index < values.Count; index++)
        {
            if (index > 0)
            {
                WriteAscii(stream, " ");
            }

            WriteNumber(stream, values[index]);
        }

        WriteOperator(stream, operatorName);
    }

    private static void WriteString(Stream stream, string value)
    {
        WriteAscii(stream, "<");
        foreach (var current in GetStringBytes(value))
        {
            WriteAscii(stream, current.ToString("X2", CultureInfo.InvariantCulture));
        }

        WriteAscii(stream, "> ");
    }

    private static byte[] GetStringBytes(string value)
    {
        if (value.All(character => character <= byte.MaxValue))
        {
            return Encoding.Latin1.GetBytes(value);
        }

        var unicodeBytes = Encoding.BigEndianUnicode.GetBytes(value);
        return [0xFE, 0xFF, .. unicodeBytes];
    }

    private static void WriteObject(Stream stream, PdfObject value)
    {
        switch (value)
        {
            case PdfName name:
                WriteName(stream, name.Value);
                break;
            case PdfInteger integer:
                WriteAscii(stream, integer.Value.ToString(CultureInfo.InvariantCulture));
                break;
            case PdfNumber number:
                WriteNumber(stream, number.Value);
                break;
            case PdfString text:
                WriteAscii(stream, "<");
                foreach (var current in text.GetDecodedBytes().Span)
                {
                    WriteAscii(stream, current.ToString("X2", CultureInfo.InvariantCulture));
                }

                WriteAscii(stream, ">");
                break;
            case PdfBoolean boolean:
                WriteAscii(stream, boolean.Value ? "true" : "false");
                break;
            case PdfNull:
                WriteAscii(stream, "null");
                break;
            case PdfReference reference:
                WriteAscii(stream, $"{reference.Id.Number} {reference.Id.Generation} R");
                break;
            case PdfArray array:
                WriteAscii(stream, "[");
                for (var index = 0; index < array.Items.Count; index++)
                {
                    if (index > 0)
                    {
                        WriteAscii(stream, " ");
                    }

                    WriteObject(stream, array.Items[index]);
                }

                WriteAscii(stream, "]");
                break;
            case PdfDictionary dictionary:
                WriteAscii(stream, "<<");
                foreach (var entry in dictionary.Values)
                {
                    WriteAscii(stream, " ");
                    WriteName(stream, entry.Key);
                    WriteAscii(stream, " ");
                    WriteObject(stream, entry.Value);
                }

                WriteAscii(stream, " >>");
                break;
        }
    }

    private static void WriteName(Stream stream, string name)
    {
        WriteAscii(stream, "/");
        WriteAscii(stream, name);
    }

    private static void WriteNumber(Stream stream, double value)
    {
        var text = value.ToString("0.###", CultureInfo.InvariantCulture);
        WriteAscii(stream, text);
    }

    private static void WriteOperator(Stream stream, string operatorName)
    {
        WriteAscii(stream, " ");
        WriteAscii(stream, operatorName);
        WriteAscii(stream, "\n");
    }

    private static void WriteAscii(Stream stream, string value)
    {
        var bytes = Encoding.ASCII.GetBytes(value);
        stream.Write(bytes, 0, bytes.Length);
    }
}
