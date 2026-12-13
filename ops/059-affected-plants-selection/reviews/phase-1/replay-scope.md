# Phase 1 local replay scope

The first canonical check tested `9058e13a0d9e58986cc0d380290ef2471b7c744f` over phase base `110917f2e4ab12cfffe6e85923480518a1dd0548`. The signed phase red reproduced eight intended assertions. The final test overlay returned 1 on the base. The head worker defaulted to the full local suite because the test pathspec also sees the new planted test tree. The operator deliberately stopped that worker after 2,170.073 seconds as the host approached its 16 GiB memory limit. The worker returned 143 and the checker recorded `head_exit: 2` and `status: fail`. This left the head result unresolved. [Recorded red](red-phase.log)

The following inventory justifies the regular local scope.

| Runnable suite | Verified role |
| --- | --- |
| `gates/test/integration/plants.test.ts` | Changed tests run the real `plants.ts` CLI against isolated Git roots, including manifest, root Vitest, live registry, affected-execution and verdict controls. |
| `gates/test/plant-runner.test.ts` | Changed tests exercise the pure selector and enumerate the real Plant directories. The partition asserts 48 Visual, 25 Axe and 254 other cases, including the new Unit tests Plant. |
| `gates/test/plants-job.test.ts` | Direct `plants.ts` import exercises whole-job ordering and registry failure controls. |
| `gates/test/plants.test.ts` | Direct `plants.ts` import exercises `--affected`, whole-tree validation, complete reports and the `affected-in-ci` diagnostic. |
| `gates/test/registry.test.ts` | Directly exercises `affectedInCiFindings`, including the actual required plan, shard and verdict workflow input. |

Vitest excludes `gates/plants/**` from repository test discovery. The new fixture is materialized and executed by the ordinary Unit tests Plant. The recorded outer `--affected` run actually judged that Plant and the separate scoped negative controls showed it rejects the original broad selector and an omitted consumer. The contrast and brand robustness suite builds only those two gate trees plus the registry in its own fixture, so it has its separate normal full-suite coverage. [Vitest exclusions](../../../../vitest.config.ts#L130) · [Live partition control](../../../../gates/test/plant-runner.test.ts#L744) · [Placed Plant receipts](plants.md)

The production selector applied to actual Vitest discovery returned exactly the five declared local files, including one `gates-integration` file and four `gates` files. Its base selection still contains the eight originally recorded assertion cases. The renewed exact head result and full required hosted checks are pending. [Declared scope](test-scope.txt) · [Focused verification rules](../../../../tooling/speckit/README.md#focused-phase-verification-and-complete-ci)
