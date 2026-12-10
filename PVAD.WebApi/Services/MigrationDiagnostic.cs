namespace PVAD.WebApi.Services;

/// <param name="Line">1-based first source line the diagnostic refers to; null for whole-document findings.</param>
/// <param name="EndLine">1-based last source line of the referenced range.</param>
public sealed record MigrationDiagnostic(string Code, string Severity, string Message, int? Line = null, int? EndLine = null);
