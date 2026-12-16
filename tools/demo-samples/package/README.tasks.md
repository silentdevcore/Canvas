# PVADE PDF tasks – code package

This is the program that produced the e-invoice, redaction, signature and PDF/A samples on the PVADE
"Try PVADE" page. The files in `input/` are the exact input behind those samples.

| Input | Output |
| --- | --- |
| `input/invoice.en.json` | `einvoice.facturx.pdf` and `einvoice.facturx.xml` (Factur-X, profile EN 16931), `einvoice.facturx.report.json` |
| `input/invoice.en.pdf` | `invoice.redacted.<names\|amounts\|names-amounts>.pdf` with a report each |
| `input/invoice.en.pdf` | `invoice.signed.pdf`, `invoice.signed.report.json` |
| `input/invoice.en.pdf` | `invoice.pdfa-3b.pdf`, `invoice.pdfa-3b.report.json`, `invoice.en.pdfa-report.json` |

All names, addresses and amounts are fictitious.

The program creates a self-issued demo certificate with a new key on every run and keeps it in memory only.
Every check reports it as not trusted. Because the key is new each time, your signed PDF differs byte for byte
from the one on the page; its text and report are the same. Sign real documents with a certificate from a
trusted provider.

What the reports mean:

- E-invoice: the XML structure is checked; conformance (XSD and Schematron) is not evaluated.
- Signature: integrity and coverage are checked; the demo certificate is not trusted, so the result is
  “Indeterminate”. There is no time stamp (PAdES B-B).
- PDF/A: checked by the PVADE structural validator (PDF/A-2b and 3b only), not by an independent validator.

## Run it

1. Replace `[PACKAGE ID]` and `[VERSION]` in `PVAD.DemoTasks.csproj` with the values from the PVADE installation guide.
2. Put the Liberation Sans font files (.ttf) into a `fonts` folder next to the project.
3. Point `PVAD_NATIVE_LICENSE_PATH` at your PVADE license file.
4. Run `dotnet run -- input output`.

The files are written to `output/`.
