# Pre-release Dependabot dispositions

The pinned workspace now resolves `qs@6.16.1` and `minimatch@11.0.1`. Both packages are transitive dependencies of the root development toolchain. The production lockfile graph and the three package archives exclude them.

| Alert | Disposition | Development path and reachability |
| --- | --- | --- |
| [Dependabot #1](https://github.com/Ocelle-HQ/ocelle-components/security/dependabot/1) | Fixed in this lockfile by `qs@6.16.1`, which also covers #4. The base resolved `6.15.1`. | Stryker's npm initializer uses `typed-rest-client@2.3.1`. The client defaults to repeat-format serialization and the repository's mutation gate does not run the initializer. |
| [Dependabot #4](https://github.com/Ocelle-HQ/ocelle-components/security/dependabot/4) | Fixed in this lockfile by `qs@6.16.1`. | Same development-only path. The initializer is outside the package build, browser bundle and normal mutation flow. |
| [Dependabot #5](https://github.com/Ocelle-HQ/ocelle-components/security/dependabot/5) | Fixed in this lockfile by `minimatch@11.0.1`. The base resolved `10.2.6`. | ESLint 10.13.0, ESLint config-array 0.23.5, TypeScript ESLint typescript-estree 8.72.0 and 8.72.1, and Stryker core 10.1.1. The inspected callers use their default optimization level and take patterns from repository configuration or CLI inputs. |

The overrides name each requesting parent and version. Keep them until those parents resolve to patched versions without an override. The minimatch update crosses a major-version boundary, so the preflight compared the repository's lint and mutation behavior before adopting it. The lockfile changes cover the patched packages, their dependency edges, and the matcher dependency introduced by minimatch 11.

## Verification

- Compared with phase base `be0a842e8d04066f01d2e3d778c1081312b53db2` using Node 26.13.0 and pnpm 12.16.1. The candidate lockfile blob is `07d8380e4c97a049fe3067461177ca7a9d70881d`. A second regeneration matched the scratch preflight lockfile byte for byte.
- `pnpm install --frozen-lockfile` and `pnpm run gate:pins` passed. The phase resolution test failed on the affected baseline versions and passed with the fixed lockfile.
- Code lint passed on 774 base files and 775 candidate files. Test lint passed on 590 candidate files. Typecheck reported no errors.
- The gates unit project passed all 3,220 tests across 82 files.
- All seven mutation integration tests passed on the base, the scratch preflight and the candidate. The assertions cover a passing selection, a seeded NoCoverage finding and a blocking unread-file error.
- `pnpm why --lockfile-only --recursive --json qs minimatch` reported only the patched versions. `pnpm list --lockfile-only --recursive --prod --depth Infinity --json` reported neither package in the production graph.
- `pnpm --filter "./packages/*" -r build` and all three pack commands passed. The extracted archives matched the base payloads byte for byte. Tokens contained 20 entries, styles 8, and elements 264. No packed manifest added either dependency or a bundled dependency, and the built outputs contained no matching bundled module references.

## Release integration

After integrating this op into the v1.0.0 release candidate for #11, rerun the production lockfile graph, package-only build and release pack verification against that exact revision. Confirm the three GitHub alert states after Dependabot scans the integrated default branch. The current integration returned HTTP 403 for the alerts API, so this record verifies the resolution and exposure from the lockfile and supplied alert details.
