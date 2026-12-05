# PR #147 Code lint fixture correction

The original Code lint job `145518007447` completed with failure on PR head `533c4f8cdda727410762ba3b0e92d2952da0e81a`, run `47470604401` attempt 1. Its decoded log SHA-256 is `0a455daf96d6ba272ac58551aa8a559b3a201c51db0086b368283d18f3c326d1`. The two fixture handlers each had a `require-await` finding and a `no-base-to-string` finding. The original run continued independently. [Original required job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/job/145518007447)

Signed tests-only successor `723c5a3d06ea836e76f4c66a76e3a20158395db6` passes the URL string on a Request and preserves URL and string inputs for the URL constructor. Each mock returns its actual response promise without an artificial await. It modifies only the two fetch test fixtures.

Stock offline setup and the full repository `pnpm run gate:lint` succeeded, checking 826 files with no finding. Code lint stdout SHA-256 is `c8ae7f35624287bdd74e83a89da5fc725cdfe8c22d0f9bb98624f50bf4920104`. All 105 focused tests passed, with raw JSON SHA-256 `c840e3345b1070d8413c09ec5bb5ef62c8254a6c04619c229ad81188827730e6`.

The fresh ordinary Phase 4 canonical replay passed with no resumed lanes. The base reported genuine missing modules (exit 3), the scaffold preserved all 85 reached assertions (exit 1), and the head passed (exit 0). The prior and current scaffold matched on project, file, test, exact assertion text, and occurrence. The raw canonical SHA-256 is `98f8f67d61cdab2378dd4d88337f09e5307e8a36b9848e9ebae08bab3625287d`. These local results leave the original hosted outcome and new required checks as separate evidence. [Canonical replay](tdd-check.json)
