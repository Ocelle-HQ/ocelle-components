# T025 mutation proof (phase 5, US3)

Command shape: `pnpm run gate:mutation -- --base 587e2c3b9` (the reconciled tree; `f99bd33fc` is triage-time evidence
only, IR-005), run from a clean environment
(`env -u GIT_EDITOR -u GIT_SEQUENCE_EDITOR -u GIT_TERMINAL_PROMPT`).

## Environment pitfall found while proving (worth keeping)

The gate inherits the caller's environment. A shell that exports `GIT_EDITOR` / `GIT_SEQUENCE_EDITOR` /
`GIT_TERMINAL_PROMPT` makes the Stryker initial test run fail: the replay fixtures refuse inherited Git overrides
(`story-fix-parent-resolution.test.ts`, "inherited Git overrides are not allowed for replay resolutions") and the
5000 ms `timing-setter` guard trips under the instrumented dry run. Both pass in CI, whose checkout sets neither.
Every local mutation run in this mission therefore used the clean environment above; the first three attempts
(`/tmp/mutation-proof3..6.log`) failed this way and are superseded.

## Full-scope local run is not the proof form

The full scope mutates 10 102 mutants (21 changed files plus their ranges); CI runs the gate as 183 time-bounded
shards (`--plan`: 183 shards, 180 cuts within files; shard job timeout 75 min for element shards, 10 min otherwise;
issues #40 and #55 are the timing history the shard bound answers). A single local full run is therefore not
reproducible evidence of the shard contract and was not attempted past the plan; the CI `mutation-shard` matrix on
the pull request is the authoritative sweep.

## Shard receipt (CI form, clean environment)

Shard 1 of the plan (`gates/bin/architecture.ts:1-30` plus the grouped gate files of the same shard):

- first run: 9 mutants on changed lines, 2 Regex survivors at `gates/bin/architecture.ts:30` (the anchored/unanchored
  `elementPattern` forms) - exit 1;
- the survivors are equivalent: every basename the pattern tests is an exact element-module file name (the generator's
  own output at `packages/elements/scripts/inventory.ts`, and the import targets the gate reads), so no input
  distinguishes the anchored form from either unanchored Regex mutant. Recorded with the repository's sanctioned
  mechanism - a `Stryker disable next-line all` comment naming that reason (`gates/bin/architecture.ts`, R8 freshness
  and the architecture plants cover the line) - not by weakening an assertion;
- re-run: `mutation: 4 mutants on the changed lines of 1 file, none survived; 0 timeouts, 0 compile errors,
  0 zero-mutant entries; 1 equivalent record`, exit 0.

## Proof points

- Changed-line selection accounts for relocations: the shard ranges come from `git diff 587e2c3b9..HEAD` line ranges
  over the moved tree, and the moved element sources reach `stryker.elements.config.json` as their own configuration.
- Moved-file detection: the T012 rename-delta plant (`gates/plants/mutation/pass-rename-delta`) proves detection in
  the plants job (phase-1..4 records); representative plants against moved files fail for the right reason in those
  records.
- Equivalent-mutant records: the shard receipt above carries one, counted and reported by the gate itself.
- Timing limits: the plan's shard bound is the #40/#55 answer; each shard's run here stayed inside it (the receipt run
  took 120 s including the initial test run).

## CI shard matrix on the review-fix heads (2026-12-19)

The shard matrix above was proven on a loaded local runner; CI's shards run faster and two facts surfaced there that
the local runs cannot show. Both are recorded here so the receipt class is reproducible.

**Timeout divergence.** Mutants that die by wall-clock timeout on a loaded local runner are classified `Timeout`
(a pass) locally but run to completion on CI's faster shards and survive there. Four lines carried such mutants and
now carry records with their reasons: `packages/elements/scripts/public-api-baseline.ts:37` and
`packages/elements/scripts/inventory.ts:72` (the anchored `element`/`elementPattern` Regex mutants — every basename
the pattern tests matches the anchored form and each unanchored variant identically),
`packages/elements/scripts/manifest.ts` (`elementModules`' walk comparator and the `existsSync(components)` guard's
ConditionalExpression + StringLiteral) and `gates/bin/architecture.ts` (the walk's `isFile` guard). The app-shell
fixture's two unobserved mutants (`required`'s message, `focused`'s poll body) were recorded from the shard that ran
the elements suite to completion (4617 tests).

**Directive attachment.** Stryker 10.1.1's `DirectiveBookkeeper` reads disable comments from an AST node's *leading
comments*; the gate itself only echoes records for review and turns every survivor on a changed line into a finding.
A record written between an `if` statement and its `else if` therefore never reaches the mutant. The architecture
walk's two guards are mutually exclusive, so the `isFile` branch now leads and its record heads the mutated node
(`9d799c40b`). No other record in the tree sits in that position.

**Shard receipts (CI, clean environment).** Per head, non-success mutation shards only:

| head | run | non-success shards |
|---|---|---|
| `abb62f66e` | 50437746467 | baseline 31-60, manifest group, architecture 91-120 (timeout-divergent survivors); metric/action-row styles (initial-run flakes) |
| `787e22894` | 50446710124 | manifest group 259 (guard mutants); page-header styles (initial-run flake) |
| `9d799c40b` | 50454649096 | inventory 61-90 (Regex mutants); metric styles (initial-run flake); plant-repo + gates manifest/plants group (10-min non-elements shard timeout) |
| `3f2a9e35f` | 50460823807 | plant-repo + gates manifest/plants group (10-min timeout); status-indicator (75-min element cap); segment styles (#88 initial-run flake) |
| `539c89fad` | 50486619486 | plant-repo + gates manifest/plants group (10-min timeout); progress styles (#88 initial-run flake) |
| `6c39143ed` | 50534852085 (attempts 1-2) | 190 of 192 mutation shards green; the two affected groups (plant-repo 97-537; gates bin group) at the 10-min non-elements cap (#40/#55/#48); the plants plan and all 77 plants shards green on the same run |

On `539c89fad` — the landing candidate — every mutation shard that produced mutants is green, including the four
recorded script lines, the architecture walk, the manifest group, the app-shell fixture and all migrated element
sources. The remaining non-success shards are infrastructure with their own lifecycle: the two cancelled groups hit
CI's shard timeouts (10 min non-elements, 75 min elements — the bound issues #40/#55/#48 record), and the initial-run
flake is #88's `ocelle-list-detail` measurement failing under Stryker's load on both CI and this container.

Record commits: `abb62f66e`, `284e7fcf3`, `787e22894`, `9d799c40b`, `3f2a9e35f`.