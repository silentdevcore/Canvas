# PVADE 2.0.0 platform servicing follow-up

Release candidate only; no publication or production deployment is established
by this document. VERSION remains 2.0.0. The five public release highlights stay
concise; this operational dependency review is kept separate.

## Reason and vendor evidence

The develop push after preparation PR #220 reported 20 NuGet findings affecting
Identity EntityFrameworkCore 10.0.14 and transitive Microsoft.Bcl.Cryptography
10.0.2. Vendor advisories updated on 2026-12-10 identify 10.0.16 as the fix:

- https://github.com/advisories/GHSA-47j5-f64q-w7xc
- https://github.com/advisories/GHSA-jhxf-6qff-p2jg
- https://github.com/dotnet/core/blob/main/release-notes/10.0/10.0.16/10.0.16.md

## Scope

- Align the existing .NET 10 Identity, EF, API and test package references with
  10.0.16. Keep Npgsql and OpenIddict on their existing major/minor versions.
- Raise PKCS/XML packages to 10.0.16. Their official NuGet package metadata was
  inspected; use an explicit Bcl.Cryptography 10.0.16 reference in Persistence
  because OpenIddict/IdentityModel otherwise keeps resolving 10.0.2 on net10.0.
- Pin SDK 10.0.405 with latestPatch roll-forward and no prereleases. Require
  RuntimeFrameworkVersion 10.0.16 for net10.0 outputs, including self-contained
  outputs; older shared runtimes must not silently satisfy new applications.
- Pin API/relay final container images to ASP.NET Core 10.0.16 and build images
  to SDK 10.0.405. Align the visual-parity SDK image and the EF CLI tool.
- Keep every vulnerability gate and native-license boundary enabled. No NPOI
  EULA acceptance, trust-key replacement, production key creation or schema
  migration is part of this change.

## Documentation impact

Developer prerequisites are updated in README. Document and account contracts,
public release summaries, Designer technical snippets and handbook workflows
are unchanged. This is a servicing floor for build/deployment hosts, not a
change to document formats or end-user editing workflows. Earlier crypto and
container validation reports retain their historical evidence; their old runtime
numbers do not establish acceptance of the current candidate.

## Local validation environment

An isolated osx-x64 SDK 10.0.405/runtime 10.0.16 was downloaded from the official
.NET 10 release metadata and checked against the published SHA-512 before
extraction into /private/tmp. The global developer SDK and existing local
applications are unchanged. Current check results are recorded separately;
production and Cloud acceptance remain deferred.

The snapshot push also failed with a NuGet Polly endpoint HTTP 301. No feed,
TLS-validation or warning-suppression workaround was introduced.

## Publication guard follow-up

The previous develop snapshot depended only on the .NET and frontend jobs, so it
could attempt publication even when dependency-security failed. It now waits
for dependency-security and supply-chain. The stable publisher restores the full
solution, runs the same strict NuGet gate and audits Designer/Admin dependencies
before builds or external publication. Existing unresolved-license metadata is
preserved; these checks are not legal or production-readiness approval.

## Local results (2026-12-10)

| Check | Result |
| --- | --- |
| NuGet direct/transitive vulnerability gate | Passed, 115 projects, no findings |
| API build | Passed with isolated SDK 10.0.405; generated runtime config requires both .NET and ASP.NET Core 10.0.16 |
| Core tests | 173 passed, zero skipped |
| Initial focused authentication tests | 44 passed, 14 database cases skipped without PostgreSQL |
| Account/native-license flows with real PostgreSQL | 85 passed, zero skipped |
| PAdES signing and PDF trust inspection | 46 passed, zero skipped |
| Dependency compliance/pin tests | 9 passed; existing NPOI production blocker remains unresolved |
| Configuration/workflow tests | 188 passed |
| Version/release/build tooling tests | 40 passed |
| Documentation content/tooling tests excluding freshness foundation | 129 passed |

All signed test sessions verified removal of temporary keys/licenses and isolated
binaries, unchanged source trust and unchanged normal licensing outputs. These
checks are local evidence, not a production, native-platform or external
conformance acceptance. The container tags were checked against the public MCR
manifest endpoints; full new container builds still belong to CI/publication.

The automated approval reviewer rejected attempts to approve the three stalled
Actions runs for PR #221 because existing authorization did not explicitly cover
those potentially privileged workflow starts. They were not approved through an
alternate route. Fresh protected-branch review and explicit workflow execution
approval remain separate requirements before publication.

## Browser runner follow-up

Run 48627323229 failed before browser execution: ubuntu-latest selected Ubuntu
26.04 and the installed browser dependency list requested unavailable font
packages (including fonts-unifont and fonts-freefont-ttf). Product tests and six
frontend builds had passed; Supply Chain was skipped because frontend failed.
Frontend, visual-parity and the stable publisher now explicitly select Ubuntu
24.04, matching the existing Linux platform matrix and Noble comparison image.
Browser installation and every visual assertion remain enabled. This change is
validated by workflow tests; actual runner installation still requires the fresh
remote CI run. No claim is made that every Playwright version lacks Ubuntu 26
support; the observed failure concerns this pinned dependency installation.

Upstream supported systems: https://playwright.dev/docs/intro#system-requirements

Local validation for the runner follow-up: 189 configuration/workflow tests,
40 visual-tooling tests and 40 version/release/build tooling tests passed. These
are local structural checks; the actual browser installation and unchanged
browser assertions must pass in the new GitHub run before merging.
