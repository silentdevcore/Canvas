using PVAD.Licensing;
using PVAD.Generator;

if (args.Length != 2) throw new ArgumentException("Provide a native license path and a new PDF output path.");
PvadLicense.LoadFromFile(args[0]);

var document = Pdf.CreateDocument();
document.Info.Title = "Synthetic offer";
document.AddPage(595, 842).DrawText("Offer DEMO-001", 40, 790, 18);
using var output = new FileStream(args[1], FileMode.CreateNew);
document.Save(output);
