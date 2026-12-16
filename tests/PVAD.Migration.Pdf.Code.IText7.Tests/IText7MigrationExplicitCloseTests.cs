using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using PVAD.Migration.Abstractions;

namespace PVAD.Migration.Pdf.Code.IText7.Tests;

/// <summary>
/// Runs migrated code of using documents. An explicit Close() finished the iText file at that point, before the code
/// after it (F2); the dispose of the using declaration finished it on every other way out of the block, whatever
/// threw (F3). The migrated code must save at the same moments, exactly once.
/// </summary>
public sealed class IText7MigrationExplicitCloseTests : IDisposable
{
    private const string Usings = """
        using iText.Kernel.Pdf;
        using iText.Layout;
        using iText.Layout.Element;

        """;

    private readonly DirectoryInfo _directory = Directory.CreateTempSubdirectory("pvad-itext-close-");

    public void Dispose() => _directory.Delete(recursive: true);

    private const string CloseThenReadSource = """
        public static class Report
        {
            public static int Write(string path)
            {
                using var writer = new PdfWriter(path);
                using var pdf = new PdfDocument(writer);
                using var document = new Document(pdf);
                document.Add(new Paragraph("Hello"));
                document.Close();
                return System.IO.File.ReadAllBytes(path).Length;
            }
        }
        """;

    [Fact]
    public void AnExplicitCloseFinishesTheFileBeforeTheCodeAfterItReadsIt()
    {
        // The reviewed reproduction: the save used to move into the finally block behind the file access.
        var result = Migrate(CloseThenReadSource);
        Assert.DoesNotContain("Close()", result.MigratedCode);
        Assert.Contains(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT016");

        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.WriteFiles(assembly, true);
        var path = PathOf("report.pdf");

        var length = MigratedCodeRunner.Invoke(assembly, "Report", "Write", path);

        Assert.Equal("%PDF-saved".Length, length);
        Assert.Equal(["draw Hello", "save report.pdf"], MigratedCodeRunner.RecordedCalls(assembly));
    }

    [Fact]
    public void TheRealPdfLibraryHasWrittenTheCompleteFileWhenTheCodeAfterCloseReadsIt()
    {
        var assembly = MigratedCodeRunner.CompileWithPvadPdf(Migrate(CloseThenReadSource).MigratedCode);
        var path = PathOf("real.pdf");

        var length = (int)MigratedCodeRunner.Invoke(assembly, "Report", "Write", path)!;

        Assert.Equal(new FileInfo(path).Length, length);
        AssertPdf(path);
    }

    [Theory]
    [InlineData(false, new[] { "draw Head", "save out.pdf" })]
    [InlineData(true, new[] { "draw Head", "draw Body", "save out.pdf", "after" })]
    public void AnExceptionBeforeOrAfterAnExplicitCloseSavesExactlyOnce(bool beforeCloseSucceeds, string[] expected)
    {
        var result = Migrate("""
            public static class Letter
            {
                public static void Write(string path, bool textFails, bool afterFails)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Head"));
                    document.Add(new Paragraph(Source.ReadText(textFails)));
                    document.Close();
                    Source.After(afterFails);
                }
            }

            public static class Source
            {
                public static string ReadText(bool fail) => fail ? throw new System.InvalidOperationException("no text") : "Body";

                public static void After(bool fail)
                {
                    PVAD.Pdf.Recorder.Calls.Add("after");
                    if (fail) throw new System.InvalidOperationException("after close");
                }
            }
            """);

        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        Assert.Throws<InvalidOperationException>(() =>
            MigratedCodeRunner.Invoke(assembly, "Letter", "Write", "out.pdf", !beforeCloseSucceeds, beforeCloseSucceeds));
        Assert.Equal(expected, MigratedCodeRunner.RecordedCalls(assembly));
    }

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, false)]
    public void ACloseInsideABranchFinishesTheFileOnlyOnThatBranch(bool finish, bool existsAtReturn)
    {
        // Without the close, the original wrote the file in the dispose, after the return value was computed.
        var result = Migrate("""
            public static class Report
            {
                public static bool Write(string path, bool finish)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Hello"));
                    if (finish)
                    {
                        document.Close();
                    }

                    return System.IO.File.Exists(path);
                }
            }
            """);

        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.WriteFiles(assembly, true);
        var path = PathOf($"branch-{finish}.pdf");

        Assert.Equal(existsAtReturn, MigratedCodeRunner.Invoke(assembly, "Report", "Write", path, finish));
        Assert.True(File.Exists(path), "The dispose writes the file in any case.");
        Assert.Single(MigratedCodeRunner.RecordedCalls(assembly), call => call.StartsWith("save", StringComparison.Ordinal));
    }

    [Fact]
    public void ClosingThePdfDocumentUnderTheLayoutDocumentAlsoFinishesTheFile()
    {
        var result = Migrate("""
            public static class Report
            {
                public static int Write(string path)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Hello"));
                    pdf.Close();
                    return System.IO.File.ReadAllBytes(path).Length;
                }
            }
            """);

        Assert.DoesNotContain("pdf.Close()", result.MigratedCode);
        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        MigratedCodeRunner.WriteFiles(assembly, true);

        Assert.Equal("%PDF-saved".Length, MigratedCodeRunner.Invoke(assembly, "Report", "Write", PathOf("pdf-close.pdf")));
        Assert.Single(MigratedCodeRunner.RecordedCalls(assembly), call => call.StartsWith("save", StringComparison.Ordinal));
    }

    [Fact]
    public void AStreamTargetHoldsTheDocumentAfterAnExplicitClose()
    {
        var result = Migrate("""
            public static class Report
            {
                public static int Write()
                {
                    using var stream = new System.IO.MemoryStream();
                    using var writer = new PdfWriter(stream);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Hello"));
                    document.Close();
                    return stream.ToArray().Length;
                }
            }
            """);

        var recorded = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        Assert.Equal("%PDF-saved".Length, MigratedCodeRunner.Invoke(recorded, "Report", "Write"));
        Assert.Equal(["draw Hello", "save stream"], MigratedCodeRunner.RecordedCalls(recorded));

        var real = MigratedCodeRunner.CompileWithPvadPdf(result.MigratedCode);
        Assert.True((int)MigratedCodeRunner.Invoke(real, "Report", "Write")! > 100, "The real library wrote a PDF into the stream.");
    }

    [Fact]
    public void ASaveThatFailsAtTheExplicitCloseIsNotRepeatedWhenLeaving()
    {
        var assembly = MigratedCodeRunner.CompileWithRecorder(Migrate(CloseThenReadSource).MigratedCode);
        MigratedCodeRunner.FailSave(assembly, true);

        var error = Assert.Throws<IOException>(() => MigratedCodeRunner.Invoke(assembly, "Report", "Write", PathOf("failing.pdf")));
        Assert.Equal("save failed", error.Message);
        Assert.Single(MigratedCodeRunner.RecordedCalls(assembly), call => call.StartsWith("save", StringComparison.Ordinal));
    }

    [Fact]
    public void ACloseAtTheEndOfTheBlockLeavesTheSaveToTheFinallyBlock()
    {
        var result = Migrate("""
            public static class Report
            {
                public static void Write(string path)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Hello"));
                    document.Close();
                }
            }
            """);

        Assert.DoesNotContain("Saved", result.MigratedCode);
        var guarded = Assert.Single(Method(result, "Write").Body!.Statements.OfType<TryStatementSyntax>());
        Assert.Equal("document.Save(path);", Assert.Single(guarded.Finally!.Block.Statements).ToString());
    }

    public static TheoryData<string, string, Type> ExceptionSources => new()
    {
        // Reviewed: a division by zero after the first paragraph.
        { "var ratio = 10 / divisor;\n document.Add(new Paragraph(\"Ratio \" + ratio));", "", typeof(DivideByZeroException) },
        // Reviewed: a property getter inside the drawing call.
        { "document.Add(new Paragraph(Source.Text));", "public static class Source { public static string Text => throw new System.InvalidOperationException(\"getter\"); }", typeof(InvalidOperationException) },
        { "var lines = new[] { \"a\" };\n document.Add(new Paragraph(lines[divisor + 5]));", "", typeof(IndexOutOfRangeException) },
        { "object value = divisor;\n document.Add(new Paragraph((string)value));", "", typeof(InvalidCastException) },
        { "checked { var big = int.MaxValue + divisor + 1; document.Add(new Paragraph(big.ToString())); }", "", typeof(OverflowException) },
    };

    [Theory]
    [MemberData(nameof(ExceptionSources))]
    public void ExceptionsThatNoCallShowsStillSaveOnce(string statements, string extra, Type exception)
    {
        var result = Migrate($$"""
            public static class Letter
            {
                public static void Write(string path, int divisor)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Head"));
                    {{statements}}
                }
            }

            {{extra}}
            """);

        Assert.Contains(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT021");
        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        var thrown = Record.Exception(() => MigratedCodeRunner.Invoke(assembly, "Letter", "Write", "out.pdf", 0));
        Assert.IsType(exception, thrown);
        Assert.Equal(["draw Head", "save out.pdf"], MigratedCodeRunner.RecordedCalls(assembly));
    }

    [Fact]
    public void TheRealPdfLibraryWritesTheFileWhenADivisionThrows()
    {
        var result = Migrate("""
            public static class Letter
            {
                public static void Write(string path, int divisor)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Head"));
                    var ratio = 10 / divisor;
                    document.Add(new Paragraph("Ratio " + ratio));
                }
            }
            """);

        var assembly = MigratedCodeRunner.CompileWithPvadPdf(result.MigratedCode);
        var path = PathOf("division.pdf");
        Assert.Throws<DivideByZeroException>(() => MigratedCodeRunner.Invoke(assembly, "Letter", "Write", path, 0));
        AssertPdf(path);
    }

    [Fact]
    public void AUsingOnTheWriterAloneAlsoSavesOnEveryExit()
    {
        // Disposing the writer finished the file even when the documents above it were plain declarations.
        var result = Migrate("""
            public static class Letter
            {
                public static void Write(string path, int divisor)
                {
                    using var writer = new PdfWriter(path);
                    var pdf = new PdfDocument(writer);
                    var document = new Document(pdf);
                    document.Add(new Paragraph("Head"));
                    document.Add(new Paragraph("Ratio " + 10 / divisor));
                }
            }
            """);

        Assert.DoesNotContain(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT022");
        var assembly = MigratedCodeRunner.CompileWithRecorder(result.MigratedCode);
        Assert.Throws<DivideByZeroException>(() => MigratedCodeRunner.Invoke(assembly, "Letter", "Write", "out.pdf", 0));
        Assert.Equal(["draw Head", "save out.pdf"], MigratedCodeRunner.RecordedCalls(assembly));
    }

    private string PathOf(string name) => Path.Combine(_directory.FullName, name);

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
