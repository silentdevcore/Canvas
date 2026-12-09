using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.Licensing;
using PVAD.WebApi.Controllers;
using PVAD.WebApi.Infrastructure;
using PVAD.WebApi.Security;
using PVAD.WebApi.Services.Licensing;

namespace PVAD.Api.Tests;

public sealed class MigrationApprovalControllerTests
{
    [Fact]
    public async Task Members_request_once_per_capability_and_see_the_newest_state()
    {
        await using var db = CreateContext();
        var (organizationId, _) = await SeedOrganizationAsync(db);
        var userId = Guid.NewGuid();
        var designer = Designer(db, organizationId, userId);

        var first = Value(await designer.Create(new("migration.pdf.code", "itext7", "  Need iText migration  "), default));
        var again = Value(await designer.Create(new("migration.pdf.code", "ITEXT7", null), default));

        Assert.Equal("pending", first.Status);
        Assert.Equal("Need iText migration", first.Message);
        Assert.Equal("iText 7", first.ProviderName);
        var other = Value(await designer.Create(new("migration.pdf.code", "aspose-pdf", null), default));
        Assert.NotEqual(first.Id, other.Id);
        Assert.True(first.RequestedByMe);
        Assert.Equal(first.Id, again.Id);
        Assert.Equal(2, db.MigrationApprovalRequests.Count());
        Assert.Contains(db.AuditEvents, value => value.Action == "designer.migration-approval.requested");

        var colleague = Value(await Designer(db, organizationId, Guid.NewGuid()).List(default));
        Assert.All(colleague, value => Assert.False(value.RequestedByMe));
        Assert.Equal(2, colleague.Count);
        Assert.Empty(Value(await Designer(db, Guid.NewGuid(), userId).List(default)));
    }

    [Fact]
    public async Task Unknown_capabilities_and_long_messages_are_rejected()
    {
        await using var db = CreateContext();
        var designer = Designer(db, Guid.NewGuid(), Guid.NewGuid());

        Assert.IsType<ObjectResult>((await designer.Create(new("pdf.signature.sign", "itext7", null), default)).Result);
        Assert.IsType<ObjectResult>((await designer.Create(new("migration.report.designer", "rdl", new string('x', 2001)), default)).Result);
        Assert.IsType<ObjectResult>((await designer.Create(new("migration.pdf.code", "rdl", null), default)).Result);
        Assert.IsType<ObjectResult>((await designer.Create(new("migration.pdf.code", "auto", null), default)).Result);
        Assert.Empty(db.MigrationApprovalRequests);
        Assert.IsType<UnauthorizedResult>((await Designer(db, null, null).List(default)).Result);
    }

    [Fact]
    public async Task The_api_only_viewer_integration_is_requested_and_approved_per_framework()
    {
        await using var db = CreateContext();
        var (organizationId, _) = await SeedOrganizationAsync(db);
        var created = Value(await Designer(db, organizationId, Guid.NewGuid()).Create(new("migration.pdf.viewer", "nutrient-viewer", null), default));
        Assert.Equal("Nutrient Web SDK / PSPDFKit Viewer", created.ProviderName);

        Value(await Admin(db, systemAdministrator: true).Approve(created.Id, new(null), default));

        Assert.Equal(["migration.pdf.viewer.provider.nutrient-viewer"],
            (await PvadAccountPolicyService.ReadAsync(db, organizationId, default))!.ApprovedMigrations);
    }

    [Fact]
    public async Task Only_the_requester_withdraws_a_pending_request()
    {
        await using var db = CreateContext();
        var (organizationId, _) = await SeedOrganizationAsync(db);
        var userId = Guid.NewGuid();
        var created = Value(await Designer(db, organizationId, userId).Create(new("migration.spreadsheet.code", "epplus", null), default));

        Assert.IsType<ForbidResult>((await Designer(db, organizationId, Guid.NewGuid()).Cancel(created.Id, default)).Result);
        Assert.IsType<NotFoundResult>((await Designer(db, Guid.NewGuid(), userId).Cancel(created.Id, default)).Result);
        Assert.Equal("cancelled", Value(await Designer(db, organizationId, userId).Cancel(created.Id, default)).Status);
        Assert.IsType<ObjectResult>((await Designer(db, organizationId, userId).Cancel(created.Id, default)).Result);

        var renewed = Value(await Designer(db, organizationId, userId).Create(new("migration.spreadsheet.code", "epplus", null), default));
        Assert.NotEqual(created.Id, renewed.Id);
    }

    [Fact]
    public async Task Approval_enables_the_capability_and_notifies_the_requester()
    {
        await using var db = CreateContext();
        var (organizationId, _) = await SeedOrganizationAsync(db);
        var userId = Guid.NewGuid();
        var created = Value(await Designer(db, organizationId, userId).Create(new("migration.report.designer", "rdl", null), default));
        Assert.Empty((await PvadAccountPolicyService.ReadAsync(db, organizationId, default))!.ApprovedMigrations);

        var admin = Admin(db, systemAdministrator: true);
        var listed = Value(await admin.List("pending", default));
        Assert.Equal("Synthetic GmbH", Assert.Single(listed).OrganizationName);

        var approved = Value(await admin.Approve(created.Id, new("  Contract 42  "), default));

        Assert.Equal("approved", approved.Status);
        Assert.Equal("Contract 42", approved.DecisionNote);
        Assert.Equal(["migration.report.designer.provider.rdl"],
            (await PvadAccountPolicyService.ReadAsync(db, organizationId, default))!.ApprovedMigrations);
        var notification = Assert.Single(db.DesignerNotifications);
        Assert.Equal(userId, notification.UserId);
        Assert.Equal(DesignerNotificationSeverity.Success, notification.Severity);
        Assert.Equal("/migrations", notification.ActionUrl);
        Assert.Equal("approved", Assert.Single(Value(await Designer(db, organizationId, userId).List(default))).Status);
        Assert.IsType<ObjectResult>((await admin.Decline(created.Id, new(null), default)).Result);
    }

    [Fact]
    public async Task Decline_keeps_the_capability_locked_and_only_system_admins_decide()
    {
        await using var db = CreateContext();
        var (organizationId, _) = await SeedOrganizationAsync(db);
        var created = Value(await Designer(db, organizationId, Guid.NewGuid()).Create(new("migration.pdf.designer", "nutrient-viewer", null), default));

        Assert.IsType<ForbidResult>((await Admin(db, systemAdministrator: false).Approve(created.Id, new(null), default)).Result);
        Assert.IsType<ForbidResult>((await Admin(db, systemAdministrator: false).List(null, default)).Result);

        var declined = Value(await Admin(db, systemAdministrator: true).Decline(created.Id, new("Not licensed"), default));

        Assert.Equal("declined", declined.Status);
        Assert.Empty((await PvadAccountPolicyService.ReadAsync(db, organizationId, default))!.ApprovedMigrations);
        Assert.Equal(DesignerNotificationSeverity.Warning, Assert.Single(db.DesignerNotifications).Severity);
        Assert.Empty(Value(await Admin(db, systemAdministrator: true).List("pending", default)));
    }

    [Fact]
    public void Framework_approval_admits_only_that_framework_and_survives_worker_handoff()
    {
        using (PvadAccountCapabilityContext.Enter(PvadLicenseAccountKind.Company, ["migration.pdf.code.provider.itext7"]))
        {
            Assert.True(PvadAccountCapabilityContext.IsAllowed("migration.pdf.code"));
            Assert.True(PvadAccountCapabilityContext.IsProviderAllowed("migration.pdf.code", "itext7"));
            Assert.False(PvadAccountCapabilityContext.IsProviderAllowed("migration.pdf.code", "aspose-pdf"));
            Assert.False(PvadAccountCapabilityContext.IsAllowed("migration.spreadsheet.code"));
            var captured = PvadAccountCapabilityContext.Capture()!;
            Assert.Contains("migration.pdf.code.provider.itext7", captured);

            // A worker restored from the snapshot cannot widen the framework scope.
            using var worker = PvadAccountCapabilityContext.Restore([.. captured, "migration.pdf.code.provider.aspose-pdf"]);
            Assert.False(PvadAccountCapabilityContext.IsProviderAllowed("migration.pdf.code", "aspose-pdf"));
            Assert.Throws<PvadLicenseException>(() => PvadAccountCapabilityContext.RequireProvider("migration.pdf.code", "aspose-pdf"));
        }

        using (PvadAccountCapabilityContext.Enter(PvadLicenseAccountKind.Company,
                   ["migration.pdf.code", "migration.pdf.code.provider.itext7"]))
        {
            // A whole-area approval is not narrowed by an additional framework approval.
            Assert.True(PvadAccountCapabilityContext.IsProviderAllowed("migration.pdf.code", "aspose-pdf"));
            Assert.DoesNotContain(PvadAccountCapabilityContext.Capture()!, value => value.Contains(".provider.", StringComparison.Ordinal));
        }
    }

    [Theory]
    [InlineData("POST", "/api/pvad/v1/migrations/pdf/code/itext7/convert", "migration.pdf.code", "itext7")]
    [InlineData("POST", "/api/pvad/v1/migrations/pdf/designer/nutrient-viewer/convert", "migration.pdf.designer", "nutrient-viewer")]
    [InlineData("POST", "/api/pvad/v1/migrations/pdf/code/auto/convert", null, null)]
    [InlineData("GET", "/api/pvad/v1/migrations/pdf/code/itext7", null, null)]
    [InlineData("POST", "/api/pvad/v1/designer/migration-approvals", null, null)]
    public void Middleware_resolves_the_framework_of_unified_migration_calls(string method, string path, string? product, string? provider)
    {
        var resolved = PvadAccountCapabilityMiddleware.ResolveMigrationProvider(new PathString(path), method);
        Assert.Equal(product, resolved?.Product);
        Assert.Equal(provider, resolved?.Provider);
    }

    private static T Value<T>(ActionResult<T> result) =>
        Assert.IsAssignableFrom<T>(Assert.IsType<OkObjectResult>(result.Result).Value);

    private static async Task<(Guid OrganizationId, Guid SubscriptionId)> SeedOrganizationAsync(PvadDbContext db)
    {
        var organization = new Organization { Name = "Synthetic GmbH", Slug = $"synthetic-{Guid.NewGuid():N}" };
        var subscription = new OrganizationSubscription
        {
            OrganizationId = organization.Id,
            AccountType = SubscriptionAccountType.Company,
            Status = SubscriptionStatus.Active,
        };
        db.Organizations.Add(organization);
        db.OrganizationSubscriptions.Add(subscription);
        await db.SaveChangesAsync();
        return (organization.Id, subscription.Id);
    }

    private static PvadDbContext CreateContext() => new(
        new DbContextOptionsBuilder<PvadDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    private static DesignerMigrationApprovalsController Designer(PvadDbContext db, Guid? organizationId, Guid? userId) =>
        new(db, new TestTenantContext(userId, organizationId));

    private static AdminMigrationApprovalsController Admin(PvadDbContext db, bool systemAdministrator)
    {
        var identity = new ClaimsIdentity(systemAdministrator
            ? [new Claim(ClaimTypes.Role, PvadRoles.SystemAdministrator)]
            : [], "test");
        return new(db, new TestTenantContext(Guid.NewGuid(), Guid.NewGuid()))
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) } },
        };
    }

    private sealed record TestTenantContext(Guid? UserId, Guid? OrganizationId) : IPvadTenantContext;
}
