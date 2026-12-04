# Pre-release Dependabot dispositions

The pinned workspace now resolves `qs@6.16.1` and `minimatch@11.0.9`. Both packages are transitive dependencies of the root development toolchain. The production lockfile graph and the three package archives exclude them.

| Alert | Disposition | Development path and reachability |
| --- | --- | --- |
| [Dependabot #1](https://github.com/Ocelle-HQ/ocelle-components/security/dependabot/1) | Fixed in this lockfile by `qs@6.16.1`, which also covers #4. The base resolved `6.15.1`. | Stryker's npm initializer uses `typed-rest-client@2.3.1`. The client defaults to repeat-format serialization and the repository's mutation gate does not run the initializer. |
| [Dependabot #4](https://github.com/Ocelle-HQ/ocelle-components/security/dependabot/4) | Fixed in this lockfile by `qs@6.16.1`. | Same development-only path. The initializer is outside the package build, browser bundle and normal mutation flow. |
| [Dependabot #5](https://github.com/Ocelle-HQ/ocelle-components/security/dependabot/5) | Fixed in this lockfile by `minimatch@11.0.9`. The base resolved `10.2.6`. | ESLint 10.13.0, ESLint config-array 0.23.5, TypeScript ESLint typescript-estree 8.72.0 and 8.72.1, and Stryker core 10.1.1. The inspected callers use their default optimization level and take patterns from repository configuration or CLI inputs. |

The overrides name each requesting parent and version. Keep them until those parents resolve to patched versions without an override. The minimatch update crosses a major-version boundary, so the preflight compared the repository's lint and mutation behavior before adopting it. The lockfile changes cover the patched packages, their dependency edges, and the matcher dependency introduced by minimatch 11.

## npm advisory comparison

Queried the npm advisory service with `pnpm audit --json` on 2026-12-04. Compared the lockfiles at main `0275440b`, the pre-fix landing branch `f0433682` and candidate blob `7b883ac9dbdd3866f907a7102f401575bb1f1a69`. Each query exited 1 with structured findings. The candidate has no finding for either alert dependency and introduces no advisory relative to main.

| Finding | Main lockfile | Pre-fix lockfile | Candidate lockfile |
| --- | --- | --- | --- |
| qs moderate [GHSA-q8mj-m7cp-5q26](https://github.com/advisories/GHSA-q8mj-m7cp-5q26), [GHSA-x5fp-wj9c-mxmx](https://github.com/advisories/GHSA-x5fp-wj9c-mxmx), [GHSA-4mjr-xmp4-gh2g](https://github.com/advisories/GHSA-4mjr-xmp4-gh2g) and [GHSA-6pq8-jhm2-2vcw](https://github.com/advisories/GHSA-6pq8-jhm2-2vcw) | 6.15.1 | Fixed | Fixed |
| minimatch moderate [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | 10.2.6 | Fixed | Fixed |
| minimatch high [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) | Absent | 11.0.1 | Fixed |
| minimatch moderate [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | 10.2.6 | 11.0.1 | Fixed |
| cross-spawn critical [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) and ws high [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) | 7.0.6 and 8.22.0 | Same | Same, outside #113 |

Version `11.0.9` was published November 16 and supports the pinned Node 26.13.0. Version `11.0.10` was published November 30 and was below the seven-day release-age minimum on the comparison date. [Registry metadata](https://registry.npmjs.org/minimatch)

## Verification

- Compared with phase base `be0a842e8d04066f01d2e3d778c1081312b53db2` using Node 26.13.0 and pnpm 12.16.1. The candidate lockfile blob is `7b883ac9dbdd3866f907a7102f401575bb1f1a69`. Pinned pnpm regenerated it with the existing supply-chain settings.
- `pnpm install --frozen-lockfile` and `pnpm run gate:pins` passed. The phase test failed on the baseline versions. The round 2 regression failed on `11.0.1` and passed when the candidate resolved `11.0.9` and `qs@6.16.1`.
- Code lint passed on 774 base files and 775 candidate files. Test lint passed on 590 candidate files. Typecheck reported no errors.
- The initial candidate passed all 3,220 gates unit tests across 82 files. The corrected candidate reran the focused resolution test.
- All seven mutation integration tests passed on the base, the initial compatibility preflight and the corrected candidate. The assertions cover a passing selection, a seeded NoCoverage finding and a blocking unread-file error.
- `pnpm why --lockfile-only --recursive --json qs minimatch` reported only the patched versions. `pnpm list --lockfile-only --recursive --prod --depth Infinity --json` reported neither package in the production graph.
- `pnpm --filter "./packages/*" -r build` and all three pack commands passed. The extracted archives matched the base payloads byte for byte. Tokens contained 20 entries, styles 8, and elements 264. No packed manifest added either dependency or a bundled dependency, and the built outputs contained no matching bundled module references.

## Release integration

After integrating this op into the v1.0.0 release candidate for #11, rerun the production lockfile graph, package-only build and release pack verification against that exact revision. Confirm the three GitHub alert states after Dependabot scans the integrated default branch. Complete hosted checks and a refreshed SonarCloud report are required on the corrected PR head. The current integration returned HTTP 403 for the alerts API, so this record verifies the resolution and exposure from the lockfile and supplied alert details.
