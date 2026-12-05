# Independent PR #145 Chromium list-detail control

PR #145 CI run `47466401713`, attempt 1, planned and ran the in-process file `packages/elements/test/list-detail.test.ts` in the `elements (chromium)` project on shard 1. Both reports name synthetic merge `5064ce6f549ef36e29ea5f91c2c60d332af3d34c`, whose ordered parents are `bba4a28db59585c8eebb9ee4ab8c306666359428` and `bbbec5e8de6f3f070056d8cd54b1d9108b22c1a6`. The inventory job, shard job and required Unit aggregate all succeeded. [Inventory](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145504184198) · [Shard 1](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145504342850) · [Unit aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145514055832)

I independently downloaded both original ZIPs by immutable ID and matched their GitHub API digests and sizes before reading them. The plan and shard (index 1) matched all 67 assigned `(project, file)` identities, with no shard runner errors. The affected file passed all 55 cases, including US3-9 and US3-10, in 28.225 seconds, with zero pending, failed or file errors.

| Member | Artifact ID | ZIP bytes | ZIP SHA-256 | Member SHA-256 |
| --- | ---: | ---: | --- | --- |
| `unit-test-plan.json` | 15909812560 | 5089 | `84ae7ab10ee0ae465ff71fdcebf6d91c7f63a114d1644a46353be0dbfa013f9e` | `70e65db79642427a19bb2e8920d44aa037c711c8dae0ee48105e0a1b24bd5799` |
| `result.json` | 15910561551 | 46835 | `d47b492a238bc66d413db8f5562dea0c6e89c1a291a7c2dc7639b9819a47ad1d` | `da2cfe9b2f1d6c4c1b40e218a18bcea16e327bd70de6acc7b238e7dc53f6109d` |

This is one additional hosted passing control on its exact revision. It provides no recurrence, worker attribution or explanation of the historical 18-passed and 37-pending interruption. The approved bounded diagnostic and T002–T004 remain open. [Historical diagnosis and current diagnostic scope](follow-up-diagnosis.md)
