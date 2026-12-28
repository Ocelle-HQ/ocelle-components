---
analyzed_at: 2026-12-28T01:18:42Z
head: 82756b4ac4e38da90b186088483bc47971a57abb
input_digest: d794859de1c894bfdb244ff19db5c5372958d50f793a4a21cc0008ed0c43fb30
critical: 0
high: 0
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Pass 5 (re-run at head 82756b4), replacing the pass-4 report (head eec76ed). The only artifact change since pass 4 is the E-1 re-pin surface fold at 82756b4 (tasks.md +14/−6 and execution-contract.json +2: the `build.test.ts:683-730` tail, the `tooltip.test.ts` glob probes, the `records-pairs.test.ts` read, the T021 watch note, lane d / protocol / regression extensions, and T004's two new write paths); the plan bundle (spec, plan, research, data-model, contracts, quickstart) stays byte-identical by design (operator decision 8) and was not re-analyzed for content drift. PD-1/2/3 remain binding and were not relitigated. Snapshot digest and head are recorded in the frontmatter above; the snapshot's `tasks` stage excludes `analysis-report.md`, so the digest is stable across this write (the snapshot was taken on a clean checkout with the uncommitted pass-4 report temporarily set aside; `git status` is clean apart from this report).

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| F3 | Inconsistency | LOW | plan.md:29 (Scale/Scope) | Carried over from pass 1, unchanged and intentional: the test-file breakdown "561 test files repository-wide (261 under packages/elements — the subset that moves with components; 247 gates, 23 storybook)" sums to 531; the remaining 30 test files live under `packages/tokens/` (16) and `packages/styles/` (14) — 261 + 247 + 23 + 30 = 561. | No action: informational only, deliberately unchanged (approved plan.md; decision 8 keeps the bundle byte-identical). The migration-relevant 261 subset is correct, and FR-007 (tokens/styles untouched) is enforced by T019's diff-scope check, not by this count. Does not block implementation. |

Zero critical/high/medium findings this pass. The sweep-completeness basis: SweepR1's exhaustive sweep of every test file naming a shared-module specifier or literal, plus this pass's independent re-verification of the delta citations, found the re-pin surface complete — the `build.test.ts:683-730` tail literals (the former F5 gap) are the last surface and are now cited in all five required places (see below).

### F5 (the pass-4 MEDIUM) — FIXED by the 82756b4 fold

The pass-4 gap — three `build.test.ts` describe blocks (`:683` data-table, `:697` timeline, `:716` evidence-chain) hard-coding shared-module specifiers (`./define.js` at `:690`/`:705`/`:709`/`:724`/`:728`, `./overflow-region.js`, `./timeline-time.js`) that flip to `./shared/*.js` at T004 but were not in the E-1 citation surface — is resolved. The `:683-730` range is now cited in all five places: Errata E-1 (tasks.md:43-48), the T004 row (:75), lane d (:136), the shared-file protocol (:187-189), and the regression-coverage note (:228); the five `own:` literals `:690`/`:705`/`:709`/`:724`/`:728` are named in E-1 and the regression note. Independently re-verified at 82756b4: `:683` opens the data-table `describe(` and `:730` closes the block; each of the five cited lines carries the cited `own:` literal; `tooltip.test.ts:747-748` and `:1093-1094` carry the `import.meta.glob("../src/tooltip-button.ts")` handoff probes; `records-pairs.test.ts:15` carries the `../../src/overflow-region.ts` read; both new execution-contract T004 write paths (`packages/elements/test/tooltip.test.ts`, `packages/elements/test/node/records-pairs.test.ts`) exist as files. The T021 watch note (tasks.md:112) records `readme.test.ts:62` (define fragment) and `:282` (overflow-region fragment) as README-body fragments that do NOT flip at T004 — they flip at T021 if T021 rewrites the README's internal-module mentions (the shared-file protocol assigns `packages/elements/README.md` to T021; PD-1 id), which is the correct disposition for those two lines.

### Dispositions of the prior pass (F1–F4) — unchanged by the 82756b4 fold

The 82756b4 fold touches only the E-1 re-pin surface (E-1 text, T004 row, T021 watch, lane d, protocol rows, regression note) and T004's contract write list. None of F1–F4's locations are in that surface, so all four dispositions carry forward verbatim:

- **F1 (MEDIUM, T006 `NavPillItem` omission) — FIXED, unchanged.** Fixed at 9299090 (T006 now enumerates `NavPillItem` and states "17 type names in total per contracts/barrel-api.md"); verified in the post-remediation report (f2c5f14). The fold does not touch T006 → disposition unchanged.
- **F2 (MEDIUM, T008 dependency wording) — FIXED, unchanged.** Fixed at 9299090 (T008 reads "Depends on: T006 (disjoint files; runs in parallel with T007)"), matching the Dependencies section and execution-contract.json (`T008.dependsOn = ["T006"]`). The fold does not touch T008 or its contract entry → disposition unchanged.
- **F3 (LOW, plan.md arithmetic) — CARRIED, unchanged.** Informational only; plan.md is byte-identical by decision 8 → disposition unchanged (see table).
- **F4 (MEDIUM, E-1 `manifest.test.ts` citation ranges) — FIXED, unchanged.** Fixed at 215726f and verified in pass 3 at 2cc534f (`:2307-2309` icon-exports literal, `:2297-2305` shape-agnostic scenario-4). The fold leaves the E-1 manifest citations (`:563`/`:936`/`:976`/`:1036`/`:1061`/`:1310`/`:1343`/`:2307-2309`/`:2326`) untouched (unchanged diff context) → disposition unchanged.

### Delta verification (eec76ed → 82756b4)

`git diff eec76ed..82756b4 --stat` confirms exactly two changed files: tasks.md (+14/−6) and execution-contract.json (+2). The plan bundle is byte-identical: `git diff f2c5f14..HEAD` over spec.md, plan.md, research.md, data-model.md, contracts/ and quickstart.md is empty; the only other feature-file change since f2c5f14 is operator-decisions.md +1 (the decision-8 record at 8a3ab30, which predates this delta window). Re-pin literals verified present at the cited lines against the pinned tree at 82756b4:

- `build.test.ts:683-730` with the five `own:` literals at `:690`/`:705`/`:709`/`:724`/`:728` — present (spot-checked line-by-line).
- `tooltip.test.ts:747-748` + `:1093-1094` (tooltip-button glob probes), `records-pairs.test.ts:15` (overflow-region read), `readme.test.ts:62`/`:282` (T021 watch fragments) — present.
- No stale `build.test.ts:19-25` citation remains in tasks.md (the string survives only inside the historical execution-receipt JSONs under reviews/execution/, which are evidence records, not active citations).
- `manifest.test.ts:1405` independently re-checked (SweepR1 adjudicated it non-flipping): the committed `custom-elements.json` lists exactly 53 entry modules (`dist/ocelle-*.js`) with zero src/overlay/shared paths, and `:1405`'s filter only matches overlay paths among those module paths — T004's shared move does not add a package entry, so the assertion stays `[]` and needs no re-pin. The overlay superclass refs that DO flip (`:1310`/`:1343`, `module: "dist/overlay.js"`) remain in the E-1 surface.
- Execution contract still passes at 82756b4: `design-evidence.mjs contract` → 22 tasks / 38 requirements / 5 checkpoints; `spec-status` → check 1, verdict clean (0 blocking, 0 operator). `plan-status` evidence is bound and valid (round 1, 5 lenses, 27 confirmed = 26 fixes + 1 decided fork, verify 27/27 resolved; rc=0): `fresh:false` because the decision-8 record (8a3ab30) modified operator-decisions.md, a plan-stage file, after the round closed — a state predating this delta window and the pass-4 binding, recorded for transparency; the plan-gate approval itself is decision 7 (recorded while `status.sh` was ready=true). Not a cross-artifact inconsistency.

### Requirement coverage (38/38)

Task IDs are the execution contract's `covers` mapping (source of truth). All 29 FRs and 9 SCs of the spec have at least one task; `jq '[.tasks[].covers[]]|unique|length'` = 38; coverage is 100%.

### Detection-pass notes

- **Tasks ↔ execution contract:** all 22 task ids (T001-T022), their phases (p1-p5) and their dependency edges in tasks.md agree with `execution-contract.json` (`dependsOn`); the fold's two new T004 write paths are inside T004's declared write surface and consistent with lane d.
- **Errata E-1:** complete — this pass's focus; see F5 disposition above.
- **Carried-forward verified facts (delta cannot affect them):** the 561 test-file baseline breakdown (261 + 247 + 23 + 30), the 904 story-baseline files (PD-2, no re-capture), the 23 shared module names (T004 row, unchanged), and the 38 requirement keys — all live in byte-identical plan-bundle files or unchanged contract fields.
- **Constitution conflicts:** none found — the amendment (T020) is an additive MINOR proposal with an operator-approval hand-back; no existing principle or gate threshold is changed (FR-017, FR-024).
- **Ambiguity / duplication:** no new contradictions between spec, plan and tasks surfaced; the only open item is the intentional F3 note.
- **Evidence:** `node tooling/speckit/bin/design-evidence.mjs snapshot specs/076-component-co-location-atomic-design tasks` on the checkout at 82756b4; digest in frontmatter. `analysis-status` fail-closes until this report is committed (the gate requires a clean checkout); once committed, it binds to the digest above.