# Feature Specification — Merge-safe run-summary publication

## User story 1 — Publish independent runs

As a maintainer completing a mission or op, I can publish its signed run summary alongside other runs so that a catalog conflict does not block pull-request CI.

**P1 · Independent test** — Start a mission and an op at the same commit, publish from each using the normal summary command, and merge their commits with Git.

1. **Given** independent branches whose summaries would be inserted next to each other in the old sorted catalog, **when** each runs `summary.sh --commit` and Git merges the branches, **then** the merge succeeds and contains both signed summary publications.
2. **Given** a run with a review and a TDD result, **when** a reader opens its summary after the merge, **then** the phase row, TDD status and review links agree with the source files.
3. **Given** existing summary links and recorded evidence, **when** the new publication path is used, **then** the saved summaries stay valid and readers can find newly published summaries through the existing catalog location.

## Requirements

- **FR-001** Both copies of `summary.sh` must save only the current run's existing `runs/<feature>.md` path and continue reporting the file and phase count in JSON. The `op-` prefix continues to distinguish ops from missions.
- **FR-002** `--commit` must sign off a commit containing only the current run summary. Without that flag the same file is available without a commit.
- **FR-003** Provide a stable entry point to browse the per-run files from the flow bundle and from the former generated catalog. Existing per-run URLs and the review evidence they link to remain valid.
- **FR-004** Verify the first ordinary required CI run for the scoped pull request and keep the existing fold and landing policies. Issue #27 and release mission 030 are outside the scope of this op.
