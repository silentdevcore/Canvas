using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.Infrastructure.Persistence.Identity;
using PVAD.WebApi.Controllers;
using PVAD.WebApi.Security;
using PVAD.WebApi.Services.Licensing;
using Testcontainers.PostgreSql;

namespace PVAD.Api.Tests;

/// <summary>
/// Two people act on the same Migration request at the same moment. Each test uses independent DbContexts; the
/// second one has read the request while it was still open, exactly as a concurrent HTTP request would.
/// </summary>
public sealed class MigrationApprovalConcurrencyTests
{
    [Fact]
    public async Task A_stale_decision_is_a_conflict_without_side_effects_in_memory()
    {
        var name = Guid.NewGuid().ToString();
        var options = new DbContextOptionsBuilder<PvadDbContext>().UseInMemoryDatabase(name).Options;
        // InMemory has no transactions, so only the conflict itself is checked here; side effects need PostgreSQL.
        await AssertStaleDecisionLosesAsync(options, checkSideEffects: false);
    }

    [PostgreSqlFact]
    public async Task Concurrent_decisions_withdrawals_and_requests_resolve_to_one_state_in_postgresql()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        var options = new DbContextOptionsBuilder<PvadDbContext>().UseNpgsql(postgres.GetConnectionString()).Options;
        await using (var db = new PvadDbContext(options))
            await db.Database.MigrateAsync();

        await AssertStaleDecisionLosesAsync(options, checkSideEffects: true);

        // Approve against withdraw: the withdrawal arrives second and is rejected; the approval stands.
        var (organizationId, requesterId) = await SeedAsync(options);
        var request = await CreateAsync(options, organizationId, requesterId, "epplus", "migration.spreadsheet.code");
        await using (var stale = new PvadDbContext(options))
        {
            await stale.MigrationApprovalRequests.SingleAsync(value => value.Id == request.Id);
            await using (var admin = new PvadDbContext(options))
                Assert.IsType<OkObjectResult>((await Admin(admin).Approve(request.Id, new(null), default)).Result);
            var withdrawal = await new DesignerMigrationApprovalsController(stale, new Tenant(requesterId, organizationId)).Cancel(request.Id, default);
            Assert.Equal(409, Assert.IsType<ObjectResult>(withdrawal.Result).StatusCode);
        }
        await using (var check = new PvadDbContext(options))
        {
            Assert.Equal(MigrationApprovalStatus.Approved, (await check.MigrationApprovalRequests.SingleAsync(value => value.Id == request.Id)).Status);
            Assert.DoesNotContain(check.AuditEvents, value => value.Action == "designer.migration-approval.cancelled" && value.TargetId == request.Id.ToString());
            Assert.Contains("migration.spreadsheet.code.provider.epplus",
                (await PvadAccountPolicyService.ReadAsync(check, organizationId, default))!.ApprovedMigrations);
        }

        // Many colleagues ask at once: one open request, every caller sees it.
        var (teamId, _) = await SeedAsync(options);
        var members = await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => SeedUserAsync(options, teamId)));
        var answers = await Task.WhenAll(members.Select(async member =>
        {
            await using var context = new PvadDbContext(options);
            var result = await new DesignerMigrationApprovalsController(context, new Tenant(member, teamId))
                .Create(new("migration.pdf.code", "itext7", null), default);
            return Assert.IsType<MigrationApprovalResponse>(Assert.IsType<OkObjectResult>(result.Result).Value);
        }));
        Assert.Single(answers.Select(answer => answer.Id).Distinct());
        await using (var check = new PvadDbContext(options))
        {
            Assert.Equal(1, await check.MigrationApprovalRequests.CountAsync(value =>
                value.OrganizationId == teamId && value.Status == MigrationApprovalStatus.Pending));
            Assert.Equal(1, await check.AuditEvents.CountAsync(value =>
                value.OrganizationId == teamId && value.Action == "designer.migration-approval.requested"));
        }

        // The database itself refuses a second open request for the same framework.
        await using (var direct = new PvadDbContext(options))
        {
            direct.MigrationApprovalRequests.Add(new MigrationApprovalRequest
            {
                OrganizationId = teamId, RequestedByUserId = members[0], Capability = "migration.pdf.code", Provider = "itext7",
            });
            var error = await Assert.ThrowsAsync<DbUpdateException>(() => direct.SaveChangesAsync());
            Assert.Equal("23505", Assert.IsType<Npgsql.PostgresException>(error.GetBaseException()).SqlState);
        }
    }

    [PostgreSqlFact]
    public async Task A_request_whose_concurrent_twin_is_decided_meanwhile_reports_that_decision_in_postgresql()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        var options = new DbContextOptionsBuilder<PvadDbContext>().UseNpgsql(postgres.GetConnectionString()).Options;
        await using (var db = new PvadDbContext(options))
            await db.Database.MigrateAsync();

        // Approve: the caller gets the approved request, nothing new stays open.
        var approved = await CreateWhileTwinIsDecidedAsync(options, async (twin, ownerId, organizationId) =>
        {
            await using var admin = new PvadDbContext(options);
            Assert.IsType<OkObjectResult>((await Admin(admin).Approve(twin, new(null), default)).Result);
        });
        Assert.Equal("approved", Assert.IsType<MigrationApprovalResponse>(Assert.IsType<OkObjectResult>(approved.Result.Result).Value).Status);
        await AssertSingleDecidedRequestAsync(options, approved.OrganizationId, approved.TwinId, MigrationApprovalStatus.Approved);
        await using (var check = new PvadDbContext(options))
            Assert.Contains("migration.pdf.code.provider.itext7",
                (await PvadAccountPolicyService.ReadAsync(check, approved.OrganizationId, default))!.ApprovedMigrations);

        // Decline: the caller sees the decision; no entitlement.
        var declined = await CreateWhileTwinIsDecidedAsync(options, async (twin, ownerId, organizationId) =>
        {
            await using var admin = new PvadDbContext(options);
            Assert.IsType<OkObjectResult>((await Admin(admin).Decline(twin, new("synthetic decline"), default)).Result);
        });
        Assert.Equal("declined", Assert.IsType<MigrationApprovalResponse>(Assert.IsType<OkObjectResult>(declined.Result.Result).Value).Status);
        await AssertSingleDecidedRequestAsync(options, declined.OrganizationId, declined.TwinId, MigrationApprovalStatus.Declined);
        await using (var check = new PvadDbContext(options))
            Assert.Empty((await PvadAccountPolicyService.ReadAsync(check, declined.OrganizationId, default))!.ApprovedMigrations);

        // Withdrawn by its owner: a controlled conflict, and no request is created behind the caller's back.
        var withdrawn = await CreateWhileTwinIsDecidedAsync(options, async (twin, ownerId, organizationId) =>
        {
            await using var owner = new PvadDbContext(options);
            Assert.IsType<OkObjectResult>((await new DesignerMigrationApprovalsController(owner, new Tenant(ownerId, organizationId))
                .Cancel(twin, default)).Result);
        });
        Assert.Equal(409, Assert.IsType<ObjectResult>(withdrawn.Result.Result).StatusCode);
        await AssertSingleDecidedRequestAsync(options, withdrawn.OrganizationId, withdrawn.TwinId, MigrationApprovalStatus.Cancelled);
    }

    /// <summary>
    /// Runs Create while a colleague's identical request appears right after Create's own check (so the insert hits
    /// the unique index) and is decided right after that conflict, before Create looks for the open request.
    /// </summary>
    private static async Task<(ActionResult<MigrationApprovalResponse> Result, Guid OrganizationId, Guid TwinId)> CreateWhileTwinIsDecidedAsync(
        DbContextOptions<PvadDbContext> options, Func<Guid, Guid, Guid, Task> decide)
    {
        var (organizationId, callerId) = await SeedAsync(options);
        var colleagueId = await SeedUserAsync(options, organizationId);
        var twinId = Guid.Empty;
        var race = new RaceInterceptor(
            beforeInsert: async () => twinId = (await CreateAsync(options, organizationId, colleagueId, "itext7", "migration.pdf.code")).Id,
            afterConflict: () => decide(twinId, colleagueId, organizationId));
        var callerOptions = new DbContextOptionsBuilder<PvadDbContext>(options).AddInterceptors(race).Options;
        await using var caller = new PvadDbContext(callerOptions);
        var result = await new DesignerMigrationApprovalsController(caller, new Tenant(callerId, organizationId))
            .Create(new("migration.pdf.code", "itext7", null), default);
        Assert.True(race.Conflicted, "The caller's insert must hit the open-request index.");
        return (result, organizationId, twinId);
    }

    private static async Task AssertSingleDecidedRequestAsync(
        DbContextOptions<PvadDbContext> options, Guid organizationId, Guid twinId, MigrationApprovalStatus status)
    {
        await using var check = new PvadDbContext(options);
        var request = Assert.Single(await check.MigrationApprovalRequests.Where(value => value.OrganizationId == organizationId).ToListAsync());
        Assert.Equal(twinId, request.Id);
        Assert.Equal(status, request.Status);
        Assert.Equal(1, await check.AuditEvents.CountAsync(value =>
            value.OrganizationId == organizationId && value.Action == "designer.migration-approval.requested"));
    }

    private sealed class RaceInterceptor(Func<Task> beforeInsert, Func<Task> afterConflict)
        : Microsoft.EntityFrameworkCore.Diagnostics.SaveChangesInterceptor
    {
        private bool _inserted;

        public bool Conflicted { get; private set; }

        public override async ValueTask<Microsoft.EntityFrameworkCore.Diagnostics.InterceptionResult<int>> SavingChangesAsync(
            Microsoft.EntityFrameworkCore.Diagnostics.DbContextEventData eventData,
            Microsoft.EntityFrameworkCore.Diagnostics.InterceptionResult<int> result, CancellationToken cancellationToken = default)
        {
            if (!_inserted)
            {
                _inserted = true;
                await beforeInsert();
            }
            return result;
        }

        public override async Task SaveChangesFailedAsync(
            Microsoft.EntityFrameworkCore.Diagnostics.DbContextErrorEventData eventData, CancellationToken cancellationToken = default)
        {
            if (Conflicted)
                return;
            Conflicted = true;
            await afterConflict();
        }
    }

    [PostgreSqlFact]
    public async Task The_upgrade_keeps_the_earliest_open_duplicate_and_closes_the_others_with_a_note()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        var options = new DbContextOptionsBuilder<PvadDbContext>().UseNpgsql(postgres.GetConnectionString()).Options;
        await using (var db = new PvadDbContext(options))
            await db.GetService<IMigrator>().MigrateAsync("20261201190705_AddMigrationApprovalRequests");

        var (organizationId, userId) = await SeedAsync(options);
        var start = DateTimeOffset.UtcNow.AddHours(-1);
        var duplicates = Enumerable.Range(0, 3).Select(index => new MigrationApprovalRequest
        {
            OrganizationId = organizationId, RequestedByUserId = userId, Capability = "migration.pdf.code", Provider = "itext7",
            Message = $"synthetic {index}", RequestedAt = start.AddMinutes(index),
        }).ToList();
        var other = new MigrationApprovalRequest
        {
            OrganizationId = organizationId, RequestedByUserId = userId, Capability = "migration.pdf.code", Provider = "aspose-pdf",
            RequestedAt = start,
        };
        await using (var db = new PvadDbContext(options))
        {
            db.MigrationApprovalRequests.AddRange([.. duplicates, other]);
            await db.SaveChangesAsync();
        }

        await using (var db = new PvadDbContext(options))
            await db.Database.MigrateAsync();

        await using var check = new PvadDbContext(options);
        var rows = await check.MigrationApprovalRequests.AsNoTracking().ToDictionaryAsync(value => value.Id);
        Assert.Equal(4, rows.Count);
        Assert.Equal(MigrationApprovalStatus.Pending, rows[duplicates[0].Id].Status);
        Assert.Equal(MigrationApprovalStatus.Pending, rows[other.Id].Status);
        foreach (var closed in duplicates.Skip(1).Select(value => rows[value.Id]))
        {
            Assert.Equal(MigrationApprovalStatus.Cancelled, closed.Status);
            Assert.Contains(duplicates[0].Id.ToString(), closed.DecisionNote);
            Assert.NotNull(closed.Message);
        }
    }

    /// <summary>Decline wins, the approval that read the open request first is refused and leaves nothing behind.</summary>
    private static async Task AssertStaleDecisionLosesAsync(DbContextOptions<PvadDbContext> options, bool checkSideEffects)
    {
        var (organizationId, requesterId) = await SeedAsync(options);
        var request = await CreateAsync(options, organizationId, requesterId, "itext7", "migration.pdf.code");

        await using (var stale = new PvadDbContext(options))
        {
            await stale.MigrationApprovalRequests.SingleAsync(value => value.Id == request.Id);
            await using (var other = new PvadDbContext(options))
                Assert.IsType<OkObjectResult>((await Admin(other).Decline(request.Id, new("synthetic decline"), default)).Result);

            var approval = await Admin(stale).Approve(request.Id, new(null), default);
            Assert.Equal(409, Assert.IsType<ObjectResult>(approval.Result).StatusCode);
        }

        await using var check = new PvadDbContext(options);
        var stored = await check.MigrationApprovalRequests.SingleAsync(value => value.Id == request.Id);
        Assert.Equal(MigrationApprovalStatus.Declined, stored.Status);
        Assert.Equal("synthetic decline", stored.DecisionNote);
        if (!checkSideEffects)
            return;
        Assert.Empty((await PvadAccountPolicyService.ReadAsync(check, organizationId, default))!.ApprovedMigrations);
        Assert.Equal(0, await check.AuditEvents.CountAsync(value => value.Action == "admin.migration-approval.approved" && value.OrganizationId == organizationId));
        Assert.Equal(1, await check.DesignerNotifications.CountAsync(value => value.OrganizationId == organizationId));
    }

    private static async Task<MigrationApprovalResponse> CreateAsync(
        DbContextOptions<PvadDbContext> options, Guid organizationId, Guid userId, string provider, string capability)
    {
        await using var db = new PvadDbContext(options);
        var result = await new DesignerMigrationApprovalsController(db, new Tenant(userId, organizationId))
            .Create(new(capability, provider, null), default);
        return Assert.IsType<MigrationApprovalResponse>(Assert.IsType<OkObjectResult>(result.Result).Value);
    }

    private static async Task<(Guid OrganizationId, Guid UserId)> SeedAsync(DbContextOptions<PvadDbContext> options)
    {
        await EnsureAdminAsync(options);
        var organization = new Organization { Name = "Synthetic GmbH", Slug = $"synthetic-{Guid.NewGuid():N}" };
        await using (var db = new PvadDbContext(options))
        {
            db.Organizations.Add(organization);
            db.OrganizationSubscriptions.Add(new OrganizationSubscription
            {
                OrganizationId = organization.Id, AccountType = SubscriptionAccountType.Company, Status = SubscriptionStatus.Active,
            });
            await db.SaveChangesAsync();
        }
        return (organization.Id, await SeedUserAsync(options, organization.Id));
    }

    private static async Task<Guid> SeedUserAsync(DbContextOptions<PvadDbContext> options, Guid organizationId)
    {
        var userId = Guid.NewGuid();
        await using var db = new PvadDbContext(options);
        db.Users.Add(new PvadIdentityUser { Id = userId, UserName = userId.ToString(), DisplayName = "Synthetic member" });
        db.OrganizationMemberships.Add(new OrganizationMembership { OrganizationId = organizationId, UserId = userId });
        await db.SaveChangesAsync();
        return userId;
    }

    /// <summary>A synthetic manufacturer admin; audit events need a real actor row in PostgreSQL.</summary>
    private static readonly Guid AdminUserId = Guid.NewGuid();

    private static async Task EnsureAdminAsync(DbContextOptions<PvadDbContext> options)
    {
        await using var db = new PvadDbContext(options);
        if (await db.Users.AnyAsync(value => value.Id == AdminUserId))
            return;
        db.Users.Add(new PvadIdentityUser { Id = AdminUserId, UserName = AdminUserId.ToString(), DisplayName = "Synthetic admin" });
        await db.SaveChangesAsync();
    }

    private static AdminMigrationApprovalsController Admin(PvadDbContext db) =>
        new(db, new Tenant(AdminUserId, Guid.NewGuid()))
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role, PvadRoles.SystemAdministrator)], "test")),
                },
            },
        };

    private sealed record Tenant(Guid? UserId, Guid? OrganizationId) : IPvadTenantContext;
}
