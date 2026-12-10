---
name: pvad-documentation-maintainer
description: Review and update PVAD Designer technical reference and public handbook after relevant product changes, and track documentation tasks and evidence. Use for documentation maintenance, documentation impact reviews and progress reports.
---

# PVAD Documentation Maintainer

Keep Designer `/docs` compact and technical; put workflows, detailed explanations,
complete examples and demos in the public handbook. Use the existing layouts.
Work is content maintenance by default. Change design only when the user explicitly asks
for it; the handbook link cards were such a request (`checklists/Documentation-Handbook-Cards.md`).
Neither grants general Company-page design changes, which stay out of scope.

Choose the mode from the user's request:

- **audit**: inspect the requested diff and report findings; do not edit content or task status.
  Run `node tools/documentation/pvad-docs.mjs audit --base <target-ref>`.
- **update**: make authorized content changes and update affected sources, allocations and
  evidence deliberately. There is no automatic command that approves or rewrites content.
- **check**: run `node tools/documentation/pvad-docs.mjs check`. It is read-only and
  distinguishes structural/parser checks from native, backend and external validation.
- **report**: run `node tools/documentation/pvad-docs.mjs report`. State effective task
  status, stale evidence, missing artifacts and pending decisions without percentages.

For impact routing and source ownership, read [content-routing.md](references/content-routing.md).
For updating fingerprints, evidence and generated files, read
[verification-and-tracking.md](references/verification-and-tracking.md).

Audit includes committed changes since the merge base, staged/unstaged changes,
untracked files, renames and deletions. The CLI maps known paths and flags uncovered
product sources; it does not infer a semantic contract change from a filename.
Inspect mapped changes before deciding which surface needs work. Record a concrete
reason if a surface is unaffected. Keep protected operator material out of public content.

In update mode, preserve old Designer and public targets and all six language versions.
Read the actual DTO/controller/renderer/policy where a statement depends on it. Roles
alone do not override account policy. HTML/XML availability, XLS deferral, native license
terms, provider approval and future container proposals must retain their current states.
Do not infer production hosting or signing-key decisions; these remain deferred.

Only close work whose stated outcome is proved for its current sources. A parser preview,
mock HTTP response, compile success, SDK output and external conformance review prove
different things. Stale or absent evidence is review work, not a passing result. Continue
independent local checks when a real integration is unavailable. Use synthetic data for
local examples; do not publish test licenses, signing keys or test binaries.

Report findings separately from changes, then give checks and remaining limits.
For a finished change, use the existing `pvad-release-author` skill for the release fragment.
The user's authorization controls commits, pushes and publication; this skill grants none.

For a release, keep the public release page and Designer notes on the shared
release manifest. Follow `docs/plans/pvad-concise-release-publication.md`: short
reviewed highlights, current-version marker and linked migration guidance. Do
not copy the fragment inventory into the handbook or change Company layouts.
