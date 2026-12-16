using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PVAD.Domain.Entities;
using PVAD.Infrastructure.Persistence.Identity;

namespace PVAD.Infrastructure.Persistence.Configurations;

internal sealed class MigrationApprovalRequestConfiguration : IEntityTypeConfiguration<MigrationApprovalRequest>
{
    internal const string OpenRequestIndexName = "UX_migration_approval_requests_open";

    public void Configure(EntityTypeBuilder<MigrationApprovalRequest> builder)
    {
        builder.ToTable("migration_approval_requests", DatabaseSchemas.Administration);
        builder.HasKey(value => value.Id);

        builder.Property(value => value.Capability).HasMaxLength(64).IsRequired();
        builder.Property(value => value.Provider).HasMaxLength(64).IsRequired();
        // A decision or withdrawal only succeeds while the stored status is still the one that was read.
        builder.Property(value => value.Status).HasConversion<string>().HasMaxLength(32).IsRequired().IsConcurrencyToken();
        builder.Property(value => value.Message).HasMaxLength(2000);
        builder.Property(value => value.DecisionNote).HasMaxLength(2000);
        builder.Property(value => value.RequestedAt).IsRequired();

        builder.HasOne<Organization>()
            .WithMany()
            .HasForeignKey(value => value.OrganizationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<PvadIdentityUser>()
            .WithMany()
            .HasForeignKey(value => value.RequestedByUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(value => new { value.OrganizationId, value.Capability, value.Provider, value.Status });
        builder.HasIndex(value => new { value.Status, value.RequestedAt });
        // At most one open request per organization and framework.
        builder.HasIndex(value => new { value.OrganizationId, value.Capability, value.Provider })
            .IsUnique()
            .HasFilter("\"Status\" = 'Pending'")
            .HasDatabaseName(OpenRequestIndexName);
    }
}
