# Phase 1 Mutation baseline

This phase starts from the signed task approval recorded in `base.sha`. The current required Mutation route is authoritative. The initial activity here is an empty-diff planner control and verification of the existing pinned launch inputs. Actual ordinary, element and mixed execution and protected receipt feasibility are later tasks.

The repository runs Stryker core, Vitest runner and TypeScript checker 10.1.1 with Vitest 5.0.5 and Playwright 1.64.1. The ordinary and elements configurations keep the TypeScript checker, eight concurrent workers, per-test coverage, 100 percent thresholds and incremental disabled. The stock ordinary initial-test budget is five minutes. Elements explicitly uses 45 minutes. Both use the normal whole-diff or exact `--files` route and the associated project-specific report. No new retry path is active in this tree. [Ordinary runner](../../../../stryker.config.json) · [Elements runner](../../../../stryker.elements.config.json) · [Gate](../../../../gates/bin/mutation.ts)

The planner keeps at most 30 changed lines in one file entry, at most 10 entries and 250 lines per shard. Required CI plans through the live gate and uses the elements source path predicate for 75 minutes, with 10 minutes otherwise. Its job-level time limit and the initial-test deadline remain separate. The unchanged phase pin produced the exact empty plan `[]` and reported zero shards and zero cuts. The baseline contains no new workload or timing sample. [Shard planner](../../../../gates/lib/mutation/shards.ts) · [Required workflow](../../../../.github/workflows/ci.yml)

The focused scope records the planned four phase assertion owners and the retained runner, report, range, coverage and shard tests affected by the feature. The phase integration owner verifies actual file/project identities before capturing the combined red.

| Pinned launch input | Value |
|---|---|
| Node | `v26.13.0` |
| pnpm | `12.16.1` |
| Browser | `Google Chrome for Testing 156.0.8078.4 ` |
| `pnpm-lock.yaml` | `7b883ac9dbdd3866f907a7102f401575bb1f1a69` |
| `stryker.config.json` | `2f6f996156757d28df82bd9c2f504acdb7c4cc73` |
| `stryker.elements.config.json` | `f1a52542503f80fbe36da9271db6b1ebb7846957` |
| `vitest.mutation.config.ts` | `7767f3172663238fb0048601770f1bac05dc42ef` |
| `vitest.mutation.elements.config.ts` | `1f258ed297a5a7e8e932e8f54b016d75cae4ef48` |
| `.github/workflows/ci.yml` | `6eb0ec30c806e0c7d578c70cbc8beff48e8af534` |
| `gates/bin/mutation.ts` | `a3bab44984e4a4ba616d7ced6a233058f45c1e46` |
| `gates/lib/mutation/shards.ts` | `c221a106102e3253707c4e2516bfa15d9f681e46` |
