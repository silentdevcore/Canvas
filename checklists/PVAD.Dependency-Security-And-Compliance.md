# PVAD Dependency Security and Compliance

## Purpose

Track the controls that keep third-party dependencies secure, traceable, and legally approved across the PVAD monorepo. Generated SBOMs are the complete dependency inventory; the curated compliance catalog records exceptional approval decisions and production blockers.

## P0 - Enforced Supply-Chain Controls

- [x] Add a deterministic repository compliance catalog and validator.
- [x] Scan direct and transitive NuGet dependencies for known vulnerabilities in CI.
- [x] Audit production npm dependencies for Designer, Admin, and MCP packages in CI.
- [x] Configure Dependabot for NuGet, npm, Docker, and GitHub Actions against `develop`.
- [x] Upgrade GitHub and Docker workflow actions to Node.js 24-compatible releases and pin every external action to an immutable commit SHA.
- [x] Generate SPDX JSON SBOMs for the WebApi publish output, Designer build, and WebApi container image.
- [x] Upload generated SBOMs as immutable CI artifacts.
- [x] Expose a sanitized dependency-compliance status to System Administrators.
- [x] Add API and Admin UI contract tests for the protected status.
- [x] Inventory NPOI production usage, remove its unused converter dependency, and document the legal and technical decision options.
- [ ] Obtain written legal approval for the NPOI 2.8.0 OSMF EULA and explicitly accept it in the build, or replace NPOI.
- [ ] Keep production release approval blocked while any required license decision is pending.
- [ ] Migrate Designer routing to React Router 7 after compatibility testing to remove the remaining moderate advisories without a forced major update.

## P1 - Release and Operations Integration

- [ ] Sign release SBOMs and publish checksums with release artifacts.
- [ ] Attach an SBOM attestation to each published container image.
- [ ] Add license-policy evaluation for forbidden, restricted, and notice-required licenses.
- [ ] Generate the distributable third-party notices file from resolved release dependencies.
- [ ] Define vulnerability remediation deadlines by severity and deployment exposure.
- [ ] Add an audited exception workflow with owner, rationale, expiry, and compensating controls.
- [ ] Surface dependency age and unresolved update risk without exposing internal package paths publicly.
- [ ] Document customer access to SBOMs and security advisories for Enterprise deployments.

## Cryptographic Dependency Remediation - 2026-10-25

- [x] Record the online baseline: 111 projects, 103 repeated finding instances, and five distinct Microsoft advisories.
- [x] Update both direct PKCS references and all three direct XML references to the patched .NET 10 package version `10.0.13`.
- [x] Correct the compliance validator's obsolete XML pin and add enforcement for both PKCS references.
- [x] Add a regression contract for all five direct pins and verify red/green behavior.
- [x] Restore the entire solution and verify all retained crypto package entries resolve to `10.0.13`.
- [x] Pass the online direct/transitive NuGet scan and existing CI vulnerability gate for all 111 projects with zero known findings.
- [x] Verify an isolated SDK `10.0.113` archive against the official SHA-512 and build the full solution with patched runtimes `10.0.13`.
- [x] Run and record the full patched-runtime x64 .NET suite: 3,428 passed, 82 skipped, three failed baseline checks; do not claim a green full suite.
- [x] Pass all 646 importer/signing tests, 1,168 API tests, 81 infrastructure tests, and 220 export tests; remove the disposable API test database.
- [x] Normalize the synthetic OCSP fixture clock to whole seconds without relaxing production validation or test assertions.
- [x] Verify that the loaded PKCS and XML shared-framework assemblies are both `10.0.13`.
- [x] Add the owner-reviewed customer-facing Patch security fragment without changing the product version or published manifest.
- [x] Review the two runtime-dependent compressed-archive byte baselines while preserving original fixtures, exact uncompressed content, metadata, order and same-runtime byte determinism; reject content/metadata/entry mutations.
- [x] Independently validate all seven patched-runtime invoice PDFs before approving replacement PDF/A validation-input hashes; preserve the previous manifest byte-for-byte, retain raw evidence, and compare all 11 raster pages at 144 DPI, extracted text and attachments.
- [x] Prevent fixture tests from rewriting approved manifests and bind current/previous hashes to the recorded validation outcomes.
- [x] Obtain a green full regression run on the patched target runtime after those explicit baseline decisions: 53 completed project reports, 3,437 passed, 82 skipped, zero failed, process exit code 0; disposable database removed. Keep the initial timeout/failed reports as evidence.
- [x] Update the default system-wide developer CLI to verified SDK `10.0.113` / runtimes `10.0.13`, retain the older Homebrew installation for explicit rollback, and verify the selected CoreLib/PKCS/XML paths plus 145 Core and 140 Generator tests. Existing processes and IDE-managed runtimes are not silently switched.
- [ ] Rebuild, inventory, and scan the exact approved production release artifacts; the unpublished local candidate validation below is not stable-release or license approval.
- [ ] Re-run Production deployment smoke tests on those exact release artifacts after retention and license approval. The current Production retention startup gate correctly blocks startup; do not bypass it for a green result.

See [the evidence and runtime boundary](../docs/pvad-cryptography-security-update.md).
NPOI approval and the remaining rename gates are not completed by this maintenance.

## Runtime and Container Follow-Up - 2026-10-26

- [x] Preserve the first system-installation rollback, original scan results and unsuccessful synthetic smoke attempts separately from final evidence.
- [x] Explicitly service the API base image's `zlib1g` package without vulnerability exclusions or warning suppression.
- [x] Correct Linux OCR package names and the worker-local `libdl` alias, with fail-closed architecture/target checks and regression contracts.
- [x] Keep Production retention governance and NPOI approval unchanged; use synthetic Staging data for technical integration checks, not invented Production approval.
- [x] Add the owner-approved public security fragment and a separate compatible OCR packaging fix fragment; leave `VERSION` and published releases unchanged.
- [x] Rebuild both local Linux/arm64 candidates, verify complete commit/version/build metadata, and bind the final image IDs to fresh Trivy reports and SPDX inventories (400 API packages and 105 Relay packages).
- [x] Pass the final candidate scan without hiding unfixed/lower-severity findings: zero High/Critical vulnerabilities and zero secrets; API retains 49 Medium/9 Low and Relay 21 Medium/5 Low findings, with no fix version offered by that scan.
- [x] Pass the separate Staging integration run against those same image IDs: 14 expected HTTP outcomes, valid PDF/PNG, actual OCR, disabled CodeWorker, hardened non-root container, database-loss readiness, Relay health and malformed-alert rejection. Remove the disposable resources.
- [x] Pass 42 Node configuration/compliance/release contracts; verify the default system SDK with 285 Core/Generator tests. Do not present these as a new full Linux solution run.
- [x] Investigate the separate Production abort/exit diagnostic with a minimal runtime/host probe; preserve the original failed attempts and do not interpret this fix as Production approval.
- [x] Handle only the dedicated retention rejection after host disposal, emit `PVADSTART001` and exit `78`; retain the original approval conditions and propagate unrelated failures.
- [x] Add a real-container CI regression and ten Node contracts requiring independent, bounded exit, safe diagnostics and owned-resource cleanup; demonstrate failure on the old image and success on the new image without editing approval data.
- [x] Verify normal Staging startup and graceful exit `0` on the same new image; pass 12 focused retention/lifetime tests and the complete API project (1,174 passed, 80 skipped, zero failed) with an isolated database removed afterward.
- [x] Bind the new local API image to its source hashes, OCI metadata, fresh Trivy scan (zero Critical/High/secrets; 49 Medium/9 Low remain) and matching 400-package SPDX inventory; add a Patch fix fragment without changing the product version.
- [ ] Review residual Medium/Low risk before release and rescan the final approved artifacts against the current vulnerability database.

See [runtime and container validation](../docs/pvad-runtime-container-validation.md)
for exact toolchain, execution scope, evidence and remaining deployment boundaries.

## Dependencies and Ownership

- [ ] Security owns vulnerability policy and exception approval.
- [ ] Legal owns license interpretation and approval, including the NPOI OSMF EULA.
- [x] Keep third-party license approvals separate from customer Terms, Privacy acknowledgements, and optional consent evidence defined in `PVAD.Legal-Terms-Privacy-And-Consent.md`.
- [ ] Engineering owns dependency updates, SBOM generation, and deterministic validation.
- [ ] Release Management verifies that required gates pass before publishing.
- [ ] Operations retains SBOM and scan artifacts according to the approved retention policy.

## Testing

- [x] Reject malformed or internally inconsistent compliance metadata.
- [x] Reject an undeclared NPOI dependency or an unapproved acceptance flag.
- [x] Reject known vulnerable direct or transitive NuGet packages.
- [x] Reject high or critical production npm vulnerabilities.
- [x] Verify Dependabot coverage for every managed package ecosystem and directory.
- [x] Reject workflow changes that introduce a moving external Action tag or an unapproved Node.js 20 Action release.
- [x] Verify API authorization, no-store caching, and sanitized output.
- [x] Verify Admin loading, failure, refresh, and production-blocker presentation.
- [x] Exercise SBOM generation in CI for API, Designer, and container outputs.
- [ ] Verify that published SBOMs match the exact release version and commit.

## Acceptance Criteria

- [ ] No stable production release can bypass vulnerability, SBOM, or required license gates.
- [ ] Every shipped API, Designer, and container artifact has a matching SPDX SBOM.
- [ ] System Administrators can identify pending compliance decisions without seeing secrets or raw scanner output.
- [ ] Every exceptional license decision has a recorded owner, decision, evidence, and review date.
- [x] Every external GitHub Action is reproducibly pinned and the core workflow actions use Node.js 24 runtimes.
- [ ] The NPOI OSMF EULA is either explicitly approved or NPOI is absent from production artifacts.

## Deferred Decisions

- [ ] Choose the long-term license scanning and policy engine.
- [ ] Decide whether signed SBOM attestations are public or customer-authenticated.
- [ ] Define the final vulnerability exception SLA and emergency release procedure.

## Related Decision Record

- [x] Record the NPOI usage inventory, replacement matrix, recommendation, and approval evidence requirements in `PVAD.NPOI-License-Decision.md`.
- [x] Record the boundary to customer-facing Legal documents and consent evidence in `PVAD.Legal-Terms-Privacy-And-Consent.md`.


## Historical Router experiment — 2026-08-03

The local branch `feature/designer-react-router-7` recorded the following findings
at commit `91544b0f`. They are retained as historical evidence when closing that
branch, not as a current advisory assessment or a production security approval:

> Migrate Designer routing to a patched React Router release after compatibility testing; blocked upstream because all stable v7 releases currently resolve to either older High advisories or the new RSC CSRF advisory affecting `>=7.12.0 <8.3.0`.
>
> Test the React Router 7 migration against the current npm advisory database and retain v6 when the proposed upgrade increases production severity from Moderate to High.
>
> Re-evaluate React Router when a stable release exists outside all published affected ranges; do not bypass the High-severity CI gate for optional RSC functionality.

The Designer now declares React Router 7 in its package manifest. This fact alone
does not resolve the historical advisory assessment; current dependency security,
compatibility evidence and production release gates remain separate checks.
