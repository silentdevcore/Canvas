using System.IO.Compression;
using System.Reflection;
using System.Text.Json;
using PVAD.Core.Contracts;
using PVAD.Generator;
using PVAD.Infrastructure.Spreadsheet;
using PdfFacade = PVAD.Generator.Pdf;

namespace PVAD.SdkCreation.Tests;

public sealed class CreationProfileTests
{
    [Fact]
    public void CreationProfileDoesNotExposeFileImportOrConversion()
    {
        var engine = typeof(PvadWorkbook).Assembly;
        Assert.Null(engine.GetType("PVAD.Infrastructure.Spreadsheet.ExcelWorkbookImporter"));
        Assert.Null(engine.GetType("PVAD.Infrastructure.Spreadsheet.XlsWorkbookIo"));
        Assert.Null(engine.GetType("PVAD.Infrastructure.Spreadsheet.SpreadsheetToDesignConverter"));
        Assert.Null(typeof(CsvSheetIo).GetMethod("FromCsv"));
        Assert.Null(typeof(EInvoice).GetMethod("Recognize"));
        Assert.DoesNotContain(engine.GetReferencedAssemblies(), reference =>
            reference.Name!.StartsWith("NPOI", StringComparison.OrdinalIgnoreCase));

        using var dependencies = JsonDocument.Parse(File.ReadAllText(
            Path.Combine(AppContext.BaseDirectory, "PVAD.SdkCreation.Tests.deps.json")));
        var libraryNames = dependencies.RootElement.GetProperty("libraries").EnumerateObject()
            .Select(library => library.Name.Split('/')[0]);
        Assert.DoesNotContain(libraryNames, name =>
            name.StartsWith("NPOI", StringComparison.OrdinalIgnoreCase) ||
            name.StartsWith("PVAD.Importer", StringComparison.Ordinal) ||
            name.StartsWith("PVAD.FileImporter", StringComparison.Ordinal) ||
            name.StartsWith("PVAD.Migration", StringComparison.Ordinal) ||
            name is "PVAD.CodeWorker" or "PVAD.WebApi" or "PVAD.Application" or "PVAD.Domain");

        var bundle = Assembly.Load("PVAD.Generator");
        Assert.Contains(typeof(PdfFacade), bundle.GetForwardedTypes());
        Assert.Contains(typeof(Word), bundle.GetForwardedTypes());
        Assert.Contains(typeof(Spreadsheet), bundle.GetForwardedTypes());
    }

    [Fact]
    public void CanCreatePdfAndLeavesCallerStreamOpen()
    {
        var document = PdfFacade.CreateDocument();
        document.AddPage(595, 842).DrawText("SDK creation", 40, 800, 18);
        using var stream = new MemoryStream();
        document.Save(stream);
        Assert.True(stream.CanWrite);
        Assert.True(stream.ToArray().AsSpan().StartsWith("%PDF-"u8));
    }

    [Fact]
    public void CanCreateWordDocument()
    {
        var design = new DesignExportDto
        {
            Id = "sdk", Name = "SDK creation",
            PageSettings = new PageSettingsDto { Width = 595, Height = 842 },
            Pages = [new PageDto { Id = "page", Elements =
                [new ElementDto { Id = "text", Type = "text", Content = "SDK creation", X = 30, Y = 40, Width = 300, Height = 30 }] }],
        };
        Assert.Throws<ArgumentNullException>(() => Word.Export(null!));
        using var cancellation = new CancellationTokenSource();
        cancellation.Cancel();
        Assert.Throws<OperationCanceledException>(() => Word.Export(design,
            new ExportOptions { CancellationToken = cancellation.Token }));
        using var archive = new ZipArchive(new MemoryStream(Word.Export(design)));
        Assert.NotNull(archive.GetEntry("word/document.xml"));
    }

    [Fact]
    public void CanCreateSpreadsheetAndRejectsUnsupportedExtensions()
    {
        Assert.Throws<ArgumentNullException>(() => new ExcelWorkbookExporter().Export(null!));
        var workbook = Spreadsheet.CreateWorkbook();
        var sheet = workbook.AddSheet("Data");
        sheet.Cell("A1").Value(12);
        sheet.Cell("A2").Formula("=A1*2");

        using var archive = new ZipArchive(new MemoryStream(workbook.ToXlsx()));
        Assert.NotNull(archive.GetEntry("xl/worksheets/sheet1.xml"));

        var folder = Directory.CreateTempSubdirectory("pvad-sdk-creation-");
        try
        {
            foreach (var extension in new[] { ".xlsx", ".csv", ".tsv" })
            {
                var path = Path.Combine(folder.FullName, "output" + extension);
                workbook.Save(path);
                Assert.True(new FileInfo(path).Length > 0);
            }

            foreach (var extension in new[] { ".xls", ".unknown", "" })
            {
                var path = Path.Combine(folder.FullName, "output" + extension);
                Assert.Throws<NotSupportedException>(() => workbook.Save(path));
                Assert.False(File.Exists(path));
            }
        }
        finally
        {
            folder.Delete(recursive: true);
        }
    }
}
