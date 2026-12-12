# Complete native PDF example

This repository example creates one synthetic offer as real PDF bytes. It is an
English SDK walkthrough, separate from the browser parser previews in the handbook.

Prerequisites: a repository checkout, .NET 10 SDK and a native license with the
`pdf` product. Native license ownership and rights apply; a browser account session
is not a native license. Issuance/renewal needs the online account service, while a
valid native license can be verified offline. Do not copy private signing keys.

From the repository root:

```sh
dotnet run --project docs/examples/first-pdf/FirstPdf.csproj -- /path/to/native-license.json /path/to/new-offer.pdf
```

The project references the current repository SDK. It loads the license in
`Program.cs`, then calls the exact `FirstPdfExample.cs` implementation. It uses
synthetic text only, A4 defaults, point coordinates measured from the bottom left,
and creates a new file. An existing output path is deliberately refused. Choose
an existing output directory and a fresh filename. An invalid license fails before
PDF creation; no account or template is modified.

Expected result: a one-page PDF with an offer reference and total. Open it in a PDF
viewer to inspect layout. The automated test checks PDF header/end marker, one page
object and unchanged bytes after a refused overwrite. This is not a PDF/A, PDF/UA,
signature, e-invoice or visual-fidelity validation.

Reproduce the exact implementation with ephemeral local test licenses:

```sh
node tools/native-licensing/with-test-license.mjs test tests/PVAD.Generator.Tests/PVAD.Generator.Tests.csproj --filter FullyQualifiedName~DocumentationPdfExampleTests
```

The test runner owns isolated build output and synthetic trust. It removes its
keys and test binaries afterwards and never publishes them. Production hosting
and production signing-key setup are still deferred.
