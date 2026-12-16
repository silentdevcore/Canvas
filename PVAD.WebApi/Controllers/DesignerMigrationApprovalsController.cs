using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.Licensing;
using PVAD.Migration.Abstractions;
using PVAD.WebApi.Security;

namespace PVAD.WebApi.Controllers;

/// <summary>
/// Lets organization members ask the PVAD manufacturer admin to unlock a
/// Migration framework (one provider of one Migration area). The route lives under <c>/designer</c> on purpose:
/// <c>/migrations</c> requires the very capability that is being requested.
/// </summary>
[ApiController]
[Authorize(AuthenticationSchemes = PvadAuthenticationSchemes.DesignerCookie)]
[Authorize(Policy = PvadDesignerPermissions.MigrationRead)]
[Route("api/pvad/v1/designer/migration-approvals")]
public sealed class DesignerMigrationApprovalsController(
    PvadDbContext dbContext,
    IPvadTenantContext tenantContext) : ControllerBase
{
    internal const int MaxMessageLength = 2000;

    internal static IReadOnlyList<string> Capabilities { get; } = PvadLicenseProducts.All
        .Where(value => value.StartsWith("migration.", StringComparison.Ordinal))
        .ToArray();

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MigrationApprovalResponse>>> List(CancellationToken cancellationToken)
    {
        if (!TryGetContext(out var organizationId, out var userId))
            return Unauthorized();

        var requests = await dbContext.MigrationApprovalRequests.AsNoTracking()
            .Where(value => value.OrganizationId == organizationId)
            .OrderByDescending(value => value.RequestedAt)
            .ToListAsync(cancellationToken);
        // The newest request per framework is its current state.
        return Ok(requests
            .GroupBy(value => (value.Capability, value.Provider))
            .Select(group => ToResponse(group.First(), userId))
            .ToArray());
    }

    [HttpPost]
    [PvadAuditedMutation("designer.migration-approval.requested")]
    public async Task<ActionResult<MigrationApprovalResponse>> Create(
        RequestMigrationApprovalRequest request, CancellationToken cancellationToken)
    {
        if (!TryGetContext(out var organizationId, out var userId))
            return Unauthorized();
        var capability = request.Capability?.Trim() ?? string.Empty;
        if (!Capabilities.Contains(capability, StringComparer.Ordinal))
            return Problem(statusCode: 400, title: "Unknown Migration capability",
                detail: $"Supported capabilities: {string.Join(", ", Capabilities)}");
        var provider = request.Provider?.Trim().ToLowerInvariant() ?? string.Empty;
        if (FindProvider(capability, provider) is null)
            return Problem(statusCode: 400, title: "Unknown Migration framework",
                detail: $"'{provider}' is not a framework of {capability}.");
        var message = string.IsNullOrWhiteSpace(request.Message) ? null : request.Message.Trim();
        if (message?.Length > MaxMessageLength)
            return Problem(statusCode: 400, title: "Message too long",
                detail: $"The message may contain at most {MaxMessageLength} characters.");

        var pending = await dbContext.MigrationApprovalRequests.AsNoTracking().FirstOrDefaultAsync(value =>
            value.OrganizationId == organizationId && value.Capability == capability && value.Provider == provider &&
            value.Status == MigrationApprovalStatus.Pending, cancellationToken);
        if (pending is not null)
            return Ok(ToResponse(pending, userId));

        var approval = new MigrationApprovalRequest
        {
            OrganizationId = organizationId,
            RequestedByUserId = userId,
            Capability = capability,
            Provider = provider,
            Message = message,
        };
        var audit = AuditEventFor(approval, userId, "designer.migration-approval.requested");
        dbContext.MigrationApprovalRequests.Add(approval);
        dbContext.AuditEvents.Add(audit);
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsOpenRequestConflict(exception))
        {
            // A colleague asked for the same framework at the same moment: their request is the open one.
            dbContext.Entry(approval).State = EntityState.Detached;
            dbContext.Entry(audit).State = EntityState.Detached;
            // That request may already have been decided or withdrawn by the time we look; the newest one tells.
            var concurrent = await dbContext.MigrationApprovalRequests.AsNoTracking()
                .Where(value => value.OrganizationId == organizationId && value.Capability == capability &&
                    value.Provider == provider)
                .OrderByDescending(value => value.RequestedAt).ThenByDescending(value => value.Id)
                .FirstOrDefaultAsync(cancellationToken);
            // Pending or already decided by an administrator: that is the answer to this request too.
            if (concurrent?.Status is MigrationApprovalStatus.Pending or MigrationApprovalStatus.Approved
                or MigrationApprovalStatus.Declined)
                return Ok(ToResponse(concurrent, userId));
            // Withdrawn in the meantime: no silent new request, the caller decides whether to ask again.
            return Problem(statusCode: 409, title: "Request changed at the same time",
                detail: "A colleague's request for this framework was withdrawn at the same moment. Ask again if it is still needed.");
        }
        return Ok(ToResponse(approval, userId));
    }

    [HttpPost("{id:guid}/cancel")]
    [PvadAuditedMutation("designer.migration-approval.cancelled")]
    public async Task<ActionResult<MigrationApprovalResponse>> Cancel(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetContext(out var organizationId, out var userId))
            return Unauthorized();
        var approval = await dbContext.MigrationApprovalRequests.SingleOrDefaultAsync(value =>
            value.Id == id && value.OrganizationId == organizationId, cancellationToken);
        if (approval is null)
            return NotFound();
        if (approval.RequestedByUserId != userId)
            return Forbid();
        if (approval.Status != MigrationApprovalStatus.Pending)
            return Problem(statusCode: 409, title: "Request already decided",
                detail: "Only pending requests can be withdrawn.");

        approval.Status = MigrationApprovalStatus.Cancelled;
        approval.DecidedAt = DateTimeOffset.UtcNow;
        approval.DecidedByUserId = userId;
        dbContext.AuditEvents.Add(AuditEventFor(approval, userId, "designer.migration-approval.cancelled"));
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Problem(statusCode: 409, title: "Request already decided",
                detail: "The request was decided at the same time. Reload to see the decision.");
        }
        return Ok(ToResponse(approval, userId));
    }

    private static bool IsOpenRequestConflict(DbUpdateException exception) =>
        exception.GetBaseException() is Npgsql.PostgresException
        {
            SqlState: "23505", ConstraintName: "UX_migration_approval_requests_open",
        };

    internal static AuditEvent AuditEventFor(MigrationApprovalRequest approval, Guid actorUserId, string action) => new()
    {
        OrganizationId = approval.OrganizationId,
        ActorUserId = actorUserId,
        Action = action,
        TargetType = "migration-approval",
        TargetId = approval.Id.ToString(),
        Outcome = "succeeded",
        DetailsJson = JsonSerializer.Serialize(new { approval.Capability, approval.Provider, Status = approval.Status.ToString() }),
    };

    /// <summary>The catalog framework a capability/provider pair refers to (never the automatic detector).</summary>
    internal static MigrationProviderDescriptor? FindProvider(string capability, string provider) =>
        provider == "auto" ? null : MigrationProviderCatalog.All.FirstOrDefault(value =>
            $"migration.{value.Domain}.{value.MigrationKind}" == capability &&
            string.Equals(value.ProviderKey, provider, StringComparison.Ordinal));

    internal static string ProviderName(string capability, string provider) =>
        FindProvider(capability, provider)?.DisplayName ?? provider;

    private static MigrationApprovalResponse ToResponse(MigrationApprovalRequest value, Guid userId) => new(
        value.Id, value.Capability, value.Provider, ProviderName(value.Capability, value.Provider),
        value.Status.ToString().ToLowerInvariant(), value.Message,
        value.RequestedAt, value.DecidedAt, value.DecisionNote, value.RequestedByUserId == userId);

    private bool TryGetContext(out Guid organizationId, out Guid userId)
    {
        organizationId = tenantContext.OrganizationId ?? Guid.Empty;
        userId = tenantContext.UserId ?? Guid.Empty;
        return organizationId != Guid.Empty && userId != Guid.Empty;
    }
}

public sealed record RequestMigrationApprovalRequest(string? Capability, string? Provider, string? Message);

public sealed record MigrationApprovalResponse(
    Guid Id,
    string Capability,
    string Provider,
    string ProviderName,
    string Status,
    string? Message,
    DateTimeOffset RequestedAt,
    DateTimeOffset? DecidedAt,
    string? DecisionNote,
    bool RequestedByMe);
