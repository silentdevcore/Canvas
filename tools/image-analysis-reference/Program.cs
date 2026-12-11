using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json;
using SkiaSharp;

if (args.Length == 3 && args[0] == "--compare")
{
    using var expected = SKBitmap.Decode(args[1]);
    using var actual = SKBitmap.Decode(args[2]);
    if (expected.Width != actual.Width || expected.Height != actual.Height)
        throw new InvalidDataException("Dimensions differ.");
    int changed = 0, maxDelta = 0;
    var histogram = new SortedDictionary<int, int>();
    for (int y = 0; y < expected.Height; y++)
        for (int x = 0; x < expected.Width; x++)
        {
            var a = expected.GetPixel(x, y); var b = actual.GetPixel(x, y);
            int delta = new[] {Math.Abs(a.Red-b.Red), Math.Abs(a.Green-b.Green), Math.Abs(a.Blue-b.Blue), Math.Abs(a.Alpha-b.Alpha)}.Max();
            histogram[delta] = histogram.GetValueOrDefault(delta) + 1;
            if (delta > 0) changed++;
            maxDelta = Math.Max(maxDelta, delta);
        }
    Console.WriteLine(JsonSerializer.Serialize(new { expected.Width, expected.Height, changed, maxDelta, histogram }));
    return;
}

// Generate candidates in a separate directory. This never updates approved assets.
if (args.Length != 2 || !OperatingSystem.IsMacOS())
    throw new InvalidOperationException("Use the documented macOS reference environment: <reference-text.zip> <candidate-directory>.");
string output = Path.GetFullPath(args[1]);
Directory.CreateDirectory(output);
var atlas = AtlasBuilder.BuildAtlas();
string atlasPath = Path.Combine(output, "basic-latin-v1.bin.gz");
using (var file = File.Create(atlasPath))
using (var gzip = new GZipStream(file, CompressionLevel.SmallestSize))
using (var writer = new BinaryWriter(gzip))
{
    writer.Write(1);
    writer.Write(atlas.Count);
    foreach (var (ch, variants) in atlas.OrderBy(x => x.Key))
    {
        writer.Write((int)ch);
        writer.Write(variants.Count);
        foreach (var patch in variants)
            foreach (float value in patch)
                writer.Write((byte)Math.Round(value * 255));
    }
}
using var source = ZipFile.OpenRead(args[0]);
foreach (var entry in source.Entries.Where(e => e.FullName.EndsWith(".json", StringComparison.Ordinal)).OrderBy(e => e.FullName))
{
    using var stream = entry.Open();
    var request = JsonSerializer.Deserialize<TextRequest>(stream)!;
    string key = Path.GetFileNameWithoutExtension(entry.FullName);
    using var inputStream = source.GetEntry(key + ".before.png")!.Open();
    using var input = SKBitmap.Decode(inputStream);
    // The capture used RGBA8888; decoder defaults can differ from the input layout.
    using var bitmap = input.Copy(SKColorType.Rgba8888);
    if (Convert.ToHexString(SHA256.HashData(bitmap.Bytes)) != request.InputHash)
        throw new InvalidDataException("Reference input hash differs: " + key);
    using var typeface = SKTypeface.FromFamilyName(request.Family, (SKFontStyleWeight)request.Weight,
        SKFontStyleWidth.Normal, SKFontStyleSlant.Upright);
    using var font = new SKFont(typeface, request.Size);
    using var paint = new SKPaint { Color = new SKColor(request.Color), IsAntialias = request.IsAntialias };
    using (var canvas = new SKCanvas(bitmap))
        canvas.DrawText(request.text, request.x, request.y, font, paint);
    using var image = SKImage.FromBitmap(bitmap);
    using var png = image.Encode(SKEncodedImageFormat.Png, 100);
    File.WriteAllBytes(Path.Combine(output, key + ".png"), png.ToArray());
    using var expectedStream = source.GetEntry(key + ".png")!.Open();
    using var expected = SKBitmap.Decode(expectedStream);
    bool equal = true;
    for (int y = 0; y < bitmap.Height; y++)
        for (int x = 0; x < bitmap.Width; x++)
            equal &= bitmap.GetPixel(x, y) == expected.GetPixel(x, y);
    Console.WriteLine($"{key}: {(equal ? "pixels match" : "CHANGED pixels; review required")}");
}
Console.WriteLine("Candidate atlas SHA256: " + Convert.ToHexString(SHA256.HashData(File.ReadAllBytes(atlasPath))));

internal sealed record TextRequest(string text, float x, float y, string Family, float Size, int Weight,
    uint Color, bool IsAntialias, int Width, int Height, string InputHash);
