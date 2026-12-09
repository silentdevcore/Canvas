namespace PVAD.Migration.Abstractions;

public sealed class MigrationDiagnostic
{
    public required string Id { get; init; }

    public required string Message { get; init; }

    public MigrationDiagnosticSeverity Severity { get; init; } = MigrationDiagnosticSeverity.Info;

    /// <summary>1-based first source line the diagnostic refers to; null for whole-document diagnostics.</summary>
    public int? Line { get; init; } = MigrationSourceScope.CurrentLine;

    /// <summary>1-based last source line of the referenced range.</summary>
    public int? EndLine { get; init; } = MigrationSourceScope.CurrentEndLine;
}
