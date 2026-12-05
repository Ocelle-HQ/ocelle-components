# Historical T004 native receipt

Independent review retrieved the original 1,199-byte [artifact 15242246222](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46092973214/artifacts/15242246222) and verified its SHA-256 `10a06fd707c3ae1e18c5fd0014fbdb0cdf3078ae6e46758f6912e071134fc010`. The two member hashes match the [export log](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46093632525).

- `mutation.txt`, SHA-256 `0fe730701dae92b58def2a5b4d7fcb80296bc22eeb3e99bd7dc5ade6851dfbfd`. Stock Mutation recorded zero package or gate source lines changed since the pinned phase base `1451b45ba68a5780693d69935e8a87f9c7419fc6`.
- `tdd-check.json`, SHA-256 `1e407b0de46c4e88609cfe1bcaa0f2b306b67fc52225878563838993926fdc74`. The stock replay passed on `be87fedd` with head exit 0, final tests on base exit 1, no problems, and six expected assertions from red producer `66bcdcac20e1b3bce9e6a233f25bb1080b254616`. The assertions span top-bar unit and built app-shell tests across light, dark and forced colours.

The current candidate still needs fresh Phase 1 replay and current required CI. The PR Mutation base and the pinned Phase 1 replay base are distinct.
