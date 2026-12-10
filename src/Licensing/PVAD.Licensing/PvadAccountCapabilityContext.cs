using System.Collections.Frozen;

namespace PVAD.Licensing;

/// <summary>
/// Trusted host policy intersected with the signed native license. Never grants
/// product rights, never replaces signature verification, and cannot widen a parent.
/// Migration approvals can cover a whole area (<c>migration.pdf.code</c>) or single
/// frameworks (<c>migration.pdf.code.provider.itext7</c>); a provider-scoped area admits
/// only its listed providers.
/// </summary>
internal sealed class PvadAccountCapabilityContext : IDisposable
{
    internal const string ProviderMarker = ".provider.";
    private static readonly AsyncLocal<PvadAccountCapabilityContext?> Slot = new();
    private readonly PvadAccountCapabilityContext? parent;
    private readonly FrozenSet<string> allowed;
    // Migration product -> admitted providers. Absent product = every provider of an allowed area.
    private readonly FrozenDictionary<string, FrozenSet<string>> providers;
    private int closed;

    private PvadAccountCapabilityContext(IEnumerable<string> capabilities)
    {
        parent = Slot.Value;
        var values = capabilities.ToArray();
        allowed = values.Where(capability =>
            PvadAccountLicensePolicy.Capabilities.Any(known => known.Id == capability) && IsAllowed(capability))
            .ToFrozenSet(StringComparer.Ordinal);
        providers = values
            .Select(value => TryParseProvider(value, out var product, out var provider) ? (product, provider) : default)
            .Where(value => value.product is not null && allowed.Contains(value.product) &&
                            IsProviderAllowed(value.product, value.provider!))
            .GroupBy(value => value.product!, StringComparer.Ordinal)
            .ToFrozenDictionary(group => group.Key,
                group => group.Select(value => value.provider!).ToFrozenSet(StringComparer.Ordinal), StringComparer.Ordinal);
        Slot.Value = this;
    }

    internal static string ProviderCapability(string product, string provider) => product + ProviderMarker + provider;

    internal static bool TryParseProvider(string capability, out string? product, out string? provider)
    {
        product = provider = null;
        var marker = capability.IndexOf(ProviderMarker, StringComparison.Ordinal);
        if (marker <= 0) return false;
        var candidate = capability[..marker];
        var key = capability[(marker + ProviderMarker.Length)..];
        if (!PvadLicenseProducts.IsMigration(candidate) || key.Length == 0 || key.Length > 64 ||
            !key.All(character => character is >= 'a' and <= 'z' or >= '0' and <= '9' or '-')) return false;
        product = candidate;
        provider = key;
        return true;
    }

    internal static PvadAccountCapabilityContext Enter(PvadLicenseAccountKind account, IEnumerable<string>? approvedMigrations = null)
    {
        var approved = (approvedMigrations ?? []).ToHashSet(StringComparer.Ordinal);
        var providerApprovals = approved
            .Select(value => TryParseProvider(value, out var product, out _) ? (Product: product!, Value: value) : default)
            .Where(value => value.Product is not null && !approved.Contains(value.Product))
            .ToArray();
        var areas = PvadAccountLicensePolicy.Capabilities.Where(capability =>
            PvadAccountLicensePolicy.Evaluate(account, capability.Id) == PvadAccountLicenseDecision.Allowed ||
            PvadAccountLicensePolicy.Evaluate(account, capability.Id) == PvadAccountLicenseDecision.RequiresAdminApproval &&
            (approved.Contains(capability.Id) || providerApprovals.Any(value => value.Product == capability.Id)))
            .Select(capability => capability.Id).ToArray();
        return new([.. areas, .. providerApprovals.Select(value => value.Value)]);
    }

    internal static bool IsAllowed(string capability)
    {
        for (var scope = Slot.Value; scope is not null; scope = scope.parent)
            if (Volatile.Read(ref scope.closed) != 0 || !scope.allowed.Contains(capability)) return false;
        return true;
    }

    /// <summary>True when the area is allowed and no scope limits it to other providers.</summary>
    internal static bool IsProviderAllowed(string product, string provider)
    {
        for (var scope = Slot.Value; scope is not null; scope = scope.parent)
        {
            if (Volatile.Read(ref scope.closed) != 0 || !scope.allowed.Contains(product)) return false;
            if (scope.providers.TryGetValue(product, out var admitted) && !admitted.Contains(provider)) return false;
        }
        return true;
    }

    internal static void Require(string capability)
    {
        if (!IsAllowed(capability))
            throw PvadLicenseJson.Error("PVAD_ACCOUNT_CAPABILITY_DENIED", "The account does not permit this capability.");
    }

    internal static void RequireProvider(string product, string provider)
    {
        if (!IsProviderAllowed(product, provider))
            throw PvadLicenseJson.Error("PVAD_ACCOUNT_CAPABILITY_DENIED", "The account does not permit this migration framework.");
    }

    /// <summary>
    /// Effective rights of the current scope chain: allowed capabilities plus, for
    /// provider-scoped migration areas, the providers admitted by every scope.
    /// </summary>
    internal static string[]? Capture()
    {
        if (Slot.Value is null) return null;
        var capabilities = new List<string>();
        foreach (var capability in PvadAccountLicensePolicy.Capabilities.Select(value => value.Id).Where(IsAllowed))
        {
            HashSet<string>? admitted = null;
            for (var scope = Slot.Value; scope is not null; scope = scope.parent)
            {
                if (!scope.providers.TryGetValue(capability, out var scoped)) continue;
                if (admitted is null) admitted = new HashSet<string>(scoped, StringComparer.Ordinal);
                else admitted.IntersectWith(scoped);
            }
            if (admitted is { Count: 0 }) continue; // fail closed: no provider survives the intersection
            capabilities.Add(capability);
            if (admitted is not null)
                capabilities.AddRange(admitted.Order(StringComparer.Ordinal).Select(provider => ProviderCapability(capability, provider)));
        }
        return capabilities.ToArray();
    }

    // Only a trusted parent process supplies this restriction snapshot to a worker.
    // Unknown IDs fail closed; the signed license remains independently mandatory.
    internal static PvadAccountCapabilityContext Restore(IEnumerable<string> capabilities) => new(capabilities);

    public void Dispose()
    {
        if (Volatile.Read(ref closed) != 0) return;
        if (!ReferenceEquals(Slot.Value, this)) throw new InvalidOperationException("Account scopes must close in stack order.");
        Interlocked.Exchange(ref closed, 1);
        Slot.Value = parent;
    }
}
