# PVAD API and MCP Compose Overlay

> **Hard cut (2026-11-09):** Former-name aliases, legacy readers, dual writers and
> transition overlays described in this document were retired. Current builds read
> and write PVAD names only; retained evidence and external bindings are listed in the
> [legacy name retirement](../../checklists/PVAD.Legacy-Name-Retirement.md) checklist. Statements below that describe
> compatibility behavior are kept as dated history.

This stack contains PostgreSQL, the hardened WebApi image, and the optional remote MCP server.

## License Verification And Manufacturer Issuance

The default API stack is a customer verification deployment:

- `Licensing:IssuerEnabled=false`; issue/replace operations are rejected even for System Administrators.
- Only `PVAD_LICENSE_PUBLIC_KEY_FILE` is required and mounted read-only. No private license key is mounted.
- License listing, downloads, and validation use existing stored artifacts without rewriting them.
- Preserve the installed public key and key ID. Moving signing to an issuer does not require rotation or reissuing existing licenses.

A manufacturer-operated issuer must explicitly add the separate overlay:

```bash
node tools/configuration/pvad-compose.mjs \
  -f deploy/api/docker-compose.api.yml \
  -f deploy/api/docker-compose.license-issuer.yml config
```

That overlay enables issuance and additionally requires
`PVAD_LICENSE_PRIVATE_KEY_FILE`. Apply it only to the manufacturer's protected
issuer, never to a customer deployment. Keep existing key bytes unchanged and
transfer signing keys only through an approved secure procedure. Do not delete
old host key files automatically or mount signing keys in a customer container.

No environment, including Development and Testing, generates missing license
keys automatically. The signer loads a provisioned key only when an authorized
issue/replace operation actually signs and checks that it matches the configured
verification key. Key/configuration changes require a process restart.

`PVAD_LICENSE_ISSUANCE_DISABLED` means this is a verification-only server.
`PVAD_LICENSE_ISSUER_UNAVAILABLE` means an enabled issuer lacks a usable matching
key pair. `PVAD_LICENSE_VERIFIER_UNAVAILABLE` identifies missing/invalid public
verification configuration without exposing key material or file paths.

The server-license format and its schema-1/schema-2 compatibility remain
unchanged. Native library licensing is a separate profile and is not enabled by
this overlay; see the [native library guide](../../docs/native-library-licensing.md).

## API And MCP

Native PDF processing now independently requires a signed native `pdf` license.
Provision the approved manufacturer public keys in the build and mount the
signed native license read-only, configuring `NativeLicensing__LicensePath`.
The current base Compose intentionally does not invent a license or mount an
unprovisioned native secret. An absent native configuration leaves PDF work
unlicensed; an explicitly invalid file fails startup. The code worker receives
only this file path and verifies the license itself. Existing server-license
keys and issuer mode do not grant native SDK rights. See the
[native activation guide](../../docs/guides/PVAD.Native-Library-Activation.md#api-worker-and-rest-sdk-boundary).

## Database Schema

The one-time service `pvad-database-migrations` runs before the API on every
`up`. It is built from the same source revision as the API (Dockerfile target
`migrations`, an idempotent `dotnet ef migrations script`) and applies the script
with `psql -v ON_ERROR_STOP=1`, then exits. A fresh database gets the full
schema; a current database is left unchanged; a failure keeps `pvad-webapi`
from starting. In Production the step first checks the retention approval built
into the same image: without it, it exits `78` with `PVADSTART001` before
connecting, so that refusal leaves the schema unchanged. The upgrade procedure
below covers backup and recovery. Run the migration step alone with:

```bash
node tools/configuration/pvad-compose.mjs -f deploy/api/docker-compose.api.yml run --rm pvad-database-migrations
```

The API keeps its own startup check: Production requires the approved retention
policies built into the image; otherwise it exits `78` with `PVADSTART001`
(see `operator-docs/PVAD.Admin-Operations.md`).

### PDF Fonts

The API image includes Liberation and Noto Sans Arabic in `/app/fonts`.
Compose mounts the optional host directory selected by `PVAD_API_FONTS_PATH`
at `/app/custom-fonts`. A matching custom font takes precedence; missing
files fall back to the fonts packaged with the API. The default empty host
directory therefore works with the bundled fonts.

### PDF Viewer annotation storage upgrade

Saving, loading and deleting stored annotation sidecars require an authenticated
organization. New sidecars are written into organization-specific directories
under `PdfViewer__AnnotationStoragePath`. Older files at the root of that
directory lack verified ownership. The new API preserves them on disk and does
not serve or automatically assign them. Before upgrading, export annotation
sidecars from the old deployment where ownership has been verified and preserve
the protected backup. After upgrading, sign into the correct organization,
open the corresponding PDF, import the verified sidecar JSON and save it again.
Operators must verify ownership before handing over any old sidecar. Apply the
approved retention process to remaining unassigned files.

Use the launcher below for legacy PVAD environment aliases and conflict validation.
For an env file outside the current directory, pass an explicit `--env-file`.
The launcher supports literal dotenv values; resolve `${...}` interpolation before
using such files. It never prints the resolved environment. Raw `docker compose`
expects canonical PVAD variables and bypasses alias conflict validation.
Start the MCP profile from the repository root:

```bash
node tools/configuration/pvad-compose.mjs -f deploy/api/docker-compose.api.yml --profile mcp up --build
```

Installations use PVAD names for services, volumes, networks and secret mounts,
with database/user `pvad`.

### Upgrading An Existing Installation

Upgrade in place with the installed Compose project name, so Compose reuses its
volumes `<project>_pvad-database-data` and `<project>_pvad-api-data`:

Keep the previous deployment revision, its image or build reference, and its
configuration available for rollback. Pause writes while taking a consistent
backup of the database and the API data volume.

From the previous revision, stop the stack with the installed project name and
env file. Replace the example project and path with those of the installation.
Omit `-v` to preserve the volumes.

```bash
node tools/configuration/pvad-compose.mjs --env-file /absolute/path/to/api.env \
  -p pvad-installation -f deploy/api/docker-compose.api.yml down
```

From the new revision, use the same env file, project name and key files:

```bash
node tools/configuration/pvad-compose.mjs --env-file /absolute/path/to/api.env \
  -p pvad-installation -f deploy/api/docker-compose.api.yml up --build -d
```

The migration job brings the schema forward before the API starts. Check that
the job exits successfully and that the API returns HTTP 200 from
`/health/ready` before resuming traffic.

If the upgrade fails, check the migration logs and the database's EF migration
history against the pre-upgrade state. A `PVADSTART001` refusal from the migration
job occurs before it connects to the database. Other failures can occur after
part of the migration has run, or after it has completed successfully.

To roll back, stop the new stack before restoring data or restarting the old
API. If the migration changed the schema, restore the pre-upgrade database
backup before starting the previous revision, including when the migration
succeeded but the new API failed its startup or readiness checks. Restore the
matching API data volume backup if the new revision wrote to that volume.
When neither store changed, restart the previous revision with the retained
volumes and the same project configuration. Confirm readiness before resuming
traffic.

Installations that still use former-name services, volumes or secrets are not
supported by current builds. The `deploy/rename/` compatibility overlays were
removed with the hard cut (see the
[legacy name retirement](../../checklists/PVAD.Legacy-Name-Retirement.md) checklist);
move such data to an installation with PVAD names first. Secret mount paths use
`pvad_license_*`; key bytes are not rotated.

The gateway listens on `127.0.0.1:8080` by default and exposes `/mcp`, OAuth protected-resource
metadata, and the WebApi routes. Production deployments must terminate TLS before the gateway and
set the canonical external values for `PVAD_MCP_RESOURCE_URI` and `PVAD_OAUTH_ISSUER`.

Remote MCP requires OAuth. Set `PVAD_OAUTH_ENABLED=true`, a production signing certificate, a
random delegation secret of at least 32 bytes, and an internal API key when global capability tools
are enabled. `PVAD_MCP_DELEGATION_SECRET` must have the same value in WebApi and MCP. The internal
clear-text JWKS URL is explicitly allowed only inside the Compose network; public issuer and MCP
resource URLs remain HTTPS-only outside loopback development.

Interactive authorization also requires the separately deployed PVADE Account frontend at the
configured issuer. Service-account clients use their OAuth client ID and one-time secret directly.
Do not expose the WebApi or MCP container ports publicly; expose only the TLS reverse proxy.

Set `PVAD_OBSERVABILITY_ENABLED=true` and `PVAD_OTLP_ENDPOINT` when connecting this stack to the
separate PVAD observability deployment.

The MCP host emits structured JSON request events to `stderr` and exposes Prometheus metrics at
`http://pvad-mcp:3000/metrics` on its internal network. The public gateway deliberately does not
route `/metrics`. Connect the collector to that internal service and copy
`deploy/observability/prometheus/targets/mcp-targets.json.example` to `mcp-targets.json` only in an
environment where Prometheus shares an approved network with MCP.

Run the isolated TLS and dependency-failure test from the repository root:

```bash
deploy/api/mcp-tls-smoke-test.sh
```
