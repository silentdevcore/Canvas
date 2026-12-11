# Shared image-import browser fixtures

`invoice-photo-01.jpg` and `scanned-report-01.jpg` are moved without byte changes
from the retired `PVAD.FileImporter.ImageAnalysis.Tests/Fixtures/RealSamples`
folder. The existing Images-to-PDF browser scenario still uses them; it does not
require the deleted importer. Their original Git history remains the provenance
record. No image recognition baseline or license classification is changed here.
