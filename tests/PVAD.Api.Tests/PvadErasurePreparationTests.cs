using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Npgsql;
using OpenIddict.EntityFrameworkCore.Models;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.Infrastructure.Persistence.Identity;
using PVAD.WebApi.Application.Retention;
using PVAD.WebApi.Controllers;
using PVAD.WebApi.Security;
using System.Security.Claims;
using Testcontainers.PostgreSql;

namespace PVAD.Api.Tests;

public sealed class PvadErasurePreparationTests
{
    [PostgreSqlFact]
    public async Task Closure_requests_are_serialized_and_cancelling_one_legacy_duplicate_does_not_reopen_organization()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        var connection = postgres.GetConnectionString();
        await using var database = CreateDatabase(connection);
        await database.Database.MigrateAsync();
        var owner = User("concurrent-closure-owner");
        var organization = Organization("concurrent-closure-organization");
        database.Users.Add(owner);
        database.Organizations.Add(organization);
        await database.SaveChangesAsync();

        await using var left = CreateDatabase(connection);
        await using var right = CreateDatabase(connection);
        var leftController = ClosureController(left, owner.Id, organization.Id);
        var rightController = ClosureController(right, owner.Id, organization.Id);
        var outcomes = await Task.WhenAll(
            leftController.RequestAccountClosure(new(null), CancellationToken.None),
            rightController.RequestAccountClosure(new(null), CancellationToken.None));
        Assert.Single(outcomes, result => result.Result is OkObjectResult);
        Assert.Single(outcomes, result => result.Result is ObjectResult { StatusCode: StatusCodes.Status409Conflict });
        Assert.Equal(1, await database.AccountClosureRequests.CountAsync(value => value.TargetId == owner.Id &&
            value.Status == AccountClosureStatus.Pending));

        left.ChangeTracker.Clear();
        right.ChangeTracker.Clear();
        var organizationOutcomes = await Task.WhenAll(
            leftController.RequestOrganizationClosure(new(null), CancellationToken.None),
            rightController.RequestOrganizationClosure(new(null), CancellationToken.None));
        Assert.Single(organizationOutcomes, result => result.Result is OkObjectResult);
        Assert.Single(organizationOutcomes, result => result.Result is ObjectResult { StatusCode: StatusCodes.Status409Conflict });
        var original = await database.AccountClosureRequests.AsNoTracking().SingleAsync(value => value.TargetId == organization.Id);
        var legacyDuplicate = new AccountClosureRequest
        {
            TargetType = AccountClosureTargetType.Organization, TargetId = organization.Id, OrganizationId = organization.Id,
            RequestedByUserId = owner.Id, ScheduledPurgeAt = DateTimeOffset.UtcNow.AddDays(1)
        };
        database.AccountClosureRequests.Add(legacyDuplicate);
        await database.SaveChangesAsync();

        left.ChangeTracker.Clear();
        Assert.IsType<OkObjectResult>((await leftController.CancelClosure(original.Id, CancellationToken.None)).Result);
        Assert.Equal(OrganizationStatus.Closed, (await database.Organizations.AsNoTracking().SingleAsync()).Status);
        left.ChangeTracker.Clear();
        Assert.IsType<OkObjectResult>((await leftController.CancelClosure(legacyDuplicate.Id, CancellationToken.None)).Result);
        Assert.Equal(OrganizationStatus.Active, (await database.Organizations.AsNoTracking().SingleAsync()).Status);
    }

    [PostgreSqlFact]
    public async Task Closure_plan_finds_model_references_and_holds_across_memberships_without_touching_data()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        await using var database = CreateDatabase(postgres.GetConnectionString());
        await database.Database.MigrateAsync();
        var owner = User("closure-owner");
        var other = User("closure-other");
        var first = Organization("closure-first");
        var second = Organization("closure-second");
        var unrelated = Organization("closure-unrelated");
        database.Users.AddRange(owner, other);
        database.Organizations.AddRange(first, second, unrelated);
        database.OrganizationMemberships.AddRange(
            new OrganizationMembership { UserId = owner.Id, OrganizationId = first.Id },
            new OrganizationMembership { UserId = owner.Id, OrganizationId = second.Id, Status = OrganizationMembershipStatus.Removed },
            new OrganizationMembership { UserId = other.Id, OrganizationId = unrelated.Id });
        database.AuditEvents.Add(new AuditEvent
        {
            ActorUserId = owner.Id, OrganizationId = second.Id,
            Action = "synthetic", TargetType = "test", TargetId = "example", Outcome = "succeeded"
        });
        var now = DateTimeOffset.UtcNow;
        var due = new AccountClosureRequest
        {
            TargetId = owner.Id, RequestedByUserId = owner.Id, OrganizationId = first.Id,
            ScheduledPurgeAt = now.AddDays(-1)
        };
        var future = new AccountClosureRequest
        {
            TargetId = other.Id, RequestedByUserId = other.Id, OrganizationId = unrelated.Id,
            ScheduledPurgeAt = now.AddDays(1)
        };
        database.AccountClosureRequests.AddRange(due, future);
        database.RetentionLegalHolds.AddRange(
            new RetentionLegalHold { Category = "designer-content", OrganizationId = second.Id, CreatedByUserId = other.Id, Reason = "Synthetic preservation." },
            new RetentionLegalHold { Category = "transactional-mail", OrganizationId = unrelated.Id, CreatedByUserId = other.Id, Reason = "Unrelated preservation." });
        database.Set<OpenIddictEntityFrameworkCoreAuthorization>().Add(new OpenIddictEntityFrameworkCoreAuthorization
        {
            Id = Guid.NewGuid().ToString(), Subject = owner.Id.ToString(), Status = "valid", Type = "permanent"
        });
        await database.SaveChangesAsync();
        database.ChangeTracker.Clear();

        var service = CreateService(database);
        Assert.Equal(due.Id, Assert.Single(await service.GetDueClosuresAsync(0, 50, CancellationToken.None)).RequestId);
        var plan = Assert.IsType<PvadClosureErasurePlan>(await service.PrepareClosureAsync(due.Id, CancellationToken.None));
        Assert.True(plan.Due);
        Assert.False(plan.CanExecute);
        Assert.Equal(2, plan.RelatedOrganizationCount);
        Assert.Contains("designer-content", plan.HoldCategories);
        Assert.DoesNotContain("transactional-mail", plan.HoldCategories);
        Assert.Contains("active-legal-hold", plan.Blockers);
        Assert.Contains("protected-evidence-review", plan.Blockers);
        Assert.Contains("retention-approval-pending", plan.Blockers);
        Assert.Contains("execution-not-implemented", plan.Blockers);
        Assert.Equal(12, plan.PendingPolicies.Count);
        Assert.Contains(plan.References, value => value.Table == "administration.organization_memberships" &&
            value.Property == "UserId" && value.Count == 2);
        Assert.Contains(plan.References, value => value.Table == "administration.audit_events" &&
            value.Property == "ActorUserId" && value.Count == 1 && value.DeleteBehavior == "SetNull");
        Assert.Contains(plan.References, value => value.Table == "administration.account_closure_requests" && value.Count == 1);
        Assert.Contains(plan.LogicalReferences, value => value.Kind == "account-closure-target" && value.Count == 1);
        Assert.Contains(plan.LogicalReferences, value => value.Kind == "oauth-authorization-subject" && value.Count == 1);
        Assert.True(plan.InspectedReferenceCount > 20);
        Assert.False((await service.PrepareClosureAsync(future.Id, CancellationToken.None))!.Due);
        Assert.Null(await service.PrepareClosureAsync(Guid.NewGuid(), CancellationToken.None));
        Assert.Equal(2, await database.Users.CountAsync());
        Assert.Equal(3, await database.OrganizationMemberships.CountAsync());
        Assert.Equal(2, await database.AccountClosureRequests.CountAsync());
        Assert.Single(await database.AuditEvents.ToArrayAsync());

        // An otherwise unreferenced user still cannot be deleted through a SET NULL audit FK.
        var auditOnly = User("audit-only");
        database.Users.Add(auditOnly);
        database.AuditEvents.Add(new AuditEvent
        {
            ActorUserId = auditOnly.Id, OrganizationId = first.Id, Action = "synthetic",
            TargetType = "test", TargetId = "protected", Outcome = "succeeded"
        });
        await database.SaveChangesAsync();
        var failure = await Record.ExceptionAsync(() => database.Users.Where(value => value.Id == auditOnly.Id).ExecuteDeleteAsync());
        var error = Assert.IsType<PostgresException>(failure?.GetBaseException());
        Assert.Equal("55000", error.SqlState);
        Assert.True(await database.Users.AnyAsync(value => value.Id == auditOnly.Id));

        await database.Organizations.Where(value => value.Id == first.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(value => value.Status, OrganizationStatus.Closed));
        var organizationClosure = new AccountClosureRequest
        {
            TargetType = AccountClosureTargetType.Organization, TargetId = first.Id, OrganizationId = first.Id,
            RequestedByUserId = owner.Id, ScheduledPurgeAt = now.AddDays(-1)
        };
        database.AccountClosureRequests.Add(organizationClosure);
        await database.SaveChangesAsync();
        var organizationPlan = (await service.PrepareClosureAsync(organizationClosure.Id, CancellationToken.None))!;
        Assert.False(organizationPlan.CanExecute);
        Assert.DoesNotContain("invalid-organization-target", organizationPlan.Blockers);
        Assert.Equal(1, organizationPlan.RelatedOrganizationCount);
        Assert.DoesNotContain("designer-content", organizationPlan.HoldCategories);
    }

    [PostgreSqlFact]
    public async Task Document_plan_identifies_graph_and_proves_relational_purge_order_in_rolled_back_transaction()
    {
        await using var postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await postgres.StartAsync();
        await using var database = CreateDatabase(postgres.GetConnectionString());
        await database.Database.MigrateAsync();
        var owner = User("document-owner");
        var first = Organization("document-first");
        var second = Organization("document-second");
        database.Users.Add(owner);
        database.Organizations.AddRange(first, second);
        await database.SaveChangesAsync();

        var template = Template(first.Id, owner.Id, "Archived document");
        template.Status = DesignerTemplateStatus.Archived;
        template.ArchivedAt = DateTimeOffset.UtcNow.AddDays(-40);
        var foreignTemplate = Template(second.Id, owner.Id, "Other tenant");
        database.DesignerTemplates.AddRange(template, foreignTemplate);
        await database.SaveChangesAsync();
        var version = Version(template);
        var foreignVersion = Version(foreignTemplate);
        var workspace = new DesignerCodeWorkspace
        {
            OrganizationId = first.Id, TemplateId = template.Id, UpdatedByUserId = owner.Id
        };
        database.DesignerTemplateVersions.AddRange(version, foreignVersion);
        database.DesignerCodeWorkspaces.Add(workspace);
        await database.SaveChangesAsync();
        template.PublishedVersionId = version.Id;
        foreignTemplate.PublishedVersionId = foreignVersion.Id;
        database.DesignerCodeWorkspaceVersions.Add(new DesignerCodeWorkspaceVersion
        {
            OrganizationId = first.Id, TemplateId = template.Id, TemplateVersionId = version.Id,
            WorkspaceId = workspace.Id, CreatedByUserId = owner.Id
        });
        await database.SaveChangesAsync();
        database.ChangeTracker.Clear();

        var service = CreateService(database);
        var plan = Assert.IsType<PvadDocumentErasurePlan>(await service.PrepareDocumentAsync(template.Id, CancellationToken.None));
        Assert.True(plan.Archived);
        Assert.True(plan.HasPublishedVersion);
        Assert.Equal(1L, plan.TemplateVersionCount);
        Assert.Equal(1L, plan.CodeWorkspaceCount);
        Assert.Equal(1L, plan.CodeWorkspaceVersionCount);
        Assert.False(plan.CanExecute);
        Assert.Contains("explicit-deletion-request-required", plan.Blockers);
        Assert.DoesNotContain("inconsistent-document-graph", plan.Blockers);

        // Synthetic relational proof only: release the publication pointer, then let the
        // existing database cascades remove child rows. Always roll back the rehearsal.
        await using (var transaction = await database.Database.BeginTransactionAsync())
        {
            await database.DesignerTemplates.Where(value => value.Id == template.Id && value.OrganizationId == first.Id)
                .ExecuteUpdateAsync(setters => setters.SetProperty(value => value.PublishedVersionId, (Guid?)null));
            Assert.Equal(1, await database.DesignerTemplates.Where(value => value.Id == template.Id &&
                value.OrganizationId == first.Id).ExecuteDeleteAsync());
            Assert.False(await database.DesignerTemplateVersions.AnyAsync(value => value.TemplateId == template.Id));
            Assert.False(await database.DesignerCodeWorkspaces.AnyAsync(value => value.TemplateId == template.Id));
            Assert.False(await database.DesignerCodeWorkspaceVersions.AnyAsync(value => value.TemplateId == template.Id));
            Assert.True(await database.DesignerTemplates.AnyAsync(value => value.Id == foreignTemplate.Id));
            Assert.True(await database.DesignerTemplateVersions.AnyAsync(value => value.Id == foreignVersion.Id));
            await transaction.RollbackAsync();
        }
        Assert.True(await database.DesignerTemplates.AnyAsync(value => value.Id == template.Id));
        Assert.True(await database.DesignerCodeWorkspaceVersions.AnyAsync(value => value.TemplateId == template.Id));

        // Individually valid foreign keys can still refer to another tenant's version.
        await database.DesignerTemplates.Where(value => value.Id == foreignTemplate.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(value => value.PublishedVersionId, version.Id));
        var inconsistent = await service.PrepareDocumentAsync(template.Id, CancellationToken.None);
        Assert.Contains("inconsistent-document-graph", inconsistent!.Blockers);
        Assert.False(inconsistent.CanExecute);
    }

    private static PvadDbContext CreateDatabase(string connection) =>
        new(new DbContextOptionsBuilder<PvadDbContext>().UseNpgsql(connection).Options);
    private static PvadErasurePreparationService CreateService(PvadDbContext database) =>
        new(database, new PvadRetentionPolicyCatalog(), new PvadRetentionLegalHoldService(database));
    private static AccountClosureController ClosureController(PvadDbContext database, Guid userId, Guid organizationId) =>
        new(database, new TestTenant(userId, organizationId), Options.Create(new PvadAccountClosureOptions()))
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(
                        [new Claim(PvadClaimTypes.Permission, PvadAccountPermissions.ClosureRequest)], "test"))
                }
            }
        };
    private sealed class TestTenant(Guid userId, Guid organizationId) : IPvadTenantContext
    {
        public Guid? UserId => userId;
        public Guid? OrganizationId => organizationId;
    }
    private static PvadIdentityUser User(string name) => new()
    {
        Id = Guid.NewGuid(), DisplayName = name, UserName = name, NormalizedUserName = name.ToUpperInvariant(),
        Email = name + "@example.test", NormalizedEmail = name.ToUpperInvariant() + "@EXAMPLE.TEST"
    };
    private static Organization Organization(string name) => new() { Name = name, Slug = name };
    private static DesignerTemplate Template(Guid organizationId, Guid userId, string name) => new()
    {
        Name = name, OrganizationId = organizationId, CreatedByUserId = userId, UpdatedByUserId = userId,
        DraftJson = "{}", DraftChecksum = new string('a', 64), SchemaVersion = "1", DesignerVersion = "2"
    };
    private static DesignerTemplateVersion Version(DesignerTemplate template) => new()
    {
        OrganizationId = template.OrganizationId, TemplateId = template.Id, CreatedByUserId = template.CreatedByUserId,
        VersionNumber = 1, DesignJson = "{}", Checksum = new string('a', 64), SchemaVersion = "1", DesignerVersion = "2"
    };
}
