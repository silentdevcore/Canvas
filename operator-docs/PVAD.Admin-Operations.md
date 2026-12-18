# PVADE Admin Operator Guide

> Internal deployment source. This file is intentionally excluded from the public PVAD.Documentation navigation and build.

## Classification

This file is an internal operational guideline and runbook, not end-user product documentation. The protected product handbook is available only to authenticated administrators inside PVAD.Admin.

## Purpose

This guide prepares a separately protected operator documentation deployment. It contains no credentials, signing material, customer identifiers, or usable bootstrap values.

## Operator Areas

- The proposed Cloud target is `https://admin.pvade.com`; this is not evidence of
  DNS, TLS or deployment readiness. Use the approved customer host such as
  `admin.{customer-host}` for On-Premise and route same-origin `/api` to PVAD.WebApi.
  Shared production link defaults now use the selected domain. Backend authentication allowlists
  use matching explicit product origins; they do not authorize Admin/Operator
  return destinations or change installed routing. Configure and verify approved
  deployment origins explicitly before sending traffic to these hosts.
  Legacy origins require explicit configuration, not automatic dual trust; see
  `websites/HOSTING.md` for configuration-array merge behavior and override examples.
- Require secure host-only cookies, HTTPS, trusted proxy headers, and an explicit production operator allowlist.
- Keep Development identity bootstrap disabled outside local Development.
- Apply EF Core migrations before routing traffic to a new API version.
- Validate database, mail, storage, and API readiness before enabling Admin access.
- Revoke compromised sessions and credentials through audited APIs.
- Suspend an organization only through an approved operational procedure.
- Treat mail outages as queued-delivery incidents; never extract protected outbox payloads.
- Recover databases and external object storage as one consistency boundary.
- Use break-glass access only through a separately approved and audited organizational process.

## Observability Gateway

- Publish Grafana only below `/operator/grafana/` on the protected operator host.
- Keep Grafana port `3000` private to Docker networks.
- Route `/api` on the operator host to PVAD.WebApi so the PVAD session cookie remains host-only.
- Require `/api/pvad/v1/admin/operator/access` through an internal Nginx `auth_request` before
  forwarding any Grafana request.
- Permit only explicitly allowlisted System Administrators; Organization Administrators and
  anonymous users must receive `403` and `401` respectively.
- Strip browser-supplied `Authorization`, API-key/Application headers (`X-PVAD-*`)
  and `X-WEBAUTH-*` authentication headers before
  forwarding to Grafana.
- Forward only the pseudonymous operator identifier returned by PVAD.WebApi.
- Keep Grafana Auth Proxy limited to the fixed operator-gateway address on the internal ingress
  network.
- Terminate TLS at the gateway or a trusted upstream proxy and retain the security headers defined
  by the operator-gateway template.
- Do not place Grafana URLs, dashboards, logs, traces, or this runbook in public PVAD.Documentation.

## Logging And Audit

- Keep production logging at `Information`.
- Permit temporary `Debug` or `Trace` only with
  `Observability__AllowTemporaryDebugLogging=true` and an expiry no more than 24 hours ahead.
- Expect PVAD.WebApi to stop when the temporary logging window expires; restore the normal log level
  before restarting it.
- Use only W3C trace, span, and parent identifiers for operational correlation. Do not add customer
  identifiers, baggage, arbitrary scopes, document IDs, filenames, or email addresses.
- Treat formatted log messages, exception text, request and response bodies, document content,
  template JSON, credentials, action tokens, license material, and mail bodies as prohibited.
- Use PostgreSQL business audit events for privileged-action evidence. Technical logs and traces
  are diagnostic data and never replace the audit history.
- Restrict direct database and trigger-management access. The application persistence boundary and
  PostgreSQL trigger both reject audit-event updates and deletions; only inserts are part of normal
  operation. SQLSTATE `55000` for `administration.audit_events` indicates an attempted immutable
  audit-history mutation and must be investigated.
- Never disable or drop `administration.reject_audit_event_mutation()` during normal operation.
  Migration owners and database superusers remain trusted recovery identities and must be separately
  controlled and audited.

## Alert Delivery

- Deliver operational alerts directly from Alertmanager so PVAD.WebApi and its transactional-mail
  outbox are not dependencies of incident notification.
- Use the local Mailpit receiver only for evaluation and delivery tests.
- Require TLS for production SMTP and provide its password only through the mounted
  `/run/secrets/pvad_alertmanager_smtp_password` file in the current Compose overlay.
- Keep production recipient addresses, SMTP settings, templates, and dashboard bases in
  deployment-owned configuration.
- Render only status, severity, service, environment, start time, repository-controlled summary
  and description, protected dashboard link, and runbook identifier.
- Never render arbitrary Prometheus labels or annotations containing tenant, user, document,
  template, request, token, or credential data.
- Test firing and resolved notifications after every routing or template change.
- Route generic webhooks only through the stateless PVAD relay. Never configure Alertmanager to
  call a customer destination directly.
- Mount an independently generated signing secret of at least 32 bytes at
  `/run/secrets/pvad_alert_webhook_signing_key`; never pass it through YAML or environment values.
- Configure one fixed, non-loopback HTTPS destination. Receivers must validate timestamp freshness,
  compare HMAC signatures in constant time, and deduplicate the supplied idempotency key.
- Rotate the mounted signing key under a maintenance procedure coordinated with the receiver. The
  relay rereads the key for each request and fails closed when the file is unreadable or invalid.

## Storage, Retention, And TLS

- Review retention governance in PVAD.Admin System status before enabling a production deployment.
  Production startup fails closed while the inventory or any category remains unapproved.
  This refusal is checked before protected-data activation and identity bootstrap,
  before database reads or background consumers, and returns configuration exit
  code `78` with diagnostic `PVADSTART001`. It does not depend on database
  availability. Unrelated initialization failures remain failures and must not
  be reported as a retention refusal. Offline reprotection maintenance remains
  separate from normal server startup and does not start a listener.
- Use `POST /api/pvad/v1/admin/system/retention/dry-run` to inspect candidates and Legal Hold
  effects. A dry run never changes records and Admin intentionally exposes no cleanup execution endpoint.
  The background-document category counts currently eligible job content, terminal metadata and
  uncited e-invoice evidence cleanup phases, including held candidates. A job can count in more
  than one phase. Pending account closures remain non-actionable until final erasure is implemented.
- In System status, the Erasure preparation section lists due closures and inspects a closure or
  a Designer document by ID. The corresponding protected GET routes are
  `/api/pvad/v1/admin/system/retention/closures?skip=0&limit=50`,
  `/api/pvad/v1/admin/system/retention/closures/{requestId}/plan` and
  `/api/pvad/v1/admin/system/retention/documents/{documentId}/plan`.
  The plans show current direct foreign-key references, relevant hold categories, unresolved approval
  decisions and document graph dependencies. Counts describe references and may overlap by row.
  Logical and external-storage references still require separate verification. Plans are read-only,
  non-executable observations; do not use them as authorization for destructive SQL or file removal.
- Create a global or organization-scoped Legal Hold only for an authorized preservation requirement.
  Record the authority in the reason, verify the audit event, and require a separate documented reason
  before release. Active holds override background-job, e-invoice evidence and transactional-mail cleanup.
- Use deployment-owned values based on `deploy/observability/onprem.env.example`; size resource
  limits and storage from measured load.
- Keep Prometheus, Alertmanager, Loki, Tempo, and Grafana data on durable named volumes or explicit
  bind mounts. Back up configuration separately from disposable telemetry.
- For Cloud, use separate S3-compatible Loki and Tempo buckets and workload identity. Do not place
  static object-storage credentials in source-controlled environment or Compose files.
- Seed synthetic telemetry and run `retention-verification.sh` after every retention-policy change
  and after the full retention plus compaction interval.
- Maintain deployment-owned Blackbox Exporter file targets for every public PVADE HTTPS endpoint.
  Investigate `PvadTlsCertificateExpiringSoon` before the 14-day threshold and treat
  `PvadTlsProbeUnavailable` as an availability incident.
- Keep metric names, labels, dashboards, alert names, and runbook IDs aligned with
  `deploy/observability/DEPLOYMENT-CONTRACT.md` in every deployment model.

## Failure And Recovery Validation

- Run `deploy/observability/failure-recovery-smoke-test.sh` only in isolated development or staging
  deployments.
- Confirm the baseline is healthy before allowing the script to stop Collector or PostgreSQL.
- Require a firing alert, firing notification, dependency recovery, resolved alert, and resolved
  notification for each scenario.
- Rely on the script exit trap to restore an interrupted container, then verify health manually
  before ending the maintenance window.
- Do not terminate a host-managed WebApi process. Add the WebApi scenario only after PVAD.Api Docker
  owns a deterministic stop/start lifecycle.
- Test OCR failure handling through bounded non-production failure injection; never corrupt worker
  binaries, language data, or customer documents to provoke an alert.
- Never enable `Observability__EnableOcrFailureInjection` outside Development or Testing. PVAD
  rejects such a configuration at startup.
- Verify document operations independently with the unavailable-OTLP integration test.
- Follow `PVAD.Legal-Backup-Restore-And-Recovery.md` for full-database Legal continuity,
  explicit empty-target restore, domain verification, snapshot regeneration, and recovery drills.
- Keep the concrete restore commands in the separately protected operator publication; PVAD.Admin
  exposes only safe continuity status, transaction blocking, and escalation guidance.

## Publication Boundary

- Do not import this file from `websites/PVAD.Documentation`.
- Publish it only through a protected operator documentation pipeline.
- Replace deployment-specific placeholders at release time through secret-free configuration.
- Review every release for credentials, tokens, customer data, private URLs, and recovery material.
