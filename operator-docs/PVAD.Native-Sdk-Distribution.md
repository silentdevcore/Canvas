# Native creation SDK distribution preparation

Restricted operator procedure. The creation SDK comprises four customer entry
packages and their matching technical dependencies. The repository currently
produces synthetic prerelease candidates only. The regular manufacturer release
workflow, publisher custody, third-party distribution approval and public
publication remain pending.

## Separate trust responsibilities

| Trust | Purpose | Custody |
| --- | --- | --- |
| Native manufacturer P-256 key | Signs customer product and capability grants | Manufacturer issuer, protected key service or approved runtime mount |
| NuGet author code-signing key | Authenticates the final package archive | Separate publisher signing role and approved certificate/key storage |
| Repository signature | Authenticates repository delivery | Chosen package repository |
| Support encryption key | Protects support archives | Separate support recipient/custodian |

The approved public manufacturer trust register must be included in the
protected assembly build. The existing [manufacturer setup](PVAD.Native-Manufacturer-Setup.md)
defines the three-calendar-month free subscription, explicit renewal, account
scope and zero grace policy. Cloud/provider selection and production key
provisioning remain subject to the existing owner decision. The static
manufacturer preflight must pass with authentic deployment evidence and
subsequent live validation before issuance automation is enabled.

## Prepare the release candidate

1. Close the platform, customer API, third-party attribution and licensing gates
   in the SDK distribution plan. Record the exact review commit, version,
   toolchain, dependency graph, native assets, SBOMs and public trust register.
2. Build the creation-only graph, protect the matching assemblies together, and
   verify public API, exact version pins, native licensing and package contents.
   The existing MSBuild guard admits only the synthetic rehearsal until a
   reviewed manufacturer-provisioned release workflow is implemented.
3. Arrange approved code-signing custody, backup/recovery, expiration and
   rotation responsibilities. Register only the publisher's public signing
   certificate with NuGet.org when the publisher decision is approved.
   The private key must stay under the approved signing identity.
4. Sign the final reviewed package archives using a trusted code-signing
   certificate and RFC 3161 timestamp service. Verify each signature,
   certificate chain, timestamp, revocation and expected SHA-256 signer
   fingerprint. Store both original archive and signed archive fingerprints.
   Rebuild the exact signed-package SBOM checksums before promotion.
5. Keep the immutable signed candidate and evidence under controlled
   read/write access; perform all restores against fresh caches.

The Microsoft reference for [author signing](https://learn.microsoft.com/nuget/create-packages/sign-a-package)
and [publisher certificate registration](https://learn.microsoft.com/nuget/nuget-org/package-signing-certificates)
defines the external signing requirements. Review current repository-signature
and timestamp rules at release time.

## Private-feed qualification

The local rehearsal uses a private filesystem feed inside an ignored transient
work directory and independent package consumers. A real private repository
requires an approved service, access model, read-only consumer credentials,
release promotion permissions and retention policy.

- Map PVAD.* exclusively to the approved publisher source and all other
  dependencies to the designated dependency source.
- Require signatures using the approved author certificate and reviewed
  repository/author certificate pins. Do not accept unknown roots as part of
  the production client policy. Verify third-party archive hashes against
  the candidate SBOM. Review certificate rotations against the official
  [NuGet repository signature](https://learn.microsoft.com/nuget/api/repository-signatures-resource)
  resource and [trusted signer configuration](https://learn.microsoft.com/nuget/consume-packages/installing-signed-packages).
- Restore the exact approved versions with lock files and clean caches. Verify
  the actual restored signed package hashes and protected DLL identities.
  Reject unsigned variants, wrong signers and altered archives.
- Test activation with an approved manufacturer-signed license for each product,
  scope, renewal, revoked case and wrong product. Repeat customer examples,
  hosting, recommended runtime/architecture checks and production smoke tests.
- Promote the exact accepted package bytes. A repository may append its own
  signatures, so record repository-delivered hashes separately and verify
  the original author signature after delivery. Do not overwrite a published
  package version.

## Local signing rehearsal

The optional `PVAD_SDK_TEST_SIGNING_IMAGE` mode in the existing SDK package
runner uses a pinned official Linux .NET SDK image, a short-lived synthetic
RSA code-signing certificate and separate test root. The test root is appended
only to the disposable container's certificate bundle. It does not change
the host trust store or manufacturer trust. The synthetic signing private
material is restricted to ephemeral directories and mounted only in the signing
container. The separate consumer container receives the signed feed read-only,
public root and synthetic native license. Cleanup removes all ephemeral material.

The test produces author signatures on copies of the actual SDK rehearsal
packages, checks all original ZIP entry hashes, and attempts strict signature
restore from the isolated feed. The manufacturer test license remains
independent of the code-signing certificate.

Local synthetic signatures intentionally have no external timestamp or live
revocation service. The corresponding warnings are evidence of remaining
production checks. These packages and test certificates must never be used
for production distribution.

## Release status

The existing owner deferral still governs production hosting, private-key
generation/provisioning and secret storage. Independent technical rehearsals
may continue locally. A production release requires approved legal distribution,
native-platform and conformance evidence, manufacturer issuance readiness,
trusted publisher signing and verified private repository promotion.
