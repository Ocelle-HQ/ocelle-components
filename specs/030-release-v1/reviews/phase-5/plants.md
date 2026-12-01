# Plants of phase 5

- base: c4abe0f92155da7a2d9e2a6baf45b88f14c87520
- command: pnpm run gate:plants -- --affected c4abe0f92155da7a2d9e2a6baf45b88f14c87520
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected c4abe0f92155da7a2d9e2a6baf45b88f14c87520
plants: affected since c4abe0f92155da7a2d9e2a6baf45b88f14c87520: no plant selected, 0 of 408 plants judged; not the Plants check
```

The selection, listed first with `pnpm run gate:plants -- --affected c4abe0f92155da7a2d9e2a6baf45b88f14c87520 --list`
(exit 0):

```text
$ node gates/bin/plants.ts -- --affected c4abe0f92155da7a2d9e2a6baf45b88f14c87520 --list
plants: affected since c4abe0f92155da7a2d9e2a6baf45b88f14c87520: 0 of 408 plants selected, none judged (--list)
```

Both were re-run for review round 1's fixes, with the working tree equal to the fix commit's content (the
constitution without its Sync Impact Report, `RELEASING.md` O3, O4, O5 and O8, and the `spec.md`, `data-model.md`,
`research.md` and `tasks.md` amendments). The fix changes documents only, so the selection is the same as the green
commit's. No plant was selected, so none was judged; this is "no plant selected", not "plants passed". CI's
required Plants check still judges every plant.

**No gate or plant in this phase (T066).** Phase 5 changes documents only: `RELEASING.md` (new), `CONTRIBUTING.md`,
the `## Install` sections of the three package READMEs, the constitution (1.3.1 to 1.4.0) and spec 001 (`spec.md`
FR-020, FR-025 and FR-027, `contracts/plants.md`, `contracts/gate-cli.md`), plus the tests of T058 and T059. It adds
no gate, no plant, no plant form and no gate code; every path it changes is a no-plant path or a test file.

**The constitution and spec 001 are read by no test.** A `git grep` over the `test_pathspec` files for
`.specify/memory/constitution.md` and `specs/001-repository-foundation/` on the green commit finds five hits, each a
mention of a path, not a read of the files this phase changes:

1. `gates/test/governance.test.ts:51`: asserts that `CONTRIBUTING.md` contains the constitution's path (T002's hit 1).
2. `gates/test/plant-runner.test.ts:869`: lists the constitution's path as a no-plant path (T002's hit 2).
3. `gates/test/sandbox-paths.test.ts:15`: names `specs/001-repository-foundation/reviews/phase-4/round-1.md` as an
   allowed file of op 023 (T002's hit 3).
4. `gates/test/integration/sandbox-paths.test.ts:19`: the same allowed file (T002's hit 4).
5. `gates/test/integration/plant-repo.test.ts:65`: lists `specs/001-repository-foundation/verification.md` in the
   plants' configuration set (added in phase 2, after T002's record). The release-readiness gate reads
   `verification.md` files as gap-row evidence; this phase does not change spec 001's `verification.md`.

So no test reads the amended constitution, `spec.md` or contracts of spec 001; they are checked by the phase review
against FR-040, FR-041 and FR-044.
