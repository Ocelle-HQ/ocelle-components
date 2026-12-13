# Verification — Pre-release Dependabot dispositions

## Local and independent review

- The phase replay reports the intended regression failure on the old resolution and a pass on the updated lockfile. The replay passed again after the phase history fold.
- Frozen install, Pins, typecheck, lint and test lint passed. The seven mutation integration cases passed.
- The production graph excludes both affected packages. Independent package builds confirmed identical extracted payloads for all three packages.
- The local affected Plants inventory selects all 326 entries. The standing CI-first workflow leaves the full verdict to hosted CI.

## Hosted candidate

- [ ] Match the CI run to the final head and synthetic merge on [PR #123](https://github.com/Ocelle-HQ/ocelle-components/pull/123).
- [ ] Verify all named required checks, including Install and pins, Unit tests, Sign-off and Plants. A missing or skipped check does not count as green.
- [ ] Confirm the alert dispositions again on the eventual integrated release candidate before tagging.

## Landing correction

- Round 2 independently verified the correction to `minimatch@11.0.9`. The retained red test fails on `11.0.1`, and replay passes after the update.
- The prerelease disposition records the npm advisory delta. The corrected lockfile introduces no npm advisory ID relative to main and includes no advisory for either affected package.
- The [corrected implementation run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47243138566) belongs to the previous main base. The final integrated candidate requires its own required checks.
- SonarCloud passed the corrected implementation head. The [SonarCloud report](https://github.com/Ocelle-HQ/ocelle-components/pull/123#issuecomment-7397803439) lists two new dependency risks. The detail endpoint was unavailable from this environment, so their identities are unverified.
