using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.WebApi.Application.Designer;
using PVAD.WebApi.Controllers;
using PVAD.WebApi.Infrastructure;
using PVAD.WebApi.Security;
using PVAD.WebApi.Services.Entitlements;

namespace PVAD.Api.Tests;

public sealed class DesignerProductExperienceTests
{
    [Fact]
    public async Task Current_release_is_embedded_with_upgrade_guidance_and_read_state_is_user_scoped()
    {
        var metadata = new PvadDesignerProductMetadata();
        var expectedVersion = typeof(PvadDesignerProductMetadata).Assembly.GetName().Version!;
        var current = Assert.Single(metadata.Releases.Releases.Where(release =>
            release.Version == $"{expectedVersion.Major}.{expectedVersion.Minor}.{expectedVersion.Build}"));
        if (expectedVersion.Major >= 2)
        {
            Assert.Equal("concise-v1", current.NotesFormat);
            if (current.Changes.Breaking.Count > 0)
            {
                Assert.NotNull(current.MigrationPath);
                Assert.StartsWith("/", current.MigrationPath);
                Assert.DoesNotContain("..", current.MigrationPath);
            }
            var highlights = current.Changes.Added.Concat(current.Changes.Improved)
                .Concat(current.Changes.Fixed).Concat(current.Changes.Security)
                .Concat(current.Changes.Deprecated).Concat(current.Changes.Breaking).ToArray();
            Assert.InRange(highlights.Length, 1, 6);
            Assert.All(highlights, text => Assert.InRange(text.Length, 3, 180));
        }
        await using var db = CreateContext();
        var organization = Guid.NewGuid();
        var user = Guid.NewGuid();
        var controller = CreateNotificationController(db, organization, user);
        var initial = Assert.IsType<DesignerReleaseFeedResponse>(
            Assert.IsType<OkObjectResult>((await controller.Releases(CancellationToken.None)).Result).Value);
        Assert.DoesNotContain(current.Version, initial.ReadVersions);
        Assert.IsType<NoContentResult>(await controller.MarkReleaseRead(current.Version, CancellationToken.None));
        var later = CreateNotificationController(db, organization, user);
        var read = Assert.IsType<DesignerReleaseFeedResponse>(
            Assert.IsType<OkObjectResult>((await later.Releases(CancellationToken.None)).Result).Value);
        Assert.Contains(current.Version, read.ReadVersions);
        var other = CreateNotificationController(db, organization, Guid.NewGuid());
        var unread = Assert.IsType<DesignerReleaseFeedResponse>(
            Assert.IsType<OkObjectResult>((await other.Releases(CancellationToken.None)).Result).Value);
        Assert.DoesNotContain(current.Version, unread.ReadVersions);
    }

    [Fact]
    public async Task Alpha_requires_organization_policy_and_user_opt_in()
    {
        await using var dbContext = CreateContext();
        var metadata = new PvadDesignerProductMetadata();
        var organizationId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var gate = new PvadDesignerFeatureGate(
            dbContext,
            metadata,
            new AllowEntitlements());

        var blocked = await gate.EvaluateAsync(
            organizationId, userId, "designer.ai-layout-assistant");
        Assert.False(blocked.Enabled);
        Assert.Equal("PVAD_DESIGNER_ALPHA_NOT_ALLOWED", blocked.Code);

        dbContext.DesignerFeaturePolicies.Add(new DesignerFeaturePolicy
        {
            OrganizationId = organizationId,
            FeatureId = "designer.ai-layout-assistant",
            AlphaOptInAllowed = true,
            UpdatedByUserId = userId,
        });
        await dbContext.SaveChangesAsync();
        var optInRequired = await gate.EvaluateAsync(
            organizationId, userId, "designer.ai-layout-assistant");
        Assert.False(optInRequired.Enabled);
        Assert.Equal("PVAD_DESIGNER_ALPHA_OPT_IN_REQUIRED", optInRequired.Code);

        dbContext.DesignerFeaturePreferences.Add(new DesignerFeaturePreference
        {
            OrganizationId = organizationId,
            UserId = userId,
            FeatureId = "designer.ai-layout-assistant",
            Enabled = true,
        });
        await dbContext.SaveChangesAsync();
        var enabled = await gate.EvaluateAsync(
            organizationId, userId, "designer.ai-layout-assistant");
        Assert.True(enabled.Enabled);
    }

    [Fact]
    public async Task Beta_is_enabled_by_default_but_policy_and_entitlement_remain_authoritative()
    {
        await using var dbContext = CreateContext();
        var organizationId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var metadata = new PvadDesignerProductMetadata();
        var gate = new PvadDesignerFeatureGate(
            dbContext,
            metadata,
            new AllowEntitlements());

        var enabled = await gate.EvaluateAsync(
            organizationId, userId, "designer.pdf-viewer");
        Assert.True(enabled.Enabled);

        dbContext.DesignerFeaturePolicies.Add(new DesignerFeaturePolicy
        {
            OrganizationId = organizationId,
            FeatureId = "designer.pdf-viewer",
            EnabledOverride = false,
            UpdatedByUserId = userId,
        });
        await dbContext.SaveChangesAsync();
        var disabled = await gate.EvaluateAsync(
            organizationId, userId, "designer.pdf-viewer");
        Assert.False(disabled.Enabled);
        Assert.Equal("PVAD_DESIGNER_FEATURE_DISABLED", disabled.Code);

        var entitlementGate = new PvadDesignerFeatureGate(
            dbContext,
            metadata,
            new DenyEntitlements());
        var spreadsheetDenied = await entitlementGate.EvaluateAsync(
            organizationId, userId, "designer.spreadsheet");
        Assert.False(spreadsheetDenied.Enabled);
        Assert.Equal("PVAD_ENTITLEMENT_DENIED", spreadsheetDenied.Code);

        var chartRecognition = await gate.EvaluateAsync(
            organizationId, userId, "designer.pdf-chart-recognition");
        Assert.True(chartRecognition.Enabled);
    }

    [Fact]
    public async Task Notifications_are_tenant_and_user_scoped()
    {
        await using var dbContext = CreateContext();
        var organizationId = Guid.NewGuid();
        var otherOrganizationId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();
        var visibleOrganization = Notification(organizationId, null, "Organization");
        var visibleUser = Notification(null, userId, "User");
        var global = Notification(null, null, "Global");
        var hiddenOrganization = Notification(otherOrganizationId, null, "Other organization");
        var hiddenUser = Notification(null, otherUserId, "Other user");
        dbContext.DesignerNotifications.AddRange(
            visibleOrganization,
            visibleUser,
            global,
            hiddenOrganization,
            hiddenUser);
        await dbContext.SaveChangesAsync();
        var controller = CreateNotificationController(
            dbContext, organizationId, userId);

        var action = await controller.List(cancellationToken: CancellationToken.None);
        var ok = Assert.IsType<OkObjectResult>(action.Result);
        var page = Assert.IsType<DesignerNotificationPage>(ok.Value);
        Assert.Equal(3, page.Total);
        Assert.Equal(
            ["Global", "Organization", "User"],
            page.Items.Select(value => value.Title).Order());

        var forbiddenMutation = await controller.MarkRead(
            hiddenOrganization.Id, CancellationToken.None);
        Assert.IsType<NotFoundResult>(forbiddenMutation);
        var allowedMutation = await controller.MarkRead(
            visibleOrganization.Id, CancellationToken.None);
        Assert.IsType<NoContentResult>(allowedMutation);
    }

    [Fact]
    public async Task Notifications_apply_expiry_pagination_and_dismiss_rules()
    {
        await using var dbContext = CreateContext();
        var organizationId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var expired = Notification(organizationId, null, "Expired");
        expired.ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(-1);
        var first = Notification(organizationId, null, "First");
        first.CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-2);
        var second = Notification(organizationId, null, "Second");
        second.CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-1);
        second.Dismissible = false;
        var future = Notification(null, null, "Scheduled Legal update");
        future.Category = DesignerNotificationCategory.Legal;
        future.CreatedAt = DateTimeOffset.UtcNow.AddDays(1);
        dbContext.DesignerNotifications.AddRange(expired, first, second, future);
        await dbContext.SaveChangesAsync();
        var controller = CreateNotificationController(dbContext, organizationId, userId);

        var action = await controller.List(
            page: 1,
            pageSize: 1,
            cancellationToken: CancellationToken.None);
        var ok = Assert.IsType<OkObjectResult>(action.Result);
        var page = Assert.IsType<DesignerNotificationPage>(ok.Value);
        Assert.Equal(2, page.Total);
        Assert.Single(page.Items);
        Assert.Equal("Second", page.Items[0].Title);
        Assert.IsType<ConflictObjectResult>(
            await controller.Dismiss(second.Id, CancellationToken.None));
        Assert.IsType<NoContentResult>(
            await controller.Dismiss(first.Id, CancellationToken.None));

        var afterDismiss = await controller.List(cancellationToken: CancellationToken.None);
        var afterDismissPage = Assert.IsType<DesignerNotificationPage>(
            Assert.IsType<OkObjectResult>(afterDismiss.Result).Value);
        Assert.Single(afterDismissPage.Items);
        Assert.Equal("Second", afterDismissPage.Items[0].Title);
        await controller.MarkAllRead(CancellationToken.None);
        Assert.DoesNotContain(
            await dbContext.DesignerNotificationStates.ToListAsync(),
            state => state.NotificationId == future.Id);
    }

    [Fact]
    public async Task Release_read_state_is_returned_for_the_same_user_on_later_requests()
    {
        await using var dbContext = CreateContext();
        var organizationId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var firstController = CreateNotificationController(dbContext, organizationId, userId);
        Assert.IsType<NoContentResult>(
            await firstController.MarkReleaseRead("1.0.0", CancellationToken.None));
        Assert.IsType<NoContentResult>(
            await firstController.MarkReleaseRead("1.0.0", CancellationToken.None));
        Assert.Single(await dbContext.DesignerReleaseReads.ToListAsync());

        var laterController = CreateNotificationController(dbContext, organizationId, userId);
        var action = await laterController.Releases(CancellationToken.None);
        var feed = Assert.IsType<DesignerReleaseFeedResponse>(
            Assert.IsType<OkObjectResult>(action.Result).Value);
        Assert.Contains("1.0.0", feed.ReadVersions);
    }

    [Fact]
    public void Product_metadata_has_current_unique_release_and_feature_ids()
    {
        var metadata = new PvadDesignerProductMetadata();
        Assert.Contains(metadata.Releases.Releases, value => value.Version == "1.0.0");
        Assert.Equal(
            metadata.Releases.Releases.Count,
            metadata.Releases.Releases.Select(value => value.Version)
                .Distinct(StringComparer.OrdinalIgnoreCase).Count());
        Assert.Equal(
            metadata.Features.Features.Count,
            metadata.Features.Features.Select(value => value.Id)
                .Distinct(StringComparer.OrdinalIgnoreCase).Count());
    }

    [Theory]
    [InlineData("/api/pdf-viewer/forms")]
    [InlineData("/api/pvad/pdf-viewer/forms")]
    [InlineData("/api/pvad/pdf-viewer/forms")]
    [InlineData("/api/pvad/spreadsheet/export")]
    [InlineData("/api/pvad/spreadsheet/export")]
    public async Task Disabled_designer_feature_cannot_be_bypassed_through_product_api(string path)
    {
        var nextCalled = false;
        var middleware = new PvadDesignerFeatureGateMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });
        var context = new DefaultHttpContext();
        context.User = AuthenticatedUser();
        context.Request.Path = path;
        context.Request.Headers["X-PVAD-Application"] = "designer";
        context.Response.Body = new MemoryStream();

        await middleware.InvokeAsync(
            context,
            new TestTenantContext(Guid.NewGuid(), Guid.NewGuid()),
            new DenyFeatureGate());

        Assert.False(nextCalled);
        Assert.Equal(StatusCodes.Status403Forbidden, context.Response.StatusCode);
    }

    [Theory]
    [InlineData("/api/document/import-pdf-engine")]
    [InlineData("/api/pvad/document/import-pdf-engine")]
    [InlineData("/api/pvad/document/import-pdf-engine")]
    [InlineData("/api/pvad/templates/csharp-code-to-pdf")]
    [InlineData("/api/pvad/templates/csharp-code-to-pdf")]
    public async Task Pdf_chart_recognition_import_is_server_side_gated(string path)
    {
        var nextCalled = false;
        var middleware = new PvadDesignerFeatureGateMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });
        var context = new DefaultHttpContext();
        context.User = AuthenticatedUser();
        context.Request.Path = path;
        context.Response.Body = new MemoryStream();

        await middleware.InvokeAsync(
            context,
            new TestTenantContext(Guid.NewGuid(), Guid.NewGuid()),
            new DenyFeatureGate());

        Assert.False(nextCalled);
        Assert.Equal(StatusCodes.Status403Forbidden, context.Response.StatusCode);
    }

    [Fact]
    public async Task Nutrient_viewer_migration_is_server_side_gated()
    {
        var nextCalled = false;
        var middleware = new PvadDesignerFeatureGateMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });
        var context = new DefaultHttpContext();
        context.User = AuthenticatedUser();
        context.Request.Path = "/api/pvad/v1/migrations/pdf/viewer/convert";
        context.Response.Body = new MemoryStream();

        await middleware.InvokeAsync(
            context,
            new TestTenantContext(Guid.NewGuid(), Guid.NewGuid()),
            new DenyFeatureGate());

        Assert.False(nextCalled);
        Assert.Equal(StatusCodes.Status403Forbidden, context.Response.StatusCode);
    }

    private static PvadDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<PvadDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new PvadDbContext(options);
    }

    private static ClaimsPrincipal AuthenticatedUser() => new(
        new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString())], "test"));

    private static DesignerNotification Notification(
        Guid? organizationId,
        Guid? userId,
        string title) =>
        new()
        {
            OrganizationId = organizationId,
            UserId = userId,
            Category = DesignerNotificationCategory.System,
            Severity = DesignerNotificationSeverity.Info,
            Title = title,
            Message = $"{title} notification",
        };

    private static DesignerNotificationsController CreateNotificationController(
        PvadDbContext dbContext,
        Guid organizationId,
        Guid userId)
    {
        var controller = new DesignerNotificationsController(
            dbContext,
            new TestTenantContext(userId, organizationId),
            new PvadDesignerProductMetadata());
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext(),
        };
        return controller;
    }

    private sealed record TestTenantContext(Guid? UserId, Guid? OrganizationId) : IPvadTenantContext;

    private sealed class AllowEntitlements : IPvadEntitlementService
    {
        public Task<PvadEntitlementDecision> EvaluateAsync(
            Guid organizationId,
            string capability,
            long quantity = 0,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(new PvadEntitlementDecision(
                true,
                "PVAD_ENTITLEMENT_ALLOWED",
                "Allowed for test.",
                null,
                null,
                capability,
                null,
                null,
                null,
                0,
                null));
    }

    private sealed class DenyEntitlements : IPvadEntitlementService
    {
        public Task<PvadEntitlementDecision> EvaluateAsync(
            Guid organizationId,
            string capability,
            long quantity = 0,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(new PvadEntitlementDecision(
                false,
                "PVAD_ENTITLEMENT_DENIED",
                "Denied for test.",
                null,
                null,
                capability,
                null,
                null,
                null,
                0,
                null));
    }

    private sealed class DenyFeatureGate : IPvadDesignerFeatureGate
    {
        public Task<DesignerFeatureDecision> EvaluateAsync(
            Guid organizationId,
            Guid userId,
            string featureId,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(new DesignerFeatureDecision(
                false,
                "PVAD_DESIGNER_FEATURE_DISABLED",
                "Disabled for test.",
                null,
                null));
    }
}
