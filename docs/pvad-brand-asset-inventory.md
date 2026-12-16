# PVAD Brand Asset Inventory

## Identity And Current Fallback

The technical identity is PVAD. The platform and Designer display name is PVADE;
the PDF and Spreadsheet product names are PVADP and PVADS. The shared source is
`product-metadata/brand.json`.

The Designer now ships user-selected vector wordmarks, browser icons and app icons.
Its approved artwork uses PVAD with small superscript lowercase e/p/s; accessible
and technical product names retain their regular spelling. The five other application
entrypoints retain their text branding and are outside the Designer integration.
The old Designer `/vite.svg` reference remains removed. See the integration section
below for the current runtime assets and limits.

## Application Inventory

| Surface | Entrypoint | Current identity | Asset decision |
| --- | --- | --- | --- |
| Designer | `pvad-designer/index.html` | PVADE Designer | Superscript artwork; local browser/app icons |
| Company | `websites/PVAD.Company/index.html` | PVADE Company | PVADE wordmark; PVADP/PVADS marks in product menu and cards; favicon on all 19 pages |
| Documentation | `websites/PVAD.Documentation/index.html` | PVADE Documentation | Shared header/footer with PVADE wordmark; favicon |
| Demo | `websites/PVAD.Demo/index.html` | PVADE Demo | Shared header/footer with PVADE wordmark; favicon |
| Account | `websites/PVAD.Account/index.html` | PVADE Account | PVADE wordmark + "Account" in the navy sidebar / phone top bar; favicon; noindex |
| Admin | `websites/PVAD.Admin/index.html` | PVADE Admin | PVADE wordmark + "Administration" in the navy sidebar / phone top bar; favicon; noindex |

No application entrypoint references a web-app manifest or social-preview image.
Document-fidelity, Legal and native-project manifests elsewhere in the repository
are data contracts, not PWA manifests; they must not be renamed as branding files.
Designer is also noindex because it is an authenticated application rather than
a public marketing or documentation page.

## Screenshots And Non-Brand Media

- `websites/PVAD.Documentation/public/images/designer/`: three workflow captures
  (element favorites, content library and mixed page layout).
- `websites/PVAD.Documentation/public/images/pdf-trust/`: eight desktop/mobile
  Viewer workflow captures.
- `PVAD.WebApi/AdminDocumentation/images/`: eleven protected Admin captures.
  Keep these behind the authorized Admin documentation API; never copy them to
  Company or public Documentation as a branding migration.
- ImageAnalysis/OCR fixtures, corpus files, document attachments and user assets
  are test/customer material, not brand artwork. Leave their bytes unchanged.

This is a source/reference inventory, not artwork approval. Current-UI recapture
and privacy-review results are recorded below; the initial audit is historical.
Do not paint new names onto old captures or claim that captured UI has been
validated simply by renaming a file. Recheck provenance before replacing images.

## Initial Rename Audit - 2026-10-21

`node tools/configuration/rename-screenshot-audit.mjs` scans all 22 captures with
local Tesseract and writes only byte hashes and branding flags, never extracted
identity text. Ten protected Admin screenshots contain old [compatibility entry `compat-4e4703cf753f`](reference/compatibility-identifiers.v1.json) Dox branding.
The dashboard was also visually inspected and confirms the finding. The mixed-page
Designer image was visually inspected as a geometry example without visible brand
text. Absence of an OCR match is not proof that any other screenshot is current.

At the initial audit the captures were unchanged. Do not replace captures with
edited labels or mock workflows. Admin recapture results follow below; public
images and protected Admin assets must remain in their separate locations.

### Admin Recapture Completed

The eleven Admin captures have now been replaced using the actual Admin and API
with an isolated, migrated PostgreSQL database and a synthetic development
administrator. No authentication or workspace API was mocked. After the expected
anonymous session-bootstrap 401, login succeeds and all captured workspace API
requests must succeed. Screenshots are staged until the complete capture passes;
email text is masked with a neutral color. No password, API secret or license
material is captured. Desktop users and the mobile dashboard were visually
inspected; all Admin files remain exclusively in the protected asset directory.

Run after building the API and generating a matching migration SQL script:

```bash
PVAD_RUN_ADMIN_CAPTURE=1 node tools/configuration/capture-admin-rename.mjs
```

The default SQL input is `artifacts/rename/readiness-schema.sql`; override it with
`PVAD_ADMIN_CAPTURE_SCHEMA`. Development bootstrap rejects pending migrations.
Ports 16086/16177 must be free; the tool never reuses or stops existing hosts.
Only its own PostgreSQL container and application processes are cleaned up.
Evidence and synthetic key material stay in ignored `artifacts/rename/admin-capture`.

### Public Screenshot Follow-up

Earlier manual inspection found old logo pixels missed by OCR. The follow-up
`node tools/configuration/capture-viewer-rename.mjs` regenerates eight Viewer
desktop/mobile images and two Editor images from the current UI. All three
browser cases must pass before the tool copies any image into public assets.
Capture logs, hashes and provenance stay in ignored
`artifacts/rename/viewer-captures/`. These captures use synthetic API fixtures;
their public captions explicitly distinguish interface demonstrations from real
signature validation, conformance or redaction verification. They do not replace
the separate authenticated backend tests. The two Editor captures and Viewer
trust capture were visually inspected. The unbranded mixed-layout geometry
illustration remains unchanged and is not evidence of application chrome.

## Release Gates

1. Obtain approval for PVADE artwork and its PVADP/PVADS product variants.
2. Generate and verify SVG/PNG/ICO, small-size contrast, light/dark variants and
   any required app-manifest icons from the approved masters.
3. Add social artwork only to public surfaces; do not expose private Admin images.
4. Recapture and review documentation screenshots against the renamed UI.
5. Verify published asset URLs, content types and caching through the real proxy.

See the [rename tracker](../checklists/PVAD.Rename-Plan.md) and the historical
[logo-system roadmap](../checklists/PVAD.Brand-And-Logo-System.md). That roadmap's
old PVAD names are superseded by the PVAD/PVADE identity above; its approval tasks
remain separate from the completed inventory.

## Designer artwork integration — 2026-12-06

The Designer now uses the user-selected PVAD wordmark with a small superscript
lowercase e, p or s. The accessible and technical names remain PVADE, PVADP and
PVADS. The other application entrypoints remain outside this integration.

Runtime assets are in `pvad-designer/public/brand/`. Only selected vector wordmarks,
square icons and installation PNGs are shipped. `BrandLogo` is the shared renderer.
The application header uses the e wordmark (e icon at widths up to 1320 px) as its
only mark; the PDF/spreadsheet area switches keep the product code PVADP/PVADS as
readable text (above 1180 px), not as artwork. The
phone menu heading shows the p/s artwork, selected by an explicit `brand` property. Artwork itself is not mirrored in RTL layouts.

The general app favicon and installation identity stay e-branded across routes.
The existing manifest identity, scope, project launch handler and `.pvadp`/`.pvads`
file associations are preserved. Separate maskable icons (full-bleed navy, mark inside the 80 % safe circle, checked on the pixels by a test) are declared next to the `any` icons. Brand colors are
Navy `#062D55` and Orange `#FF7900`; the installed app frame (`theme-color`,
`theme_color`) uses the logo Navy; UI colors, including the UI orange, are unchanged. White/orange, black and white transparent wordmarks are also supplied.
At 16 px the superscript remains small; product identity must not depend on it alone.

No logo is inserted into customer documents or exports. OS installer/file-type packages
and trademark clearance are not included.

## Account, Admin and Documentation — 2026-12-07

These three sites show the PVADᵉ wordmark plus a plain name (Account, Administration,
Documentation) in place of the former orange "PVADE" text tile; they get no product mark
of their own. `websites/shared/brandLogo.js` renders the wordmark from
`websites/shared/brand/` (light and dark variant). Favicon, ICO and Apple touch icon are in
each site's `public/brand/`. All files are byte-identical copies of the Designer runtime
files; `websites/shared/brand.test.js` checks that and the markup. At that time Company and Demo
kept the text tile (historical; superseded by the sections below – none of the public sites uses it now).

## Company website — 2026-12-08

The Company site (step 1 of `checklists/Company-Website-Redesign.md`) uses the PVADᵉ wordmark in its
header and footer, and the PVADᵖ/PVADˢ wordmarks in the product menu and the homepage product cards,
all through `websites/shared/brandLogo.js`. Favicon, ICO and Apple touch icon are in
`websites/PVAD.Company/public/brand/` and linked from all 19 pages. Homepage screenshots in
`websites/PVAD.Company/public/images/home/` were taken from the Designer with synthetic test data.
At that time Demo still kept its text tile (historical; see the next section).

## Shared header and footer for Company, Documentation and Demo — 2026-12-08 (current state)

Decision M of `checklists/Docs-Demo-Redesign.md`: the three public websites share one header and footer
(`websites/shared/siteChrome.js`, styles in `websites/shared/styles/site-chrome.css`). The wordmarks are
the same as on the Company site. Documentation no longer shows its own "Documentation" name next to the
wordmark (the documentation bar below the header names it), and the Demo text tile is gone; Demo got
favicon, ICO and Apple touch icon in `websites/PVAD.Demo/public/brand/`. The old shared footer
(`websites/shared/footer.js`) was removed. The legacy static templates in `websites/shared/templates/` and their
`.pvad-brand__mark` text tile were removed on 2026-12-16.

Account (2026-12-08) and Admin (2026-12-09) show the PVADᵉ wordmark in their navy sidebar and, on phones, in the
navy top bar. Current state for all seven surfaces: the table at the top of this file.
