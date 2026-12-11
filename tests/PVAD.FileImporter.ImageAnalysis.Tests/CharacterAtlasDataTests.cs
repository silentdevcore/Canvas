using System.IO.Compression;
using PVAD.FileImporter.ImageAnalysis.Templates;

namespace PVAD.FileImporter.ImageAnalysis.Tests;

public class CharacterAtlasDataTests
{
    private static MemoryStream ModelBytes()
    {
        using var resource = typeof(CharacterTemplates).Assembly.GetManifestResourceStream("PVAD.ImageAnalysis.basic-latin-v1.bin.gz")!;
        using var gzip = new GZipStream(resource, CompressionMode.Decompress);
        var bytes = new MemoryStream();
        gzip.CopyTo(bytes);
        bytes.Position = 0;
        return bytes;
    }

    [Fact]
    public void PackagedModel_CoversPrintableAsciiWithNormalizedPatches()
    {
        using var bytes = ModelBytes();
        var atlas = CharacterTemplates.ReadAtlas(bytes);
        Assert.Equal(Enumerable.Range(32, 95).Select(x => (char)x), atlas.Keys);
        Assert.All(atlas.Values, variants => Assert.All(variants, patch =>
        {
            Assert.Equal(32 * 32, patch.Length);
            Assert.All(patch, value => Assert.InRange(value, 0f, 1f));
        }));
    }

    [Theory]
    [InlineData(0, 95, 32, 1)]
    [InlineData(1, 94, 32, 1)]
    [InlineData(1, 95, 33, 1)]
    [InlineData(1, 95, 32, 16)]
    public void ReadAtlas_RejectsInvalidFormat(int version, int count, int code, int variants)
    {
        using var bytes = new MemoryStream();
        using (var writer = new BinaryWriter(bytes, System.Text.Encoding.UTF8, leaveOpen: true))
        {
            writer.Write(version); writer.Write(count); writer.Write(code); writer.Write(variants);
        }
        bytes.Position = 0;
        Assert.Throws<InvalidDataException>(() => CharacterTemplates.ReadAtlas(bytes));
    }

    [Fact]
    public void ReadAtlas_RejectsTruncationAndTrailingData()
    {
        using var bytes = ModelBytes();
        bytes.SetLength(bytes.Length - 1);
        Assert.Throws<EndOfStreamException>(() => CharacterTemplates.ReadAtlas(bytes));
        using var extra = ModelBytes();
        extra.Position = extra.Length;
        extra.WriteByte(1);
        extra.Position = 0;
        Assert.Throws<InvalidDataException>(() => CharacterTemplates.ReadAtlas(extra));
    }
}
