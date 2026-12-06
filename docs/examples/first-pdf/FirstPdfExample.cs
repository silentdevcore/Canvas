using PVAD.Generator;

public static class FirstPdfExample
{
    // The caller loads its native license before invoking this example.
    public static void Write(string outputPath)
    {
        var document = Pdf.CreateDocument();
        document.Info.Title = "Synthetic offer";
        var page = document.AddPage();
        page.DrawText("Offer DEMO-001", x: 40, y: 800, fontSize: 18);
        page.DrawText("Synthetic customer - Total EUR 125.00", x: 40, y: 760, fontSize: 12);
        var bytes = document.ToBytes();
        // CreateNew deliberately refuses to overwrite an existing file.
        using var output = new FileStream(outputPath, FileMode.CreateNew, FileAccess.Write);
        output.Write(bytes);
    }
}
