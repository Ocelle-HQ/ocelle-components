# PR #148 uploader grammar stock witnesses

The exact test-only candidate `cd612b2c02f9d7d4c82622f0ce6ffe1c4e35cf28` ran all six named uploader grammar cases in the stock gates project. The file collected 84 cases and reported six passes, 78 skips, and zero failures or errors. The cases include both terminal and digest record anchors, the boundary at the next action, and an equal-timestamp positive control.

The independent reviewer matched source bytes, complete native names, actual selection, raw logs, suspended-process drainage, clean checkout removal, and the exact main and PR #148 refs. The raw report SHA-256 is `39c61fb0becc8918cd618b8c507ccd914408029f873c383b7a62169afa63422a`; the private verification record SHA-256 is `71eb00b10db048261490f6a1e53d82feb67b03c7324a29b7881154a9523b86c7`.

Two earlier attempts remain archived locally. One selected no tests because its selector did not match the collected names. The other stopped before testing on an undefined launcher variable. The corrected run supplies the stock control for this group of tests. Independent source substitutions and required Mutation remain pending.
