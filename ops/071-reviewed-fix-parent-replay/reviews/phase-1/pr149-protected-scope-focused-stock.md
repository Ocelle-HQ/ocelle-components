# T004 protected-scope focused Gates and scoped lint

Stock `gate:unit-tests` passed all eight exact cases in `gates/test/story-replay-admission.test.ts` at `b1ae279ef0c6a54fe313b9283436a33f7dce0d4c`. The untracked protected-scope case verified the stock NUL-record rejection after the test expectation was corrected. The tracking-ref case and six retained checks also passed. The native inventory matched the committed test names and contained no skips or errors.

Both scoped Code lint and Test lint passed for the same file with zero findings or warnings. The wrapper exited zero. Independent review verified offline setup, matching live refs and worktree registrations before and after the run, descendant drain, and cleanup. The [receipt](pr149-protected-scope-focused-stock.json) includes the initial inputs, exact inventory, scoped lint outcomes, and private raw SHA-256 digests.

Fresh canonical replay and required hosted checks remain separate. The published PR head during focused validation was `00eff2a8fb3776cd62d7101d3221dc53d96c55b2`.
