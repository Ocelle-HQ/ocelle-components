# Probe P-1 — staging-flatten build mechanics (RISK-001)

**Question**: Can a generated flat staging tree (`scripts/flatten-for-build.ts` mechanics) compiled with the repo's
compiler options reproduce today's flat `dist/` contract from nested sources — file names, `.js` specifiers,
declaration emit with `stripInternal` — and is the emitted-map source fixup to real nested paths well-defined?

**Method**: Synthetic throwaway fixture under the system temp dir (removed after the probe; no repository code
executed or modified): nested `src/components/atoms/button/` (element + private helper + barrel),
`src/components/molecules/card/` (element importing the sibling barrel + shared module), `src/shared/control.ts`,
root `src/index.ts`, `src/browser.ts`. Compiler options mirror `tsconfig.base.json` + `packages/elements/tsconfig.json`
(`rewriteRelativeImportExtensions`, `allowImportingTsExtensions`, `stripInternal`, `declaration`, `sourceMap`, strict
family, `module: nodenext`). A throwaway transform staged the tree per `contracts/build-mechanism.md` (barrels not
staged; barrel importers rewritten to the sibling element file; `../../../shared/<n>.ts` → `./<n>.ts`; basename
collision check), then `tsc` compiled both trees.

**Commands**: `node flatten.mjs`; `tsc -p tsconfig.nested.json`; `tsc -p tsconfig.staging.json`; `node check.mjs`
(assertion harness; exit 0 only on the expected observations).

**Expected**: staged set flat with unique basenames; nested compile mirrors nesting (breaks the flat contract —
motivation); staging compile emits exactly `{index,browser,control,ocelle-button,ocelle-card,button-description}` ×
`{.js,.d.ts,.js.map}`; emitted specifiers are `./<name>.js` with the barrel importer rewritten to
`./ocelle-button.js`; `@internal` member present in `.js`, absent from `.d.ts`; every map's `sources` names the
staging source and the basename→real-path inverse is total and injective.

**Observed** (all as expected):
- staged: `browser.ts, components/atoms/button/button-description.ts, components/atoms/button/ocelle-button.ts,
  components/molecules/card/ocelle-card.ts, index.ts, shared/control.ts`; mapping
  `{browser.ts→browser.ts, …/button-description.ts→button-description.ts, …/ocelle-button.ts→ocelle-button.ts,
  …/ocelle-card.ts→ocelle-card.ts, index.ts→index.ts, shared/control.ts→control.ts}` (injective).
- nested compile emitted `out-nested/components/atoms/button/ocelle-button.js` (nesting mirrored).
- `out-flat/ocelle-card.js`: `import { ProbeControlBase } from "./control.js"; import { OcelleButton } from
  "./ocelle-button.js";` — `.ts` specifiers rewritten, barrel importer rewritten to the sibling element file.
- `out-flat/ocelle-button.d.ts`: `export declare class OcelleButton extends ProbeControlBase {` with no
  `describeInternal` (`stripInternal` held); the `.js` keeps the member.
- `out-flat/ocelle-button.js.map` `sources`: `["../staging/src/ocelle-button.ts"]` — staging paths; the inverse
  basename mapping is total (6/6) and injective, so the fixup is well-defined.
- `check.mjs` printed `P-1 OK: …` and exited 0.

**Exit**: 0.

**Toolchain**: node v22.22.2 (local; pinned 26.13.0 — differs, noted; the probe is `tsc`-level and node-version
sensitive behaviour was not exercised); TypeScript 6.0.3 installed standalone via npm (matches the repo's pinned
`typescript: 6.0.3` devDependency).

**Isolation**: disposable fixture directory under the system temp dir; standalone TypeScript; no worktree commit,
no product change anywhere. Head recorded for the pin the fixture instantiates: `1010cd62405692cfd4e5db97916f7b49c0f34283`.

**Limitations**: proves the mechanics on a 6-module fixture, not the full tree; full-tree `dist/` byte-identity on
the migrated tree remains the P-2 implementation-phase stop condition (wave W2) and is deliberately not recorded as
a design-time probe. (**Round-4 annotation**, PLAN-FRESH-4-003: the single-probe P-2 mapping was split in round 2 —
PLAN-FRESH-2-004 — into P-2a (W2, unmigrated tree) and P-2b (pre-W4, migrated tree); the migrated-tree check named
here is P-2b. The historical text is kept verbatim.)

**Design consequence**: none — R-03 staging-flatten is feasible as designed. One citation correction found while
building the fixture: from `src/components/<layer>/<tag>/`, a shared module is `../../../shared/<n>.ts`, not the
`../../shared/<n>.ts` written in research.md R-02 (precedence 2) and `contracts/build-mechanism.md` (step 1) — at the cited depth the specifier resolves to `src/components/shared/`. Reported as a plan finding; the mechanism is
unaffected (the transform resolves specifiers mechanically).

---

## Round-1 re-run (2026-12-29) — styles inlining + byte-identity (RISK-001 re-verification)

**Why**: round-1 remediation added two rules the original run did not cover: the FR-004 styles
extraction (R-13 — `ocelle-<t>.styles.ts` is never staged; its `css` literal is inlined back into
the staged element module) and the byte-identity scope (PLAN-FRESH-1-008 — `.js`/`.d.ts`
byte-identical; maps keep base `names`/`mappings`/`sourcesContent` with `sources` resolving to
real nested paths; the browser bundle is excluded). The probe was re-run with the amended rules;
this section records the re-run. The original run above remains the mechanics record (its cited
correction — `../../../shared/<n>.ts` — is now reflected in research.md R-02 and
contracts/build-mechanism.md).

**Method**: same throwaway pattern under the system temp dir (removed after the probe; no repository
code executed or modified), now with a flat **baseline** fixture mirroring the base shape (inline
`css` literal via a local css shim, `@internal` member, private helper, card importing the control
base + the element) and a **nested migrated** fixture (element importing `ocelle-button.styles.ts`,
which exports the verbatim `css` literal; card importing the sibling barrel). The throwaway
transform implemented the build-mechanism rules incl. styles inlining (styles import removed and
the styles module's `css` import re-added in its place with the staged specifier; identifier
replaced by the verbatim literal; styles files and barrels never staged), then `tsc` compiled
baseline, nested and staging trees with repo-mirrored options.

**Commands**: `node flatten.mjs`; `tsc -p tsconfig.baseline.json`; `tsc -p tsconfig.nested.json`;
`tsc -p tsconfig.staging.json`; `node check.mjs` (assertion harness; exit 0 only on the expected
observations).

**Expected**: staged set flat with 7 modules, no styles file, no barrels; staged `ocelle-button.ts`
byte-equal to the flat baseline source (styles inlined back exactly); the staged compile emits
exactly the baseline file set (7 × {.js,.d.ts,.js.map} = 21); every `.js`/`.d.ts` byte-identical to
baseline; each map deep-equal to its baseline map except `sources` (staging path vs baseline path —
the documented deviation; the fixup rewrites to real nested paths); the card's `.js` specifiers are
`./control.js` + `./ocelle-button.js` (barrel importer rewritten); `@internal` member present in
`.js`, absent from `.d.ts`; the basename inverse is total (7/7) and injective.

**Observed** (all as expected):
- staged: `browser.ts, button-description.ts, control.ts, css-shim.ts, index.ts, ocelle-button.ts,
  ocelle-card.ts`; barrels (`components/*/index.ts`) and the styles file were not staged.
- `staging/src/ocelle-button.ts` byte-equal to `baseline/src/ocelle-button.ts`; no
  `ocelle-button.styles.ts` import remained; the `css` literal was inlined verbatim.
- nested compile emitted `out-nested/components/atoms/button/ocelle-button.js` (nesting mirrored).
- `out-staged` file set == `out-baseline` (21 files); all 14 `.js`/`.d.ts` byte-identical
  (per-file `cmp` equal).
- maps: `mappings`/`sourcesContent`/`names` deep-equal to baseline; `sources`
  `["../staging/src/ocelle-button.ts"]` vs baseline `["../baseline/src/ocelle-button.ts"]` — single
  entry, staging path, inverse total (7/7) and injective.
- `out-staged/ocelle-card.js`: `import { OcelleButton } from "./ocelle-button.js";` +
  `import { ProbeControlBase } from "./control.js";` — no `index.js` specifier survived.
- `out-staged/ocelle-button.js` keeps `describeInternal` and the inlined `css` literal; the `.d.ts`
  drops the member (`stripInternal` held).
- `check.mjs` printed `P-1 OK: …` and exited 0.

**Exit**: 0.

**Toolchain**: node v22.22.2 (local; pinned 26.13.0 — differs, noted; the probe is `tsc`-level and
node-version sensitive behaviour was not exercised); TypeScript 6.0.3 installed standalone via npm
(matches the repo's pinned `typescript: 6.0.3` devDependency).

**Isolation**: disposable fixture directory under the system temp dir; standalone TypeScript; no
worktree commit, no product change anywhere. Head recorded for the pin the fixture instantiates:
`1010cd62405692cfd4e5db97916f7b49c0f34283`.

**Limitations**: proves the mechanics on a 7-module fixture with a css shim (not lit's `css`), not the full tree; the real-tree styles extraction (52 styled elements, verbatim `css` literals) and
full-tree `dist/` byte-identity remain the P-2 implementation-phase stop condition (wave W2) and
are deliberately not recorded as design-time probes. (**Round-4 annotation**, PLAN-FRESH-4-003: the single-probe
P-2 mapping was split in round 2 — PLAN-FRESH-2-004 — into P-2a (W2, unmigrated tree) and P-2b (pre-W4, migrated
tree); the migrated-tree check named here is P-2b. The historical text is kept verbatim.)

**Design consequence**: none — staging-flatten with styles inlining (R-13) is feasible as designed;
byte-identity holds for the staged dist set with the maps' `sources` entries as the one documented
deviation (the fixup rewrites them to real nested source paths).

---

## Round-2 re-run (2026-12-29) — exact reconstruction on the real import shapes (RISK-001 re-verification)

**Why**: round-2 finding PLAN-ARCHITECTURE-2-001 showed the round-1 inlining rule ("re-add the
styles module's `css` import in its place") is not byte-preserving for the real tree: 50 of the 52
styled elements import `css` as one binding of a **combined** lit import, so the rule would emit a
second lit import line; `ocelle-button.ts:151` composes a multi-member styles array;
`ocelle-pill-tag.ts` additionally moves module-level `interactiveStyles` + a
`CSSStyleSheet.replaceSync` side effect; only `ocelle-dialog.ts`/`ocelle-drawer.ts` carry the
standalone `import { css } from "lit";`. The remedy (research.md R-13): the styles file carries a
byte-exact `@ocelle-styles-record` header and the staging transform reconstructs the baseline
module exactly. This re-run executes the amended rule on fixture shapes mirroring those real
import shapes.

**Method**: same throwaway pattern under the system temp dir (removed after the probe; no
repository code executed or modified). Baseline fixture (8 modules) mirrors the real shapes:
`ocelle-alpha.ts` (button shape — combined `import { LitElement, css, html, nothing } from "lit";`
+ composed styles array `[alphaStyles, controlStyles]`), `ocelle-beta.ts` (pill-tag shape —
combined import incl. `adoptStyles`, extends the alpha element, module-level `interactiveStyles`
+ constructed-sheet side effect), `ocelle-gamma.ts` (dialog shape — standalone
`import { css } from "lit";` + `import type { CSSResultGroup } from "lit";`), `ocelle-delta.ts`
(unstyled), plus `control.ts` (`@internal` member), `index.ts`, `browser.ts`, a local ambient
`lit` shim. Nested fixture: components at `components/atoms/{alpha,gamma,delta}/` and
`components/molecules/beta/`, styles files exporting the moved declarations with
`@ocelle-styles-record` headers (replace-mode lit import for alpha/beta; insert-mode with anchor
for gamma; anchored fragment for beta's `interactiveStyles`+sheet block); the sibling barrel
import `../../atoms/alpha/index.ts` → staged `./ocelle-alpha.ts`. The throwaway transform
implemented the exact-reconstruction rules (styles import removed; recorded identifiers replaced
by verbatim fragments; anchored fragments re-inserted before their anchor lines; the recorded
original lit import statement restored verbatim; any record mismatch → non-zero exit), then `tsc`
compiled baseline, nested and staging trees with repo-mirrored options.

**Commands**: `node flatten.mjs`; `tsc -p baseline/tsconfig.json`; `tsc -p staging/tsconfig.json`;
`tsc -p nested/tsconfig.json`; `node check.mjs` (assertion harness; exit 0 only on the expected
observations).

**Expected**: staged set flat with 8 modules, no styles file, no barrels; staged sources
byte-equal to the baseline sources (combined lit import restored at its original binding position
— never a second lit import line; standalone `css` line re-inserted at its anchor; anchored
fragments at their baseline positions); emitted set equal and all `.js`/`.d.ts` byte-identical;
maps deep-equal except `sources`; the basename inverse total (7/7) and injective; nested compile
mirrors nesting.

**Observed** (all as expected):
- `flatten: staged 8 modules` — `browser.ts, control.ts, index.ts, lit-shim.d.ts,
  ocelle-alpha.ts, ocelle-beta.ts, ocelle-delta.ts, ocelle-gamma.ts`; the three styles files and
  the four barrels were not staged.
- staged sources byte-equal to baseline sources — including the inlined lit imports: alpha keeps
  one `import { LitElement, css, html, nothing } from "lit";` with the composed array's css
  literal restored verbatim; beta keeps `import { LitElement, adoptStyles, css, html } from "lit";`
  with `interactiveStyles` + the sheet side effect re-inserted before the class doc anchor; gamma
  has `import { css } from "lit";` restored ahead of the type-import line; delta untouched.
- emitted set equal (21 files); all 14 `.js`/`.d.ts` byte-identical.
- maps: `mappings`/`names`/`sourcesContent` deep-equal to baseline; `sources` differ (staging vs
  baseline paths — the documented deviation); inverse basename mapping total (7/7) and injective.
- nested compile emitted `out-nested/components/atoms/alpha/ocelle-alpha.js` (nesting mirrored).
- `check.mjs` printed `P-1-R2 OK` and exited 0.

**Exit**: 0.

**Toolchain**: node v22.22.2 (local; pinned 26.13.0 — differs, noted; the probe is `tsc`-level
and node-version sensitive behaviour was not exercised); TypeScript 6.0.3 installed standalone via
npm (matches the repo's pinned `typescript: 6.0.3` devDependency).

**Isolation**: disposable fixture directory under the system temp dir; standalone TypeScript; no
worktree commit, no product change anywhere. Head recorded for the pin the fixture instantiates:
`1010cd62405692cfd4e5db97916f7b49c0f34283`.

**Limitations**: proves the exact-reconstruction mechanics on an 8-module fixture using a local
ambient `lit` shim (not lit's real `css`/`LitElement`), not the full tree; full-tree `dist/`
byte-identity remains the P-2a/P-2b implementation-phase stop conditions (PLAN-FRESH-2-004) and
is deliberately not recorded as a design-time probe.

**Design consequence**: none — staging-flatten with exact-reconstruction styles inlining (R-13,
as amended by PLAN-ARCHITECTURE-2-001) is feasible as designed; byte-identity holds for the
staged dist set with the maps' `sources` entries as the one documented deviation (the fixup
rewrites them to real nested source paths).

---

## Round-3 re-run (2026-12-29) — shared→component rewrite coverage (RISK-001 re-verification)

**Why**: round-3 finding PLAN-FRESH-3-003 showed the staging-rewrite enumeration omitted the
shared→component element-module form — the sharedBoundaries seed (overlay→icon): a shared module
side-effect-importing a component's element module, `./components/<l>/<t>/ocelle-<t>.ts`
(W4–W7S, importer still flat in `src/`) and `../components/<l>/<t>/ocelle-<t>.ts` (W7S+,
importer in `src/shared/`) → staged `./ocelle-<t>.ts`. The remedy requires the form covered in
the P-1 fixture; this re-run adds a shared `registration.ts` module to the round-2 fixture shape
and exercises both post-migration forms.

**Method**: same throwaway pattern under the system temp dir (removed after the probe; no
repository code executed or modified). Three trees: a flat **baseline** (9 modules — the round-2
shapes `ocelle-alpha.ts` (button shape — combined `import { LitElement, css, html, nothing } from
"lit";` + composed styles array), `ocelle-beta.ts` (pill-tag shape — combined import, extends the
alpha element, module-level `interactiveStyles` + constructed-`CSSStyleSheet` side effect),
`ocelle-gamma.ts` (dialog shape — standalone `import { css } from "lit";` +
`import type { CSSResultGroup } from "lit";`), `ocelle-delta.ts` (unstyled), `control.ts`
(`@internal` member), `registration.ts` (`import "./ocelle-alpha.ts";`), `index.ts`,
`browser.ts`, a local ambient `lit` shim), an **intermediate** tree (W4–W7S state: elements under
`components/atoms|molecules/<t>/` with barrels + `@ocelle-styles-record` styles files, shared
modules unrelocated at the `src/` root, `registration.ts` at `src/` importing
`./components/atoms/alpha/ocelle-alpha.ts`) and a **nested** tree (W7S+ state: shared modules at
`src/shared/`, `registration.ts` at `src/shared/` importing
`../components/atoms/alpha/ocelle-alpha.ts`). The throwaway transform implemented the
exact-reconstruction rules plus the two shared→component rewrite forms (mapping-resolved
specifiers; barrels and styles files never staged; record mismatch → non-zero exit), then `tsc`
compiled baseline, nested and both staging trees with repo-mirrored options.

**Commands**: `node flatten.mjs <nested|intermediate>`; `tsc -p baseline/tsconfig.json`;
`tsc -p nested/tsconfig.json`; `tsc -p staging-i/tsconfig.json`; `tsc -p staging-n/tsconfig.json`;
`node check.mjs` (assertion harness; exit 0 only on the expected observations).

**Expected**: staged set flat with 9 modules per tree, no styles file, no barrels; staged sources
byte-equal to the baseline sources (combined lit import restored at its original binding position;
standalone `css` line re-inserted at its anchor; `interactiveSheetSource` replaced by its verbatim
string-literal fragment; anchored fragments at their baseline positions); emitted set equal
(8 modules × {.js,.d.ts,.js.map} = 24; the ambient shim emits nothing); all `.js`/`.d.ts`
byte-identical; maps deep-equal except `sources`; `registration.js` imports `./ocelle-alpha.js`
in **both** stagings (the W4–W7S and W7S+ forms stage identically); the basename inverse is total
(9/9) and injective; nested compile mirrors nesting.

**Observed** (all as expected):
- `flatten: staged 9 modules` per tree — `browser.ts, control.ts, index.ts, lit-shim.d.ts,
  ocelle-alpha.ts, ocelle-beta.ts, ocelle-delta.ts, ocelle-gamma.ts, registration.ts`; the three
  styles files and the four barrels were not staged.
- staged sources byte-equal to baseline sources in both trees — including the reconstructed lit
  imports (alpha keeps one `import { LitElement, css, html, nothing } from "lit";`; beta keeps
  `import { LitElement, css, html } from "lit";` with `interactiveStyles` re-inserted before the
  sheet anchor and `interactiveSheetSource` replaced by `":host { contain: layout; }"`; gamma has
  `import { css } from "lit";` re-inserted ahead of the type-import line; delta untouched).
- `registration.js` (both stagings): `import "./ocelle-alpha.js";` — the
  `./components/atoms/alpha/ocelle-alpha.ts` (W4–W7S) and `../components/atoms/alpha/ocelle-alpha.ts`
  (W7S+) forms both staged to `./ocelle-alpha.ts`.
- emitted set equal (24 files); all 16 `.js`/`.d.ts` byte-identical.
- maps: `mappings`/`names`/`sourcesContent` deep-equal to baseline; `sources` differ (staging vs
  baseline paths — the documented deviation); inverse basename mapping total (9/9) and injective.
- nested compile emitted `out-nested/components/atoms/alpha/ocelle-alpha.js` (nesting mirrored).
- `check.mjs` printed `P-1-R3 OK` and exited 0.

**Exit**: 0.

**Toolchain**: node v22.22.2 (local; pinned 26.13.0 — differs, noted; the probe is `tsc`-level and
node-version sensitive behaviour was not exercised); TypeScript 6.0.3 installed standalone via npm
(matches the repo's pinned `typescript: 6.0.3` devDependency).

**Isolation**: disposable fixture directory under the system temp dir; standalone TypeScript; no
worktree commit, no product change anywhere. Head recorded for the pin the fixture instantiates:
`1010cd62405692cfd4e5db97916f7b49c0f34283`.

**Limitations**: proves the shared→component rewrite forms and the exact-reconstruction rules on a
9-module fixture using a local ambient `lit` shim (not lit's real `css`/`LitElement`), not the
full tree; full-tree `dist/` byte-identity remains the P-2a/P-2b implementation-phase stop
conditions (PLAN-FRESH-2-004) and is deliberately not recorded as a design-time probe.

**Design consequence**: none — the shared→component staging rewrite (PLAN-FRESH-3-003) is covered
by the fixture in both post-migration forms and stages byte-identically to the baseline; the
build-mechanism rule set (R-03 + R-13) is unchanged.
