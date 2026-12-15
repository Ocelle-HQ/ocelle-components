---
scope: landing
phase: landing
round: 1
verdict: changes_requested
base: 0275440b71e11ed0245c11ebb6404760f365aa60
head: 5f7649ddc0f48c3cdfc91f69acddd3183c933946
tested_merge: 432b1ee8d76f25ae86445ad4d936bdc6da52ac15
tree: 26ca86623e0771dfad98817977a5de8d9d6a21f3
---

# Landing second opinion on PR #123

The synthetic merge has the recorded base and PR head as its parents. Its tree matches the reviewed branch. The integrated diff contains scoped development overrides, a regression test, and op records. [PR #123](https://github.com/Ocelle-HQ/ocelle-components/pull/123)

## Findings

- **L1-01, blocking.** The five parent overrides select `minimatch@11.0.1`, which resolves the original alert and introduces a high-severity advisory absent from the base `10.2.6` resolution. It also retains a moderate minimatch advisory that already affects the base. Both appeared in the independent npm audit and GitHub advisory queries. `11.0.9` clears both ranges, supports the pinned Node and has been published since November 16. The latest `11.0.10` was published November 30 and is below the seven-day release-age floor. Add a test-first witness that the current lockfile fails and a policy-eligible patched resolution passes. Update the overrides, lockfile and disposition. Repeat the focused compatibility, production dependency graph and package checks. [Overrides](../../../../pnpm-workspace.yaml#L22) · [High advisory](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) · [Moderate advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4) · [Registry metadata](https://registry.npmjs.org/minimatch)
- **L1-02, note.** SonarCloud's initial PR comment reports three new dependency risks and a passing Quality Gate. The comment supplies no package or advisory identifiers, and its linked details and API returned HTTP 403. The independently available advisory sources establish the minimatch findings above. They do not establish the third Sonar risk's identity. Check the refreshed report on the corrected head. [SonarCloud result](https://github.com/Ocelle-HQ/ocelle-components/pull/123#issuecomment-7397523982)

## Verification

- Frozen offline install, Pins and the focused regression test passed under Node 26.13.0 and pnpm 12.16.1. The expected resolution assertion failed on the old lockfile in the signed test-only red commit. The test file is unchanged from that commit. The post-fold replay records exact base exit 1 and head exit 0. [Test](../../../../gates/test/release-dependabot.test.ts) · [Replay](../phase-1/tdd-check.json)
- Independent lockfile graph queries found the five expected development parents for minimatch and `typed-rest-client@2.3.1` for qs. Neither affected package appears through a production or optional dependency edge. The base and reviewed package archives match byte for byte with 264 elements, 8 styles and 20 tokens entries. The packed manifests contain neither dependency and declare no bundled dependencies. Public package files, release workflows, gate boundaries and exit conventions are unchanged. [Disposition](../../disposition.md) · [Phase review](../phase-1/round-1.md)
- A separate lockfile-only preflight resolved `minimatch@11.0.9` and `qs@6.16.1` with the existing release-age settings. Its npm advisory set contains only the baseline `cross-spawn@7.0.6` and `ws@8.22.0` findings. GitHub reports no matching advisories for the proposed minimatch and qs versions or the introduced `@isaacs/nonrecursive-glob-match@1.1.0` package. The preflight verifies the advisory delta. The actual folded candidate still needs compatibility checks and hosted CI. [Baseline cross-spawn advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) · [Baseline ws advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)
- The available CI run is in progress on earlier head `e90391d9`. The reviewed head has no required CI verdict. The final head and synthetic merge still need every required check, including Plants. [Earlier CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47240836044) · [Verification checklist](../../verification.md)
