# Demo samples

Generates the real sample PDFs used by "Try PVADE" (`websites/PVAD.Demo/public/examples/try/`).

- `PVAD.DemoSamples/` – console program using the public `PVAD.Pdf` API. It is also the downloadable code package.
- `input/` – the sample data (fictitious). The same files ship in the code package.
- `PVAD.DemoTasks/`, `PVAD.DemoFixtures/` – PDF task demos (wave 2): code package and build-only fixtures.
- `PVAD.DemoWave3/` with `wave3-input/` – build-only: spreadsheet results, code and report migration, PDF import and the
  Designer template (wave 3). Uses engine projects directly; not part of any code package.
- `PVAD.DemoMailMerge/` with `mail-merge-input/letters.csv` – mail merge pattern (public API), shipped as
  `pvade-demo-mail-merge.zip` with the ten letters it made.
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
Regenerate whenever an input folder or a `Program.cs` changes – the test fails otherwise.

`manifest.json` names the engine version and the commit the samples were rendered on. `engine.uncommittedChanges` is
true when the working tree held other uncommitted changes at that moment: the commit alone then does not describe the
source. Regenerate after committing to record a clean provenance.
