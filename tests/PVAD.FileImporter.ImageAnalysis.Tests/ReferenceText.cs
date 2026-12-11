using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json;
using SkiaSharp;

namespace PVAD.FileImporter.ImageAnalysis.Tests;

// OCR assertions use fixed input pixels. Installed fonts must not change the test input.
// There is deliberately no runtime capture/update mode; see tools/image-analysis-reference.
internal static class ReferenceText
{
    internal sealed record FontSpec(string Family, float Size, SKFontStyleWeight Weight) : IDisposable
    {
        public void Dispose() { }
    }

    private static readonly Lazy<IReadOnlyDictionary<string, byte[]>> Images = new(() =>
    {
        using var archive = ZipFile.OpenRead(Path.Combine(AppContext.BaseDirectory, "Fixtures", "reference-text-v1.zip"));
        return archive.Entries
            .Where(e => e.FullName.EndsWith(".png", StringComparison.Ordinal) && !e.FullName.EndsWith(".before.png", StringComparison.Ordinal))
            .ToDictionary(e => Path.GetFileNameWithoutExtension(e.FullName), e =>
            {
                using var stream = e.Open();
                using var buffer = new MemoryStream();
                stream.CopyTo(buffer);
                return buffer.ToArray();
            }, StringComparer.Ordinal);
    });

    internal static FontSpec Font(string family, float size, SKFontStyleWeight weight = SKFontStyleWeight.Normal)
        => new(family, size, weight);

    internal static void Draw(SKBitmap bitmap, string text, float x, float y, FontSpec font, SKPaint paint)
    {
        var request = new { text, x, y, font.Family, font.Size, Weight = (int)font.Weight,
            Color = (uint)paint.Color, paint.IsAntialias, bitmap.Width, bitmap.Height,
            InputHash = Convert.ToHexString(SHA256.HashData(bitmap.Bytes)) };
        string json = JsonSerializer.Serialize(request);
        string key = Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(json))).ToLowerInvariant();
        Assert.True(Images.Value.TryGetValue(key, out var bytes), $"Missing reference text fixture: {key} ({json}).");
        using var reference = SKBitmap.Decode(bytes!);
        Assert.NotNull(reference);
        Assert.Equal(bitmap.Width, reference.Width);
        Assert.Equal(bitmap.Height, reference.Height);
        using var destination = new SKCanvas(bitmap);
        destination.DrawBitmap(reference, 0, 0);
        destination.Flush();
    }
}
