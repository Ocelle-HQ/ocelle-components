# Main integration of the anchored popover pilot

The [pilot evidence](https://github.com/Ocelle-HQ/ocelle-components/tree/ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db/specs/036-anchored-popover/reviews) and its history map apply to the original branch at `ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db`. The archive branch is `archive/036-anchored-popover-pilot-audited-ee6c3ae4`. Its three approvals, browser runs and historical failing tests remain available there.

The integration uses a second test-first series based on `00e8b860241994bb801b382bb45b1a931df6b295`. This keeps the original commits reachable when the two branches join. Use the phase directories here for new proofs and the linked archive for original proofs. In phase 1 the inert scaffold now exposes tag metadata so the generator can validate the exported definition. The tests use the current shipped paths and counts. The cancellation retry keeps its original fix-3 label. The [historical fix-2](https://github.com/Ocelle-HQ/ocelle-components/commit/71227e8965e93d05895e7b3ef8a55ab49d524149) already passes on main. Both the 45-minute configuration and its test stay exactly as supplied by main. No failing result is claimed for that assertion on this integration.

## Tooling audit

The original pilot used `e7658048a82d24714f8e395d814a396d2db9e0d2`. The CI changes include an optional text rasterization observation and updated element shard budgets. Mutation still provides the grouped and related shadow switches. The observer and mutation runner changed, so the pilot comparison remains historical. This integration uses fresh required checks.

| Input | Pilot blob | Main blob |
| --- | --- | --- |
| `.github/workflows/ci.yml` | `6eb0ec30c806e0c7d578c70cbc8beff48e8af534` | `ca6d20036f6bc61ba3f4116f68574796dfbebf52` |
| `.github/actions/setup/action.yml` | `3c8211a282364e46895d9bdc0d173f85402fddbf` | `3c8211a282364e46895d9bdc0d173f85402fddbf` |
| `tooling/speckit/bin/record-visual-runtime.ts` | `647183c3be8748956dae31357b7268be5503bf8c` | `647183c3be8748956dae31357b7268be5503bf8c` |
| `.github/workflows/evidence-reuse-shadow.yml` | `21a30737ac98da27acd8c40abd935c4671be7354` | `21a30737ac98da27acd8c40abd935c4671be7354` |
| `tooling/speckit/bin/evidence-reuse-observe.ts` | `2c7c7e2baf3b93c2e1904db11eb465b2e56fe7cf` | `9ab8e2df23fe8c57099661b2d1eead6d77183211` |
| `.github/workflows/visual-capture.yml` | `b56aa8fa5d034bd48de42bd3fd2eba82d6cbd79c` | `b56aa8fa5d034bd48de42bd3fd2eba82d6cbd79c` |
| `gates/bin/baselines.ts` | `fc9d25d7a99e5b8215e94b9d4104eaeff14ca986` | `fc9d25d7a99e5b8215e94b9d4104eaeff14ca986` |
| `gates/bin/mutation.ts` | `db2f92fc726b1261db30f7ef01efc6188ef2ee6d` | `9a446d3bab8ad2559d50430758f267c50fb05899` |
| `stryker.config.json` | `2f6f996156757d28df82bd9c2f504acdb7c4cc73` | `2f6f996156757d28df82bd9c2f504acdb7c4cc73` |
| `stryker.elements.config.json` | `79d226990b2f8e890e1709c11dd06bc16ad5667b` | `f1a52542503f80fbe36da9271db6b1ebb7846957` |
| `.node-version` | `1dda03ddb06ad1c7da5b913539290187eb7fc5aa` | `1dda03ddb06ad1c7da5b913539290187eb7fc5aa` |
| `package.json` | `52a8c80dd778f714f3978a49ec9cd070882d513b` | `52a8c80dd778f714f3978a49ec9cd070882d513b` |
| `pnpm-lock.yaml` | `023d382918ffc7c3f093db424bafc986574d3243` | `7b883ac9dbdd3866f907a7102f401575bb1f1a69` |
| `storybook/visual/container.json` | `4a0bfa4163abe3246b66b5c4bd2bb1631ca94854` | `4a0bfa4163abe3246b66b5c4bd2bb1631ca94854` |
