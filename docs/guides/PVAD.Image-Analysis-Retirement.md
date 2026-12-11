# Custom Image Analysis Retirement

The custom image-analysis importer (former importer 2) has been removed.
This removes the `PVAD.FileImporter.ImageAnalysis` assembly and its public API.
The remaining routes are:

| Need | API | SDK |
| --- | --- | --- |
| Place the original image as one image element | `POST /api/pvad/document/import-image` | `PVAD.FileImporter.ImageFileImporter` |
| Recognize text and reconstruct editable content | `POST /api/pvad/document/convert-image-to-pdf?debug=true` | `PVAD.FileImporter.ImageOcr.ImageToPdfConverter` with an `IOcrEngine` |
| Generate OCR PDF output | `POST /api/pvad/document/convert-image-to-pdf` | Render the converter's design using the existing PDF pipeline |

The former `POST /api/pvad/document/import-image-analysis` route returns HTTP 410
with code `PVAD_IMAGE_ANALYSIS_RETIRED` and the replacement routes. Its legacy
`/api/document` alias has the same behavior. It does not silently dispatch to a
different engine. SDK callers must remove their reference to the retired assembly
and select the appropriate remaining importer explicitly.

Existing imported documents contain normal text, shape and image elements. Those
DTOs, rendering support and read-only legacy diagnostics remain available. Their
metadata is not stripped or migrated. The `image.analysis` capability identifier
is retained only so older signed licenses remain parseable; it has no processing
entry point. Other image-import permissions and the Importer native license are
unchanged. The old internal operation number stays reserved.

The dedicated implementation, atlas/reference-generation tooling and its tests
are removed. Shared browser-test pictures are moved, byte for byte, to
`test-assets/image-import/`. Native coverage inventories remove only the retired
assembly: the three remaining Importer assemblies contain 335 public types and
162 protected processing entries. Signed missing/wrong-product/valid-license and
worker checks for the remaining entries continue to run.

Historical milestone reports and published release entries describe their
original source version. They are not evidence for the current, smaller package
graph. Fresh platform/package validation remains required before publication.
