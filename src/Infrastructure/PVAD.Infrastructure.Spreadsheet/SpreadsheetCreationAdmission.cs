#if PVAD_SDK_CREATE_ONLY
using PVAD.Licensing;

namespace PVAD.Infrastructure.Spreadsheet;

/// <summary>
/// A creation operation remains local to the spreadsheet assembly. This keeps the
/// native authority private while retaining one admission for a complete export or calculation.
/// </summary>
internal sealed class SpreadsheetCreationAdmission : IDisposable
{
    private static readonly AsyncLocal<SpreadsheetCreationAdmission?> Active = new();
    private readonly SpreadsheetCreationAdmission? parent;
    private readonly string capability;
    private int closed;

    private SpreadsheetCreationAdmission(string capability)
    {
        this.capability = capability;
        parent = Active.Value;
        Active.Value = this;
    }

    internal static SpreadsheetCreationAdmission Begin(string capability)
    {
        PvadLicense.RequireCapability(PvadLicenseProducts.Spreadsheet, capability);
        return new(capability);
    }

    internal static void Demand(string capability, string? alternativeCapability = null)
    {
        var current = Active.Value;
        if (current is null || Volatile.Read(ref current.closed) != 0 ||
            current.capability != capability && current.capability != alternativeCapability)
            throw new InvalidOperationException("An admitted spreadsheet creation operation is required.");
    }

    public void Dispose()
    {
        if (Volatile.Read(ref closed) != 0) return;
        if (!ReferenceEquals(Active.Value, this))
            throw new InvalidOperationException("Spreadsheet creation operations must close in stack order.");
        Interlocked.Exchange(ref closed, 1);
        Active.Value = parent;
    }
}
#endif
