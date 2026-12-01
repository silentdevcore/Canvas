namespace PVAD.Domain.Entities;

/// <summary>
/// A request by an organization member to unlock one Migration framework
/// (for example <c>itext7</c> in <c>migration.pdf.code</c>). Only the PVAD manufacturer
/// admin decides; approval enables the framework's subscription entitlement.
/// </summary>
public sealed class MigrationApprovalRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid OrganizationId { get; set; }
    public required Guid RequestedByUserId { get; set; }
    public required string Capability { get; set; }
    public required string Provider { get; set; }
    public string? Message { get; set; }
    public MigrationApprovalStatus Status { get; set; } = MigrationApprovalStatus.Pending;
    public DateTimeOffset RequestedAt { get; set; } = DateTimeOffset.UtcNow;
    public Guid? DecidedByUserId { get; set; }
    public DateTimeOffset? DecidedAt { get; set; }
    public string? DecisionNote { get; set; }
}

public enum MigrationApprovalStatus
{
    Pending,
    Approved,
    Declined,
    Cancelled,
}
