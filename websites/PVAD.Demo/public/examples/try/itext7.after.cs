using PVAD.Pdf;

public static class OrderConfirmation
{
    public static void Write(string path)
    {
        var document = new PdfDocument();
        var page = document.AddPage();
        try
        {
            page.DrawTextFromTop("Order confirmation", 40, 40, 18);
            page.DrawTextFromTop("Thank you for your order.", 40, 70, 12);
            page.DrawTextFromTop("Conference room booking: 840.00 EUR", 40, 93, 12);
            var table = new Table(2);
            table.AddCell("Item");
            table.AddCell("Amount");
            table.AddCell("Catering package");
            table.AddCell("456.00");
            document.Add(table);
        }
        finally
        {
            document.Save(path);
        }
    }
}