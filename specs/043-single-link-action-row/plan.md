# Implementation Plan: Single-link action row

**Branch** `043-single-link-action-row` · **Date** 2026-11-30 · [Specification](spec.md)

## Summary

Correct the accessible-name and image exposure of decorative artwork in the existing action row. Then extend the same element with an opt-in record layout for a native link, supporting metadata, end text, current state and an optional localized unread description. Preserve existing button and link contracts independently of the new layout.

## Technical context

- Lit and TypeScript in `packages/elements/src/ocelle-action-row.ts` with the package's existing unit and browser projects.
- No storage, service, dependency or entry-point changes. The host supplies records, href, state and text.
- The package's existing Chromium and WebKit targets, strict CSP, light/dark Storybook baselines and forced-colors routes apply.
- The feature changes an existing public layout and adds one input and one slot. Update the generated manifest, package API documentation and changelog after the behavioral checks.

## Constitution check

Use design tokens for state, spacing, separator and focus. Keep native controls, ARIA references scoped to their owners, and text alternatives for decorative state visuals. Keep CSS and scripts in the existing CSP-safe build paths. Preserve the package entry and host boundary. Test behavior before source changes. Capture and verify gate inventory from the built Storybook. No exception is required.

## Phase 1 — Decorative icon naming

1. Record the phase base. Write tests-only reds on the existing component for the measured action-row accessible name and image exposure. Cover button and link, host labels, resolved name and description references, dynamic slot changes, and unchanged activation.
2. Keep the existing host naming precedence. Use a same-shadow reference to the title for the fallback when a leading icon can otherwise contaminate it. Hide the decorative slot wrappers from the accessibility tree. Keep existing light-DOM references and descriptions wired through the row's current reflection and resolution mechanisms.
3. Prove the required missing outcomes with a computed Chromium accessibility tree test, then replay green. Verify ordinary Action Row Mutation, affected Plants and both browser fixture paths. No story count change in this phase.

## Phase 2 — Record presentation

1. Establish tests-only red for one link with a row-wide hit area, independent current/unread state, trailing description, narrow wrapping and exact built story registration. The packaged browser fixture uses externally served scripts and styles under the existing strict header.
2. Add `layout="record"` for rows with valid link destinations, using the existing native control, activation and unavailable behavior. Keep the existing title and description slots. Add the optional `trailing-text` slot for plain content and `unread-label` for a localized description that enables the visual marker. See the [row contract](contracts/record-row.md).
3. Reuse shared tokenized style and focus behavior. In record layout apply muted metadata, end alignment, a hairline separator, and the current rule and bold title. Constrain widths and allow long strings to wrap. Maintain focus while the host updates state. Measure the shared token hover tint in light and dark. In forced colors verify visible system-color-compatible focus, current and unread cues. Check computed description after unread changes.
4. Add an isolated current-unread and ordinary row pair to one story in the existing Action Row CSF. Keep the existing story IDs and captured states. Measure the built result, capture just the new story in both themes with the pinned two-engine workflow, and update gate counts and Plants only where supported by measured evidence. Finish the manifest, README, changelog and full gate verification.

## Project structure and assignment

- `packages/elements/src/ocelle-action-row.ts` owns the native row state, slot layout and accessibility relations.
- `packages/elements/test/action-row.test.ts` retains ordinary element tests and Mutation coverage. `packages/elements/test/browser/action-row.test.ts` and its existing fixture own packaged strict-CSP and browser evidence.
- `storybook/stories/action-row.stories.ts` and its built integration tests own the new story ID and real iframe evidence.
- One capture owner updates the measured Storybook, Axe and Visual inventory and any affected Plants. One manifest owner updates the public manifest, associated snapshots and package documentation.
- Within each phase, the element and packaged browser test slices may run in separate worktrees from the same pin. Phase 2 may add the disjoint Storybook test slice. The integration owner verifies all returns, keeps shared files separate, and creates the canonical tests-only red before implementation. Phase 2 starts after the Phase 1 review and fold.

## Verification

Follow [quickstart](quickstart.md) for phase evidence, native activation and accessibility coverage. Keep the existing required checks active. Verify both themes and the strict header with the built package. Reconcile generated inventory with current main during landing.
