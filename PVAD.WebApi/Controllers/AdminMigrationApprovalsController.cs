using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.Licensing;
using PVAD.WebApi.Security;

namespace PVAD.WebApi.Controllers;

/// <summary>
/// Manufacturer-admin queue for Migration approval requests. Approval enables
/// the requested framework as a negotiated subscription entitlement
/// (<c>migration.pdf.code.provider.itext7</c>), which <c>PvadAccountPolicyService</c>
/// reads as a framework-scoped Migration approval.
/// </summary>
[ApiController]
[ApiExplorerSettings(IgnoreApi = true)]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Authorize]
[Route("api/pvad/v1/admin/migration-approvals")]
public sealed class AdminMigrationApprovalsController(
    PvadDbContext dbContext,
    IPvadTenantContext tenantContext) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = PvadPermissions.SubscriptionsRead)]
    public async Task<ActionResult<IReadOnlyList<AdminMigrationApprovalResponse>>> List(
        [FromQuery] string? status, CancellationToken cancellationToken)
    {
        if (!IsSystemAdministrator())
            return Forbid();
        var query = dbContext.MigrationApprovalRequests.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase))
        {
            if (!Enum.TryParse<MigrationApprovalStatus>(status, true, out var parsed))
                return Problem(statusCode: 400, title: "Unknown status");
            query = query.Where(value => value.Status == parsed);
        }

        var rows = await (
            from request in query
            join organization in dbContext.Organizations.AsNoTracking() on request.OrganizationId equals organization.Id
            join user in dbContext.Users.AsNoTracking() on request.RequestedByUserId equals user.Id into users
            from user in users.DefaultIfEmpty()
            orderby request.RequestedAt descending
            select new { request, OrganizationName = organization.Name, Email = user == null ? null : user.Email })
            .Take(500)
            .ToListAsync(cancellationToken);
        return Ok(rows.Select(row => ToResponse(row.request, row.OrganizationName, row.Email)).ToArray());
    }

    [HttpPost("{id:guid}/approve")]
    [Authorize(Policy = PvadPermissions.SubscriptionsManage)]
    [PvadValidateAntiforgery]
    [PvadAuditedMutation("admin.migration-approval.approved")]
    public Task<ActionResult<AdminMigrationApprovalResponse>> Approve(
        Guid id, DecideMigrationApprovalRequest request, CancellationToken cancellationToken) =>
        Decide(id, approve: true, request.Note, cancellationToken);

    [HttpPost("{id:guid}/decline")]
    [Authorize(Policy = PvadPermissions.SubscriptionsManage)]
    [PvadValidateAntiforgery]
    [PvadAuditedMutation("admin.migration-approval.declined")]
    public Task<ActionResult<AdminMigrationApprovalResponse>> Decline(
        Guid id, DecideMigrationApprovalRequest request, CancellationToken cancellationToken) =>
        Decide(id, approve: false, request.Note, cancellationToken);

    private async Task<ActionResult<AdminMigrationApprovalResponse>> Decide(
        Guid id, bool approve, string? note, CancellationToken cancellationToken)
    {
        if (!IsSystemAdministrator() || tenantContext.UserId is not { } actorUserId)
            return Forbid();
        note = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (note?.Length > DesignerMigrationApprovalsController.MaxMessageLength)
            return Problem(statusCode: 400, title: "Note too long");

        var approval = await dbContext.MigrationApprovalRequests.SingleOrDefaultAsync(value => value.Id == id, cancellationToken);
        if (approval is null)
            return NotFound();
        if (approval.Status != MigrationApprovalStatus.Pending)
            return Problem(statusCode: 409, title: "Request already decided",
                detail: $"The request is {approval.Status.ToString().ToLowerInvariant()}.");

        var now = DateTimeOffset.UtcNow;
        if (approve)
        {
            var subscription = await dbContext.OrganizationSubscriptions
                .SingleOrDefaultAsync(value => value.OrganizationId == approval.OrganizationId, cancellationToken);
            if (subscription is null)
                return Problem(statusCode: 409, title: "No subscription",
                    detail: "The organization has no subscription that could carry the Migration approval.");
            var capability = PvadAccountCapabilityContext.ProviderCapability(approval.Capability, approval.Provider);
            var entitlement = await dbContext.SubscriptionEntitlements.SingleOrDefaultAsync(value =>
                value.SubscriptionId == subscription.Id && value.Capability == capability, cancellationToken);
            if (entitlement is null)
            {
                dbContext.SubscriptionEntitlements.Add(new SubscriptionEntitlement
                {
                    SubscriptionId = subscription.Id,
                    Capability = capability,
                    Enabled = true,
                    Source = EntitlementSource.NegotiatedOverride,
                    CreatedAt = now,
                    UpdatedAt = now,
                });
            }
            else
            {
                entitlement.Enabled = true;
                entitlement.Source = EntitlementSource.NegotiatedOverride;
                entitlement.ExpiresAt = null;
                entitlement.UpdatedAt = now;
            }
        }

        approval.Status = approve ? MigrationApprovalStatus.Approved : MigrationApprovalStatus.Declined;
        approval.DecidedAt = now;
        approval.DecidedByUserId = actorUserId;
        approval.DecisionNote = note;
        dbContext.AuditEvents.Add(DesignerMigrationApprovalsController.AuditEventFor(approval, actorUserId,
            approve ? "admin.migration-approval.approved" : "admin.migration-approval.declined"));
        var framework = DesignerMigrationApprovalsController.ProviderName(approval.Capability, approval.Provider);
        dbContext.DesignerNotifications.Add(new DesignerNotification
        {
            OrganizationId = approval.OrganizationId,
            UserId = approval.RequestedByUserId,
            Category = DesignerNotificationCategory.ActionRequired,
            Severity = approve ? DesignerNotificationSeverity.Success : DesignerNotificationSeverity.Warning,
            Title = approve ? "Migration approved" : "Migration request declined",
            Message = (approve
                ? $"Migration from {framework} is now available. Refresh your rights if it is still shown as locked."
                : $"Migration from {framework} was not approved.") + (note is null ? string.Empty : $" Note: {note}"),
            ActionLabel = "Open Migration",
            ActionUrl = "/migrations",
            CreatedAt = now,
        });
        // Status is a concurrency token: if the request was decided or withdrawn meanwhile, nothing of this decision
        // (status, entitlement, audit, notification) is stored and the caller gets a conflict.
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Problem(statusCode: 409, title: "Request already decided",
                detail: "The request was decided or withdrawn at the same time. Reload the list.");
        }

        var organizationName = await dbContext.Organizations.AsNoTracking()
            .Where(value => value.Id == approval.OrganizationId).Select(value => value.Name)
            .SingleOrDefaultAsync(cancellationToken);
        var email = await dbContext.Users.AsNoTracking()
            .Where(value => value.Id == approval.RequestedByUserId).Select(value => value.Email)
            .SingleOrDefaultAsync(cancellationToken);
        return Ok(ToResponse(approval, organizationName ?? string.Empty, email));
    }

    private bool IsSystemAdministrator() => User.IsInRole(PvadRoles.SystemAdministrator);

    private static AdminMigrationApprovalResponse ToResponse(MigrationApprovalRequest value, string organizationName, string? email) => new(
        value.Id, value.OrganizationId, organizationName, value.RequestedByUserId, email, value.Capability,
        value.Provider, DesignerMigrationApprovalsController.ProviderName(value.Capability, value.Provider),
        value.Status.ToString().ToLowerInvariant(), value.Message, value.RequestedAt, value.DecidedAt, value.DecisionNote);
}

public sealed record DecideMigrationApprovalRequest(string? Note);

public sealed record AdminMigrationApprovalResponse(
    Guid Id,
    Guid OrganizationId,
    string OrganizationName,
    Guid RequestedByUserId,
    string? RequestedByEmail,
    string Capability,
    string Provider,
    string ProviderName,
    string Status,
    string? Message,
    DateTimeOffset RequestedAt,
    DateTimeOffset? DecidedAt,
    string? DecisionNote);
