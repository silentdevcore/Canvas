using iText.Kernel.Pdf;
using iText.Layout;
using iText.Layout.Element;

public static class OrderConfirmation
{
    public static void Write(string path)
    {
        using var writer = new PdfWriter(path);
        using var pdf = new PdfDocument(writer);
        using var document = new Document(pdf);
        document.Add(new Paragraph("Order confirmation").SetFontSize(18));
        document.Add(new Paragraph("Thank you for your order."));
        document.Add(new Paragraph("Conference room booking: 840.00 EUR"));
        var table = new Table(2);
        table.AddCell("Item");
        table.AddCell("Amount");
        table.AddCell("Catering package");
        table.AddCell("456.00");
        document.Add(table);
    }
}
