// Mail merge with PVADE: one PDF letter per row of a CSV file.
// This program is the "Mail merge pattern" code package on the Try PVADE site; the ten letters on the site are
// exactly what it produces from letters.csv. All names, companies and addresses are fictitious.
//
// Usage: dotnet run -- <letters.csv> <output directory>
// Requires a PVADE license file; its path is read from PVAD_NATIVE_LICENSE_PATH.

using System.Globalization;
using PVAD.Licensing;
using PVAD.Pdf;

if (args.Length != 2)
{
    Console.Error.WriteLine("Usage: PVAD.DemoMailMerge <letters.csv> <output directory>");
    return 64;
}
var licensePath = Environment.GetEnvironmentVariable("PVAD_NATIVE_LICENSE_PATH");
if (string.IsNullOrWhiteSpace(licensePath) || !File.Exists(licensePath))
{
    Console.Error.WriteLine("Set PVAD_NATIVE_LICENSE_PATH to your PVADE license file.");
    return 78;
}
PvadLicense.LoadFromFile(licensePath);

var output = Path.GetFullPath(args[1]);
Directory.CreateDirectory(output);
var fonts = Path.Combine(AppContext.BaseDirectory, "fonts");

// demo-excerpt:mailmerge
var rows = Letters.Read(args[0]).ToList();
foreach (var row in rows)
{
    var file = $"letter-{row.Number:00}.pdf";
    Letters.Render(row, rows.Count, fonts).Save(Path.Combine(output, file), Letters.SaveOptions);
    Console.WriteLine(file);
}
// end-excerpt
return 0;

sealed record LetterRow(int Number, string Name, string Company, string Street, string City, string Event, DateOnly Date, decimal Amount);

static class Letters
{
    // Fixed metadata keeps the output reproducible from the same input.
    static readonly DateTimeOffset Stamp = new(2026, 12, 1, 0, 0, 0, TimeSpan.Zero);
    static readonly CultureInfo English = CultureInfo.GetCultureInfo("en-GB");
    static readonly PdfColor Muted = PdfColor.FromRgb(90, 99, 115);
    static readonly PdfColor Accent = PdfColor.FromRgb(6, 45, 85);
    public static readonly PdfSaveOptions SaveOptions = new() { CompressContentStreams = true };

    /// <summary>Reads a simple CSV file: a header line, comma-separated values, no quoted commas.</summary>
    public static IEnumerable<LetterRow> Read(string path)
    {
        var lines = File.ReadAllLines(path).Where(line => line.Length > 0).ToList();
        var header = lines[0].Split(',');
        int At(string name) => Array.IndexOf(header, name) is var index and >= 0 ? index : throw new InvalidDataException($"Column {name} is missing.");
        foreach (var line in lines.Skip(1))
        {
            var cells = line.Split(',');
            yield return new LetterRow(int.Parse(cells[At("number")], CultureInfo.InvariantCulture), cells[At("name")], cells[At("company")],
                cells[At("street")], cells[At("city")], cells[At("event")],
                DateOnly.ParseExact(cells[At("date")], "yyyy-MM-dd", CultureInfo.InvariantCulture),
                decimal.Parse(cells[At("amount")], CultureInfo.InvariantCulture));
        }
    }

    public static PdfDocument Render(LetterRow row, int count, string fonts)
    {
        var document = PVAD.Generator.Pdf.CreateDocument();
        document.FontLoader = new PdfFontLoader(fonts);
        document.Info.Title = $"Booking confirmation {row.Number:00}";
        document.Info.Creator = "PVADE demo samples";
        document.Info.CreationDate = Stamp;
        document.Info.ModificationDate = Stamp;

        PdfParagraphOptions Text(double size = 11, bool bold = false, PdfColor? color = null) =>
            new() { FontSize = size, Bold = bold, FillColor = color, Language = "en" };
        var flow = document.CreateFlow(new PdfFlowOptions { MarginTop = 64, MarginBottom = 64 });
        flow.AddTextLine("Example Event Venue Ltd.", new PdfDrawTextOptions { FontSize = 16, Bold = true, FillColor = Accent, Language = "en" });
        flow.AddParagraph("1 Sample Street · 10115 Berlin · Germany", Text(9, color: Muted));
        flow.AddParagraph($"{row.Name}\n{row.Company}\n{row.Street}\n{row.City}", Text());
        flow.AddParagraph($"Berlin, {row.Date.AddDays(-14).ToString("d MMMM yyyy", English)}", Text(10, color: Muted));
        flow.AddParagraph($"Booking confirmation: {row.Event}", Text(13, bold: true));
        flow.AddParagraph($"Dear {row.Name},", Text());
        flow.AddParagraph($"thank you for booking with us. We confirm your {row.Event.ToLowerInvariant()} on "
            + $"{row.Date.ToString("dddd, d MMMM yyyy", English)}. The agreed amount is {row.Amount.ToString("N2", English)} EUR, "
            + "payable within 30 days of the event.", Text());
        flow.AddParagraph("If anything changes, simply reply to this letter. We look forward to welcoming you.", Text());
        flow.AddParagraph("Kind regards\nThe events team", Text());
        flow.AddParagraph($"Sample file – fictitious data, not a real letter · Letter {row.Number} of {count}", Text(8, color: Muted));
        return document;
    }
}
