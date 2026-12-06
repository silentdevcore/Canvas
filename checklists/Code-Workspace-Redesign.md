# "PDF with Code" redesign (PVADP › With code, `/pdf/create?mode=code`)

Status: implemented 2026-12-06, uncommitted. Design boards: CodeToday, CodeWorkspace, CodeDialogs, CodeMobile, CodePlan (Design artifact, version 60).

## Decisions (user, 2026-12-06: "Ok, mach dein Vorschlag")

- [x] One code surface: the code workspace uses the same header as the Design view (way back, document name, Design | Preview | Code). The second "← Back · Code Editor" bar is gone.
- [x] Plain source names: JSON design, C# data model, C# PDF program, C# embedding (Base64).
- [x] Phone: read, copy and download only; editing stays on a computer.
- [x] Examples live under ⋯ "Insert example …" and need a confirmation.

## Implemented

- [x] `LiveCodeEditor` rebuilt:
  - Header: `headerStart` and `headerEnd` slots filled by `CreatePage`, the code-draft state, and "Apply to design" as the one primary action.
  - Source tabs: plain names, a readable status (up to date, changed, generated, outdated, errors, conflict) and an explanation in the tooltip.
  - Actions: Check, Run (⌘↵), the "Convert to …" menu, and ⋯ (Format, Copy, Insert example, Reset to the design, Export PDF, Download source). Export appears once.
  - Problems:
    - The list under the code shows the line, plain text and the code. Clicking a problem jumps to its line, and F8 moves to the next one.
    - Markers appear in the gutter and as squiggles.
    - Problems belong to their source and do not follow onto other tabs.
    - A jump requested while Monaco is still loading runs once the editor is ready.
  - Preview / "Changes to the design" tabs. The provenance is visible (live from JSON, from the run at …, not run yet). Changes compare against the server's canonical design.
  - Dialogs (`<dialog>` with focus and Escape): Convert, with from → to, fidelity in plain words and a warning before code is regenerated; Apply, with counts, element list and a prominent warning when the design is newer; Insert example; Reset.
  - Progress and errors are translated (no more "validating...", "json to csharpModel" or English text for a missing template).
  - Without a saved template: an explanation and a "Save template" button. Check, Run, Convert and Apply are disabled.
  - Outdated sources show a hint with a "Generate again" button.
  - Status bar: source, line and column, line count, draft state, and the design version the draft is based on.
  - The splitter works with the keyboard (←/→).
  - At 680 px and below the editor is read-only, with Copy and Download only; below 980 px the editor and preview stack.
- [x] `JsonEditorPane`: the toolbar moved into the workspace. It exposes a `CodeEditorHandle` (format, getValue, revealLine, focus), plus markers, readOnly, onCursor and an aria label.
- [x] `CreatePage`: the separate view bar in code mode is removed, and the header slots and `onSaveTemplate` are passed in. The host height is now based on `--hub-header` instead of `100vh`.
- [x] New `src/styles/code-workspace.css` (`lce-` prefix).
- [x] `codeEditor.json` in all 6 languages (edited as text, the compact layout is kept).

## Tests

- [x] `codeWorkspace.test.tsx`: adapted to the menus and confirmations. New cases: problems list, example only after confirmation, save hint without a template, changes tab (15 tests).
- [x] Mocked Playwright "PDF with Code: one header, readable sources, problems at the code, confirmations" on desktop and phone. Selectors in "own code workspace remain accessible" updated.
- [x] Live-server tests (not run here) updated to the new labels: `e2e/account-designer-flow.spec.ts`, `e2e/code-workspace-authenticated.spec.ts`.

## Later

- [ ] Conflict state with "Load other version / Keep mine / Show differences" (today the status shows "Conflict" and the next comparison is blocked).
- [ ] Abort for long runs (needs an AbortSignal in `executeCodeDraft`).
- [ ] Problems for local JSON errors with a line number (today the syntax marker only appears in the editor).
- [ ] Old `live-code-*` and `code-editor-toolbar` styles in `editor.css` are unused; remove them once nothing refers to them.
- [ ] Align the read-only Code view (`CodeView`) visually with the source bar (pills instead of the JSON/C# switch).
