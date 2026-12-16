using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using PVAD.Migration.Abstractions;

namespace PVAD.Migration.Pdf.Code.IText7.Tests;

/// <summary>
/// The marker that makes an explicit Close() save once (<c>documentSaved</c>) is a new local variable. Its name must
/// not clash with any name of the declaration space it lands in (CS0136/CS0128): parameters of the method, lambda or
/// local function, outer locals, also unused ones and ones declared later. The migrated code is compiled and run.
/// </summary>
public sealed class IText7MigrationGeneratedNameTests : IDisposable
{
    private const string Usings = """
        using iText.Kernel.Pdf;
        using iText.Layout;
        using iText.Layout.Element;

        """;

    private const string CloseThenRead = """
        using var writer = new PdfWriter(path);
        using var pdf = new PdfDocument(writer);
        using var document = new Document(pdf);
        document.Add(new Paragraph("Hello"));
        document.Close();
        """;

    private readonly DirectoryInfo _directory = Directory.CreateTempSubdirectory("pvad-itext-names-");

    public void Dispose() => _directory.Delete(recursive: true);

    [Fact]
    public void AnUnusedMethodParameterWithTheMarkerNameIsNotRedeclared()
    {
        // The reviewed reproduction (CS0136): the parameter is never used.
        var code = Migrate($$"""
            public static class Sample
            {
                public static int Write(string path, bool documentSaved)
                {
                    {{CloseThenRead}}
                    return System.IO.File.ReadAllBytes(path).Length;
                }
            }
            """);

        AssertReadsTheFinishedFileAndSavesOnce(code, "Sample", "Write", [PathOf("parameter.pdf"), true]);
        Assert.DoesNotContain("var documentSaved ", code);
    }

    [Fact]
    public void AnOuterLocalWithTheMarkerNameIsKeptAndStillReadable()
    {
        var code = Migrate($$"""
            public static class Sample
            {
                public static int Write(string path)
                {
                    var documentSaved = 7;
                    var length = 0;
                    if (path.Length > 0)
                    {
                        {{CloseThenRead}}
                        length = System.IO.File.ReadAllBytes(path).Length;
                    }

                    return length + documentSaved;
                }
            }
            """);

        AssertReadsTheFinishedFileAndSavesOnce(code, "Sample", "Write", [PathOf("outer.pdf")], extraLength: 7);
    }

    [Fact]
    public void ALocalDeclaredLaterInTheOuterBlockAlsoCounts()
    {
        var code = Migrate($$"""
            public static class Sample
            {
                public static int Write(string path)
                {
                    var length = 0;
                    {
                        {{CloseThenRead}}
                        length = System.IO.File.ReadAllBytes(path).Length;
                    }

                    var documentSaved = 7;
                    return length + documentSaved;
                }
            }
            """);

        AssertReadsTheFinishedFileAndSavesOnce(code, "Sample", "Write", [PathOf("later.pdf")], extraLength: 7);
    }

    [Fact]
    public void AnAlreadyTakenFallbackNameIsSkippedToo()
    {
        var code = Migrate($$"""
            public static class Sample
            {
                public static int Write(string path, bool documentSaved, int documentSaved2)
                {
                    {{CloseThenRead}}
                    var documentSaved3 = System.IO.File.ReadAllBytes(path).Length;
                    return documentSaved3 + documentSaved2;
                }
            }
            """);

        AssertReadsTheFinishedFileAndSavesOnce(code, "Sample", "Write", [PathOf("fallback.pdf"), true, 0]);
        Assert.Contains("var documentSaved4 = false;", code);
    }

    [Fact]
    public void ParametersOfTheEnclosingLambdaAndMethodCount()
    {
        var code = Migrate($$"""
            public static class Sample
            {
                public static int Write(string target, bool documentSaved)
                {
                    System.Func<string, int, int> write = (path, documentSaved2) =>
                    {
                        {{CloseThenRead}}
                        return System.IO.File.ReadAllBytes(path).Length + documentSaved2;
                    };
                    return write(target, 0);
                }
            }
            """);

        AssertReadsTheFinishedFileAndSavesOnce(code, "Sample", "Write", [PathOf("lambda.pdf"), false]);
        // The method's unused parameter and the lambda's parameter are both taken.
        Assert.Contains("var documentSaved3 = false;", code);
    }

    [Fact]
    public void ParametersOfALocalFunctionCount()
    {
        var code = Migrate("""
            public static class Sample
            {
                public static int Write(string path)
                {
                    return Run(path, 0);

                    static int Run(string path, int documentSaved)
                    {
                        using var writer = new PdfWriter(path);
                        using var pdf = new PdfDocument(writer);
                        using var document = new Document(pdf);
                        document.Add(new Paragraph("Hello"));
                        document.Close();
                        return System.IO.File.ReadAllBytes(path).Length + documentSaved;
                    }
                }
            }
            """);

        AssertReadsTheFinishedFileAndSavesOnce(code, "Sample", "Write", [PathOf("local-function.pdf")]);
        Assert.Contains("var documentSaved2 = false;", code);
    }

    [Fact]
    public void TopLevelStatementsShareOneDeclarationSpace()
    {
        var code = Migrate("""
            var path = args[0];
            using var writer = new PdfWriter(path);
            using var pdf = new PdfDocument(writer);
            using var document = new Document(pdf);
            document.Add(new Paragraph("Hello"));
            document.Close();
            var documentSaved = System.IO.File.ReadAllBytes(path).Length;
            System.Console.WriteLine(documentSaved);
            """);

        var compilation = CSharpCompilation.Create("TopLevel",
            [CSharpSyntaxTree.ParseText(code), CSharpSyntaxTree.ParseText(MigratedCodeRunner.RecordingFacade)],
            MigratedCodeRunner.PlatformReferences(), new CSharpCompilationOptions(OutputKind.ConsoleApplication));
        var errors = compilation.GetDiagnostics().Where(diagnostic => diagnostic.Severity == DiagnosticSeverity.Error).ToList();
        Assert.True(errors.Count == 0, string.Join(Environment.NewLine, errors) + Environment.NewLine + code);
    }

    private void AssertReadsTheFinishedFileAndSavesOnce(string code, string type, string method, object?[] arguments, int extraLength = 0)
    {
        var assembly = MigratedCodeRunner.CompileWithRecorder(code);
        MigratedCodeRunner.WriteFiles(assembly, true);

        // Close() still finishes the file before the code after it reads it.
        Assert.Equal("%PDF-saved".Length + extraLength, MigratedCodeRunner.Invoke(assembly, type, method, arguments));
        Assert.Single(MigratedCodeRunner.RecordedCalls(assembly), call => call.StartsWith("save", StringComparison.Ordinal));
    }

    private string PathOf(string name) => Path.Combine(_directory.FullName, name);

    private static string Migrate(string body)
    {
        var result = new IText7Migration().Migrate(Usings + body);
        Assert.Contains(result.Diagnostics, diagnostic => diagnostic.Id == "CANMIGITEXT016");
        return result.MigratedCode;
    }
}
