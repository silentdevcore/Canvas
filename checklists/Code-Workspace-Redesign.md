# "PDF with Code" redesign (PVADP › With code, `/pdf/create?mode=code`)

Status: implemented 2026-12-06, uncommitted. Design boards: CodeToday, CodeWorkspace, CodeDialogs, CodeMobile, CodePlan (Design artifact, version 60).

## Decisions (user, 2026-12-06: "Ok, mach dein Vorschlag")

- [x] One code surface: a light header with the way back and the document name (since 2026-12-06 without Design | Preview | Code, see the follow-up). The second "← Back · Code Editor" bar is gone.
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

## Follow-up 2026-12-06: no view switch in "PDF with Code" (user decision: "Ok, mach dein Vorschlag")

- [x] "Design | Preview | Code" is gone from the code header; it remains in the PDF editor (Design and Preview). Reasons: the preview already sits beside the code, and "Code" is the current view.
- [x] The back arrow ← in the code header leads to the same document in the Design view ("Back to the design", new key `topbar.backToDesign` in `editor.json`, 6 languages). The code draft is kept.
- [x] Without the Design right, and on screens up to 768 px (where the design view only shows "Desktop required"), ← leads to the gallery ("Back to gallery"). This also removes the phone dead end.
- [x] Back arrow and title have the same size as in the Design view (32 px, 16 px).
- [x] Tests:
  - Mocked Playwright "PDF with Code …":
    - Desktop: no view switch; ← leads to Design with the same `templateId`.
    - Phone: ← leads to the gallery, without the "Desktop required" notice.
  - Toolbar test: the round trip Design → Code → "Edit in 'PDF with Code'" → ← Design keeps the draft.

## Later
- [x] Other ways out of the workspace (sidebar, browser Back, closing the tab). First version 2026-12-07 was
  marked done too early (handoff section 22: R-10 failed saves were lost, R-11 reopening showed stale code).
  Completed with handoff section 23:
  - Leaving inside the app keeps unsaved code per user, organization and template in this tab's memory
    (`leftCodeDrafts.ts`, nothing in browser storage) and stores it in the background.
  - A failed save stays kept. Opening the template again restores it: stored again automatically when the server
    revision is unchanged, otherwise (409 or another save since) the person chooses "Keep my code" or
    "Use the saved version"; until then nothing is stored over the other version, also not by ←.
  - Without a template the code comes back in the next new code document and can be discarded.
  - Opening again while the save runs waits for it ("Saving the changes from your last visit …"), then loads.
  - Closing or reloading the tab: the browser asks first. Limit: kept code lives only as long as the tab;
    leaving inside the app still cannot be stopped (BrowserRouter has no blocker), it is made recoverable instead.
  - Kept code also makes closing or reloading the tab ask after the editor is gone (handoff section 25, R-12).
  - Only a confirmed sign-out drops kept code; a failed sign-out keeps it (R-13). An editor or save from the
    ended session puts nothing back.
  - Tests: 17 recovery tests (incl. R-12/R-13) plus 7 leave tests in `codeWorkspace.test.tsx`, real-Monaco browser test with a failed save and closing the tab from the gallery.
- [ ] Conflict state with "Load other version / Keep mine / Show differences" (today the status shows "Conflict" and the next comparison is blocked).
- [ ] Abort for long runs (needs an AbortSignal in `executeCodeDraft`).
- [ ] Problems for local JSON errors with a line number (today the syntax marker only appears in the editor).
- [ ] Old `live-code-*` and `code-editor-toolbar` styles in `editor.css` are unused; remove them once nothing refers to them.
- [ ] Align the read-only Code view (`CodeView`) visually with the source bar (pills instead of the JSON/C# switch).
