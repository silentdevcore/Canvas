using PVAD.Core.Contracts;
using PVAD.Generator;
using PVAD.Licensing;

if (args.Length != 2) throw new ArgumentException("Provide a native license path and a new output directory.");
PvadLicense.LoadFromFile(args[0]);

Directory.CreateDirectory(args[1]);
void Save(string name, byte[] bytes)
{
    using var stream = new FileStream(Path.Combine(args[1], name), FileMode.CreateNew);
    stream.Write(bytes);
}

var pdf = Pdf.CreateDocument();
pdf.AddPage(595, 842).DrawText("Offer DEMO-001", 40, 790, 18);
Save("offer.pdf", pdf.ToBytes());

var design = new DesignExportDto
{
    Id = "example", Name = "Synthetic offer",
    PageSettings = new PageSettingsDto { Width = 595, Height = 842 },
    Pages = [new PageDto { Id = "page", Elements =
        [new ElementDto { Id = "title", Type = "text", Content = "Offer DEMO-001",
            X = 40, Y = 40, Width = 300, Height = 30 }] }]
};
Save("offer.docx", Word.Export(design));

var workbook = Spreadsheet.CreateWorkbook();
workbook.AddSheet("Offer").Cell("A1").Value(125);
Save("offer.xlsx", workbook.ToXlsx());
