using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using PVAD.Migration.Abstractions;

namespace PVAD.Migration.Pdf.Code.IText7.Tests;

/// <summary>
/// Runs the migrated code. A using declaration wrote the iText document on every exit of its block, also when a
/// called method or constructor threw; a plain declaration wrote it at Close(). The migrated code must save at the
/// same moments, once.
/// </summary>
public sealed class IText7MigrationRuntimeTests
{
    private const string Usings = """
        using iText.Kernel.Pdf;
        using iText.Layout;
        using iText.Layout.Element;

        """;

    private const string IndirectSource = """
        public static class Letter
        {
            public static void Write(string path, bool fail)
            {
                using var writer = new PdfWriter(path);
                using var pdf = new PdfDocument(writer);
                using var document = new Document(pdf);
                document.Add(new Paragraph("Head"));
                document.Add(new Paragraph(Source.ReadText(fail)));
            }
        }

        public static class Source
        {
            public static string ReadText(bool fail) => fail ? throw new System.InvalidOperationException("no text") : "Body";
        }
        """;

    [Fact]
    public void AnExceptionFromACalledMethodStillSavesOnce()
    {
        var result = Migrate(IndirectSource);
        Assert.Single(Method(result, "Write").Body!.Statements.OfType<TryStatementSyntax>());
        Assert.Contains(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT021");

        var failing = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        Assert.Throws<InvalidOperationException>(() => MigratedCodeRunner.Invoke(failing, "Letter", "Write", "out.pdf", true));
        Assert.Equal(["draw Head", "save out.pdf"], MigratedCodeRunner.RecordedCalls(failing));

        var passing = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.Invoke(passing, "Letter", "Write", "out.pdf", false);
        Assert.Equal(["draw Head", "draw Body", "save out.pdf"], MigratedCodeRunner.RecordedCalls(passing));
    }

    [Fact]
    public void AFailingConstructorStillSaves()
    {
        var result = Migrate("""
            public static class Letter
            {
                public static void Write(string path, bool fail)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Head"));
                    var footer = new Footer(fail);
                    document.Add(new Paragraph(footer.Text));
                }
            }

            public sealed class Footer
            {
                public Footer(bool fail)
                {
                    if (fail) throw new System.ArgumentException("no footer");
                }

                public string Text => "Footer";
            }
            """);

        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        Assert.Throws<ArgumentException>(() => MigratedCodeRunner.Invoke(assembly, "Letter", "Write", "out.pdf", true));
        Assert.Equal(["draw Head", "save out.pdf"], MigratedCodeRunner.RecordedCalls(assembly));
    }

    [Fact]
    public void ASaveThatFailsWhileLeavingReportsTheSaveErrorAndRunsOnce()
    {
        // Like iText's Dispose: an error while writing the file replaces the exception that left the block.
        var assembly = MigratedCodeRunner.CompileWithRecorder(Migrate(IndirectSource).MigratedCode);
        MigratedCodeRunner.FailSave(assembly, true);

        var error = Assert.Throws<IOException>(() => MigratedCodeRunner.Invoke(assembly, "Letter", "Write", "out.pdf", true));
        Assert.Equal("save failed", error.Message);
        Assert.Single(MigratedCodeRunner.RecordedCalls(assembly), call => call.StartsWith("save", StringComparison.Ordinal));
    }

    [Fact]
    public void NestedDocumentsSaveInnerFirstWhenAnExceptionLeavesBoth()
    {
        var result = Migrate("""
            public static class Pair
            {
                public static void Write(string first, string second, bool fail)
                {
                    using var writerA = new PdfWriter(first);
                    using var pdfA = new PdfDocument(writerA);
                    using var documentA = new Document(pdfA);
                    documentA.Add(new Paragraph("A"));
                    using var writerB = new PdfWriter(second);
                    using var pdfB = new PdfDocument(writerB);
                    using var documentB = new Document(pdfB);
                    documentB.Add(new Paragraph(Source.ReadText(fail)));
                }
            }

            public static class Source
            {
                public static string ReadText(bool fail) => fail ? throw new System.InvalidOperationException("no text") : "B";
            }
            """);

        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        Assert.Throws<InvalidOperationException>(() => MigratedCodeRunner.Invoke(assembly, "Pair", "Write", "a.pdf", "b.pdf", true));
        Assert.Equal(["draw A", "save b.pdf", "save a.pdf"], MigratedCodeRunner.RecordedCalls(assembly));
    }

    [Fact]
    public void LocalFunctionsKeepTheVariablesTheyCaptureAndStayVisibleToEarlierCode()
    {
        // The reviewed case: the try must not hide 'label' from Text() (CS0103).
        var result = Migrate("""
            public static class Letter
            {
                public static void Write(string path, bool early)
                {
                    var title = Title();
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    var label = "Hello";
                    string Text() => label;
                    document.Add(new Paragraph(Text()));
                    document.Add(new Paragraph(Combine(title)));
                    if (early) return;
                    document.Add(new Paragraph("Rest"));

                    string Title() => Upper("report");
                    string Combine(string value) => Upper(value) + " " + label;
                    string Upper(string value) => value.ToUpperInvariant();
                }
            }
            """);

        var method = Method(result, "Write");
        var guarded = Assert.Single(method.Body!.Statements.OfType<TryStatementSyntax>());
        var inside = guarded.Block.Statements.OfType<LocalFunctionStatementSyntax>().Select(function => function.Identifier.ValueText);
        var after = method.Body.Statements.OfType<LocalFunctionStatementSyntax>().Select(function => function.Identifier.ValueText);
        Assert.Equal(["Text", "Combine"], inside);
        Assert.Equal(["Title", "Upper"], after);

        var early = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.Invoke(early, "Letter", "Write", "out.pdf", true);
        Assert.Equal(["draw Hello", "draw REPORT Hello", "save out.pdf"], MigratedCodeRunner.RecordedCalls(early));

        var full = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.Invoke(full, "Letter", "Write", "out.pdf", false);
        Assert.Equal(["draw Hello", "draw REPORT Hello", "draw Rest", "save out.pdf"], MigratedCodeRunner.RecordedCalls(full));
    }

    [Fact]
    public void ALocalFunctionNeededOnBothSidesIsReportedAndStillCompiles()
    {
        // Total() reads the field, but a block below declares a local of the same name, so it cannot be placed
        // safely; the migration says so instead of producing code that does not compile.
        var result = Migrate("""
            public static class Report
            {
                private static string total = "T";

                public static void Write(string path, bool early)
                {
                    var head = Total();
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph(head));
                    if (early)
                    {
                        var total = "x";
                        document.Add(new Paragraph(total));
                        return;
                    }

                    string Total() => total;
                }
            }
            """);

        var warning = Assert.Single(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT020");
        Assert.Equal(MigrationDiagnosticSeverity.Warning, warning.Severity);
        Assert.Empty(Method(result, "Write").Body!.Statements.OfType<TryStatementSyntax>());
        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.Invoke(assembly, "Report", "Write", "out.pdf", false);
        Assert.Equal(["draw T", "save out.pdf"], MigratedCodeRunner.RecordedCalls(assembly));
    }

    [Fact]
    public void APlainDocumentIsSavedWhereItWasClosed()
    {
        var result = Migrate("""
            public static class Letter
            {
                public static void Write(string path, bool fail)
                {
                    var writer = new PdfWriter(path);
                    var pdf = new PdfDocument(writer);
                    var document = new Document(pdf);
                    document.Add(new Paragraph("Head"));
                    document.Add(new Paragraph(Source.ReadText(fail)));
                    document.Close();
                    Source.After();
                }
            }

            public static class Source
            {
                public static string ReadText(bool fail) => fail ? throw new System.InvalidOperationException("no text") : "Body";
                public static void After() => PVAD.Pdf.Recorder.Calls.Add("after");
            }
            """);

        var method = Method(result, "Write");
        Assert.Empty(method.Body!.Statements.OfType<TryStatementSyntax>());
        Assert.DoesNotContain("Close()", result.MigratedCode);
        Assert.Contains(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT016");

        var passing = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.Invoke(passing, "Letter", "Write", "out.pdf", false);
        Assert.Equal(["draw Head", "draw Body", "save out.pdf", "after"], MigratedCodeRunner.RecordedCalls(passing));

        // The original never closed (wrote) the document when ReadText threw.
        var failing = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        Assert.Throws<InvalidOperationException>(() => MigratedCodeRunner.Invoke(failing, "Letter", "Write", "out.pdf", true));
        Assert.Equal(["draw Head"], MigratedCodeRunner.RecordedCalls(failing));
    }

    [Fact]
    public void APlainDocumentThatIsNeverClosedIsReported()
    {
        var result = Migrate("""
            public static class Letter
            {
                public static void Write(string path)
                {
                    var writer = new PdfWriter(path);
                    var pdf = new PdfDocument(writer);
                    var document = new Document(pdf);
                    document.Add(new Paragraph("Head"));
                }
            }
            """);

        var warning = Assert.Single(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT022");
        Assert.Equal(MigrationDiagnosticSeverity.Warning, warning.Severity);
        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.Invoke(assembly, "Letter", "Write", "out.pdf");
        Assert.Equal(["draw Head", "save out.pdf"], MigratedCodeRunner.RecordedCalls(assembly));
    }

    [Fact]
    public void TheRealPdfLibraryWritesTheFileWhenACalledMethodThrows()
    {
        var assembly = MigratedCodeRunner.CompileWithPvadPdf(Migrate(IndirectSource).MigratedCode);
        var directory = Directory.CreateTempSubdirectory("pvad-itext-lifetime-");
        try
        {
            var failed = Path.Combine(directory.FullName, "failed.pdf");
            Assert.Throws<InvalidOperationException>(() => MigratedCodeRunner.Invoke(assembly, "Letter", "Write", failed, true));
            AssertPdf(failed);

            var complete = Path.Combine(directory.FullName, "complete.pdf");
            MigratedCodeRunner.Invoke(assembly, "Letter", "Write", complete, false);
            AssertPdf(complete);
            Assert.True(new FileInfo(complete).Length > new FileInfo(failed).Length, "The complete letter has more text.");
        }
        finally
        {
            directory.Delete(recursive: true);
        }
    }

    private static void AssertPdf(string path)
    {
        Assert.True(File.Exists(path), $"{path} was not written.");
        var bytes = File.ReadAllBytes(path);
        Assert.Equal("%PDF", System.Text.Encoding.ASCII.GetString(bytes, 0, 4));
        Assert.Contains("%%EOF", System.Text.Encoding.ASCII.GetString(bytes[^32..]));
    }

    private static MigrationResult Migrate(string body) => new IText7Migration().Migrate(Usings + body);

    private static MethodDeclarationSyntax Method(MigrationResult result, string name) =>
        CSharpSyntaxTree.ParseText(result.MigratedCode).GetRoot().DescendantNodes().OfType<MethodDeclarationSyntax>()
            .Single(method => method.Identifier.ValueText == name);
}
