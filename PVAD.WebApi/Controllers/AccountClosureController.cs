using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Options;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.WebApi.Infrastructure;
using PVAD.WebApi.Security;

namespace PVAD.WebApi.Controllers;

/// <summary>
/// Retention-safe account/organization closure: requests are recorded and
/// cancellable up until <see cref="AccountClosureRequest.ScheduledPurgeAt"/>.
/// Deliberately out of scope here: an automated purge executor that actually
/// erases data once the window elapses - this phase only covers the
/// request/cancel workflow, per the checklist's "retention-safe workflow"
/// wording, not a scheduled-deletion job.
/// </summary>
[ApiController]
[Authorize]
[Route("api/pvad/v1/account/closure")]
public sealed class AccountClosureController : ControllerBase
{
    private readonly PvadDbContext dbContext;
    private readonly IPvadTenantContext tenantContext;
    private readonly PvadAccountClosureOptions options;

    public AccountClosureController(
        PvadDbContext dbContext,
        IPvadTenantContext tenantContext,
        IOptions<PvadAccountClosureOptions> options)
    {
        this.dbContext = dbContext;
        this.tenantContext = tenantContext;
        this.options = options.Value;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AccountClosureResponse>>> GetRequests(
        CancellationToken cancellationToken)
    {
        var organizationId = tenantContext.OrganizationId;
        var userId = tenantContext.UserId;
        if (organizationId is null || userId is null)
            return MissingOrganization();

        var requests = await dbContext.AccountClosureRequests.AsNoTracking()
            .Where(value => (value.TargetType == AccountClosureTargetType.User && value.TargetId == userId) ||
                            (value.TargetType == AccountClosureTargetType.Organization && value.OrganizationId == organizationId && value.TargetId == organizationId))
            .OrderByDescending(value => value.RequestedAt)
            .ToListAsync(cancellationToken);
        return Ok(requests.Select(ToResponse).ToArray());
    }

    [HttpPost("account")]
    [PvadValidateAntiforgery]
    [PvadAuditedMutation("account.closure.account-requested")]
    public async Task<ActionResult<AccountClosureResponse>> RequestAccountClosure(
        RequestAccountClosureRequest request, CancellationToken cancellationToken)
    {
        var organizationId = tenantContext.OrganizationId;
        var userId = tenantContext.UserId;
        if (organizationId is null || userId is null)
            return MissingOrganization();

        await using var transaction = await LockClosureTargetAsync(AccountClosureTargetType.User, userId.Value, cancellationToken);
        var hasPending = await dbContext.AccountClosureRequests.AnyAsync(value =>
            value.TargetType == AccountClosureTargetType.User &&
            value.TargetId == userId &&
            value.Status == AccountClosureStatus.Pending,
            cancellationToken);
        if (hasPending)
            return ClosureConflict("A closure request for your account is already pending.");

        var now = DateTimeOffset.UtcNow;
        var closure = new AccountClosureRequest
        {
            TargetType = AccountClosureTargetType.User,
            TargetId = userId.Value,
            OrganizationId = organizationId,
            RequestedByUserId = userId.Value,
            Reason = request.Reason?.Trim(),
            ScheduledPurgeAt = now.Add(options.RetentionPeriod),
        };
        dbContext.AccountClosureRequests.Add(closure);

        var sessions = await dbContext.UserSessions
            .Where(value => value.UserId == userId && value.RevokedAt == null)
            .ToListAsync(cancellationToken);
        foreach (var session in sessions)
        {
            session.RevokedAt = now;
            session.RevokedByUserId = userId;
            session.RevocationReason = "account-closure-requested";
        }

        dbContext.AuditEvents.Add(NewAuditEvent(
            organizationId.Value, userId.Value, "account.closure.account-requested", closure.Id, "user",
            new { RevokedSessions = sessions.Count }));
        await dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
            await transaction.CommitAsync(cancellationToken);
        return Ok(ToResponse(closure));
    }

    [HttpPost("organization")]
    [Authorize(Policy = PvadAccountPermissions.ClosureRequest)]
    [PvadValidateAntiforgery]
    [PvadAuditedMutation("account.closure.organization-requested")]
    public async Task<ActionResult<AccountClosureResponse>> RequestOrganizationClosure(
        RequestAccountClosureRequest request, CancellationToken cancellationToken)
    {
        var organizationId = tenantContext.OrganizationId;
        var userId = tenantContext.UserId;
        if (organizationId is null || userId is null)
            return MissingOrganization();

        await using var transaction = await LockClosureTargetAsync(AccountClosureTargetType.Organization, organizationId.Value, cancellationToken);
        var hasPending = await dbContext.AccountClosureRequests.AnyAsync(value =>
            value.TargetType == AccountClosureTargetType.Organization &&
            value.TargetId == organizationId &&
            value.Status == AccountClosureStatus.Pending,
            cancellationToken);
        if (hasPending)
            return ClosureConflict("A closure request for your organization is already pending.");

        var organization = await dbContext.Organizations.SingleOrDefaultAsync(
            value => value.Id == organizationId, cancellationToken);
        if (organization is null)
            return NotFound();

        var now = DateTimeOffset.UtcNow;
        var closure = new AccountClosureRequest
        {
            TargetType = AccountClosureTargetType.Organization,
            TargetId = organizationId.Value,
            OrganizationId = organizationId,
            RequestedByUserId = userId.Value,
            Reason = request.Reason?.Trim(),
            ScheduledPurgeAt = now.Add(options.RetentionPeriod),
        };
        dbContext.AccountClosureRequests.Add(closure);
        organization.Status = OrganizationStatus.Closed;
        organization.UpdatedAt = now;

        PvadSessionService.TryGetSessionId(User, out var currentSessionId);
        var sessions = await dbContext.UserSessions
            .Where(value =>
                value.OrganizationId == organizationId &&
                value.RevokedAt == null &&
                value.Id != currentSessionId)
            .ToListAsync(cancellationToken);
        foreach (var session in sessions)
        {
            session.RevokedAt = now;
            session.RevokedByUserId = userId;
            session.RevocationReason = "organization-closure-requested";
        }

        var serviceAccounts = await dbContext.ServiceAccounts
            .Where(value => value.OrganizationId == organizationId && value.IsActive)
            .ToListAsync(cancellationToken);
        foreach (var serviceAccount in serviceAccounts)
        {
            serviceAccount.IsActive = false;
            serviceAccount.RevokedAt = now;
            serviceAccount.UpdatedAt = now;
        }

        var apiKeys = await dbContext.ApiKeys
            .Where(value => value.OrganizationId == organizationId && value.RevokedAt == null)
            .ToListAsync(cancellationToken);
        foreach (var apiKey in apiKeys)
            apiKey.RevokedAt = now;

        dbContext.AuditEvents.Add(NewAuditEvent(
            organizationId.Value, userId.Value, "account.closure.organization-requested", closure.Id, "organization",
            new
            {
                RevokedSessions = sessions.Count,
                RevokedServiceAccounts = serviceAccounts.Count,
                RevokedApiKeys = apiKeys.Count,
            }));
        await dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
            await transaction.CommitAsync(cancellationToken);
        return Ok(ToResponse(closure));
    }

    [HttpPost("{requestId:guid}/cancel")]
    [PvadValidateAntiforgery]
    [PvadAuditedMutation("account.closure.cancelled")]
    public async Task<ActionResult<AccountClosureResponse>> CancelClosure(
        Guid requestId, CancellationToken cancellationToken)
    {
        var organizationId = tenantContext.OrganizationId;
        var userId = tenantContext.UserId;
        if (organizationId is null || userId is null)
            return MissingOrganization();

        var visibleRequests = dbContext.AccountClosureRequests.Where(
            value => value.Id == requestId &&
                ((value.TargetType == AccountClosureTargetType.User && value.TargetId == userId) ||
                 (value.TargetType == AccountClosureTargetType.Organization && value.OrganizationId == organizationId && value.TargetId == organizationId)));
        var visible = await visibleRequests.AsNoTracking().SingleOrDefaultAsync(cancellationToken);
        if (visible is null)
            return NotFound();
        if (visible.TargetType == AccountClosureTargetType.Organization &&
            !User.HasClaim(PvadClaimTypes.Permission, PvadAccountPermissions.ClosureRequest))
            return Forbid();

        await using var transaction = await LockClosureTargetAsync(visible.TargetType, visible.TargetId, cancellationToken);
        var closure = await visibleRequests.SingleOrDefaultAsync(cancellationToken);
        if (closure is null)
            return NotFound();
        var now = DateTimeOffset.UtcNow;
        if (closure.Status != AccountClosureStatus.Pending || closure.ScheduledPurgeAt <= now)
            return ClosureConflict("Only a pending closure request within its retention window can be cancelled.");

        closure.Status = AccountClosureStatus.Cancelled;
        closure.ResolvedAt = now;
        if (closure.TargetType == AccountClosureTargetType.Organization)
        {
            var anotherPending = await dbContext.AccountClosureRequests.AnyAsync(value =>
                value.TargetType == AccountClosureTargetType.Organization && value.TargetId == closure.TargetId &&
                value.Id != closure.Id && value.Status == AccountClosureStatus.Pending, cancellationToken);
            if (!anotherPending)
            {
                var organization = await dbContext.Organizations.SingleAsync(
                    value => value.Id == closure.TargetId, cancellationToken);
                organization.Status = OrganizationStatus.Active;
                organization.UpdatedAt = now;
            }
        }

        dbContext.AuditEvents.Add(NewAuditEvent(
            organizationId.Value, userId.Value, "account.closure.cancelled", closure.Id,
            closure.TargetType == AccountClosureTargetType.Organization ? "organization" : "user", new { }));
        await dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
            await transaction.CommitAsync(cancellationToken);
        return Ok(ToResponse(closure));
    }

    // Serialize requests and cancellations for the same target without rewriting historical duplicate requests.
    private async Task<IDbContextTransaction?> LockClosureTargetAsync(
        AccountClosureTargetType targetType, Guid targetId, CancellationToken cancellationToken)
    {
        if (!dbContext.Database.IsRelational())
            return null;

        var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        try
        {
            if (targetType == AccountClosureTargetType.User)
                await dbContext.Database.ExecuteSqlInterpolatedAsync(
                    $"SELECT 1 FROM identity.users WHERE \"Id\" = {targetId} FOR NO KEY UPDATE", cancellationToken);
            else
                await dbContext.Database.ExecuteSqlInterpolatedAsync(
                    $"SELECT 1 FROM administration.organizations WHERE \"Id\" = {targetId} FOR NO KEY UPDATE", cancellationToken);
            return transaction;
        }
        catch
        {
            await transaction.DisposeAsync();
            throw;
        }
    }

    private static AuditEvent NewAuditEvent(
        Guid organizationId, Guid actorUserId, string action, Guid targetId, string targetType, object details) => new()
    {
        OrganizationId = organizationId,
        ActorUserId = actorUserId,
        Action = action,
        TargetType = targetType,
        TargetId = targetId.ToString(),
        Outcome = "succeeded",
        DetailsJson = JsonSerializer.Serialize(details),
    };

    private static AccountClosureResponse ToResponse(AccountClosureRequest closure) => new(
        closure.Id, closure.TargetType.ToString(), closure.Status.ToString(), closure.Reason,
        closure.RequestedAt, closure.ScheduledPurgeAt, closure.ResolvedAt);

    private ObjectResult MissingOrganization() => Problem(
        statusCode: StatusCodes.Status403Forbidden,
        title: "Organization context required",
        detail: "The authenticated session does not contain an active organization.");

    private ObjectResult ClosureConflict(string detail) => StatusCode(
        StatusCodes.Status409Conflict,
        PvadApiProblems.Create(
            HttpContext,
            StatusCodes.Status409Conflict,
            "Closure request rejected",
            detail,
            PvadApiProblems.ClosureConflict));
}

public sealed record RequestAccountClosureRequest(string? Reason);

public sealed record AccountClosureResponse(
    Guid Id, string TargetType, string Status, string? Reason,
    DateTimeOffset RequestedAt, DateTimeOffset ScheduledPurgeAt, DateTimeOffset? ResolvedAt);
