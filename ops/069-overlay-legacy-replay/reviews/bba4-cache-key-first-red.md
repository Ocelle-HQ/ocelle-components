# Op 069 exact cache-key stock red

On tests-only revision `3ba1c041679fc666f2f49521eab492271b10cf6e`, direct parent `bba4a28db59585c8eebb9ee4ab8c306666359428`, stock Gates collected 53 cases in `gates/test/story-cache.test.ts`. All 51 inherited cases passed. The two new assertions reached their intended stock red at line 335 for the legacy parser fingerprint and line 355 for changed effective support bytes. The native command exited 1, which the wrapper accepted as the exact expected outcome. No cases were skipped, and there were no unrelated errors.

Independent review matched native raw SHA-256 `27577f269df9c1a1764c530c73ba306c1070184a80bb95a117e8343119a34612`, terminal classifier SHA-256 `3bfb4b6bd2f510b335b3c2337f83a2cd10c85220b19de1d8773d0be365fe8d52`, warm frozen offline setup, scoped disk admission, exact live main and PR #139 refs, process drainage, and clean checkout removal. The three prior attempts are retained without stock test results.

This reached stock failure proves the two key distinctions on the current ordinary cache. It supplies no Op 069 integrated phase, shared runner, required CI or landing verdict.
