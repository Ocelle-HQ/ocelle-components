---
scope: landing
phase: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: b8969c59182468be74687eb2b03e1aecba5a164a
head: fd33020a9822390ccd891367e59a28a9a2f31425
tdd_check: pass
---

# Landing review, round 1 (PR #128, op 058)

Reviewed the integrated preview at `84dd4c45892516c9d6dd2212657ce5ae9aa9c43e`, tree `0a4ec10a2cb6a8ef7039cd5fab5af1c278397034`. The mechanical merge adds the op summary to the runs index and retains all current main entries. There are no blocking findings. [PR #128](https://github.com/Ocelle-HQ/ocelle-components/pull/128)

## Integrated behavior and evidence

- Both normal shell entry points use the same numeric result channel. A passing test command yields 0, a genuine assertion must yield 1, and preparation or capture failure yields 2 even when setup exits 1 or the captured test would have signaled an assertion. `red.sh` records only tests-only assertion-red commits and leaves the prior ledger intact on invalid evidence. The replay checks the recorded red, final tests over base and over any scaffold separately, and requires a passing head. A raw exit 3 stays invalid in the fallback even with a red scaffold. Normal replay exits 0 with the same numeric lanes and diagnostic status in the printed and saved JSON. The docs state the contract for configured test commands. [Shared runner](../../../../tooling/speckit/extensions/story/scripts/common.sh#L87) · [Red recording](../../../../tooling/speckit/extensions/story/scripts/red.sh#L22) · [Replay verdict](../../../../tooling/speckit/extensions/story/scripts/tdd-check.sh#L37) · [Configuration guidance](../../../../tooling/speckit/README.md#L248)
- All 35 tests in `gates/test/integration/story-redaction.test.ts` passed on the integrated preview (`pnpm exec vitest run --project gates-integration gates/test/integration/story-redaction.test.ts`). The tests exercise both script copies with genuine assertions and a green head, with and without a scaffold. They reject each invalid replay lane independently, cover setup and capture failures, and check the structured entry points and redaction. Both script sets pass `bash -n`. The scripts and story configuration match their mirrored copies byte for byte. The structured runner and evidence implementation match main and retain the classified missing-module exception on base when the scaffold proves an assertion. The integrated diff passes the whitespace check. [Integration tests](../../../../gates/test/integration/story-redaction.test.ts#L223)
- The folded red commit `9f4c9aa3ea31340cb735c6bbe7b7737835392673` changes only the integration test. That test matches the integrated tree byte for byte. The passing post-fold receipt records 16 intended assertion failures at red and another 16 for the final tests on base, exit 1 for both lanes, exit 0 on the replay head `372a4de2684c95b11216a04acc9567d7f495ac62`, an absent scaffold and no problems. The focused fixtures independently exercise scaffold variants. Commits after the replay head add evidence and the run summary. [Post-fold replay](../phase-1/tdd-check.json) · [Phase review](../phase-1/round-1.md)

## Original issue scope

- The existing explicit Sign-off usage and the post-merge range from current main cover the first report. The integrated Sign-off code and CI configuration match main. The triage Git fixture confirms exit 2 for a missing range and exit 0 for the effective post-merge range. [Triage](../../../../triage/058-story-fallback-red-evidence.md)
- The Docker-only affected Plants recipe and receipt identify the phase base, exact command and zero of 326 selected plants. The receipt explicitly records the absence of a Podman comparison. The integrated Plants runner and workflow match main and the required hosted check keeps the full two-engine inventory. [Gate guidance](../../../../gates/README.md#L111) · [Phase receipt](../phase-1/plants.md)
- The historical `plant-repo` cleanup-hook timeout passed on rerun and triage found no current reproduction. The integrated hook and timeout configuration retain main's behavior. The fallback red-evidence defect is covered by the exact checks above. [Triage](../../../../triage/058-story-fallback-red-evidence.md)

Full hosted CI is pending on the final integrated candidate.
