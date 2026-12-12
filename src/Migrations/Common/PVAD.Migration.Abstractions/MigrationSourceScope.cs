namespace PVAD.Migration.Abstractions;

/// <summary>
/// Source range (1-based lines) a converter is currently processing. Diagnostics created
/// while a location is active take it over, so converters do not pass lines explicitly.
/// </summary>
public static class MigrationSourceScope
{
    private static readonly AsyncLocal<Range?> CurrentRange = new();

    public static int? CurrentLine => CurrentRange.Value?.Line;

    public static int? CurrentEndLine => CurrentRange.Value?.EndLine;

    /// <summary>Marks <paramref name="line"/>..<paramref name="endLine"/> as current until the scope is disposed.</summary>
    public static IDisposable Enter(int line, int? endLine = null)
    {
        if (line < 1) return NoScope.Instance;
        var previous = CurrentRange.Value;
        CurrentRange.Value = new Range(line, Math.Max(line, endLine ?? line));
        return new Scope(previous);
    }

    /// <summary>Runs code without a current location, e.g. a whole-document summary.</summary>
    public static IDisposable Suspend()
    {
        var previous = CurrentRange.Value;
        CurrentRange.Value = null;
        return new Scope(previous);
    }

    private sealed record Range(int Line, int EndLine);

    private sealed class Scope(Range? previous) : IDisposable
    {
        private bool disposed;

        public void Dispose()
        {
            if (disposed) return;
            disposed = true;
            CurrentRange.Value = previous;
        }
    }

    private sealed class NoScope : IDisposable
    {
        public static readonly NoScope Instance = new();
        public void Dispose() { }
    }
}
