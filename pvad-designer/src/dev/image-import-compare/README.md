# Local image importer comparison

Open `http://127.0.0.1:5194/image-import-compare.html` while the Designer Vite
server and its configured API are running. Sign in through the usual Designer
flow first; image-import permission and a valid native importer license are
required. The existing cookie, CSRF, account capability and backend checks apply.
This independent HTML entry is development-only, has a production guard, and is
not part of the production build inputs or application navigation.

Choose one PNG/JPEG (up to 25 MB), then run both methods or either individually.
The same file bytes are sent to the current canonical endpoints:

- Image embedding without recognition: `/api/pvad/document/import-image`.
  This returns a design with a full-page image at its native image dimensions;
  no A4 or recognition options are sent to this endpoint.
- Tesseract OCR (beta): `/api/pvad/document/convert-image-to-pdf?debug=true`.
  This receives A4 portrait target dimensions, diagnostics, overlay and the chosen
  language/layout/background options. Text-only and text-background modes may
  adjust page proportions in the existing backend.

The retired custom image-analysis endpoint is never called. It is not restored.
OCR additionally requires `image.ocr` and `designer.pdf.convert`; without these,
image embedding remains available when image import itself is permitted.
Single retests preserve the other result. Choosing another file clears both.
Cancel stops the browser requests; the backend may finish work already admitted.

PDF previews use the existing `/api/templates/render-design` endpoint and the
shared PDF.js worker. Preview failures are separate from import failures, so text,
JSON and diagnostics remain available. Import timings include transfer and JSON
response processing, but exclude subsequent PDF rendering. Documents are not
saved to the account or loaded into the editor. Temporary blob URLs are revoked.

The page uses whichever API the running Designer currently proxies to. Creating
this utility does not rebuild/restart that API or switch its engine version.
The old custom importer remains removed. Production font/template changes are out of scope.

Checks:

```sh
npm --prefix pvad-designer run type-check
node tools/image-import-compare/browser-check.cjs
```

The browser check requires the local Designer server and an installed Playwright
Chromium. It uses isolated, synthetic API responses only inside the test browser:
this validates the page, not the recognition quality of real importers. It covers
identical upload bytes, normal CSRF headers, both PDF previews, recognized table
text, one-sided failure, preservation of the other result on retest, mobile
layout, native-license diagnostics, denied account capabilities, separately denied
OCR with embedding still available, and absence of retired-endpoint requests. Screenshots and the result report are
written under ignored `artifacts/image-import-compare/`. A separate HTTP check
confirmed the real endpoint `/api/pvad/v1/auth/me` returns 401 without a session.

Documentation impact: the audit reports the new `src/dev/image-import-compare/`
files as unallocated product sources. Their non-impact is reviewed here: this is
an independent development entry, not a shipped product route. Existing technical
reference targets, public handbook workflows, API contracts, capabilities and
format availability do not change; no public article or source fingerprint is
updated. The internal-only release fragment records the same scope.

`PVADLIC001` / HTTP 503 means the host API has not loaded a native product license.
This is separate from the signed-in account's permissions and does not measure
image recognition quality. For local testing the existing native test-session
runner can create a synthetic signed license and an isolated build with matching
temporary trust. The normal source trust file and production keys stay unchanged.
An API restart that shares the current port/session keys needs explicit approval
if the automatic approval reviewer blocks that service change. Preparing the
isolated build is independent and does not start/stop services.
