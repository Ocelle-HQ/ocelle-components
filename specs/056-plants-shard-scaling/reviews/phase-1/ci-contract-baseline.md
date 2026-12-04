# Phase 1 CI contract baseline

The phase integration owner owns the shared live structural verdict and ordinary observation path for T006. The T002–T004 workers each own only their listed new test file. Publish their results against one signed phase pin and reconcile this receipt before any later shared-file handoff.

The approved plan cited #32/#28 review reference `31c7856b21f44764716ba698c3ce99f3a4fb5617`. The superseding independent phase and landing approvals are `85ed57dc4ecb6517982ea2c90897de283996e394` and `0bb442e46c4493aacde9c38cf0e52b5d0290346d`. The approved publication `c5ac728b8de63188f91be9bb671797cd99151f30` incorporates both. GitHub's tested revision `efe0d6216bcadec4c0c1c262cff76fb3f60c45e4` had ordered parents `715cfec2a5b5ba1508dd53a670e12daa6984867e` and that publication, and tree `8d1e3700afb11c35bbc0cb804cadf67e062e1c88`. The Unit plan identified the same tested revision. Required hosted CI for the separate PR remains due. [PR #131](https://github.com/Ocelle-HQ/ocelle-components/pull/131) · [Integration run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47269581435)

This mission's existing branch lineage starts from main `81f6b5ea41140459dbf8622bbf8c4b4e13372678`. The signed replay `3eceff4bb91647985db022b0fd0a317b843ffaa7` applies the 27 gate, fixture and contract paths changed from `715cfec2` to `c5ac728b`. Twenty-six match the reviewed Git blobs exactly. The README keeps the reviewed contract changes and the mission base's independent Docker-only paragraph. The live workflow and registry match the reviewed candidate byte for byte. The subsequent main change from `715cfec2` to `8f9f306d` changed none of these shared gate, workflow or foundation paths. The later #131 integration replay also passed on `8f9f306d`; check the future landed tree again before switching the required route.

| Component | Replayed Git blob |
|---|---|
| `gates/gates.json` | `1f647160645a981036b275d96e78df1a28783c7d` |
| `.github/workflows/ci.yml` | `6eb0ec30c806e0c7d578c70cbc8beff48e8af534` |
| `specs/001-repository-foundation/contracts/ci-checks.md` | `da784b9722b5a56361658d12c6f29b6221f98bdd` |
| `gates/lib/ci-checks-contract.ts` | `d6a42afc23ee8384022a19d34f8a944dfc4ec120` |
| `gates/test/fixtures/registry/ci.yml` | `227bf883b67c466e0e46005396b117d14e98cb83` |
| `gates/test/fixtures/registry/ci-checks.md` | `78beae2d500230b9464821242e2aa899e05634ae` |
| `gates/bin/plants.ts` | `a6bfa43ad38062e962974347ac64f4c4b41cd4e3` |
| `gates/lib/plant-runner.ts` | `16e8762e35414bea9497e98e25e5968ede478ae9` |

The current workflow invokes ordinary `pnpm run gate:plants -- --plan`, `pnpm run gate:plants -- --shard "$SHARD"`, and `pnpm run gate:plants -- --verdict` for preparation, shard execution and the single required result. The ordinary independent test exercises the same verdict entry and reads the live fixture contract. The native plan printed IDs 1 through 77. The focused Unit files passed all 60 parser and registry cases. The ordinary integration selection passed all 25 verdict cases, including matching, comment/link and optional-pipe controls, hidden inventory and covered drift, unreadable live contract, and malformed or missing shard evidence. The eight unselected cases belong to other CLI modes. Later T004 covers the actual native Visual and Axe shard work and T006 must retain the legacy result format.
