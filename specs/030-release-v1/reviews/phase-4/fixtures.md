# Recorded registry fixtures of phase 4 (T049)

Recorded on 2026-11-30 from the public npm registry, read only, with no credential: the npm user configuration was
an empty file and `HOME` was a fresh empty directory. Sigstore's TUF host was allowed by the operator for this
recording (`operator-sigstore-decision.md`). The files are under `gates/test/fixtures/install-check/registry/`. They
are third-party assets that ship in no package, and `THIRD_PARTY_NOTICES` lists them (operator decision A1, research
R-11, T055).

## The two reference packages

Both are widely used, long-stable packages under a permissive OSI licence.

- **withProvenance: `semver@7.7.2`** (npm/node-semver, ISC). It has a registry signature and a SLSA provenance v1
  attestation published from GitHub Actions.
- **withoutProvenance: `lodash@4.17.21`** (lodash, MIT). It has a registry signature and no attestation. It was
  published in 2021, before npm provenance existed.

How they were verified:

1. `GET https://registry.npmjs.org/-/npm/v1/attestations/semver@7.7.2` answered 200 with two attestations:
   `https://github.com/npm/attestation/tree/main/specs/publish/v0.1` and `https://slsa.dev/provenance/v1`. The
   provenance statement's payload (base64 in `bundle.dsseEnvelope.payload`) was decoded:
   - its subject is `pkg:npm/semver@7.7.2`;
   - `predicate.buildDefinition.externalParameters.workflow` is `{ repository: https://github.com/npm/node-semver,
     path: .github/workflows/release.yml, ref: refs/heads/main }`;
   - `resolvedDependencies[0].digest.gitCommit` is `281055e7716ef0415a8826972471331989ede58c`.

   These four values are the `withProvenance` entry of `provenance-reference.json` (the repository as `owner/repo`).
2. `GET https://registry.npmjs.org/-/npm/v1/attestations/lodash@4.17.21` answered 404 with `{"error":"Not found"}`.
   `npm view lodash@4.17.21 dist` shows `signatures` and no `attestations` field.
3. Both packages' `dist.signatures` were checked with Node's `crypto.verify` (ECDSA P-256, SHA-256) over
   `<name>@<version>:<integrity>`, against the keys of `https://registry.npmjs.org/-/npm/v1/keys`, and both verify:
   - semver uses key `SHA256:DhQ8wR5APBvFHLF/+Tc+AYvPOdTpcIDqOhxsBHRwC7U`;
   - lodash uses key `SHA256:jl3bwswu80PjjokCgh0o2w5c2U4LhQAE57gj9cz1kzA`. That key expired on 2025-01-29, after the
     2021 publish.
4. `npm audit signatures` (npm 10.9.9, through Sigstore's TUF root) on a fresh project holding exactly
   `semver@7.7.2` and `lodash@4.17.21` printed "2 packages have verified registry signatures" and "1 package has a
   verified attestation", exit 0. That is `audit-signatures-pass.json` in its `--json` form.

## Per fixture file

| File | Package | Version | Source URL | Fetched | Licence |
|---|---|---|---|---|---|
| `semver-7.7.2.view.json` | semver | 7.7.2 | https://registry.npmjs.org/semver (`npm view semver@7.7.2 name version license dist --json`) | 2026-11-30 | ISC |
| `semver-7.7.2.attestations.json` | semver | 7.7.2 | https://registry.npmjs.org/-/npm/v1/attestations/semver@7.7.2 (HTTP 200; JSON re-indented, values unchanged) | 2026-11-30 | ISC |
| `lodash-4.17.21.view.json` | lodash | 4.17.21 | https://registry.npmjs.org/lodash (`npm view lodash@4.17.21 name version license dist --json`) | 2026-11-30 | MIT |
| `lodash-4.17.21.attestations.404.json` | lodash | 4.17.21 | https://registry.npmjs.org/-/npm/v1/attestations/lodash@4.17.21 (HTTP 404, body as received) | 2026-11-30 | MIT |
| `audit-signatures-pass.json` | semver, lodash | 7.7.2, 4.17.21 | `npm audit signatures --json` against https://registry.npmjs.org/ | 2026-11-30 | ISC, MIT |
| `audit-signatures-fail.json` | lodash | 4.17.21 | `npm audit signatures --json` against a local stub registry serving a tampered signature (below) | 2026-11-30 | MIT |

The `npm view` fixtures are limited to the fields `name`, `version`, `license` and `dist`. The full packument carries
the maintainers' e-mail addresses, which are personal data, and the constitution forbids personal data in fixtures.
No fixture holds an e-mail address, a credential-shaped value or a sandbox path. Each was checked against the
release-readiness secret rules and the sandbox-path rule.

## The failing audit is deliberately tampered

The public registry serves no package with an invalid signature, so the failing audit comes from a deliberately
tampered input, as the operator decided. The recording used a local stub registry, a Node `http` server on
`127.0.0.1` port 47913, which served:

- `/-/npm/v1/keys`: the registry's real keys response, fetched from https://registry.npmjs.org/-/npm/v1/keys the
  same day;
- `/lodash`: a packument with the one version `4.17.21`, whose `dist` is the real one (integrity, shasum and keyid
  unchanged, `npm-signature` dropped). The one change is the 21st character of `dist.signatures[0].sig`: `l` became
  `A`, so `...EBNlfNW...` became `...EBNAfNW...`;
- `/lodash/-/lodash-4.17.21.tgz`: the real tarball, downloaded from the registry.

In a fresh project, `npm install --registry http://127.0.0.1:47913/ --ignore-scripts lodash@4.17.21` succeeded. Then
`npm audit signatures --json --registry http://127.0.0.1:47913/` exited 1 with one `invalid` entry, code
`EINTEGRITYSIGNATURE`, naming the tampered signature. npm found no TUF target for the stub host and fell back to the
stub's keys endpoint (npm `lib/utils/verify-signatures.js`, `setKeys`). So the real registry key judged the tampered
signature, and the output is npm's own, unedited. The `registry` and `resolved` values in the file name the stub's
loopback address.
