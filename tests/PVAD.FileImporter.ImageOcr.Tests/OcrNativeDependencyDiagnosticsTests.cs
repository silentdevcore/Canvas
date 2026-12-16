using System.Reflection;
using PVAD.FileImporter.ImageOcr;

namespace PVAD.FileImporter.ImageOcr.Tests;

public sealed class OcrNativeDependencyDiagnosticsTests
{
    [Fact]
    public void MissingLibraryWrappedByReflectionIsRecognized()
    {
        // The Tesseract wrapper reports a missing Leptonica library this way.
        var missing = new DllNotFoundException("Failed to find library \"libleptonica-1.82.0.dylib\" for platform x64.");
        var wrapped = new TargetInvocationException(missing);

        Assert.Same(missing, EmbeddedTesseractOcrEngine.FindMissingNativeLibrary(wrapped));
    }

    [Fact]
    public void MissingLibraryInsideTypeInitializationAndReflectionIsRecognized()
    {
        var missing = new DllNotFoundException("libtesseract50.dylib");
        var wrapped = new TypeInitializationException("Tesseract.Interop", new TargetInvocationException(missing));

        Assert.Same(missing, EmbeddedTesseractOcrEngine.FindMissingNativeLibrary(wrapped));
        Assert.Same(missing, EmbeddedTesseractOcrEngine.FindMissingNativeLibrary(missing));
    }

    [Fact]
    public void OtherFailuresAreNotReportedAsMissingLibraries()
    {
        Assert.Null(EmbeddedTesseractOcrEngine.FindMissingNativeLibrary(
            new TargetInvocationException(new InvalidOperationException("OCR failed"))));
        // A missing library behind an unrelated exception is not unwrapped.
        Assert.Null(EmbeddedTesseractOcrEngine.FindMissingNativeLibrary(
            new InvalidOperationException("outer", new DllNotFoundException("lib"))));
    }
}
