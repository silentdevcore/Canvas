using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.WebApi.Application.Retention;

namespace PVAD.WebApi.Services.Mail;

public sealed class PvadMailRetentionService(
    PvadDbContext dbContext,
    PvadRetentionLegalHoldService legalHolds,
    IOptions<PvadMailOptions> options)
{
    private readonly PvadMailOptions options = options.Value;

    public async Task<int> DeleteExpiredAsync(
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var holdScope = await legalHolds.GetActiveScopeAsync(
            "transactional-mail",
            cancellationToken);
        if (holdScope.Global)
            return 0;

        var heldOrganizationIds = holdScope.OrganizationIds.ToArray();
        var expiredIds = await ExpiredMail(dbContext, options, now)
            .Where(message =>
                message.OrganizationId == null || !heldOrganizationIds.Contains(message.OrganizationId.Value))
            .OrderBy(message => message.UpdatedAt)
            .Select(message => message.Id)
            .Take(options.RetentionBatchSize)
            .ToListAsync(cancellationToken);

        if (expiredIds.Count == 0)
            return 0;

        return await ExpiredMail(dbContext, options, now)
            .Where(message => expiredIds.Contains(message.Id) &&
                !dbContext.RetentionLegalHolds.Any(hold => hold.Category == "transactional-mail" &&
                    hold.ReleasedAt == null && (hold.OrganizationId == null || hold.OrganizationId == message.OrganizationId)))
            .ExecuteDeleteAsync(cancellationToken);
    }

    internal static IQueryable<MailOutboxMessage> ExpiredMail(PvadDbContext database, PvadMailOptions options, DateTimeOffset now)
    {
        var deliveredCutoff = now.AddDays(-options.DeliveredRetentionDays);
        var cancelledCutoff = now.AddDays(-options.CancelledRetentionDays);
        var deadLetterCutoff = now.AddDays(-options.DeadLetterRetentionDays);
        return database.MailOutboxMessages.Where(message =>
            ((message.Status == MailDeliveryStatus.Delivered || message.Status == MailDeliveryStatus.Suppressed) &&
             message.UpdatedAt < deliveredCutoff) ||
            (message.Status == MailDeliveryStatus.Cancelled && message.UpdatedAt < cancelledCutoff) ||
            (message.Status == MailDeliveryStatus.DeadLetter && message.UpdatedAt < deadLetterCutoff));
    }
}
