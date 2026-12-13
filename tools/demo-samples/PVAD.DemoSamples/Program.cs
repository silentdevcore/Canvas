// Generates the "Try PVADE" sample PDFs from the JSON files in ../input.
// This program is also the downloadable code package: the PDFs on the demo
// site are exactly what this code produces from those inputs.
//
// Usage: dotnet run -- <input directory> <output directory>
// Requires a PVADE license file; its path is read from PVAD_NATIVE_LICENSE_PATH.

using System.Globalization;
using System.Text.Json;
using PVAD.Licensing;
using PVAD.Pdf;

if (args.Length != 2)
{
    Console.Error.WriteLine("Usage: PVAD.DemoSamples <input directory> <output directory>");
    return 64;
}

var licensePath = Environment.GetEnvironmentVariable("PVAD_NATIVE_LICENSE_PATH");
if (string.IsNullOrWhiteSpace(licensePath) || !File.Exists(licensePath))
{
    Console.Error.WriteLine("Set PVAD_NATIVE_LICENSE_PATH to your PVADE license file.");
    return 78;
}
PvadLicense.LoadFromFile(licensePath);

var input = Path.GetFullPath(args[0]);
var output = Path.GetFullPath(args[1]);
Directory.CreateDirectory(output);
var fonts = Path.Combine(AppContext.BaseDirectory, "fonts");
var json = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
T Read<T>(string name) => JsonSerializer.Deserialize<T>(File.ReadAllText(Path.Combine(input, name)), json)
    ?? throw new InvalidDataException($"{name} is empty.");

foreach (var language in new[] { "en", "de", "ar" })
{
    var file = $"invoice.{language}.pdf";
    Samples.Invoice(Read<InvoiceInput>($"invoice.{language}.json"), fonts).Save(Path.Combine(output, file), Samples.SaveOptions);
    Console.WriteLine(file);
}
var report = Read<ReportInput>("report.json");
foreach (var dataset in report.Datasets.Keys)
{
    foreach (var (scope, rows) in report.Scopes)
    {
        var file = $"report.{dataset}.{scope}.pdf";
        Samples.Report(report, dataset, rows, fonts).Save(Path.Combine(output, file), Samples.SaveOptions);
        Console.WriteLine(file);
    }
}
Samples.Form(Read<FormInput>("form.json"), fonts).Save(Path.Combine(output, "form.pdf"), Samples.SaveOptions);
Console.WriteLine("form.pdf");
return 0;

static class Samples
{
    // Fixed metadata keeps the output reproducible from the same input.
    static readonly DateTimeOffset Stamp = new(2026, 12, 1, 0, 0, 0, TimeSpan.Zero);
    public static readonly PdfSaveOptions SaveOptions = new() { CompressContentStreams = true };
    static readonly PdfColor Ink = PdfColor.FromRgb(17, 24, 39);
    static readonly PdfColor Muted = PdfColor.FromRgb(90, 99, 115);
    static readonly PdfColor Accent = PdfColor.FromRgb(6, 45, 85);
    static readonly PdfColor Rule = PdfColor.FromRgb(214, 219, 228);
    static readonly PdfColor Band = PdfColor.FromRgb(241, 244, 249);

    static PdfColor Hex(string value) => value is ['#', _, _, _, _, _, _]
        ? PdfColor.FromRgb(Convert.ToInt32(value[1..3], 16), Convert.ToInt32(value[3..5], 16), Convert.ToInt32(value[5..7], 16))
        : throw new InvalidDataException($"Accent must look like #062D55: {value}");

    static PdfDocument NewDocument(string fonts, string title)
    {
        var document = PVAD.Generator.Pdf.CreateDocument();
        document.FontLoader = new PdfFontLoader(fonts);
        document.Info.Title = title;
        document.Info.Creator = "PVADE demo samples";
        document.Info.CreationDate = Stamp;
        document.Info.ModificationDate = Stamp;
        return document;
    }

    public static PdfDocument Invoice(InvoiceInput data, string fonts)
    {
        var culture = CultureInfo.GetCultureInfo(data.Culture);
        string Money(decimal value) => value.ToString("N2", culture) + " " + data.Currency;
        string Number(decimal value) => value.ToString("0.##", culture);
        string Date(string iso) => DateOnly.ParseExact(iso, "yyyy-MM-dd", CultureInfo.InvariantCulture)
            .ToString("d", culture);

        var accent = Hex(data.Accent);
        var document = NewDocument(fonts, $"{data.Labels.Title} {data.Number}");
        var rtl = data.Direction == "rtl";
        var pages = new List<InvoiceWriter>();
        InvoiceWriter NewPage() { var next = new InvoiceWriter(document.AddPage(), rtl); pages.Add(next); return next; }
        var writer = NewPage();
        const double left = 50, width = 495, bottom = 750, descriptionWidth = 270;
        double[] columns = [left, left + 290, left + 345, left + width];

        writer.Text(data.Labels.Title, left, 70, 26, bold: true, color: accent);
        writer.Text(data.Seller.Name, left, 100, 11, bold: true);
        var top = 116.0;
        foreach (var line in data.Seller.Lines) { writer.Text(line, left, top, 10, color: Muted); top += 14; }

        // Meta block on the end side of the page; empty optional values are left out.
        top = 70;
        foreach (var (label, value) in new[] { (data.Labels.Number, data.Number), (data.Labels.Date, Date(data.Date)),
            (data.Labels.Due, string.IsNullOrWhiteSpace(data.Due) ? "" : Date(data.Due)) })
        {
            if (string.IsNullOrWhiteSpace(value)) continue;
            writer.Text(label, left + 300, top, 10, color: Muted);
            writer.Text(value, left + width, top, 10, bold: true, end: true);
            top += 16;
        }

        writer.Text(data.Labels.BillTo, left, 190, 9, bold: true, color: Muted);
        writer.Text(data.Buyer.Name, left, 206, 11, bold: true);
        top = 222;
        foreach (var line in data.Buyer.Lines) { writer.Text(line, left, top, 10); top += 14; }

        // Line items, drawn directly so every language (including Arabic) uses the same layout.
        // Long descriptions wrap; the table continues on new pages with a repeated header.
        void TableHeader(double at)
        {
            writer.Band(left, at - 16, width, 24, Band);
            writer.Text(data.Labels.Description, columns[0] + 8, at, 9, bold: true);
            writer.Text(data.Labels.Quantity, columns[1] + 30, at, 9, bold: true, end: true);
            writer.Text(data.Labels.UnitPrice, columns[2] + 75, at, 9, bold: true, end: true);
            writer.Text(data.Labels.Amount, columns[3] - 8, at, 9, bold: true, end: true);
        }
        top = Math.Max(top + 40, 310);
        TableHeader(top);
        top += 12;

        var subtotal = 0m;
        foreach (var item in data.Items)
        {
            var lines = writer.Wrap(item.Description, descriptionWidth, 10);
            var rowHeight = 12 + lines.Count * 13;
            if (top + rowHeight > bottom)
            {
                writer = NewPage();
                top = 70;
                TableHeader(top);
                top += 12;
            }
            var baseline = top + 14;
            // Each line is rounded to cents, like the live preview on the website.
            var amount = Math.Round(item.Quantity * item.UnitPrice, 2, MidpointRounding.AwayFromZero);
            subtotal += amount;
            for (var index = 0; index < lines.Count; index++) writer.Text(lines[index], columns[0] + 8, baseline + index * 13, 10);
            writer.Text(Number(item.Quantity), columns[1] + 30, baseline, 10, end: true);
            writer.Text(Money(item.UnitPrice), columns[2] + 75, baseline, 10, end: true);
            writer.Text(Money(amount), columns[3] - 8, baseline, 10, end: true);
            top += rowHeight;
            writer.Rule(left, top, width);
        }

        var tax = Math.Round(subtotal * data.TaxRate, 2, MidpointRounding.AwayFromZero);
        var noteLines = string.IsNullOrWhiteSpace(data.Note) ? [] : writer.Wrap(data.Note, width, 10);
        if (top + 110 + noteLines.Count * 14 > bottom) { writer = NewPage(); top = 50; }
        top += 30;
        foreach (var (label, value, strong) in new[] {
            (data.Labels.Subtotal, subtotal, false), (data.Labels.Tax, tax, false), (data.Labels.Total, subtotal + tax, true) })
        {
            if (strong) { top += 6; writer.Band(left + 285, top - 16, width - 285, 26, Band); }
            writer.Text(label, left + 293, top, strong ? 11 : 10, bold: strong);
            writer.Text(Money(value), columns[3] - 8, top, strong ? 11 : 10, bold: strong, end: true);
            top += 20;
        }

        top += 30;
        foreach (var line in noteLines) { writer.Text(line, left, top, 10); top += 14; }

        for (var index = 0; index < pages.Count; index++)
        {
            pages[index].Text(data.SampleNotice, left, 800, 8, color: Muted);
            pages[index].Text(data.Labels.PageCounter.Replace("{page}", $"{index + 1}").Replace("{total}", $"{pages.Count}"),
                left + width, 800, 8, color: Muted, end: true);
        }
        return document;
    }

    // demo-excerpt:report
    public static PdfDocument Report(ReportInput data, string dataset, int rowCount, string fonts)
    {
        var document = NewDocument(fonts, $"{data.Title} – {data.Datasets[dataset]}");
        var text = (double size, bool bold) => new PdfDrawTextOptions { FontSize = size, Bold = bold, Language = "en" };
        var money = (decimal value) => value.ToString("N2", CultureInfo.InvariantCulture);

        // Deterministic pseudo-random orders: the same seed always yields the same report.
        var random = new Random(data.Seed);
        var start = new DateOnly(2026, 10, 1);
        var orders = Enumerable.Range(0, rowCount).Select(index =>
        {
            var region = data.Regions[random.Next(data.Regions.Count)];
            var product = data.Products[random.Next(data.Products.Count)];
            var quantity = random.Next(1, 40);
            var revenue = quantity * (decimal)Math.Round(5 + random.NextDouble() * 60, 2);
            return (Id: $"SO-{10001 + index}", Date: start.AddDays(index * 91 / rowCount), Region: region,
                Product: product, Quantity: quantity, Revenue: revenue);
        }).ToList();
        var totals = data.Regions.ToDictionary(region => region, region => orders.Where(order => order.Region == region).Sum(order => order.Revenue));

        PdfTableOptions Table(bool withRegion) => new()
        {
            HasHeaderRow = true, ShowContinuationMarkers = true, HeaderFillColor = Band,
            AlternateRowFillColor = PdfColor.FromRgb(250, 251, 253), BorderColor = Rule, FontSize = 9, RowHeight = 20,
            DrawInnerVerticalBorders = false,
            ColumnWidths = withRegion ? [70, 72, 60, 120, 50, 143] : [80, 80, 150, 60, 145],
            ColumnAlignments = withRegion
                ? [PdfTextAlignment.Left, PdfTextAlignment.Left, PdfTextAlignment.Left, PdfTextAlignment.Left, PdfTextAlignment.Right, PdfTextAlignment.Right]
                : [PdfTextAlignment.Left, PdfTextAlignment.Left, PdfTextAlignment.Left, PdfTextAlignment.Right, PdfTextAlignment.Right],
        };
        IReadOnlyList<string> Row((string Id, DateOnly Date, string Region, string Product, int Quantity, decimal Revenue) order, bool withRegion) =>
            withRegion
                ? [order.Id, order.Date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), order.Region, order.Product, $"{order.Quantity}", money(order.Revenue)]
                : [order.Id, order.Date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), order.Product, $"{order.Quantity}", money(order.Revenue)];

        if (dataset == "chart")
        {
            // Bar chart drawn with page drawing calls (rectangles and text); PVAD.Pdf has no chart element.
            var page = document.AddPage();
            var writer = new InvoiceWriter(page, rtl: false);
            writer.Text(data.Title, 40, 70, 22, bold: true, color: Accent);
            writer.Text(data.Subtitle, 40, 92, 10, color: Muted);
            writer.Text("Revenue by region (EUR)", 40, 140, 14, bold: true);
            var maximum = Math.Max(1m, totals.Values.Max());
            var top = 170.0;
            foreach (var region in data.Regions)
            {
                var length = (double)(totals[region] / maximum) * 330;
                writer.Text(region, 40, top + 14, 10);
                page.DrawRectangle(110, page.Height - top - 20, Math.Max(1, length), 20, 0.1, fill: true, strokeColor: Accent, fillColor: Accent);
                writer.Text(money(totals[region]), 118 + length, top + 14, 10);
                top += 34;
            }
            writer.Rule(40, top + 6, 515);
            writer.Text($"Total: {money(totals.Values.Sum())} EUR from {orders.Count} orders", 40, top + 28, 11, bold: true);
            writer.Text("The order list starts on the next page.", 40, top + 48, 10, color: Muted);
        }

        var flow = document.CreateFlow(new PdfFlowOptions { MarginTop = 56, MarginBottom = 56, KeepHeadingsWithNextBlock = true });
        if (dataset != "chart")
        {
            flow.AddBookmark(data.Title);
            flow.AddTextLine(data.Title, new PdfDrawTextOptions { FontSize = 22, Bold = true, FillColor = Accent, Language = "en" });
            flow.AddParagraph(data.Subtitle, new PdfParagraphOptions { FontSize = 10, FillColor = Muted, Language = "en" });
        }

        if (dataset == "grouped")
        {
            // Master-detail: one table per region, each with its own repeated header and a subtotal.
            foreach (var region in data.Regions)
            {
                var group = orders.Where(order => order.Region == region).ToList();
                flow.AddBookmark(region);
                flow.AddTextLine($"{region} – {group.Count} orders", text(14, true));
                var rows = new List<IReadOnlyList<string>> { data.Columns.Where(column => column != "Region").ToList() };
                rows.AddRange(group.Select(order => Row(order, withRegion: false)));
                flow.AddSimpleTable(rows, Table(withRegion: false));
                flow.AddParagraph($"Subtotal {region}: {money(totals[region])} EUR",
                    new PdfParagraphOptions { FontSize = 10, Bold = true, Alignment = PdfTextAlignment.Right, Language = "en" });
            }
            flow.AddParagraph($"Total: {money(totals.Values.Sum())} EUR", new PdfParagraphOptions { FontSize = 12, Bold = true, Alignment = PdfTextAlignment.Right, Language = "en" });
        }
        else
        {
            flow.AddBookmark("Order details");
            flow.AddTextLine("Order details", text(14, true));
            var rows = new List<IReadOnlyList<string>> { data.Columns };
            rows.AddRange(orders.Select(order => Row(order, withRegion: true)));
            flow.AddSimpleTable(rows, Table(withRegion: true));
        }

        document.AddPageNumbers(new PdfPageNumberOptions { FontSize = 8, FillColor = Muted, Y = 28 });
        return document;
    }
    // end-excerpt

    // demo-excerpt:form
    public static PdfDocument Form(FormInput data, string fonts)
    {
        var document = NewDocument(fonts, data.Title);
        var page = document.AddPage();
        var writer = new InvoiceWriter(page, rtl: false);
        writer.Text(data.Title, 50, 70, 22, bold: true, color: Accent);
        writer.Text(data.Subtitle, 50, 92, 10, color: Muted);
        var top = 140.0;
        foreach (var field in data.TextFields)
        {
            writer.Text(field.Label, 50, top, 10, bold: true);
            // The visible label becomes the field's accessible name (/TU), read by screen readers and viewers.
            using (page.BeginAccessibilityElement(new PdfAccessibilityProperties { Role = PdfStructureRole.Form, AlternateText = field.Label }))
                page.AddTextField(field.Name, 50, page.Height - top - 34, 495, 24, field.Value, 11);
            top += 62;
        }
        foreach (var box in data.CheckBoxes)
        {
            using (page.BeginAccessibilityElement(new PdfAccessibilityProperties { Role = PdfStructureRole.Form, AlternateText = box.Label }))
                page.AddCheckBox(box.Name, 50, page.Height - top - 2, 12, box.Checked);
            writer.Text(box.Label, 70, top - 1, 10);
            top += 28;
        }
        return document;
    }
    // end-excerpt
}

/// <summary>Places text by top offset and mirrors positions for right-to-left documents.</summary>
sealed class InvoiceWriter(PdfPage page, bool rtl)
{
    static bool IsArabic(string text) => text.Any(c => c is >= '\u0600' and <= '\u06FF');

    // Noto Sans Arabic covers Arabic plus space, digits and ! , - . : only. Fail instead of drawing empty boxes.
    const string ArabicFontExtras = " !,-.0123456789:\u00A0";
    static string Checked(string text) =>
        !IsArabic(text) || text.All(c => c is >= '\u0600' and <= '\u06FF' || ArabicFontExtras.Contains(c))
            ? text : throw new InvalidDataException($"Arabic text contains characters the Arabic font cannot draw: {text}");

    PdfDrawTextOptions Options(string text, double size, bool bold, IPdfColor? color) => IsArabic(text)
        ? new() { FontSize = size, Bold = bold, FillColor = color, Language = "ar", TextDirection = "rtl" }
        : new() { FontSize = size, Bold = bold, FillColor = color, Language = "en" };

    /// <param name="x">Distance from the start edge (left for LTR, right for RTL).</param>
    /// <param name="end">When true, x marks where the text ends instead of where it starts.</param>
    public void Text(string text, double x, double top, double size, bool bold = false, IPdfColor? color = null, bool end = false)
    {
        var options = Options(Checked(text), size, bold, color);
        var width = page.MeasureTextWidth(text, options);
        var startsAtLeft = rtl ? end : !end;
        var edge = rtl ? page.Width - x : x;
        page.DrawText(text, startsAtLeft ? edge : edge - width, page.Height - top, options);
    }

    /// <summary>Breaks text into lines that fit the width, at spaces; a single over-long word keeps its own line.</summary>
    public List<string> Wrap(string text, double width, double size)
    {
        var lines = new List<string>();
        var current = "";
        foreach (var word in text.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var candidate = current.Length == 0 ? word : current + " " + word;
            if (current.Length > 0 && page.MeasureTextWidth(Checked(candidate), Options(candidate, size, false, null)) > width)
            {
                lines.Add(current);
                current = word;
            }
            else current = candidate;
        }
        if (current.Length > 0 || lines.Count == 0) lines.Add(current);
        return lines;
    }

    public void Band(double x, double top, double width, double height, IPdfColor color) =>
        page.DrawRectangle(rtl ? page.Width - x - width : x, page.Height - top - height, width, height, 0.1, fill: true, strokeColor: color, fillColor: color);

    public void Rule(double x, double top, double width) =>
        page.DrawLine(x, page.Height - top, x + width, page.Height - top, 0.6, PdfColor.FromRgb(214, 219, 228));
}

sealed record Party(string Name, List<string> Lines);
sealed record LineItem(string Description, decimal Quantity, decimal UnitPrice);
sealed record InvoiceLabels(string Title, string Number, string Date, string Due, string BillTo, string Description,
    string Quantity, string UnitPrice, string Amount, string Subtotal, string Tax, string Total, string PageCounter);
sealed record InvoiceInput(string Language, string Culture, string Direction, string Currency, string Accent, string SampleNotice,
    InvoiceLabels Labels, Party Seller, Party Buyer, string Number, string Date, string Due, decimal TaxRate,
    List<LineItem> Items, string Note);
sealed record ReportInput(string Title, string Subtitle, List<string> Columns, List<string> Regions,
    List<string> Products, int Seed, Dictionary<string, string> Datasets, Dictionary<string, int> Scopes);
sealed record TextFieldInput(string Name, string Label, string Value);
sealed record CheckBoxInput(string Name, string Label, bool Checked);
sealed record FormInput(string Title, string Subtitle, List<TextFieldInput> TextFields, List<CheckBoxInput> CheckBoxes);
