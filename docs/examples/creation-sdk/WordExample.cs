using PVAD.Core.Contracts;
using PVAD.Generator;
using PVAD.Licensing;

if (args.Length != 2) throw new ArgumentException("Provide a native license path and a new DOCX output path.");
PvadLicense.LoadFromFile(args[0]);

var design = new DesignExportDto
{
    Id = "example", Name = "Synthetic offer",
    PageSettings = new PageSettingsDto { Width = 595, Height = 842 },
    Pages = [new PageDto { Id = "page", Elements =
        [new ElementDto { Id = "title", Type = "text", Content = "Offer DEMO-001",
            X = 40, Y = 40, Width = 300, Height = 30 }] }]
};
using var output = new FileStream(args[1], FileMode.CreateNew);
output.Write(Word.Export(design));
