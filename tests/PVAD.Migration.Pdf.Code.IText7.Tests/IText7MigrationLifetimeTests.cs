using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

namespace PVAD.Migration.Pdf.Code.IText7.Tests;

/// <summary>
/// The iText document was written when its using declaration ended, on every exit of the block.
/// The migrated code must save on the same exits and still compile.
/// </summary>
public sealed class IText7MigrationLifetimeTests
{
    private const string Usings = """
        using iText.Kernel.Pdf;
        using iText.Layout;
        using iText.Layout.Element;

        """;

    [Fact]
    public void EarlyReturnSavesInAFinallyBlock()
    {
        var result = Migrate("""
            public static class Letter
            {
                public static string Write(string path, bool shortVersion)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Order confirmation"));
                    if (shortVersion)
                    {
                        return path;
                    }
                    document.Add(new Paragraph("Details"));
                    return path;
                }
            }
            """);

        var method = Method(result.MigratedCode, "Write");
        var guarded = Assert.Single(method.Body!.Statements.OfType<TryStatementSyntax>());
        Assert.Equal("document.Save(path);", guarded.Finally!.Block.Statements.Single().ToString());
        Assert.Single(SaveCalls(method));
        Assert.Contains("return path;", guarded.Block.ToString());
        Assert.Contains(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT021");
        AssertCompiles(result.MigratedCode);
    }

    [Fact]
    public void ThrowAndNestedReturnsInLoopsAlsoSave()
    {
        var result = Migrate("""
            public static class Report
            {
                public static void Write(string path, string[] lines)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    foreach (var line in lines)
                    {
                        if (line.Length == 0) return;
                        if (line == "!") throw new System.InvalidOperationException("bad line");
                        document.Add(new Paragraph(line));
                    }
                }
            }
            """);

        var method = Method(result.MigratedCode, "Write");
        var guarded = Assert.Single(method.Body!.Statements.OfType<TryStatementSyntax>());
        Assert.Contains("throw new System.InvalidOperationException", guarded.Block.ToString());
        Assert.Single(SaveCalls(method));
        AssertCompiles(result.MigratedCode);
    }

    [Fact]
    public void TwoDocumentsSaveInReverseOrderOnEveryExit()
    {
        var result = Migrate("""
            public static class Pair
            {
                public static int Write(string first, string second, bool stop)
                {
                    using var writerA = new PdfWriter(first);
                    using var pdfA = new PdfDocument(writerA);
                    using var documentA = new Document(pdfA);
                    documentA.Add(new Paragraph("A"));
                    using var writerB = new PdfWriter(second);
                    using var pdfB = new PdfDocument(writerB);
                    using var documentB = new Document(pdfB);
                    documentB.Add(new Paragraph("B"));
                    if (stop) return 1;
                    return 2;
                }
            }
            """);

        var method = Method(result.MigratedCode, "Write");
        var outer = Assert.Single(method.Body!.Statements.OfType<TryStatementSyntax>());
        Assert.Equal("documentA.Save(first);", outer.Finally!.Block.Statements.Single().ToString());
        var inner = Assert.Single(outer.Block.Statements.OfType<TryStatementSyntax>());
        Assert.Equal("documentB.Save(second);", inner.Finally!.Block.Statements.Single().ToString());
        Assert.Contains("var documentBPage = documentB.AddPage();", result.MigratedCode);
        Assert.Contains("documentBPage.DrawTextFromTop(\"B\", 40, 40, 12)", result.MigratedCode);
        AssertCompiles(result.MigratedCode);
    }

    [Fact]
    public void EqualNamesInDifferentMethodsKeepTheirOwnTargetAndPosition()
    {
        var result = Migrate("""
            public static class Letters
            {
                public static void First(string firstPath)
                {
                    using var writer = new PdfWriter(firstPath);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("First"));
                }

                public static void Second(string secondPath)
                {
                    using var writer = new PdfWriter(secondPath);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    document.Add(new Paragraph("Second"));
                }
            }
            """);

        Assert.Equal("document.Save(firstPath);", Assert.Single(SaveCalls(Method(result.MigratedCode, "First"))));
        Assert.Equal("document.Save(secondPath);", Assert.Single(SaveCalls(Method(result.MigratedCode, "Second"))));
        // Each method's document starts at the top of its own page.
        Assert.Contains("page.DrawTextFromTop(\"First\", 40, 40, 12)", result.MigratedCode);
        Assert.Contains("page.DrawTextFromTop(\"Second\", 40, 40, 12)", result.MigratedCode);
        AssertCompiles(result.MigratedCode);
    }

    [Fact]
    public void ReturnsInsideLambdasStayInTheLambdaAndTheBlockSavesOnce()
    {
        var result = Migrate("""
            public static class Linear
            {
                public static string Write(string path)
                {
                    using var writer = new PdfWriter(path);
                    using var pdf = new PdfDocument(writer);
                    using var document = new Document(pdf);
                    System.Func<string, string> upper = text => { return text.ToUpperInvariant(); };
                    document.Add(new Paragraph("Total"));
                    return path;
                }
            }
            """);

        var method = Method(result.MigratedCode, "Write");
        // The using declaration is kept structurally (one finally for the whole block); the lambda is left as it was.
        var guarded = Assert.Single(method.Body!.Statements.OfType<TryStatementSyntax>());
        Assert.Equal("document.Save(path);", Assert.Single(guarded.Finally!.Block.Statements).ToString());
        Assert.Single(method.DescendantNodes().OfType<TryStatementSyntax>());
        Assert.Equal("return path;", guarded.Block.Statements[^1].ToString());
        AssertCompiles(result.MigratedCode);
    }

    [Fact]
    public void EarlyExitsInTopLevelStatementsSaveInAFinallyBlock()
    {
        var result = Migrate("""
            var path = args.Length > 0 ? args[0] : "out.pdf";
            using var writer = new PdfWriter(path);
            using var pdf = new PdfDocument(writer);
            using var document = new Document(pdf);
            document.Add(new Paragraph("Hello"));
            if (args.Length > 1) return;
            document.Add(new Paragraph("More"));
            """);

        var guarded = Assert.Single(CSharpSyntaxTree.ParseText(result.MigratedCode).GetRoot()
            .DescendantNodes().OfType<TryStatementSyntax>());
        Assert.Equal("document.Save(path);", guarded.Finally!.Block.Statements.Single().ToString());
        Assert.Single(SaveCalls(CSharpSyntaxTree.ParseText(result.MigratedCode).GetRoot()));
        Assert.Contains(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT021");
        AssertCompiles(result.MigratedCode, OutputKind.ConsoleApplication);
    }

    private static PVAD.Migration.Abstractions.MigrationResult Migrate(string body) =>
        new IText7Migration().Migrate(Usings + body);

    private static MethodDeclarationSyntax Method(string code, string name) =>
        CSharpSyntaxTree.ParseText(code).GetRoot().DescendantNodes().OfType<MethodDeclarationSyntax>()
            .Single(method => method.Identifier.ValueText == name);

    private static List<string> SaveCalls(SyntaxNode node) =>
        node.DescendantNodes().OfType<ExpressionStatementSyntax>()
            .Where(statement => statement.ToString().Contains(".Save(", StringComparison.Ordinal))
            .Select(statement => statement.ToString()).ToList();

    /// <summary>Compiles the migrated code against the PVAD.Pdf members it uses.</summary>
    private static void AssertCompiles(string code, OutputKind kind = OutputKind.DynamicallyLinkedLibrary)
    {
        const string facade = """
            namespace PVAD.Pdf
            {
                public sealed class PdfDocument
                {
                    public PdfPage AddPage() => new();
                    public void Save(string path) { }
                }

                public sealed class PdfPage
                {
                    public void DrawTextFromTop(string text, double x, double top, double fontSize) { }
                }
            }
            """;
        var compilation = CSharpCompilation.Create(
            "Migrated",
            [CSharpSyntaxTree.ParseText(code), CSharpSyntaxTree.ParseText(facade)],
            MigratedCodeRunner.PlatformReferences(),
            new CSharpCompilationOptions(kind));
        var errors = compilation.GetDiagnostics().Where(diagnostic => diagnostic.Severity == DiagnosticSeverity.Error).ToList();
        Assert.True(errors.Count == 0, string.Join(Environment.NewLine, errors) + Environment.NewLine + code);
    }
}
