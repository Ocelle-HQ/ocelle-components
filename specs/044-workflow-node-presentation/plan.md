# Implementation Plan — Compact workflow node cards

## Summary

Ship the opt-in compact card in one testable slice. The existing detailed mode remains the default. Use the existing node, icon, native selection and token contracts.

## Technical context and constitution check

The Lit element has one native button and associates shadow-local and host-tree naming and description context through element references. Reuse its selection handler and focus forwarding. This is a MINOR addition to the Elements API. Use existing accessibility and contrast tokens, strictly local rendering, no new dependencies and the standard signed, test-first and required CI gates.

## Phase 1 — Identify and select a compact workflow step

- Add `presentation="compact"`, optional `type-label`, `icon` and `icon-tint` to `ocelle-workflow-node`. Use a nonblank `type-label` for host-provided type or provider wording and otherwise display the existing `kind`. An unsupported presentation uses detailed mode. When both are blank, omit the visible type label. Render the icon square only for a valid library icon. Keep the optional tint independent and default to neutral. See the [contract](contracts/compact-node.md).
- Keep title and type inside the whole-face button. Make the icon decorative within that button. Keep role, outcomes and status available through existing properties and description references. Include explicit provider wording in the description when it differs from kind. Use the existing detailed markup as a directly referenced hidden subtree in compact mode and verify the actual computed description includes the assigned status. Give any visible waiting/invalid cues an accessible equivalent through that existing description.
- Use token-based border, spacing, typography, tint and text. A selected border outlines the full button. Give keyboard focus its own inset indicator and map both cues to distinguishable system-color treatments in forced-colors. Wrap long text at narrow widths. Measure the button and focus against the visual card, target minimum and clipped host.
- The canonical worktree owns the modified node, manifest, README and final baseline inventory. After the test scope is pinned, the ordinary component test and packaged strict-CSP test can be prepared from the same pin with disjoint paths. An integration owner collects the tests into the test-only red checkpoint and verifies a reached assertion on the existing node. A missing story ID can be an availability assertion when Storybook registration is also being proved.
- Register one standalone `CompactTypes` story containing Feature request, Plan feature, Ratify plan, Implement changes and Complete with distinct visible library icons and existing tints. Use plain local fictional content. Commit its measured light/dark captures and reconcile built index, Visual and Accessibility inventories and applicable Plants from actual results.
- Run the named ordinary Chromium and packaged browser cases, focused historical red/green replay, changed-source Mutation, manifest, CSP, type and lint checks. Prove trusted pointer on the icon-side and trailing padding and Enter/Space; check computed name/description, exactly one request, stable ID after rename, focus, state and neutral fallbacks. Capture the story under both pinned visual engines and keep the standard hosted requirements.

## Verification coverage

The component and packaged browser tests cover FR-001–007 and SC-002–004. Shipped Storybook index, real render and pinned captures cover FR-002–003, FR-008 and SC-001/005. Existing detailed tests cover compatibility. Keep each expected red assertion identity in the final replay.
