using SkiaSharp;

namespace PVAD.FileImporter.ImageAnalysis.Tests;

internal static class VisualReference
{
    internal static void AssertMatches(SKBitmap expected, SKBitmap actual)
    {
        Assert.Equal(expected.Width, actual.Width);
        Assert.Equal(expected.Height, actual.Height);
        for (int y = 0; y < expected.Height; y++)
            for (int x = 0; x < expected.Width; x++)
            {
                var a = expected.GetPixel(x, y);
                var b = actual.GetPixel(x, y);
                // Skia's x64/ARM blend paths differ by at most one RGB level.
                // Alpha, dimensions and pixel coordinates remain exact.
                Assert.True(a.Alpha == b.Alpha && Math.Abs(a.Red - b.Red) <= 1 &&
                    Math.Abs(a.Green - b.Green) <= 1 && Math.Abs(a.Blue - b.Blue) <= 1,
                    $"Overlay pixel ({x}, {y}): expected {a}, got {b} (RGB tolerance 1/255).");
            }
    }
}
