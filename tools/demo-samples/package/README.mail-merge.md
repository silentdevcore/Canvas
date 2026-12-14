# PVADE mail merge – code package

One PDF letter per row of a CSV file. This is the program that produced the ten letters on the PVADE
"Try PVADE" page; `output/` holds those letters exactly as it wrote them from `letters.csv`.

| Input | Output |
| --- | --- |
| `letters.csv` (10 rows: number, name, company, street, city, event, date, amount) | `output/letter-01.pdf` … `output/letter-10.pdf` |

All names, companies, addresses and amounts are fictitious.

The CSV reader in `Program.cs` is deliberately simple: a header line and comma-separated values without quoted
commas. Use a CSV library for real data.

## Run it

1. Replace `[PACKAGE ID]` and `[VERSION]` in `PVAD.DemoMailMerge.csproj` with the values from the PVADE installation guide.
2. Put the Liberation Sans font files (.ttf) into a `fonts` folder next to the project.
3. Point `PVAD_NATIVE_LICENSE_PATH` at your PVADE license file.
4. Run `dotnet run -- letters.csv output`.

The letters are written to `output/`.
