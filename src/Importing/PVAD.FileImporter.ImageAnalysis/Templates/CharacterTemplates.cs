using PVAD.Licensing;
using System.IO.Compression;

namespace PVAD.FileImporter.ImageAnalysis.Templates;

/// <summary>
/// Built-in character template atlas for NCC-based character recognition.
/// Templates are 32×32 normalised float arrays (0=black, 1=white).
/// They are loaded from the checked-in reference atlas, independently of
/// installed fonts and platform font substitution.
/// </summary>
public static class CharacterTemplates
{
    private const int TemplateSize = 32;
    private const double NonPrimaryVariantScorePenalty = 0.05;
    public const string ProfileId = "builtin-basic-latin-reference-atlas-v2";

    private static readonly Lazy<Dictionary<char, IReadOnlyList<float[]>>> _atlas =
        new(LoadAtlas, isThreadSafe: true);

    /// <summary>
    /// Finds the best matching character for the given 32×32 normalised float patch.
    /// Returns the character and its NCC score (0–1).
    /// </summary>
    public static (char ch, double score) Match(float[] patch)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.ImageAnalysis);
        return MatchCore(patch);
    }

    internal static (char ch, double score) MatchCore(float[] patch)
    {
        PvadLicense.DemandContinuation(PvadLicenseProducts.Importer);
        var best = MatchTopCore(patch, 1).FirstOrDefault();
        return best == default ? ('?', 0) : best;
    }

    public static IReadOnlyList<(char ch, double score)> MatchTop(float[] patch, int count)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.ImageAnalysis);
        return MatchTopCore(patch, count);
    }

    internal static IReadOnlyList<(char ch, double score)> MatchTopCore(float[] patch, int count)
    {
        PvadLicense.DemandContinuation(PvadLicenseProducts.Importer);
        var atlas = _atlas.Value;

        return atlas
            .Select(kv => (
                ch: kv.Key,
                score: BestAdjustedScore(kv.Key, patch, kv.Value)))
            .OrderByDescending(m => m.score)
            .Take(Math.Max(1, count))
            .ToList();
    }

    public static bool TryGetTemplate(char ch, out float[] template)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.ImageAnalysis);
        return TryGetTemplateCore(ch, out template);
    }

    internal static bool TryGetTemplateCore(char ch, out float[] template)
    {
        PvadLicense.DemandContinuation(PvadLicenseProducts.Importer);
        if (_atlas.Value.TryGetValue(ch, out var templates) && templates.Count > 0)
        {
            template = templates[0];
            return true;
        }

        template = [];
        return false;
    }

    public static bool TryGetBestTemplate(char ch, float[] patch, out float[] template, out double score)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.ImageAnalysis);
        return TryGetBestTemplateCore(ch, patch, out template, out score);
    }

    internal static bool TryGetBestTemplateCore(char ch, float[] patch, out float[] template, out double score)
    {
        PvadLicense.DemandContinuation(PvadLicenseProducts.Importer);
        template = [];
        score = 0;

        if (!_atlas.Value.TryGetValue(ch, out var templates) || templates.Count == 0)
            return false;

        foreach (var candidate in templates)
        {
            double candidateScore = NormalizedCrossCorrelation(patch, candidate);
            if (candidateScore <= score)
                continue;

            template = candidate;
            score = candidateScore;
        }

        return template.Length > 0;
    }

    private static Dictionary<char, IReadOnlyList<float[]>> LoadAtlas()
    {
        using var resource = typeof(CharacterTemplates).Assembly.GetManifestResourceStream(
            "PVAD.ImageAnalysis.basic-latin-v1.bin.gz")
            ?? throw new InvalidDataException("Missing built-in glyph atlas.");
        using var gzip = new GZipStream(resource, CompressionMode.Decompress);
        return ReadAtlas(gzip);
    }

    internal static Dictionary<char, IReadOnlyList<float[]>> ReadAtlas(Stream stream)
    {
        using var reader = new BinaryReader(stream, System.Text.Encoding.UTF8, leaveOpen: true);
        if (reader.ReadInt32() != 1 || reader.ReadInt32() != 95)
            throw new InvalidDataException("Unsupported glyph atlas format.");
        var atlas = new Dictionary<char, IReadOnlyList<float[]>>(95);
        for (int code = 32; code <= 126; code++)
        {
            if (reader.ReadInt32() != code)
                throw new InvalidDataException("Glyph atlas character sequence is invalid.");
            int count = reader.ReadInt32();
            if (count is < 1 or > 15)
                throw new InvalidDataException("Glyph atlas variant count is invalid.");
            var variants = new List<float[]>(count);
            for (int i = 0; i < count; i++)
            {
                var patch = new float[TemplateSize * TemplateSize];
                for (int pixel = 0; pixel < patch.Length; pixel++)
                    patch[pixel] = reader.ReadByte() / 255f;
                variants.Add(patch);
            }
            atlas.Add((char)code, variants);
        }
        if (stream.ReadByte() != -1)
            throw new InvalidDataException("Unexpected glyph atlas trailing data.");
        return atlas;
    }

    private static double BestAdjustedScore(char ch, float[] patch, IReadOnlyList<float[]> templates)
    {
        double best = double.NegativeInfinity;
        for (int i = 0; i < templates.Count; i++)
        {
            double score = NormalizedCrossCorrelation(patch, templates[i]);
            if (i > 0)
                score -= VariantScorePenalty(ch);

            best = Math.Max(best, score);
        }

        return best;
    }

    private static double VariantScorePenalty(char ch) =>
        "lI1|Tt".Contains(ch) ? 0.10 : NonPrimaryVariantScorePenalty;

    // ── NCC ───────────────────────────────────────────────────────────────────

    /// <summary>
    /// Normalised cross-correlation between two float arrays of equal length.
    /// Returns a value in [–1, 1]; 1 = perfect match.
    /// </summary>
    public static double NormalizedCrossCorrelation(float[] a, float[] b)
    {
        if (a.Length != b.Length) return 0;
        int n = a.Length;

        double meanA = 0, meanB = 0;
        for (int i = 0; i < n; i++) { meanA += a[i]; meanB += b[i]; }
        meanA /= n; meanB /= n;

        double num = 0, denA = 0, denB = 0;
        for (int i = 0; i < n; i++)
        {
            double da = a[i] - meanA;
            double db = b[i] - meanB;
            num  += da * db;
            denA += da * da;
            denB += db * db;
        }

        double denom = Math.Sqrt(denA * denB);
        return denom < 1e-9 ? 0 : num / denom;
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

}
