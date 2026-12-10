# PVAD Versioning

`VERSION` is the only authoritative PVAD product version. The public platform
brand is PVADE. Release history is stored in `product-metadata/pvad-releases.json`;
published release entries retain their original wording and identifiers.
All new frontend and packaged API builds emit `pvad-build-info.json` with the
technical product identity `PVAD`. Build compiler constants use `__PVAD_*`.
Canonical `PVAD_BUILD_*` environment inputs and Docker build arguments are used
for new builds; former-name inputs are not read.

```bash
node tools/versioning/pvad-version.mjs current
node tools/versioning/pvad-version.mjs check
node tools/versioning/pvad-version.mjs fragments
node tools/versioning/pvad-version.mjs validate-change --base-ref origin/develop
node tools/versioning/pvad-version.mjs prepare patch
node tools/versioning/pvad-version.mjs prepare minor
node tools/versioning/pvad-version.mjs prepare major
node tools/versioning/pvad-version.mjs prepare-fragments --dry-run \
  --summary "Customer-facing release summary." \
  --format markdown
node tools/versioning/pvad-version.mjs prepare-fragments \
  --notes-file product-metadata/release-notes/<version>.json
node tools/versioning/pvad-build-consistency.mjs write artifacts/webapi
node tools/versioning/pvad-build-consistency.mjs verify artifacts/webapi pvad-designer/dist
node tools/versioning/pvad-build-consistency.mjs verify-container pvad-webapi:local
```

Every pull request to `develop` adds or updates one structured JSON file in
`product-metadata/release-fragments/`. The fragment records its Semantic Version
impact, affected components, change category, customer-facing summary, and
optional feature or Documentation references. Use the `pvad-release-author`
skill to review a change and draft the fragment.

The `Synchronize PVADE Release Impact Label` workflow validates the changed
fragment with tooling checked out from the protected base commit and applies
exactly one `impact:none`, `impact:patch`, `impact:minor`, or `impact:major`
label. Pull-request source is inspected as Git data and is never executed with
the workflow's write-capable token.

Public release text must not contain internal ticket references, credentials,
customer email or network identifiers, UUIDs, markup, or placeholders. A
`security` fragment additionally requires the explicit
`"securityReviewed": true` attestation after a human has checked that its text
does not expose operational or exploit details. The same content checks apply
to prepared summaries and published release-manifest entries.

`prepare-fragments` calculates the highest pending impact, creates the complete
shared release entry, synchronizes all version files, and consumes the pending
fragments. A Major release additionally requires `--confirm-major`.
With `--dry-run`, the command calculates the same release and renders JSON or
Markdown without changing `VERSION`, the release manifest, or pending fragments.

After `prepare`, replace every placeholder in
`product-metadata/pvad-releases.json`, list the affected components and add
customer-facing changes. The release PR from `develop` to `main` must carry
exactly one matching `release:patch`, `release:minor` or `release:major` label.

Stable tags and GitHub Releases are created by CI after the PR is merged.
Feature branches target `develop`. Hotfix branches start from `main`, release
at least a patch version and must then be merged back into `develop`.

Stable `develop` to `main` pull requests use merge commits so both long-lived
branches retain shared history. `main` therefore does not require linear
history, while required reviews, status checks, admin enforcement, and
force-push and deletion protection remain enabled. Stable validation normally
reads the previous version from `main/VERSION`. For the historical `v1.0.0`
baseline, which predates that file, it falls back to the newest stable `v*` tag
already contained in `main`.

Every shipped frontend and WebApi archive contains `pvad-build-info.json` with
the product version, source commit, and build time. CI validates these manifests
against root `VERSION` before uploading artifacts. Container builds are checked
against the same version through the immutable
`org.opencontainers.image.version` OCI label.

## Reviewed concise release notes

Release fragments are editorial source material, not a public changelog dump.
An author applies `pvad-release-author`, checks actual behavior and groups the
important changes into `product-metadata/release-notes/<version>.json`. The file
uses `schemaVersion: 1`, the exact next `version`, `title`, `summary`, and
`highlights` containing `category`, `text`, and source `fragmentIds`.
Use at most six points of 180 characters and a summary of 240 characters. Major
versions require three or more points; small releases may have one. Every
breaking fragment must appear in a breaking highlight and the file must include
a safe root-relative `migrationPath` to the public upgrade guidance.

`prepare-fragments --notes-file <path>` validates this reviewed input before
writing versions or consuming fragments. A raw dry run without a notes file
remains available for editorial analysis. The preparation workflow takes a
repository notes path, never generates AI prose, and opens a PR for review.
From 2.0.0, the version-policy and release checks reject non-concise entries.
Historical published notes retain their original text. Semantic completeness
and customer relevance require review; structural checks do not replace it.

Designer/API and Documentation use `product-metadata/pvad-releases.json`.
Unread version state is stored by the existing authenticated API per user.
Designer detects missing or mismatched current API release text and warns
instead of silently replacing its bundled notes. Documentation marks the
current product version New without adding browser storage. The complete
agreement is in `docs/plans/pvad-concise-release-publication.md`.
