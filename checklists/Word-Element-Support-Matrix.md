# Word Export Element Support Matrix

Last updated: 2026-11-30

Source of truth: `src/Infrastructure/PVAD.Infrastructure.Word/WordDocumentExporter.cs` with the default
`WordFidelityV2 = true`. The Designer shows the same classification in the Word compatibility panel
(`pvad-designer/src/utils/outputCompatibility.ts`); `outputCompatibility.test.ts` reads the exporter's
`case` branches and fails when the two diverge. Update this page together with that table.

Legend:
- **Native**: rendered as the corresponding Word construct.
- **Simplified**: rendered with reduced semantics (text, image or placeholder line instead of the interactive element).
- **Placeholder**: rendered as a textual annotation (`[type]`) and reported in `ExportWarnings`.

Correction to the 2026-05-19 version: `rect`, `shape`, `circle`, `line` and `arrow` are no longer placeholders;
since Word fidelity v2 they are exported as anchored DrawingML shapes (see `Word-Converter.md`, Phase 2).

## Native

| Element Type | Notes |
|---|---|
| text | Anchored text box (v2) with typography and absolute position. |
| richtext | Inline spans mapped for bold/italic/underline/strike/color/font size inside one text box. |
| link | External links become hyperlinks; relative links fall back to text. |
| table | Fixed layout, column widths, header/zebra/border/alignment mapping. |
| image | Data URL and HTTP(S) images, anchored, z-order and fit mode. |
| pagenumber | PAGE / NUMPAGES fields for current, total and "page of total". |
| rect, shape | Anchored DrawingML rectangle with fill, border color and width. |
| circle | Anchored DrawingML ellipse with fill and border. |
| line, arrow | Anchored DrawingML line with stroke color and width. |
| date | Dedicated exporter branch. |
| dropdown | Dedicated exporter branch (structured document tag). |
| footnote, endnote | Dedicated exporter branches (Word-only elements). |
| bookmark, comment | Dedicated exporter branches (Word-only elements). |
| toc | Dedicated exporter branch. |
| contentcontrol | Structured Word content control (Word-only element). |

## Simplified

| Element Type | Output in Word |
|---|---|
| signature | Label plus a signature line of text. |
| field, textarea | Label, required marker and an underline placeholder. |
| checkbox | Unicode checkbox character with label. |
| note | Shaded paragraphs with title and body. |
| optionlist | Bullet or numbered text lines. |
| number | Plain text number. |
| qrcode, barcode | Embedded PNG image; placeholder if the value is empty or generation fails. |

## Placeholder

| Element Type | Notes |
|---|---|
| draw, watermark, highlight, pageboundary, area, subsection | Explicit placeholder branch in the exporter. |
| radio, button, chart, checkmark | No exporter branch; handled by `default:` as a placeholder. |

Every placeholder is also recorded in the DOCX package metadata (`Description`) under an `ExportWarnings:` summary.

## Unrecognized Element Types

Unknown element types are rendered as italic placeholder annotations (`[type]`), preventing hard export failures.
