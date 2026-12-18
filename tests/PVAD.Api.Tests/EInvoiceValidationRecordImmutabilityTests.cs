using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using Testcontainers.PostgreSql;
using Microsoft.Extensions.Options;
using PVAD.WebApi.Security;
using PVAD.WebApi.Services.Pdf;

namespace PVAD.Api.Tests;

/// <summary>
/// The database, not only the application, enforces that a stored validation verdict never
/// changes and can only leave the table through bounded retention.
/// </summary>
public sealed class EInvoiceValidationRecordImmutabilityTests
{
    [PostgreSqlFact]
    public async Task Retention_worker_skips_held_tenants_before_batch_limit_and_resumes_after_release()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        var options = new DbContextOptionsBuilder<PvadDbContext>().UseNpgsql(postgres.GetConnectionString()).Options;
        await using var context = new PvadDbContext(options);
        await context.Database.MigrateAsync();
        var first = await SeedTenantAsync(context, "first");
        var second = await SeedTenantAsync(context, "second");
        var heldId = await SeedRecordAsync(context, first);
        var freeId = await SeedRecordAsync(context, second);
        var hold = new RetentionLegalHold
        {
            Category = "background-document-jobs", OrganizationId = first.OrganizationId,
            CreatedByUserId = first.ActorUserId, Reason = "Synthetic evidence preservation."
        };
        context.RetentionLegalHolds.Add(hold);
        await context.SaveChangesAsync();
        var service = new PvadEInvoiceValidationEvidenceService(context,
            new MaintenanceTenantContext(), Options.Create(new PvadEInvoiceEvidenceOptions { CleanupBatchSize = 1 }));

        Assert.Equal(1, await service.PurgeExpiredAsync());
        Assert.Equal(heldId, (await context.EInvoiceValidationRecords.AsNoTracking().SingleAsync()).Id);
        Assert.False(await context.EInvoiceValidationRecords.AsNoTracking().AnyAsync(value => value.Id == freeId));
        Assert.Equal(0, await service.PurgeExpiredAsync());

        hold.ReleasedAt = DateTimeOffset.UtcNow;
        hold.ReleasedByUserId = first.ActorUserId;
        hold.ReleaseReason = "Synthetic hold released.";
        await context.SaveChangesAsync();
        Assert.Equal(1, await service.PurgeExpiredAsync());
        Assert.Empty(await context.EInvoiceValidationRecords.AsNoTracking().ToArrayAsync());
    }

    [PostgreSqlFact]
    public async Task PostgreSql_rejects_updates_and_unguarded_deletes_but_allows_retention_purge()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        var options = new DbContextOptionsBuilder<PvadDbContext>()
            .UseNpgsql(postgres.GetConnectionString())
            .Options;

        Guid recordId;
        await using (var setupContext = new PvadDbContext(options))
        {
            await setupContext.Database.MigrateAsync();
            var (organizationId, actorUserId) = await SeedTenantAsync(setupContext);
            var auditEvent = new AuditEvent
            {
                OrganizationId = organizationId,
                ActorUserId = actorUserId,
                Action = "pdf.e-invoice.validate",
                TargetType = "e-invoice-validation-record",
                TargetId = "immutability",
                Outcome = "succeeded",
            };
            var record = new EInvoiceValidationRecord
            {
                OrganizationId = organizationId,
                ActorUserId = actorUserId,
                AuditEventId = auditEvent.Id,
                Operation = "validate",
                DocumentSha256 = new string('a', 64),
                Standard = "FacturX",
                StandardVersion = "1.09.2",
                Profile = "BASIC",
                ConformanceStatus = "notEvaluated",
                DiagnosticsJson = "[]",
                RetainUntil = DateTimeOffset.UtcNow.AddDays(-1),
            };
            setupContext.AuditEvents.Add(auditEvent);
            setupContext.EInvoiceValidationRecords.Add(record);
            await setupContext.SaveChangesAsync();
            recordId = record.Id;
        }

        await using (var mutationContext = new PvadDbContext(options))
        {
            var updateError = await Assert.ThrowsAsync<PostgresException>(() =>
                mutationContext.Database.ExecuteSqlInterpolatedAsync(
                    $"""
                    UPDATE administration.e_invoice_validation_records
                    SET "ConformanceStatus" = 'validated' WHERE "Id" = {recordId}
                    """));
            Assert.Equal(PostgresErrorCodes.ObjectNotInPrerequisiteState, updateError.SqlState);
            Assert.Contains("append-only", updateError.MessageText, StringComparison.Ordinal);

            var deleteError = await Assert.ThrowsAsync<PostgresException>(() =>
                mutationContext.Database.ExecuteSqlInterpolatedAsync(
                    $"""
                    DELETE FROM administration.e_invoice_validation_records WHERE "Id" = {recordId}
                    """));
            Assert.Equal(PostgresErrorCodes.ObjectNotInPrerequisiteState, deleteError.SqlState);
            Assert.Contains("bounded retention", deleteError.MessageText, StringComparison.Ordinal);
        }

        await using (var assertionContext = new PvadDbContext(options))
        {
            var persisted = await assertionContext.EInvoiceValidationRecords
                .AsNoTracking()
                .SingleAsync(value => value.Id == recordId);
            Assert.Equal("notEvaluated", persisted.ConformanceStatus);
        }

        await using (var retentionContext = new PvadDbContext(options))
        {
            await using var transaction = await retentionContext.Database.BeginTransactionAsync();
            await retentionContext.Database.ExecuteSqlRawAsync(
                "SET LOCAL pvad.e_invoice_retention_purge = 'on'");
            var removed = await retentionContext.Database.ExecuteSqlInterpolatedAsync(
                $"""
                DELETE FROM administration.e_invoice_validation_records WHERE "Id" = {recordId}
                """);
            await transaction.CommitAsync();
            Assert.Equal(1, removed);
        }

        await using var finalContext = new PvadDbContext(options);
        Assert.Empty(await finalContext.EInvoiceValidationRecords.AsNoTracking().ToArrayAsync());
    }

    [PostgreSqlFact]
    public async Task PostgreSql_upgrade_accepts_only_the_canonical_transaction_local_purge_setting_and_rolls_back()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        var options = new DbContextOptionsBuilder<PvadDbContext>()
            .UseNpgsql(postgres.GetConnectionString())
            .Options;
        Guid first, second, third;
        await using (var setup = new PvadDbContext(options))
        {
            var migrator = setup.GetService<Microsoft.EntityFrameworkCore.Migrations.IMigrator>();
            await migrator.MigrateAsync("20261109201328_RetireFormerNameData");
            var tenant = await SeedTenantAsync(setup);
            (first, second, third) = (await SeedRecordAsync(setup, tenant), await SeedRecordAsync(setup, tenant), await SeedRecordAsync(setup, tenant));
            await migrator.MigrateAsync();
        }

        await using (var context = new PvadDbContext(options))
        {
            // The former setting no longer opens the guard after the upgrade.
            Assert.Equal(PostgresErrorCodes.ObjectNotInPrerequisiteState,
                (await Assert.ThrowsAsync<PostgresException>(() => PurgeAsync(context, "pxa.e_invoice_retention_purge", first))).SqlState);
            Assert.Equal(1, await PurgeAsync(context, "pvad.e_invoice_retention_purge", first));
            // SET LOCAL ends with the transaction; a later unguarded delete is rejected.
            Assert.Equal(PostgresErrorCodes.ObjectNotInPrerequisiteState,
                (await Assert.ThrowsAsync<PostgresException>(() => context.Database.ExecuteSqlInterpolatedAsync(
                    $"""DELETE FROM administration.e_invoice_validation_records WHERE "Id" = {second}"""))).SqlState);
            Assert.Equal(PostgresErrorCodes.ObjectNotInPrerequisiteState,
                (await Assert.ThrowsAsync<PostgresException>(() => context.Database.ExecuteSqlInterpolatedAsync(
                    $"""UPDATE administration.e_invoice_validation_records SET "ConformanceStatus" = 'validated' WHERE "Id" = {second}"""))).SqlState);
            Assert.Equal(2, await context.EInvoiceValidationRecords.AsNoTracking().CountAsync());
        }

        await using (var rollback = new PvadDbContext(options))
        {
            await rollback.GetService<Microsoft.EntityFrameworkCore.Migrations.IMigrator>()
                .MigrateAsync("20261109201328_RetireFormerNameData");
            Assert.Equal(PostgresErrorCodes.ObjectNotInPrerequisiteState,
                (await Assert.ThrowsAsync<PostgresException>(() => PurgeAsync(rollback, "pvad.e_invoice_retention_purge", second))).SqlState);
            Assert.Equal(1, await PurgeAsync(rollback, "pxa.e_invoice_retention_purge", second));
            Assert.Equal(third, (await rollback.EInvoiceValidationRecords.AsNoTracking().SingleAsync()).Id);
        }
    }

    private static async Task<int> PurgeAsync(PvadDbContext context, string setting, Guid id)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        await context.Database.ExecuteSqlRawAsync($"SET LOCAL {setting} = 'on'");
        var removed = await context.Database.ExecuteSqlInterpolatedAsync(
            $"""DELETE FROM administration.e_invoice_validation_records WHERE "Id" = {id}""");
        await transaction.CommitAsync();
        return removed;
    }

    private static async Task<Guid> SeedRecordAsync(PvadDbContext context, (Guid OrganizationId, Guid ActorUserId) tenant)
    {
        var (organizationId, actorUserId) = tenant;
        var auditEvent = new AuditEvent
        {
            OrganizationId = organizationId, ActorUserId = actorUserId, Action = "pdf.e-invoice.validate",
            TargetType = "e-invoice-validation-record", TargetId = "upgrade", Outcome = "succeeded",
        };
        var record = new EInvoiceValidationRecord
        {
            OrganizationId = organizationId, ActorUserId = actorUserId, AuditEventId = auditEvent.Id,
            Operation = "validate", DocumentSha256 = new string('b', 64), Standard = "FacturX",
            StandardVersion = "1.09.2", Profile = "BASIC", ConformanceStatus = "notEvaluated",
            DiagnosticsJson = "[]", RetainUntil = DateTimeOffset.UtcNow.AddDays(-1),
        };
        context.AuditEvents.Add(auditEvent);
        context.EInvoiceValidationRecords.Add(record);
        await context.SaveChangesAsync();
        return record.Id;
    }

    private static async Task<(Guid OrganizationId, Guid ActorUserId)> SeedTenantAsync(PvadDbContext dbContext, string suffix = "default")
    {
        var organization = new Organization { Name = "Evidence Tenant", Slug = "evidence-tenant-" + suffix };
        var email = $"evidence-{suffix}@example.test";
        var user = new PVAD.Infrastructure.Persistence.Identity.PvadIdentityUser
        {
            Id = Guid.NewGuid(),
            DisplayName = "Evidence Actor",
            UserName = email,
            NormalizedUserName = email.ToUpperInvariant(),
            Email = email,
            NormalizedEmail = email.ToUpperInvariant(),
            SecurityStamp = Guid.NewGuid().ToString("N"),
        };
        dbContext.Organizations.Add(organization);
        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync();
        return (organization.Id, user.Id);
    }

    private sealed class MaintenanceTenantContext : IPvadTenantContext
    {
        public Guid? UserId => null;
        public Guid? OrganizationId => null;
    }
}
