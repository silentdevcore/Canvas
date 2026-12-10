namespace PVAD.Pdf.Layout;

internal abstract record PdfPageElement
{
    internal PdfAffineTransform? Transform { get; set; }
    internal PdfAccessibilityProperties? Accessibility { get; set; }

    internal bool IsArtifact { get; set; }
}
