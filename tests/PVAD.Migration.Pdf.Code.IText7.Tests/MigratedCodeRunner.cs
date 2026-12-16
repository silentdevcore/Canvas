using System.Reflection;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

namespace PVAD.Migration.Pdf.Code.IText7.Tests;

/// <summary>Compiles migrated code, loads it and calls one of its static methods.</summary>
internal static class MigratedCodeRunner
{
    /// <summary>
    /// A PVAD.Pdf stand-in that records what the migrated code does, in order. Lets a test observe when Save
    /// runs relative to an exception, without a license or a file.
    /// </summary>
    public const string RecordingFacade = """
        namespace PVAD.Pdf
        {
            public static class Recorder
            {
                public static System.Collections.Generic.List<string> Calls { get; } = new();
                public static bool FailSave { get; set; }
                /// <summary>Writes a small file (or stream content) on save, so code reading the output can be observed.</summary>
                public static bool WriteFiles { get; set; }
            }

            public sealed class PdfDocument
            {
                public PdfPage AddPage() => new();
                public void Save(string path)
                {
                    Recorder.Calls.Add("save " + System.IO.Path.GetFileName(path));
                    if (Recorder.FailSave) throw new System.IO.IOException("save failed");
                    if (Recorder.WriteFiles) System.IO.File.WriteAllText(path, "%PDF-saved");
                }

                public void Save(System.IO.Stream stream)
                {
                    Recorder.Calls.Add("save stream");
                    if (Recorder.FailSave) throw new System.IO.IOException("save failed");
                    var bytes = System.Text.Encoding.ASCII.GetBytes("%PDF-saved");
                    stream.Write(bytes, 0, bytes.Length);
                }
            }

            public sealed class PdfPage
            {
                public void DrawTextFromTop(string text, double x, double top, double fontSize) => Recorder.Calls.Add("draw " + text);
            }
        }
        """;

    /// <summary>The platform assemblies without the real PVAD.Pdf, so a stand-in can take its place.</summary>
    public static IEnumerable<MetadataReference> PlatformReferences() =>
        ((string)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES")!)
            .Split(Path.PathSeparator)
            .Where(path => !string.Equals(Path.GetFileNameWithoutExtension(path), "PVAD.Pdf", StringComparison.OrdinalIgnoreCase))
            .Select(path => MetadataReference.CreateFromFile(path));

    /// <summary>Compiles the migrated code with the recording stand-in.</summary>
    public static Assembly CompileWithRecorder(string code, string extra = "") =>
        Compile(code, PlatformReferences(), [RecordingFacade, extra]);

    /// <summary>Compiles the migrated code against the real PVAD.Pdf library.</summary>
    public static Assembly CompileWithPvadPdf(string code, string extra = "") =>
        Compile(code,
            PlatformReferences().Append(MetadataReference.CreateFromFile(typeof(PVAD.Pdf.PdfDocument).Assembly.Location)),
            [extra]);

    public static IReadOnlyList<string> RecordedCalls(Assembly assembly) =>
        (IReadOnlyList<string>)assembly.GetType("PVAD.Pdf.Recorder")!.GetProperty("Calls")!.GetValue(null)!;

    public static void FailSave(Assembly assembly, bool fail) =>
        assembly.GetType("PVAD.Pdf.Recorder")!.GetProperty("FailSave")!.SetValue(null, fail);

    public static void WriteFiles(Assembly assembly, bool write) =>
        assembly.GetType("PVAD.Pdf.Recorder")!.GetProperty("WriteFiles")!.SetValue(null, write);

    /// <summary>Calls a static method; an exception it throws is rethrown as is.</summary>
    public static object? Invoke(Assembly assembly, string type, string method, params object?[] arguments)
    {
        try
        {
            return assembly.GetType(type, throwOnError: true)!.GetMethod(method)!.Invoke(null, arguments);
        }
        catch (TargetInvocationException exception) when (exception.InnerException is not null)
        {
            System.Runtime.ExceptionServices.ExceptionDispatchInfo.Capture(exception.InnerException).Throw();
            throw;
        }
    }

    private static Assembly Compile(string code, IEnumerable<MetadataReference> references, IEnumerable<string> extraSources)
    {
        var trees = new[] { code }.Concat(extraSources.Where(source => source.Length > 0))
            .Select(source => CSharpSyntaxTree.ParseText(source));
        var compilation = CSharpCompilation.Create(
            $"Migrated_{Guid.NewGuid():N}", trees, references,
            new CSharpCompilationOptions(OutputKind.DynamicallyLinkedLibrary));
        using var stream = new MemoryStream();
        var emitted = compilation.Emit(stream);
        Assert.True(emitted.Success, string.Join(Environment.NewLine,
            emitted.Diagnostics.Where(diagnostic => diagnostic.Severity == DiagnosticSeverity.Error)) + Environment.NewLine + code);
        return Assembly.Load(stream.ToArray());
    }
}
