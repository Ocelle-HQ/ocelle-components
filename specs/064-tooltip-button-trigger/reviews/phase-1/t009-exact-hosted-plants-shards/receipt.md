# T009 exact hosted Plants inventory

GitHub Actions run 47477834407 attempt 1 for PR #145 used synthetic merge `09dd69701fceecfce656c2dfb39c93ad50b09748` with tree `7f328c90868237a11392a23257eb1ef4cfc43f38` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `3d5cb2edf03a760dd177d7b56967af18cc13562d`. The pull request and base identities match the provider run record. The official plan and aggregate logs each show checkout of this synthetic revision.

The official Plants plan job 145541405868 succeeded, all 77 numbered Plants shard jobs succeeded, and the required Plants aggregate job 145548479043 succeeded. The aggregate ran the stock sharded verdict and printed `plants: 331 plants of 18 gates and the registry judged, every plant as expected`. The overall workflow had conclusion `cancelled`; this receipt records the exact completed Plants jobs within it.

A read-only provider artifact inventory returned one unexpired archive per ordinal with unique artifact ID. All 77 original ZIP byte lengths, SHA-256 digests and member CRCs match. Each has one numbered JSON member with its exact ordinal and shard total. Direct reconstruction yields 331 unique Plant identities, all `asExpected: true`, with no skipped or not-run entries and no retained finding lines. The reconstructed rows match the recorded inventory SHA-256 `affacf8b187925d918658f1bf9ed9490cd29d3bd836197ea181b81a56cc24c9e` exactly. The archive retains all 77 original ZIPs, provider run and job records, artifact inventory, plan and aggregate excerpts and the case inventory.

This receipt establishes the complete official hosted sharded Plants inventory on that synthetic merge. It carries no local phase `--affected`, Mutation, or different-candidate result.
