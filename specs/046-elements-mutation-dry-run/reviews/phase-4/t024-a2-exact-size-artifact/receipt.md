# T024 A2 focused stock receipt ZIP boundary

The normal Gates test project ran the one Actions test file on private candidate `ff85c561dcadc90aaa6da6cfc3d3cda8c63e882e`, tree `a18ce00ec7140a3475ead9f08a32aa87acec829b`, direct child of public pull request head `0591b9907fe95f6bbc775ced512cf463ec62bdc2`. The admitted launcher digest was `90f7bb0ddbce0d55393945b939b6c3ec9e494a01075a65ad9b45e5166c12c7d0`. Public synthetic merge `46f6eb24efff163105dfd3d25bcf6f82bf9fb3c2` had ordered parents main `bba4a28db59585c8eebb9ee4ab8c306666359428` and the pull request head.

All 73 cases passed. The full title multiset equals the prior exact 72-case run plus “collects a valid receipt ZIP at the inclusive archive size limit”. The new case uses a well-formed in-memory stored receipt ZIP at exactly 2 MiB. It verifies the returned pinned receipt and digest and the final provider run refresh. Code lint and Test lint both exited zero with zero diagnostics for the selected files.

Both raw manifests verified. Before and after input hashes, public refs, and offline package metadata matched. The actual sparse paths matched the planned set. The supervised process drained, the only registered checkout was the private one, and temporary checkout and runtime were removed. The canonical phase gate, fresh required CI and independent landing review remain pending.
