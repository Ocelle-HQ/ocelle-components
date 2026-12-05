# PR #142 exact Chromium control

GitHub Actions run 47526992214 attempt 1 checked out `723d5c2f3e72fa9e5778688fe9f47d962958e9e6` with ordered parents `bba4a28d` and PR head `c5f593a1`. The [unit shard job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47526992214/job/145695756930) identified that checkout in its log. GitHub subsequently published the same tree `37d28b4da16f8eb4257473a5b2f88aa2605e5e32` on main as squash commit `a67dcbe9ee18c51379820acb6bb32490f14ae07c`.

The official plan artifact 15936130000 and shard 2 artifact 15936293644 both carry revision `723d5c2f3e72fa9e5778688fe9f47d962958e9e6`. Their ZIP SHA-256 hashes are respectively `70975e767392a8d2f03ed33190236fa309f77673d096572186e7490ea3173d93` and `b0e536a86496af813f0dafea030ae8c9fc5dfbecd9c2770583426b3d5f08ae37`.

Shard 2 passed all 69 planned project and file pairs. The reported inventory matched the plan exactly, with no duplicates or runner errors. `elements (chromium) / packages/elements/test/list-detail.test.ts` passed all 55 tests in 28.188 seconds without a file error. The historical failure used a different shard workload. Its underlying browser or worker rejection remains unobserved, and issue #97 stays open.
