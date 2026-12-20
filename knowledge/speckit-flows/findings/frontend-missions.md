---
type: Finding
title: Frontend missions - where effort is wasted and the pitfalls the squad keeps finding
description: Running list from missions 002 (tokens) and 003 (base styles), to make frontend missions more efficient through the environment and a frontend profile or lens
tags: [frontend, css, browser, environment, profiles, efficiency]
generated: { by: claude-code/agent, at: 2026-11-09T12:00:00Z }
status: open
---

# Why this exists

Asked for by the operator on 2026-11-09, during the mission 003 plan squad. The aim is to track what would make
frontend missions more efficient, meaning less rework, fewer rounds and fewer agent runs spent finding the same
things. The list is used to tune the general setup and to build a specialised frontend profile that knows these
pitfalls up front. Each entry names where it was found. New entries are added as missions run.

# Efficiency signals (where effort went to rework)

- **Op 043 selection icons.** Test release of an ordinary SVG with an absent visibility attribute and separately verify release of an explicitly authored value. Immediate transfer between two components with their own slot ownership can expose a different handoff order. [Landing review](../../../ops/043-slotted-selection-icon-names/reviews/landing/round-1.md)
- **031 Storybook discovery**: the empty-index Plant and negative Axe fixture both depend on the story inventory. Updating them when adding the stories would have saved reruns. The negative fixture adds one story in both themes. [Verification](../../../specs/031-change-list-discovery/verification.md)
- **003 spec checks**: 3 checks with 10, 2 and 1 blocking findings. Most of them were browser facts (`rem` rescaling
  under a compact root, colour-only links, grid track behaviour, tab stops in scroll boxes) that a pitfall list given
  to the spec author would have prevented.
- **003 squad round 1**: 43 findings from four lenses. 14 of them were duplicates of others, so the same thing was
  found two or three times. The four lenses, the refuter and the verifier each wrote their own Playwright probe
  scripts to measure the same CSS.
- **003 squad round 1, fixes**: one fix needed a second pass, because the planted defect it named did not break
  anything once measured.
- **003 squad round 2**: 4 findings, all caused by round-1 fixes that had not been measured in hosts beyond the
  fixtures (shrink-to-fit containers, CSP of a new fixture, shadow DOM).
- **003 squad rounds 2 and 3**: 7 more findings, each from measuring a round's own fixes in new contexts (dialog,
  print, right-to-left text). The browser facts behind them are now in the list below.
- **002 phases 3 to 5 and the landing pass**: repeated failed runs and extra rounds. The causes were a missing browser
  path, Node 22 against 26, and parallel heavy jobs.

# Environment and setup (cost time on every frontend mission)

- **Node version mismatch.** The container runs Node 22, while CI and `.node-version` pin 26.13.0. A test that pinned
  Node's `EISDIR` message passed in every local run of 002 and failed on CI. It also stopped every mutation shard in
  Stryker's initial run (PR #19 landing). Fix: install the pinned Node in the environment's setup script, or fail
  the flow scripts when `node --version` differs from `.node-version`.
- **Browser path.**
  - The Playwright CDN is blocked here, and the installed Chromium build (1243) is not the one the pinned Playwright
    expects (1248).
  - Every role needs `PLAYWRIGHT_BROWSERS_PATH` pointing at an alias in the scratchpad, or `OCELLE_CHROMIUM_PATH`.
    Profiles forgot it again and again: a mutation run then exits 2 in Stryker's initial run, and a red run fails in
    setup. This happened in 002 phases 3 to 5 and in the 003 lenses.
  - Fix: set the variable in the environment (non-secret env var) or in a setup script, so no prompt has to carry it.
- **No WebKit.** Kitty Desktop's webview is WebKit on macOS and Linux, but only Chromium is installed and the proxy
  refuses the WebKit download. Keyboard and accessibility-tree behaviour can only be measured in Chromium (003 round
  1 fork A11Y-SECURITY-1-002). Fix: allow the Playwright WebKit download host, or vendor a WebKit build. Then add a
  WebKit project for the browser suites.
- **Memory.** A mutation run together with `gate:plants` was killed by the kernel for lack of memory (002 landing).
  Fix: profiles run one heavy job at a time. A `heavy` wrapper or a lock file would enforce it.
- **Container restarts.** Three restarts across 002 and 003 lost work in progress (a phase fix, a review, a mutation
  timing). Fix: profiles commit each step as soon as it is written. The orchestrator pushes after every step.
- **Mutation shard time.** One dense 120-line entry of `generate.ts` held 264 mutants and took 670 s, over the
  10-minute CI limit. Entries are now 60 lines. CI runners are 1.5 to 3.4 times slower than this sandbox. Fix: the
  next lever is a bound on mutants per shard.
  - *Resolved in 007 (2026-11-11), sandbox half.* Not by a mutant bound. Measured on `source.ts` (every line
    changed), concurrency 8 with the checker on:
    - **Lever 1:** the token tests now run first (`tokens-source-table`, then `tokens`, then the rest) in
      `vitest.mutation.config.ts` only. Every Timeout is now Killed, by `source-table.test.ts` after 4 to 10 tests.
      `121-180` went from 537.27 s (46 Timeout) to 283.22 s. The 60-line entries still took 170.54 s to 283.22 s,
      and three were over the 176 s bound.
      *Narrowed 2026-11-11 (landing L1-01):* running the rest of `tokens` before every other project made static
      mutants of gate source wait behind `build.test.ts`'s child processes, so kills there became Timeouts
      (`report.ts:106`, `plant-judge.ts:51`), which FR-013 forbids. Now only `source-table.test.ts` runs first, and
      every other project is one group in name order. Gate source: 0 Timeouts with the narrowed order, as with
      `main`'s, against 2 with the earlier split. The eight 30-line entries took 72.49 s to 173.46 s, with 0
      Timeout, no status change against lever 3, and FR-011 still met for all 122 former Timeouts.
    - **Lever 2** (concurrency) did not help. On `121-180`: 4 gave 358.77 s, 8 gave 283.22 s, 12 gave 316.27 s.
    - **Lever 3** (operator, FR-014): 001 FR-013's entry bound went from 60 to 30 changed lines for every file,
      with a dated amendment of 001 FR-013 and SC-005. The eight 30-line entries took 73.96 s to 182.52 s, with 0
      Timeout and 0 Survived. `91-120` (177.68 s) and `151-180` (182.52 s) missed 176 s once. Their one re-run
      was within it (171.53 s, 170.49 s), with no mutant changing status.
    - **Cost:** 70 cuts within files instead of 27.
    - The time is mostly the TypeScript checker's queue: with the checker off, the entries take 54 s to 66 s.
    - The CI half (480 s per `gate:mutation` step) is measured at landing.
- **`scope-check.sh` exits 0 on `ok: false`.** `scope-check.sh … && git push` does not stop a push. Fix: exit 1 on
  `ok: false`.
- **006 (visual and axe gates)**: the visual and plants gates need a container engine. The cloud container has docker but no podman, so local runs use `OCELLE_VISUAL_ENGINE=docker`, and dockerd dies with every container restart (restart it as root). Run plant shards one at a time so a restart loses at most one shard.

# Browser and CSS pitfalls (found by measuring, each cost a squad or review round)

## Selectors and the cascade

- `:where()` cannot contain pseudo-elements: `:where(*, *::before)` silently drops the pseudo-elements. Write
  `:where(*)::before`. (003 CORRECTNESS-1-001)
- Attribute selectors in presence form (`[data-x]`) match any value, including `"false"`. Use exact values when
  "other values have no effect" is promised. (003 CORRECTNESS-1-002)
- Page rules beat a shadow tree's `:host` rules whatever their specificity, so a base stylesheet changes every
  element's host box (box-sizing, outline-offset). (003 FRESH-2-004)
- `revert` rolls back the whole author origin, presentational hints included, so it makes a poor plant.
  `revert-layer` reproduces "the rule is missing". (003 CORRECTNESS-1-009)
- Setting `font-size` on `<html>` rescales every `rem` token (`--ocelle-target-min` 44 px becomes 38.5 px). Never
  set the root size from a hook. (003 SPEC-1-01)
- **Forced colours flatten borders and backgrounds** (012 R-07, R-12): a transparent border segment computes to the system colour (a border spinner becomes a full ring) and backgrounds become `Canvas`, so a bar or hover drawn as a background vanishes; draw such marks as SVG strokes in `currentColor` or with forced-colours rules of their own.

## Values and custom properties

- The `outline` shorthand containing `var()` is invalid at computed-value time when a variable is missing, so the
  whole declaration becomes `outline-style: none`. Use longhands. (003 SPEC-2-12)
- `<canvas>` `width`/`height` attributes set its natural size, not a presentational hint, so `block-size` tricks do
  not change its ratio. (003 CORRECTNESS-1-009)
- A `font` shorthand resets every longhand it does not name, so `font: <size> <family>` without `/` sets
  `line-height: normal`. A token-only lint rule for line heights must check the shorthand too, and accept only
  line-height tokens, not any `--ocelle-*` name. (003 landing L1-01, phase 2 round 2)

## Layout

- `1fr` is `minmax(auto, 1fr)`, so a long unbroken token widens its column. `minmax(0, 1fr)` hides the problem
  before any fix. (003 SPEC-2-01)
- A wide `display: block; overflow-x: auto` table still widens a grid or flex column around its container.
  `contain: inline-size` stops that, but makes the table collapse (to 0 px) in shrink-to-fit hosts such as
  `<dialog>`, popovers, floats and default flex items. (003 A11Y-SECURITY-1-001, FRESH-2-001)
- A caption centred across a scrolling table's full width is off-screen. Even `text-align: start` runs off when the
  caption is longer than the box. (003 A11Y-SECURITY-1-005, FRESH-2-002)
- Long inline code, bare URLs and `pre` lines break WCAG 1.4.10 at 320 px unless they have
  `overflow-wrap: anywhere` and `pre-wrap`. (003 SPEC-1-09, SPEC-2-02)
- **A page rule beats `:host` display** (012 PLAN-FRESH-3-001): `display: block` or a fixed height set on the element leaves host area outside the inner control, and a click there reaches `document` with the host as target. Guard on the host, not only by layout.
- **`min-inline-size: min-content` and long identifiers** (012 PLAN-CORRECTNESS-1-011): with `overflow-wrap: break-word` a long unbreakable title still widens the row past its container; `overflow-wrap: anywhere` keeps it inside.

## Accessibility behaviour (Chromium)

- An overflowing scroll box is a tab stop only when it has no focusable descendant. With a link inside, Tab lands
  on the link, and the arrow keys scroll the box from there. A stylesheet cannot add `tabindex`. WebKit differs.
  (003 SPEC-3-01)
- `display: block` on a `<table>` keeps role `table`, its rows, column headers and cells, and the caption as its
  name. The accessibility tree has no property linking a cell to its header, so assert on structure. (003 round 1)
- In forced colours Chromium forces `outline-color` anyway. An `outline-color: Highlight` rule is only measurable
  inside a region with `forced-color-adjust: none`. (003 TESTABILITY-1-006)
- A full-width focusable element at the viewport edge shows only the top and bottom of an outset focus ring. Use an
  inset ring. (003 A11Y-SECURITY-1-003)
- Link colour against body text is below 3:1 here, so links need an underline (WCAG 1.4.1). (003 SPEC-1-08)
- Browsers render `code`, `pre`, `kbd` and `samp` in monospace by default, which breaks the no-monospace brand rule
  page-wide. (003 SPEC-2-03)

- `Range.getClientRects()` returns one rectangle per text-direction run, not per line: under `dir="rtl"` a closing
  full stop gets its own rectangle. Merge rectangles with the same `top` into line boxes before any edge check. (003
  FRESH-3-001)
- A caption capped with `max-inline-size` still passes "inside the box" when it is centred or not sticky; each
  declaration needs its own check and plant. (003 FRESH-3-001)
- Wide tables in a screen scroll box lose columns when printed (8 of 12 on A4). Decide print up front. (003 FRESH-3-002)
- State layout constraints by their cause ("not sized from its content"), not as a closed list of layouts: every
  list the squad wrote missed cases (drawers, non-modal dialogs, table cells, start-aligned items). (003 FRESH-3-003)
- **Host ARIA stays visible** (012 planning, Chromium 153): a custom element host without a role that keeps `aria-label` or `aria-labelledby` is a named `generic` node beside its inner control; axe gives `aria-allowed-attr` (critical) and `aria-prohibited-attr` (serious) as "needs review", which 006's axe gate fails. An `ElementInternals` role of `none` or `presentation` changes neither. Move such attributes onto the inner control.
- **Element reflection crosses into the light tree only** (012 R-04): `ariaControlsElements`, `ariaLabelledByElements` and `ariaDescribedByElements` on an inner control relate to light-DOM elements (shadow-including ancestors) but not to elements in a sibling shadow root; Chrome 135 shipped them, Safari 16.4. `ariaOwnsElements` does not exist.
- **CDP never reports `aria-current`**, even on a light-DOM link: read it from the DOM.
- **Clicks on unusable controls** (012 R-06): a disabled native `<button>` delivers only `pointerdown` to ancestors; an `aria-disabled` control gets the click, so stop it with `preventDefault()` and `stopImmediatePropagation()` on `click` and `auxclick` (a middle click fires only `auxclick`); capture-phase listeners still see it. Playwright refuses to click an `aria-disabled` element unless `force: true`, so a "not activated" test without it sends no click and passes vacuously.

## CSP

- Under `default-src 'none'`, a test image needs `img-src` and a font needs `font-src`. Every request type a fixture
  makes must be in the header, or the zero-violation checks fail for the wrong reason. (003 FRESH-2-003)
- Storybook's manager cannot run under the strict CSP, so ship `--preview-only`. Telemetry must be off. (002 phase 3)

# Testing pitfalls

- **015 phases 2 and 6** — For a browser timing failure, replay the same file on the pristine base and check the
  full hosted suite before changing a timing assertion. When adding an element, check the exact manifest, Storybook
  index, pinned light and dark baselines, and injected accessibility fixture together. Keep a tests-only checkpoint
  with isolated red and green evidence for the changed behavior.
  [Mission verification](../../../specs/015-app-frame-navigation/verification.md)

- "Does not" assertions pass against an empty file, so they cannot go red alone. Pair each with the positive
  assertion it guards, and prove it with a planted defect. (003 SPEC-1-03, TESTABILITY-1-001)
- A plant must be measured, not assumed: several planned plants did not make their guard fail in Chromium
  (`overflow-x: scroll` on a fitting table, `list-style: none` for list semantics, `revert`). (003 round 1)
- Never pin platform error texts (Node messages): assert codes and build the message from the cause. (002 landing)
- Stryker does not mutate inside `[…] as const`, so source data written that way is never mutation-tested. (002
  phase 3, #20)
- A browser test cannot tell a token from a literal in computed style, so a lint rule must enforce token use.
  (003 SPEC-1-06)
- In-process browser tests share one page. `page.emulateMedia({ forcedColors: "none" })` does not reset the
  `colorScheme` that a dark forced-colours palette set, so the next test file sees `prefers-color-scheme: dark`. That
  made the mutation gate's initial run fail in 4 of 5 runs, depending on file order. Reset every emulated media
  feature in the same helper, and shuffle file order (`--sequence.shuffle.files`) when a suite shares a page.
  (005 phase 4 R1-01)
- Stryker with a Vitest workspace that mixes browser-mode and Node projects runs the whole suite per mutant (612
  tests per mutant). Route element source to its own Stryker and Vitest configuration with only the browser
  project. (005 R-12)
- Mixing both Stryker configurations in one CI shard runs Stryker twice. Watch that shard against the 10-minute
  limit (005 landing; every shard of run 43188981994 finished within 6:42).
- **006 L1-02**: under CI load a surviving mutant can show as a Timeout, which counts as detected. When a mutation shard reports timeouts on changed lines, re-run that range locally before trusting it.
- **006 L1-04**: an allowlist entry that points to a justification must be checked for the exact form of that pointer (`specs/<feature>/plan.md`), not just for staying inside the repository; the review found a `plan` that pointed to any file.
- **013 R4-01**: a test that clears a class an element sets from its own size can be undone by that element's own
  `ResizeObserver`. Clearing `stacked` on a sheet changed its height, the observer put the class back, and the
  "listener" control passed with `addEventListener` deleted. Give the host a fixed block size (`block-size`,
  `overflow: hidden`) so clearing the class changes no size, assert that it stays cleared before the dispatch, and plant
  both halves of a paired test.
- **013 L1-01**: Stryker equivalent-mutant records on teardown code (`disconnectedCallback`'s body,
  `removeEventListener`'s event name) hid a missing test for "a removed element stops listening". Treat such a
  record as a coverage claim and write the removed-element test instead.
- **013 R4-03**: a story file for an element a later phase adds breaks the scaffold run of an earlier phase, because
  the Storybook setup loads every story. The run exits 2, and the TDD check reads that as red.
- **009 O3-01**: a story that sets `scrollLeft` once after `updateComplete` captures the wrong position when the content grows later (fonts, late layout). The visual baselines then record the bug. Re-apply the position from a `ResizeObserver` on the box and its track, and test it by growing the content after the first position.
- **009 L1-01, R6-01**: an element that measures its own intrinsic sizes must skip measuring while it has no box (`getClientRects().length === 0`: a closed `<dialog>`, a `display: none` ancestor, a `hidden` host). It must then measure once it becomes rendered, not only if a pass was skipped. A `MutationObserver` that does not watch attributes misses a class swap made while hidden. Test every hidden route against a twin that was rendered from the start.
- **012 O3-01, O6-01**: a slot convention that lines up an icon with a label must be measured on labelled and icon-only controls at every size before it is committed. `align-self: baseline` on the label fixed labelled rows (−6.19 px → 0) and moved icon-only rows by 11 to 17 px. Scope the rule to rows that have a label (`.icon-row:not(.bare)`) and plant the icon-only case.
- **012 phase 3, plan decision 32**: `:state(pressed)` belongs to button mode only. A link has no pressed state, so a shared control base must set pressed per mode and test both.

- **010 phase 4 R3-03 (follow-up)**: a form-associated element that sets its form value only after its first render
  (`this.hasUpdated && …` in `ocelle-form-select`'s `syncFormValue()`) submits nothing until then, while a native
  select already submits its default. The same gap made landing L1-01 (a reset before the first render lost the
  default option). Set the form value from the light-DOM state at connection, and test a submit and a reset before the
  first update.

## Workflow canvas 029

- Assert a trusted pointer hit and native capture before checking a silent gesture. A layout change can move the intended background out from under a fixed test coordinate while every negative assertion still passes. [Phase 4 review](../../../specs/029-workflow-canvas/reviews/phase-4/round-1.md)
- Keep one visible relationship phrase in one text run when it is rendered as continuous text. In Chromium, separate text runs led Axe to report incomplete contrast near clipped SVG node controls. The single phrase preserved the visible names and geometry and cleared all the actual story-theme checks. [Phase 4 evidence](../../../specs/029-workflow-canvas/reviews/phase-4/implementation.md)
- Exercise each native action that moves focus before measuring a controlled graph or viewport. In a trusted click, a host focus callback can remove a step, replace its position, accept a new viewport or redirect focus. Test that the action uses the rendered state, avoids a duplicate request, and preserves host focus. Cover scripted activation separately when it can request a viewport without taking focus. [Landing review](../../../specs/029-workflow-canvas/reviews/landing/round-1.md)

## Step indicator and pane action footer 033

- When a public element adds a custom-elements manifest module, inspect valid manifest Plant overlays that replace that generated manifest. Preserve the declared fixture differences and check every raw finding so an unrelated extra finding in the same file cannot pass unnoticed. [Phase 1 correction](../../../specs/033-pane-step-indicator/reviews/phase-1/round-1-fixes.md)
- When Storybook and a strict-CSP fixture share an executable recipe host, check which Vitest projects default Stryker retains. Exercise the live host in a retained project as well as through both built entry points. Verify static pane data during browser coverage collection and test the Vitest project inventory. [Phase 2 mutation](../../../specs/033-pane-step-indicator/reviews/phase-2/mutation.md)

# Candidates for a frontend profile or lens

- **A `browser` lens for the plan squad.** It measures every CSS and accessibility claim in a real browser before
  the refute step, with the pitfalls above as its checklist. In 003, round 1 used four lenses and round 2 still
  found 4 problems. Most were browser facts a probe settles in minutes.
- **A frontend section in `implementer-ivan` and `reviewer-renata`.** It would cover the browser path, the pinned
  Node, one heavy job at a time, measured plants, paired guards and the selector, outline and CSP pitfalls.
- **A probe kit in the repository.** A shared Playwright probe harness (serve a page under a given CSP, read
  computed styles, the accessibility tree and focus order). Each lens and refuter wrote its own scratch scripts for
  this in 003.
- **Spec template additions for frontend features.** Stating the browsers and engines up front (WebKit hosts), the
  CSP of every fixture, the shrink-to-fit hosts and the shadow-DOM interaction, so the spec checks do not have to
  find them.
- **Subpixel text in pixel tests.** CI's Chromium antialiases text in colour. A pixel sampled a few px from a glyph, under a translucent ring or overlay, can differ by one channel unit from the local grayscale render. Keep neighbouring glyphs clear of sampled bands, and run such tests once under a subpixel fontconfig.
- **Elements composed into a container that picks focus at load.** A Lit element's first render is deferred, so a parent such as an `ocelle-dialog` open at load can look for a focus target before the child's shadow DOM exists. A child that must be focusable at that moment renders at connect (`performUpdate()` at the end of `connectedCallback`).

## Status elements 018

- **Font-dependent pixel pins.** A pin that depends on line-box metrics, such as an icon-only pill's height and width, holds only where the real font loads. The in-process test page strips `@font-face`, so pin the pixels on the strict-CSP fixture and assert only token-derived facts in process (018 T044a).
- **Stylesheet adoption across renders.** An extra update can hide an adoption bug: a sheet added on one render and removed on the next looks right when read at the wrong moment. Count the adopted sheets after every step, not only at the end (018 L-03).

## Overlay entry tests 061

- A browser round trip can outlast a short entry animation. Capture its frames in the page while the animation is running. Check object identity across the host update so a replacement with identical frames fails. Delay delivery until natural completion to prove that a later read loses the observation. [Dialog and Drawer controls](../../../ops/061-overlay-motion-test/reviews/phase-1/motion.md)

## Anchored popover 036

- Give the inert element scaffold its tag metadata. Before adding behavior, check the exported definition and shipped module path in both the generated manifest and the packed manifest. This catches inventory drift before the first full browser replay.

## Tooltip button trigger 064

- When a popover changes owners, cancel the new opening and check where Escape goes. Then open the same trigger twice by keyboard and pointer. A guard that used to prevent an invisible hide and show can now prevent a visible close. [Interaction review](../../../specs/064-tooltip-button-trigger/reviews/phase-2/round-2.md)

## Settings dialog 041

- Test 200% text on a display wide enough to keep the split layout. Tab through every choice and measure the scroll offset and focus outline in the inner scroller. The page itself had no overflow even when the last choice required 572 pixels of horizontal movement. [Desktop regression and fix](../../../specs/041-settings-dialog-recipe/reviews/phase-2/round-1-fixes.md)

## Component architecture 076

- When stories move into the component directories, prove the co-location in one pass before the migration waves: that the pinned toolchain resolves the story imports, that shared story helpers and fixtures stay reachable, and that no development-only code enters the production package or the browser bundle. The phase-4 receipt of [076](../../../specs/076-ands-m01-component-architecture/reviews/phase-4/round-1.md) is the template; reusing it would have saved a round on any future elements mission.
