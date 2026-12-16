using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PVAD.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class EnforceOneOpenMigrationApprovalRequest : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Requests created concurrently before this index existed may be open twice. Nothing is deleted: the earliest
            // open request stays open, later duplicates are closed as withdrawn with a note that names the kept request.
            migrationBuilder.Sql("""
                UPDATE administration.migration_approval_requests AS duplicate
                SET "Status" = 'Cancelled',
                    "DecidedAt" = now(),
                    "DecisionNote" = 'Closed during upgrade: duplicate of open request ' || kept."Id"::text || '.'
                FROM administration.migration_approval_requests AS kept
                WHERE duplicate."Status" = 'Pending'
                  AND kept."Status" = 'Pending'
                  AND kept."OrganizationId" = duplicate."OrganizationId"
                  AND kept."Capability" = duplicate."Capability"
                  AND kept."Provider" = duplicate."Provider"
                  AND kept."Id" = (
                      SELECT earliest."Id"
                      FROM administration.migration_approval_requests AS earliest
                      WHERE earliest."Status" = 'Pending'
                        AND earliest."OrganizationId" = duplicate."OrganizationId"
                        AND earliest."Capability" = duplicate."Capability"
                        AND earliest."Provider" = duplicate."Provider"
                      ORDER BY earliest."RequestedAt", earliest."Id"
                      LIMIT 1)
                  AND duplicate."Id" <> kept."Id";
                """);

            migrationBuilder.CreateIndex(
                name: "UX_migration_approval_requests_open",
                schema: "administration",
                table: "migration_approval_requests",
                columns: new[] { "OrganizationId", "Capability", "Provider" },
                unique: true,
                filter: "\"Status\" = 'Pending'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Closed duplicates stay closed; their note records the request that was kept.
            migrationBuilder.DropIndex(
                name: "UX_migration_approval_requests_open",
                schema: "administration",
                table: "migration_approval_requests");
        }
    }
}
