# Verification and tracking

`node tools/documentation/pvad-docs.mjs check` composes the existing read-only
inventory, allocation, import, search, foundation, publication and source-example checks
plus Node documentation tests. It does not execute native code, start a backend or run
external validators. Run the separate documented scenario commands when relevant.

`report` reads `product-metadata/documentation-maintenance.json`. It reports actual source
freshness and each evidence scope/artifact separately; an unavailable local artifact must
not be described as inspected. A task may stay open with useful partial proof.

When authorized to update:

1. Inspect relevant source changes and the requested target branch. Audit is a routing
   aid; use the actual diff to determine semantic impact and record unaffected surfaces.
2. Edit the appropriate technical/context/handbook source, preserving correct material.
   Source hashes cover whole files, so unrelated additions may trigger a deliberate review.
   Compare the original article object with the copied handbook before changing provenance.
3. For deliberate source changes, review and regenerate only needed outputs:
   `build-element-facts.mjs --write`, `build-designer-search.mjs`, `generate-handbook-imports.mjs --write`,
   `inventory-current.mjs --write`, then `allocate-content.mjs --write`.
   Never run these write modes during audit/check/report.
4. Review the generated diff, then update each affected task's source fingerprints and
   outcome. Keep old evidence as history; add successful or failed proof with command,
   date, environment, exact scope and artifact reference. Do not rewrite an old proof's
   source hashes to make it appear current. New proof requires a new check.
5. A verified task requires current successful evidence and fulfillment of its stated
   outcome. Record pending integration/manual checks as separate work. Deferred/blocked
   items require a reason and return condition; dependencies must be real and acyclic.
6. Run appropriate checks, then report actual results. `check` and CI do not close tasks.

Examples of separate depths: Node parser/mapping; C# compile/DTO roundtrip;
`with-test-license.mjs` isolated native execution; authenticated API/browser scenario;
external PDF/A/PDF/UA/e-invoice validation and manual accessibility review.
Temporary local test sockets may need sandbox permission. Retrying with a new permission
or removing an unavailable optional audit check does not establish a package security review.

The CI gate is validation/reporting only. It never issues a license, refreshes trust,
changes source fingerprints, publishes documentation or decides when paid licensing starts.
