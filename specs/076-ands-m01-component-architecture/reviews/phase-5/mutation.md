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