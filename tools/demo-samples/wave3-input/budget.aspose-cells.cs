using Aspose.Cells;

public static class Budget
{
    public static void Write(string path)
    {
        var workbook = new Workbook();
        var sheet = workbook.Worksheets[0];
        sheet.Name = "Budget";
        sheet.Cells["A1"].PutValue("Item");
        sheet.Cells["B1"].PutValue("Amount");
        sheet.Cells["A2"].PutValue("Venue");
        sheet.Cells["B2"].PutValue(1200);
        sheet.Cells["A3"].PutValue("Catering");
        sheet.Cells["B3"].PutValue(640);
        sheet.Cells["A4"].PutValue("Total");
        sheet.Cells["B4"].Formula = "=SUM(B2:B3)";
        workbook.Save(path);
    }
}
