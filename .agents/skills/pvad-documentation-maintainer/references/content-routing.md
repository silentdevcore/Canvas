# Content routing

Use repository-relative paths from the current checkout; never use another worktree's state.

- `product-metadata/documentation-topics.json`: stable technical/handbook topic IDs,
  source paths, six locales, old section IDs and existing destinations.
- `checklists/documentation-inventory/allocation.json`: per-section and example ownership.
- `product-metadata/documentation-routing.json`: path-based impact hints for product areas.
  New relevant sources with no mapping are a finding. Do not invent a rule just to turn CI green.
- `docs/content/handbook-manifest.json`: the 29 full-guide sections and their existing
  containers. `docs/content/topics/` preserves complete localized source content.
- `pvad-designer/src/features/docs/GuideArticle.tsx` and `handbook-links.ts`: compact
  context, retained targets and language-aware handoffs. `search.ts` indexes visible content.
- `websites/PVAD.Documentation/src/handbook.js`: guide rendering, locale/RTL and fallback.
- `docs/content/element-facts.json`: generated technical property tables from the same
  Designer catalog; check with `build-element-facts.mjs --check`, never hand-edit the output.
- `product-metadata/documentation-examples.json`: snippets, parser previews, source mappings
  and complete examples; check the stated execution scope, not just an example's presence.

Technical truth comes from current Core DTOs, renderer implementations, controllers and
capability/policy checks. The element catalog or a Ready label is not sufficient proof.
For workflow-only changes, update the handbook and explain why contracts are unchanged.
For a new property/default or API body/route, inspect technical reference, shared facts,
examples and explanatory context together. For translation-only work, retain language
coverage and isolate technical names in RTL; do not claim professional semantic approval.

Detailed decisions and historic boundaries are in
`checklists/Documentation-Content-Allocation.md` and `Documentation-Split-and-Maintenance.md`.
Do not copy those large inventories into the skill or expose the internal maintenance register.
