# Demo samples

Generates the real sample PDFs used by "Try PVADE" (`websites/PVAD.Demo/public/examples/try/`).

- `PVAD.DemoSamples/` – console program using the public `PVAD.Pdf` API. It is also the downloadable code package.
- `input/` – the sample data (fictitious). The same files ship in the code package.
- `package/` – project file template and README for the code package (package ID and version are placeholders).
- `generate.mjs` – builds the program in a synthetic native test session (`tools/native-licensing/test-session.mjs`),
  renders the PDFs, creates first-page thumbnails (`pdftoppm`), the code package (`zip`) and `manifest.json`.
- `samples.test.mjs` – checks the published files against the manifest and the inputs.

```sh
node tools/demo-samples/generate.mjs          # regenerate the published samples
node tools/demo-samples/generate.mjs --check   # render into a temp folder and compare page count and text
node --test tools/demo-samples/samples.test.mjs
```

Requires the .NET SDK from `global.json`, Poppler (`pdftoppm`, `pdfinfo`, `pdftotext`) and `zip`.
The synthetic test license only renders these samples; packing and publishing stay blocked by `Directory.Build.targets`.
Regenerate whenever `input/` or `Program.cs` changes – the test fails otherwise.
