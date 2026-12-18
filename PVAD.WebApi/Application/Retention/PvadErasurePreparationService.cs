using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using OpenIddict.EntityFrameworkCore.Models;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence;
using PVAD.Infrastructure.Persistence.Identity;

namespace PVAD.WebApi.Application.Retention;

/// <summary>Read-only preparation for erasure decisions. The counts describe current references,
/// not approved deletion actions or a transactionally consistent execution plan.</summary>
public sealed class PvadErasurePreparationService(
    PvadDbContext database,
    PvadRetentionPolicyCatalog catalog,
    PvadRetentionLegalHoldService legalHolds)
{
    public async Task<IReadOnlyList<PvadClosureReviewItem>> GetDueClosuresAsync(
        int skip, int limit, CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        return await database.AccountClosureRequests.AsNoTracking()
            .Where(request => request.Status == AccountClosureStatus.Pending && request.ScheduledPurgeAt <= now)
            .OrderBy(request => request.ScheduledPurgeAt).ThenBy(request => request.Id)
            .Skip(skip).Take(limit)
            .Select(request => new PvadClosureReviewItem(request.Id, request.TargetType, request.ScheduledPurgeAt))
            .ToArrayAsync(cancellationToken);
    }

    public async Task<PvadClosureErasurePlan?> PrepareClosureAsync(Guid requestId, CancellationToken cancellationToken)
    {
        var request = await database.AccountClosureRequests.AsNoTracking()
            .SingleOrDefaultAsync(value => value.Id == requestId, cancellationToken);
        if (request is null)
            return null;

        var now = DateTimeOffset.UtcNow;
        var due = request.Status == AccountClosureStatus.Pending && request.ScheduledPurgeAt <= now;
        var blockers = new List<string>();
        if (!due)
            blockers.Add("closure-not-due");
        var organizations = new HashSet<Guid>();
        if (request.OrganizationId is { } origin)
            organizations.Add(origin);
        var userTarget = request.TargetType == AccountClosureTargetType.User;
        var organizationTarget = request.TargetType == AccountClosureTargetType.Organization;

        if (!userTarget && !organizationTarget)
            return new(request.Id, request.TargetType, request.Status, request.ScheduledPurgeAt, due, false,
                0, 0, [], [], PendingPolicies(), ["unknown-closure-target", "execution-not-implemented"], []);

        if (userTarget)
        {
            if (request.TargetId != request.RequestedByUserId ||
                !await database.Users.AnyAsync(value => value.Id == request.TargetId, cancellationToken))
                blockers.Add("invalid-user-target");
        }
        else
        {
            organizations.Add(request.TargetId);
            var closed = await database.Organizations.AnyAsync(value => value.Id == request.TargetId &&
                value.Status == OrganizationStatus.Closed, cancellationToken);
            if (request.OrganizationId != request.TargetId || !closed)
                blockers.Add("invalid-organization-target");
        }

        var pending = await database.AccountClosureRequests.CountAsync(value =>
            value.TargetType == request.TargetType && value.TargetId == request.TargetId &&
            value.Status == AccountClosureStatus.Pending, cancellationToken);
        if (pending > 1)
            blockers.Add("duplicate-pending-closure");

        var inspections = await InspectReferencesAsync(
            userTarget ? typeof(PvadIdentityUser) : typeof(Organization), request.TargetId, organizations, cancellationToken);
        var references = inspections.Where(value => value.Count > 0).ToArray();

        // Subject and TargetId are logical references rather than foreign keys.
        var logical = new List<PvadErasureLogicalReference>
        {
            new("account-closure-target", await database.AccountClosureRequests.LongCountAsync(value =>
                value.TargetType == request.TargetType && value.TargetId == request.TargetId, cancellationToken))
        };
        if (userTarget)
        {
            var subject = request.TargetId.ToString();
            logical.Add(new("oauth-authorization-subject",
                await database.Set<OpenIddictEntityFrameworkCoreAuthorization>().LongCountAsync(value => value.Subject == subject, cancellationToken)));
            logical.Add(new("oauth-token-subject",
                await database.Set<OpenIddictEntityFrameworkCoreToken>().LongCountAsync(value => value.Subject == subject, cancellationToken)));
            if (await database.OrganizationMemberships.AnyAsync(value => value.UserId == request.TargetId &&
                value.Status == OrganizationMembershipStatus.Active, cancellationToken))
                blockers.Add("active-membership-ownership-review");
        }

        var holdCategories = await FindHoldCategoriesAsync(organizations, cancellationToken);
        if (holdCategories.Length > 0)
            blockers.Add("active-legal-hold");
        if (references.Any(value => value.DeleteBehavior is "Restrict" or "NoAction" or "SetNull"))
            blockers.Add("referential-integrity-review");
        if (references.Any(value => value.Table is "administration.audit_events" or
            "administration.native_library_licenses" or "administration.pdf_trust_operation_jobs" or
            "administration.e_invoice_validation_records" or "identity.legal_acceptance_events" or
            "administration.legal_publication_approvals" or "administration.legal_document_versions"))
            blockers.Add("protected-evidence-review");

        var policies = PendingPolicies();
        if (!catalog.IsProductionReady)
            blockers.Add("retention-approval-pending");
        blockers.Add("external-storage-and-backup-review");
        blockers.Add("execution-not-implemented");

        return new(request.Id, request.TargetType, request.Status, request.ScheduledPurgeAt, due, false,
            organizations.Count, inspections.Count, references, holdCategories, policies, blockers, logical);
    }

    public async Task<PvadDocumentErasurePlan?> PrepareDocumentAsync(Guid documentId, CancellationToken cancellationToken)
    {
        var template = await database.DesignerTemplates.AsNoTracking()
            .SingleOrDefaultAsync(value => value.Id == documentId, cancellationToken);
        if (template is null)
            return null;

        var organizations = new HashSet<Guid> { template.OrganizationId };
        var references = await InspectReferencesAsync(typeof(DesignerTemplate), documentId, organizations, cancellationToken);
        var versions = await database.DesignerTemplateVersions.AsNoTracking()
            .Where(value => value.TemplateId == documentId).Select(value => new { value.Id, value.OrganizationId })
            .ToArrayAsync(cancellationToken);
        var workspaces = await database.DesignerCodeWorkspaces.AsNoTracking()
            .Where(value => value.TemplateId == documentId).Select(value => new { value.Id, value.OrganizationId })
            .ToArrayAsync(cancellationToken);
        var versionIds = versions.Select(value => value.Id).ToArray();
        var workspaceIds = workspaces.Select(value => value.Id).ToArray();
        var codeVersions = database.DesignerCodeWorkspaceVersions.AsNoTracking().Where(value =>
            value.TemplateId == documentId || versionIds.Contains(value.TemplateVersionId) || workspaceIds.Contains(value.WorkspaceId));
        var codeVersionCount = await codeVersions.LongCountAsync(cancellationToken);
        // The database allows references that are individually valid but inconsistent as a graph.
        // Stop any future deletion until all linked records belong to the same document and tenant.
        var inconsistent = organizations.Any(value => value != template.OrganizationId) ||
            versions.Any(value => value.OrganizationId != template.OrganizationId) ||
            workspaces.Any(value => value.OrganizationId != template.OrganizationId) ||
            await codeVersions.AnyAsync(value => value.OrganizationId != template.OrganizationId ||
                value.TemplateId != documentId || !versionIds.Contains(value.TemplateVersionId) ||
                !workspaceIds.Contains(value.WorkspaceId), cancellationToken) ||
            (template.PublishedVersionId is { } published && !versionIds.Contains(published)) ||
            await database.DesignerTemplates.AnyAsync(value => value.Id != documentId &&
                value.PublishedVersionId != null && versionIds.Contains(value.PublishedVersionId.Value), cancellationToken);

        var blockers = new List<string>();
        if (inconsistent)
            blockers.Add("inconsistent-document-graph");
        var holdCategories = await FindHoldCategoriesAsync(organizations, cancellationToken);
        if (holdCategories.Length > 0)
            blockers.Add("active-legal-hold");
        if (!catalog.IsProductionReady)
            blockers.Add("retention-approval-pending");
        blockers.Add("explicit-deletion-request-required");
        blockers.Add("shared-assets-and-backup-review");
        blockers.Add("execution-not-implemented");
        return new(template.Id, template.Status == DesignerTemplateStatus.Archived, template.ArchivedAt,
            template.PublishedVersionId.HasValue, versions.LongLength, workspaces.LongLength, codeVersionCount, false,
            references.Where(value => value.Count > 0).ToArray(), holdCategories, PendingPolicies(), blockers);
    }

    private async Task<string[]> FindHoldCategoriesAsync(HashSet<Guid> organizations, CancellationToken cancellationToken)
    {
        var organizationIds = organizations.ToArray();
        return await legalHolds.Query(includeReleased: false)
            .Where(value => value.OrganizationId == null || organizationIds.Contains(value.OrganizationId.Value))
            .Select(value => value.Category).Distinct().OrderBy(value => value).ToArrayAsync(cancellationToken);
    }

    private string[] PendingPolicies() => catalog.Policies.Where(value => value.ApprovalStatus != "approved")
        .Select(value => value.Id).ToArray();

    // Read direct model foreign keys instead of maintaining a second, incomplete list of user and tenant relations.
    private async Task<List<PvadErasureReference>> InspectReferencesAsync(Type principalType, Guid targetId,
        HashSet<Guid> organizations, CancellationToken cancellationToken)
    {
        var principal = database.Model.FindEntityType(principalType)
            ?? throw new InvalidOperationException("Erasure target is missing from the persistence model.");
        var results = new List<PvadErasureReference>();
        foreach (var foreignKey in principal.GetReferencingForeignKeys()
                     .OrderBy(value => value.DeclaringEntityType.Name).ThenBy(value => value.Properties[0].Name))
        {
            // All current direct references to these targets use their GUID primary key.
            // A future model change must be represented explicitly before a plan is returned.
            if (foreignKey.Properties.Count != 1 || !foreignKey.PrincipalKey.IsPrimaryKey() ||
                foreignKey.Properties[0].ClrType != typeof(Guid) && foreignKey.Properties[0].ClrType != typeof(Guid?))
                throw new InvalidOperationException("Unsupported erasure reference in the persistence model.");

            var scan = await (Task<PvadErasureReference>)ReadReferenceMethod
                .MakeGenericMethod(foreignKey.DeclaringEntityType.ClrType)
                .Invoke(this, [foreignKey, targetId, organizations, cancellationToken])!;
            results.Add(scan);
        }
        return results;
    }

    private static readonly MethodInfo ReadReferenceMethod = typeof(PvadErasurePreparationService)
        .GetMethod(nameof(ReadReferenceAsync), BindingFlags.Instance | BindingFlags.NonPublic)!;

    private async Task<PvadErasureReference> ReadReferenceAsync<TEntity>(IForeignKey reference, Guid targetId,
        HashSet<Guid> organizations, CancellationToken cancellationToken) where TEntity : class
    {
        var property = reference.Properties[0];
        var query = database.Set<TEntity>().AsNoTracking();
        var matches = property.ClrType == typeof(Guid)
            ? query.Where(row => EF.Property<Guid>(row, property.Name) == targetId)
            : query.Where(row => EF.Property<Guid?>(row, property.Name) == targetId);
        var count = await matches.LongCountAsync(cancellationToken);
        var entity = reference.DeclaringEntityType;

        if (count > 0)
        {
            foreach (var name in new[] { "OrganizationId", "SourceOrganizationId" })
            {
                var organization = entity.FindProperty(name);
                if (organization?.ClrType == typeof(Guid))
                {
                    organizations.UnionWith(await matches.Select(row => EF.Property<Guid>(row, name))
                        .Distinct().ToArrayAsync(cancellationToken));
                }
                else if (organization?.ClrType == typeof(Guid?))
                {
                    organizations.UnionWith((await matches.Select(row => EF.Property<Guid?>(row, name))
                        .Distinct().ToArrayAsync(cancellationToken)).OfType<Guid>());
                }
            }
        }

        return new($"{entity.GetSchema()}.{entity.GetTableName()}", property.Name, reference.DeleteBehavior.ToString(), count);
    }
}

public sealed record PvadClosureReviewItem(Guid RequestId, AccountClosureTargetType TargetType, DateTimeOffset ScheduledPurgeAt);
public sealed record PvadErasureReference(string Table, string Property, string DeleteBehavior, long Count);
public sealed record PvadErasureLogicalReference(string Kind, long Count);
public sealed record PvadClosureErasurePlan(Guid RequestId, AccountClosureTargetType TargetType,
    AccountClosureStatus Status, DateTimeOffset ScheduledPurgeAt, bool Due, bool CanExecute,
    int RelatedOrganizationCount, int InspectedReferenceCount, IReadOnlyList<PvadErasureReference> References,
    IReadOnlyList<string> HoldCategories, IReadOnlyList<string> PendingPolicies, IReadOnlyList<string> Blockers,
    IReadOnlyList<PvadErasureLogicalReference> LogicalReferences);
public sealed record PvadDocumentErasurePlan(Guid DocumentId, bool Archived, DateTimeOffset? ArchivedAt,
    bool HasPublishedVersion, long TemplateVersionCount, long CodeWorkspaceCount, long CodeWorkspaceVersionCount,
    bool CanExecute, IReadOnlyList<PvadErasureReference> References, IReadOnlyList<string> HoldCategories,
    IReadOnlyList<string> PendingPolicies, IReadOnlyList<string> Blockers);
