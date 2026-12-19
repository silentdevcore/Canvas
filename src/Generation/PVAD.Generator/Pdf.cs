using PVAD.Pdf;

namespace PVAD.Generator;

/// <summary>
/// PVADE facade for the PVAD PDF generator.
/// </summary>
public static class Pdf
{
    /// <summary>
    /// Creates a licensed PDF document for adding pages and content.
/// Serialize the result with <see cref="PdfDocument.ToBytes"/> or
/// <see cref="PdfDocument.Save(Stream, PdfSaveOptions)"/>. The caller owns any output stream.
    /// </summary>
#pragma warning disable PVAD0001 // The facade is the preferred public entry point for constructing PdfDocument.
    public static PdfDocument CreateDocument(PdfStandardFont defaultFont = PdfStandardFont.Helvetica) =>
        new(defaultFont);
#pragma warning restore PVAD0001
}
