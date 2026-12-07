---
phase: 2
round: 1
verdict: approved
base: c2a9b9ceeb4208c894a61dab6bd568698a1c24c0
head: 3a2e2fd273ab6d3da4e7e085cd002c48681db8a4
tdd_check: pass
---

# Phase 2 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2.1-01 | note | packages/elements/CHANGELOG.md:10-11 | The sentence "A reference to a source that does not exist makes the manifest generator fail" is true, but it gives only one of the three causes that phase 1 implements. FR-003 and `shippedPath` at packages/elements/scripts/manifest.ts:125-127 also fail the generator for a reference that resolves outside `src/` and for one that is not a `.ts` source. A reader could conclude that those references pass through. FR-011 does not require this sentence, and the generator is a repository script that the package does not ship (`files` lists `dist`, `custom-elements.json` and so on, not `scripts`). The omission therefore does not affect consumers, and I do not block on it. The sentence is also not pinned by any test. | Recommended: "A module reference that does not resolve to an existing `.ts` source under `src/` makes the manifest generator fail." The README sentence and the tests can stay as they are. |
| R2.1-02 | note | packages/elements/CHANGELOG.md:8, packages/elements/README.md:3222-3224, packages/elements/test/node/changelog.test.ts:174-187, packages/elements/test/node/readme.test.ts:2216-2229 | These are the files #121 also edits. The overlap is known and recorded in research.md R-08 (lines 149-151). Expect a small textual conflict at the Unreleased list and at the end of both test files. #121's owner resolves it, as planned. | Report it at landing. Nothing to change here. |

No blocking finding.

## Test quality

- **Red evidence.** Red commit bc6d9b9 changes only `test/node/changelog.test.ts` and `test/node/readme.test.ts`. Its 6 assertions fail on the missing wording.
  - Changelog: `expected '' to contain …`. The #27 entry does not exist yet, so the extracted entry is empty.
  - README: `expected '**Manifest.** … ' to contain …`. The paragraph exists but lacks the sentence.

  These are the right reasons: no setup or import error. `tdd-check.json` gives status `pass`, the final tests exit 1 on base and 0 on head 5adcfaa, and there are no problems. The commit after it, 3a2e2fd, only records review files.
- **Not vacuous.**
  - The changelog statements are matched inside the #27 entry alone. The entry is extracted first from the `## Unreleased` section, then from the bold lead that names `#27` to the next bold lead or heading. An entry that is missing, misplaced, or outside Unreleased therefore yields `""` and fails. `(#27, MINOR)` pins the MINOR classification that FR-011 requires.
  - The README statements are matched inside the `**Manifest.**` paragraph alone, up to its first blank line. That proves the sentence is in that paragraph, as FR-011 requires.
  - Each statement is real wording from the green text, compared after `flat` whitespace folding. None was present at base, as the red run shows.
  - There are no conditionals, `skip`, `only` or snapshots.
- **Weakened after red.** `git diff bc6d9b9..HEAD -- packages/elements/test` is empty. Green changed no test.
- **Accuracy against phase 1.**
  - "Every module `path` and module reference … is now the shipped `dist/<name>.js`" matches the generator and the committed manifest. The phase 1 build test pins that every module path and every `{ module }` without `package` starts with `dist/`. `lit` stays a `package` reference, which is not a module path.
  - "Each element has a `custom-element-definition` export for its tag, after the module's other exports" matches FR-004, FR-006 and `manifest.ts:182`.
  - "`dist/<name>.js` element module is imported as `@ocelle/elements/<name>.js`" matches `package.json` `exports` (`./ocelle-*.js` → `./dist/ocelle-*.js`). The phase 1 repository test checks every element path against its export target.
  - The failure sentence is incomplete (R2.1-01).
- **Mutation.** `gate:mutation -- --base c2a9b9c…`: "nothing to mutate: no package or gate source line changed".

## Checks run

All runs used Node v26.13.0 first on PATH, on head 3a2e2fd with a clean worktree apart from this file.

- **Tests and gates:**
  - `vitest run --project elements-node`: 10 files, 1424 tests passed.
  - `gate:lint`: 775 files, no finding.
  - `gate:typecheck`: no type error.
  - `gate:test-lint`: 590 files, no finding.
  - `gate:prefix`: 879 files, no finding.
  - `gate:manifest`: 52 elements, no finding.
  - `gate:sandbox-paths`: no sandbox path.
- **Signoff:**
  - On the branch (`0275440..HEAD`, merge base with origin/main): 48 commits checked, no finding.
  - On the phase (`c2a9b9c..HEAD`): 5 commits checked, no finding.
- **FR-012:** `packages/elements/package.json` and `gates/lib/plant-repo.ts` are unchanged both since the phase base and since the branch's merge base.
- **FR-011:** one Unreleased MINOR entry for #27 (CHANGELOG.md:8-11), and one sentence in the **Manifest** paragraph (README.md:3222-3224) that covers all three required statements.
- **Plants:** `plants.md` has base c2a9b9c…, which equals `base.sha`, and exit 0. `gate:plants -- --affected c2a9b9c… --list` gives `0 of 329 plants selected`, the same as the record.
- **Tasks:** T019-T021 are ticked at tasks.md:71-77, and their work is present.
- **Not run:** visual, axe and CSP. This phase changes no element, story, style or baseline. The full `pnpm test` exceeds my run limit, and the changed tests are all in elements-node.

## Earlier findings

None. This is round 1 of phase 2.
