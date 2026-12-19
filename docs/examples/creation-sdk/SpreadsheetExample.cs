using PVAD.Generator;
using PVAD.Licensing;

if (args.Length != 2) throw new ArgumentException("Provide a native license path and a new XLSX output path.");
PvadLicense.LoadFromFile(args[0]);

var workbook = Spreadsheet.CreateWorkbook();
var sheet = workbook.AddSheet("Offer");
sheet.Cell("A1").Value(125);
sheet.Cell("A2").Formula("=A1*2");
using var output = new FileStream(args[1], FileMode.CreateNew);
output.Write(workbook.ToXlsx());
