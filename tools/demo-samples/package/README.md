# PVADE demo samples – code package

This is the program that produced the sample PDFs on the PVADE "Try PVADE" page.
The JSON files in `input/` are the exact data behind those PDFs.

| Input | Output |
| --- | --- |
| `input/invoice.en.json`, `invoice.de.json`, `invoice.ar.json` | `invoice.en.pdf`, `invoice.de.pdf`, `invoice.ar.pdf` |
| `input/report.json` | `report.<orders\|grouped\|chart>.<short\|long>.pdf` (multi-page reports with repeated headers, subtotals and page numbers) |
| `input/form.json` | `form.pdf` (fillable text fields and check boxes) |

All names, addresses and amounts are fictitious.

## Run it

1. Replace `[PACKAGE ID]` and `[VERSION]` in `PVAD.DemoSamples.csproj` with the values from the PVADE installation guide.
2. Put the font files (Liberation Sans, Noto Sans Arabic) into a `fonts` folder next to the project.
3. Point `PVAD_NATIVE_LICENSE_PATH` at your PVADE license file.
4. Run `dotnet run -- input output`.

The PDFs are written to `output/`.
