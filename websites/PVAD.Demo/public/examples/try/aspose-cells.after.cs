using PVAD.Infrastructure.Spreadsheet;

public static class Budget
{
    public static void Write(string path)
    {
        var workbook = new PvadWorkbook();
        var sheet = workbook.AddSheet("Sheet1");
        sheet.Name = "Budget";
        sheet.Cell("A1").Value("Item");
        sheet.Cell("B1").Value("Amount");
        sheet.Cell("A2").Value("Venue");
        sheet.Cell("B2").Value(1200);
        sheet.Cell("A3").Value("Catering");
        sheet.Cell("B3").Value(640);
        sheet.Cell("A4").Value("Total");
        sheet.Cell("B4").Formula("=SUM(B2:B3)");
        workbook.Save(path);
    }
}