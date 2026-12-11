# Image-analysis reference data

The previous OCR atlas was generated from installed system fonts on first use.
Unresolved font aliases and platform rasterizers changed both OCR templates and
synthetic test inputs. On the current CI head this produced 40 Linux, 27 Windows
and two macOS failures. A local macOS run reproduced four failures (including
two confidence snapshots). These were not deployment errors.

The runtime now loads a fixed atlas from
`src/Importing/PVAD.FileImporter.ImageAnalysis/Templates/Data/basic-latin-v1.bin.gz`.
The format is little endian: format version 1, character count 95, then each
ASCII code (32–126), variant count (1–15), and 1024 grayscale bytes per variant.
Loading divides each byte by 255f, preserving the original 32×32 template data.
The matching/scoring algorithm and variant order remain unchanged. Diagnostics
identify this fixed profile as `builtin-basic-latin-reference-atlas-v2`.
No system-font fallback runs in the shipped atlas loader. This does not add a
language model, promise arbitrary-font OCR quality, or distribute font binaries.

`tests/PVAD.FileImporter.ImageAnalysis.Tests/Fixtures/reference-text-v1.zip`
contains 77 synthetic text-drawing requests. Each request has its JSON parameters,
the bitmap before drawing and the fixed bitmap after drawing. Tests replay the
fixed inputs; they never create/update references. Missing requests fail loudly.
Exact text, geometry, confidence snapshots and benchmark thresholds remain
asserted. Snapshot updates reflect the captured input corpus, not reduced OCR
quality requirements. Real-sample expectations are unchanged.

## Reproduce candidates

The capture used macOS x64 SkiaSharp 3.119.2 on 2026-12-10. The atlas generation
recipe in `AtlasBuilder.cs` preserves the algorithm from commit `c5adcf1f`.
It resolves the original Courier New, Monospace, Arial, Helvetica, sans-serif,
Times New Roman, Times, Georgia and serif families, normal/bold as listed in the
recipe. Different OS font collections can produce different candidates; this
is exactly why generation is not a runtime or CI operation.

Run in that reference environment, using the repository SDK:

```sh
dotnet run --project tools/image-analysis-reference/PVAD.ImageAnalysis.Reference.csproj -- \
  tests/PVAD.FileImporter.ImageAnalysis.Tests/Fixtures/reference-text-v1.zip \
  /tmp/pvad-image-analysis-candidates
```

This writes candidates only to the explicit output directory and compares every
re-rendered test image with its stored pixels. It never overwrites approved data.
Compare the atlas SHA256 with `reference-data.json`, review any changed pixels and
recognition results, and run the full licensed suite before accepting new data.
Changes to test scenarios need a reviewed input fixture; do not add an implicit
regeneration path to the tests. These are synthetic inputs and model data,
independent of license tokens or production signing keys.

## Test and inspect

```sh
node tools/native-licensing/with-test-license.mjs test \
  tests/PVAD.FileImporter.ImageAnalysis.Tests/PVAD.FileImporter.ImageAnalysis.Tests.csproj \
  --verbosity minimal
```

Set `PVAD_IMAGE_ANALYSIS_TEST_ARTIFACTS` to a disposable output directory to save
the two actual debug-overlay PNGs. It never updates expected images.
Compare two decoded images using:

```sh
dotnet run --project tools/image-analysis-reference/PVAD.ImageAnalysis.Reference.csproj -- \
  --compare /tmp/reference.png /tmp/actual.png
```

This measures per-channel pixel differences independently of PNG compression.
The two reference overlays are compared by decoded pixels, with RGB differences
bounded to one level out of 255. Measured macOS x64 vs Linux ARM64 differences
were 2,707/179,200 pixels (invoice) and 1,681/135,200 (screenshot), all at delta 1.
Coordinates, dimensions and alpha remain exact; a missing stroke is rejected.
This tolerance concerns Skia blend rounding, not OCR confidence or benchmark
quality. Tests cover the accepted rounding and rejected missing-stroke/alpha cases.

## Local verification on 2026-12-10

| Scope | Before | After |
| --- | --- | --- |
| macOS x64, full ImageAnalysis suite | 4 failures / 181 | 190 passed, 0 skipped |
| Ubuntu 24.04 ARM64, full ImageAnalysis suite | 40 failures / 181 | 190 passed, 0 skipped |
| Importer API access/license regressions, macOS x64 | Additional coverage | 4 passed, 0 skipped |
| Windows 2025 CI | 27 failures / 181 | Not rerun locally; Windows runner remains required |
| Ubuntu 24.04 x64 under local QEMU | Not a hardware reference | MSBuild aborted before tests; no passing x64 claim |

The local x64 attempts failed during MSBuild evaluation (AccessViolationException,
then NullReferenceException with hardware intrinsics/tiered compilation disabled).
No tests were executed in those attempts. This is an open verification limit,
not an ignored failed assertion. No remote workflows were started to test this fix.

Successful signed-session reports:

- macOS: `artifacts/native-engine-tests/1796938842201-ed9bc267/run.json`
- API: `artifacts/native-engine-tests/1796938896799-d40e1db3/run.json`
- Linux ARM64 in the disposable source copy:
  `artifacts/local-imageanalysis-linux/artifacts/native-engine-tests/1796938859782-646a5c62/run.json`

All three reports confirm synthetic-only licenses, removal of ephemeral material and
isolated binaries, unchanged source trust and unchanged regular licensing outputs.
The reproducibility tool recreated the atlas byte for byte and all 77 text images
pixel for pixel. Reference-file SHA256 checks, 32 release-tooling tests and 140
documentation checks passed. The two overlay references were also inspected.

The captured corpus retains exact recognized text, output element counts and
positions. The clean screenshot has 13 internal shape candidates instead of the
old snapshot's 14; the nine final output elements remain unchanged. Confidence
snapshots were rebased to the fixed input corpus (maximum absolute difference
0.005); benchmark acceptance thresholds and real-sample expectations were not
reduced. This is an input/reference review, not evidence for all possible fonts
or documents.

The importer patch fragment
`product-metadata/release-fragments/image-analysis-portable-reference-data.json`
records the runtime atlas correction. No schema or data migration is needed;
UI/public handbook workflows and import-format permissions are unchanged. It remains pending
until the release work is resumed and reviewed. This local test correction does
not update VERSION, aggregate release notes, commit, push, merge or publish.
