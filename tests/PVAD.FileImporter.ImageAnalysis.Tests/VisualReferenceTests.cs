using SkiaSharp;
using Xunit.Sdk;

namespace PVAD.FileImporter.ImageAnalysis.Tests;

public class VisualReferenceTests
{
    [Fact]
    public void RgbRoundingWithinOneLevel_IsAccepted()
    {
        using var expected = new SKBitmap(1, 1);
        using var actual = new SKBitmap(1, 1);
        expected.SetPixel(0, 0, new SKColor(30, 60, 90));
        actual.SetPixel(0, 0, new SKColor(31, 59, 91));
        VisualReference.AssertMatches(expected, actual);
    }

    [Fact]
    public void MissingOverlayStroke_IsRejected()
    {
        using var expected = new SKBitmap(2, 2);
        using var actual = new SKBitmap(2, 2);
        expected.Erase(SKColors.White); actual.Erase(SKColors.White);
        expected.SetPixel(1, 1, new SKColor(0, 210, 90));
        Assert.ThrowsAny<XunitException>(() => VisualReference.AssertMatches(expected, actual));
    }

    [Fact]
    public void AlphaOrDimensionsChange_IsRejected()
    {
        using var expected = new SKBitmap(1, 1);
        using var actual = new SKBitmap(1, 1);
        expected.SetPixel(0, 0, SKColors.White);
        actual.SetPixel(0, 0, new SKColor(255, 255, 255, 254));
        Assert.ThrowsAny<XunitException>(() => VisualReference.AssertMatches(expected, actual));
        using var resized = new SKBitmap(2, 1);
        Assert.ThrowsAny<XunitException>(() => VisualReference.AssertMatches(expected, resized));
    }
}
