namespace PVAD.Pdf;

/// <summary>An affine transform in PDF page coordinates.</summary>
public readonly record struct PdfAffineTransform(double A, double B, double C, double D, double E, double F)
{
    internal PdfAffineTransform Compose(PdfAffineTransform other) => new(
        A*other.A+C*other.B, B*other.A+D*other.B, A*other.C+C*other.D, B*other.C+D*other.D,
        A*other.E+C*other.F+E, B*other.E+D*other.F+F);
    internal double[] Values => [A, B, C, D, E, F];
}
