# PVAD .NET creation SDK

The four creation packages are being prepared for distribution. Public NuGet
installation and customer distribution are pending manufacturer, publisher,
platform and third-party approvals. The package names below are the intended
customer entry points. Use only an approved package delivery when available.

| Package | Output | Required native product |
| --- | --- | --- |
| PVAD.Pdf | PDF, PDF/A, PDF/UA, electronic invoices | pdf |
| PVAD.Word | DOCX | word |
| PVAD.Spreadsheet | XLSX, CSV, TSV | spreadsheet |
| PVAD.Generator | All three creation libraries | Each product used |

General document import, OCR, migration and viewer workflows belong to the
Designer and server product surfaces. The creation SDK does not include those
packages. Legacy XLS is excluded. For shared technical assemblies NuGet
resolves the matching dependencies automatically.

## Prepare a project

Use the .NET 10 SDK. Obtain the complete approved feed, exact package version
and a signed native license for the intended products. Keep the license outside
source control and public web directories. The application must load its license
explicitly before creating documents. A scoped spreadsheet license also needs
`document.edit` for adding sheets and cells. Export and compliance features can
require additional capabilities. See [Native library activation](../../guides/PVAD.Native-Library-Activation.md).

The following is a template for an approved offline delivery. Replace the two
feed paths and the version with the values supplied with that delivery.
The dependency feed must contain the approved transitive NuGet packages.

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="pvad" value="/path/to/approved/pvad-feed" />
    <add key="dependencies" value="/path/to/approved/dependency-feed" />
  </packageSources>
  <packageSourceMapping>
    <clear />
    <packageSource key="pvad"><package pattern="PVAD.*" /></packageSource>
    <packageSource key="dependencies"><package pattern="*" /></packageSource>
  </packageSourceMapping>
</configuration>
```

Create a console project with `dotnet new console --framework net10.0`
and save the configuration as `NuGet.Config` in its directory.
Add the exact approved version to the project file. For example:

```xml
<ItemGroup>
  <PackageReference Include="PVAD.Pdf" Version="[APPROVED_VERSION]" />
</ItemGroup>
```

Use the matching entry package for your example. Restore using
`dotnet restore --configfile NuGet.Config --use-lock-file`, then commit the
lock file in your application and use `dotnet restore --locked-mode` on
subsequent builds. Run a separate advisory audit against your approved audit
source when network access is available.

## Create your first document

Download the matching source file and replace the console project's
`Program.cs` with its contents. Each example accepts a license path and
a new output path as arguments. Existing output files are rejected.

| Example | Package | Output argument |
| --- | --- | --- |
| [PDF](PdfExample.cs) | PVAD.Pdf | offer.pdf |
| [Word](WordExample.cs) | PVAD.Word | offer.docx |
| [Spreadsheet](SpreadsheetExample.cs) | PVAD.Spreadsheet | offer.xlsx |
| [Bundle](BundleExample.cs) | PVAD.Generator | output directory |

For example, after restoring the approved PDF package, run:

```sh
dotnet run --no-restore -- /path/to/native-license.json offer.pdf
```

Use the appropriate extension for Word and Spreadsheet. The bundle example
writes offer.pdf, offer.docx and offer.xlsx in the supplied directory.
It requires a license authorizing all three products and used capabilities.

## Hosting, fonts and compatibility

The SDK runs in your process. It can be used by a console application,
ASP.NET Core endpoint or background worker. Load the native license during
application startup, create independent document instances for independent jobs
and manage output streams at the application boundary. Use a framework-dependent
publish with the appropriate .NET 10 runtime installed. ASP.NET Core applications
need the ASP.NET Core shared runtime. Test your exact runtime and architecture
before deployment.

The technical package candidates have been exercised on macOS ARM64 and Linux
ARM64 containers. All four creation examples also restore, compile and run as
net11.0 projects in a Linux ARM64 container. Windows x64, native Linux x64 and
full .NET 11 platform qualification remain release work. This is not a published
support matrix.

The PDF examples use simple text. For PDF/A, PDF/UA and non-Latin text, provide
appropriately licensed font files and configure `PdfFontLoader`. The packages
do not include font binaries. Validate the generated PDF against its requested
profile independently. PDF/UA also needs manual accessibility review. Structural
invoice XML validation and PDF/A-3b validation do not establish official
Factur-X, ZUGFeRD or XRechnung business-rule conformance.

The supplied source examples use synthetic data. They do not contain licenses,
private keys or package binaries.
