# Repository instructions

## Release notes and product documentation

When preparing a release or changing user-visible product behavior, apply
`.agents/skills/pvad-release-author/SKILL.md`. For documentation changes also apply
`.agents/skills/pvad-documentation-maintainer/SKILL.md`.

A release needs reviewed, concise notes from structured release fragments. Group
related changes by customer benefit; select up to six highlights rather than
publishing the fragment inventory. Preserve important limitations and cover every
breaking change with migration guidance. Follow the detailed publication contract
in `docs/plans/pvad-concise-release-publication.md` and `tools/versioning/README.md`.
Designer, API and Documentation must use the same shared release entry. Verify
new-version notifications, unread state and the current-version marker. Never
hide deployment mismatches by inventing read state or disabling authentication.

Skills guide the author; CI enforces structural checks, not editorial approval.
Do not modify published release entries or publish, commit or push without user
authorization for that action. Preserve unrelated work in every worktree.
