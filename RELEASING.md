# Releasing

This is the operator's script for a release of `@ocelle/tokens`, `@ocelle/styles` and `@ocelle/elements`. The three
packages share one version and are released together, from one `v<version>` tag on a commit of `main`. The design
and its reasons are in `specs/030-release-v1/` (research R-01, R-10, R-15 and R-16).

## Who does what

The release workflow, `.github/workflows/release.yml`, does the building, checking, packing and publishing. It runs
only on a pushed `v*` tag. It publishes through npm trusted publishing: the workflow's own OIDC identity, with
provenance. No publish token is stored anywhere: not in the repository, not in CI secrets, not in the `npm-publish`
environment.

Every step marked **Operator only** below is taken by the operator, with the operator's own GitHub and npm accounts.
No agent takes one, and no workflow takes one on the operator's behalf. Agents write the pull requests the procedure
names (the pre-tag pull request, a version-bump pull request); the operator merges them.

The GitHub identity agents use is not the operator's account, is not a required reviewer of the `npm-publish`
environment and is not on the bypass list of the `v*` tag ruleset. The bypass list is the Repository admin role
only, and the operator is the repository's only admin: the agents' GitHub identity holds no admin role on the
repository and is not an owner of the organisation (an organisation owner holds admin access to every repository),
and no GitHub App installed on the repository has write access to its "Administration" permission. These two GitHub
settings are the barrier between an agent and a release: an agent cannot push a `v*` tag, and cannot approve the
deployment that publishes. O4 and O5 record how the operator confirms it, and O8 re-confirms it.

## Readiness check

Every pull request runs the required check **Release readiness** (`pnpm run gate:release-readiness`): the 17 rows of
the gap table of #1 met with evidence, no secret in the history, one shared version, and dated changelog entries
that name every element and token. On the commit to be tagged, the operator also runs it with the tag:

```sh
pnpm run gate:release-readiness -- --tag v1.0.0
```

It must print `ready (17/17 rows, 0 secrets, version 1.0.0)` and exit 0. The release workflow runs the same check
again on the tagged commit.

## Operator-only steps

O1 to O8, in this order. Each names where it is done, the exact values, when, and how the operator confirms it.
GitHub's and npm's labels are quoted as they were when this was written; if a label has changed, the operator uses
the setting it names and notes the new label in the release issue (#11).

### O1. Claim the npm org `ocelle`

**Operator only.** The scope `@ocelle` belongs to the npm organisation `ocelle`, owned by the operator's npm account.

**Where:** npmjs.com, the operator's account, "Add Organization".

**When:** before anything is published.

**Confirm:** Done: the operator claimed the npm org `ocelle` before triage. Before the release, the operator checks
that the organisation's page lists the operator's account as its owner.

### O2. Private vulnerability reporting on

**Operator only.** GitHub private vulnerability reporting is the only reporting channel `SECURITY.md` names.

**Where:** the repository's Settings, "Advanced Security" (formerly "Code security"), "Private vulnerability
reporting": enabled.

**When:** done since op 023 (operator decision Q3 (a)); re-confirmed before the tag.

**Confirm:** the repository's Security tab shows "Report a vulnerability" to a signed-in user who is not a
maintainer.

### O3. Bootstrap the packages and configure their trusted publishers

**Operator only.** npm can configure a trusted publisher only for a package that already exists, so the operator
publishes one placeholder version of each package first, from the operator's own machine, and then hands publishing
to the release workflow.

**Where:** the operator's machine (a terminal outside any checkout of this repository) and each package's
"Settings" page on npmjs.com.

**Values:** placeholder version `0.0.0-bootstrap.0` under the dist-tag `bootstrap`. npm gives every package a
`latest` dist-tag, so on this first publish it also points `latest` at the placeholder, and `latest` stays there
until the workflow publishes `1.0.0`; anyone who installs the placeholder in that window reads in its README to
install 1.0.0. Trusted publisher "GitHub Actions" with organization or user `Ocelle-HQ`, repository
`ocelle-components`, workflow filename `release.yml`, environment name `npm-publish`; publishing access "Require
two-factor authentication and disallow tokens".

**When:** before the release, after O4 and O5, and at most 2 days before the tag: a trusted-publisher configuration
that no publish has used within 2 days expires.

1. Log in interactively, with two-factor authentication: `npm login`. The session belongs to the operator's machine;
   nothing of it is written into this repository, and it never reaches CI.
2. For each of `@ocelle/tokens`, `@ocelle/styles` and `@ocelle/elements`, in an empty directory of its own, write a
   `package.json` and a `README.md` that says "Placeholder. Install 1.0.0 or later.", then publish it:

   ```sh
   npm pkg set name=@ocelle/tokens version=0.0.0-bootstrap.0 license=Apache-2.0 \
     description="Placeholder. Install 1.0.0 or later." \
     repository.type=git repository.url=git+https://github.com/Ocelle-HQ/ocelle-components.git
   printf 'Placeholder. Install 1.0.0 or later.\n' > README.md
   npm publish --access public --tag bootstrap
   ```

   (`npm pkg set` needs a `package.json` to exist: start from `{}`.) Repeat with `@ocelle/styles` and
   `@ocelle/elements`.
3. On each package's "Settings" page, add the trusted publisher with the values above, and set publishing access to
   "Require two-factor authentication and disallow tokens".
4. Log out: `npm logout`. This ends the session the bootstrap used; no credential of it remains.
5. Push the tag (O7) within 2 days.

**Confirm:** `npm view @ocelle/tokens dist-tags` (and the same for styles and elements) shows `bootstrap:
0.0.0-bootstrap.0` and `latest: 0.0.0-bootstrap.0`, and no other dist-tag (`latest` moves to `1.0.0` when the
workflow publishes, see O8); each package's settings page shows the trusted publisher with the four values above and
"disallow tokens"; `npm whoami` answers that the operator is not logged in.

### O4. Create the protected environment `npm-publish`

**Operator only.** The publish job of `release.yml` runs in this environment; its required reviewer is the human
approval of every publish.

**Where:** the repository's Settings, "Environments", "New environment".

**Values:** name `npm-publish`; "Required reviewers": the operator's account only; "Prevent self-review" off (the
operator pushes the tag and is the only reviewer, so with it on no release could ever be approved); "Allow
administrators to bypass configured protection rules" off; "Deployment branches and tags": "Selected branches and
tags" with one tag rule, `v*`; no environment secrets and no environment variables.

**When:** before the release.

**Confirm:** the environment's page shows the values above, and the operator checks that the agents' GitHub identity
is not among the required reviewers: the operator compares the login agents use (the account that opens their pull
requests, the pull request's author) with the reviewer list and with the operator's own login, and records both
logins in the release issue (#11).

### O5. Protect release tags with a ruleset, and add the agent-side deny rules

**Operator only.** The ruleset is the barrier: only the operator can create, move or delete a `v*` tag.

**Where:** the repository's Settings, "Rules", "Rulesets", "New tag ruleset"; and the agent permission settings
(`.claude/settings.json`), which agents do not change themselves.

**Values:** target tags matching `v*` (`refs/tags/v*`); enforcement "Active"; rules "Restrict creations", "Restrict
updates", "Restrict deletions" and "Block force pushes"; bypass list: the Repository admin role only (no other
role, team, app, deploy key or agent identity; an empty list would block the operator too), with the operator as the
repository's only admin (operator decision, `specs/030-release-v1/reviews/phase-5/operator-o5-bypass-decision.md`).
Agent-side deny rules, a convenience on top of the ruleset: `git push` of `refs/tags/*` and of `v*` refs,
`git push --tags`, `git push --follow-tags`, `git tag`, `gh release`, `gh workflow run release.yml`, and the npm
verbs `login`, `adduser`, `token`, `trust`, `deprecate`, `dist-tag`, `unpublish`, `access` and `owner`.

**When:** before the release.

**Confirm:** the ruleset's page shows the values above. Then the operator checks, in three places, that nobody but
the operator holds the Repository admin role, so nobody else is on the bypass list:

1. the repository's Settings, "Collaborators and teams": the operator is the repository's only admin, and the
   agents' GitHub identity (the same two logins as in O4) holds no admin role;
2. the organisation's "People" page, filtered by role to "Owner": the agents' GitHub identity is not listed (an
   organisation owner holds admin access to every repository of the organisation, so would be on the bypass list);
3. the repository's Settings, "GitHub Apps" under "Integrations", and for each app installed on the repository, its
   permissions: no app has write access to the "Administration" permission (read access or none).

The operator records the three results in the release issue (#11). The deny rules show in the agent permission
settings.

### O6. Add the new required checks to the `main` ruleset

**Operator only.**

**Where:** the repository's Settings, "Rules", "Rulesets", the ruleset of `main`, "Require status checks to pass".

**Values:** add the check names Pack contents, Release readiness and Release workflow. Release dry run stays a check
that is not required: the operator reads it on the pre-tag pull request.

**When:** after mission 030 merges, so the checks have reported on `main` once.

**Confirm:** a new pull request lists the three checks as required.

### O7. Push the tag and approve the deployment

**Operator only.**

**Where:** the operator's own clone (the tag push), then the repository's Actions tab, the "Release" run of the tag,
"Review deployments".

**Values:** tag `v<version>`, for the first release `v1.0.0`, on the merge commit of the pre-tag pull request on
`main`.

**When:** at release, within 2 days of O3, on the day the changelogs name.

```sh
git fetch origin main
git tag v1.0.0 <merge commit of the pre-tag pull request>
git push origin v1.0.0
```

The run starts. When `release-base`, `gates` and `prepare` have passed, the `publish` job waits for the `npm-publish`
environment. The operator opens "Review deployments", checks that the run is the tag's and that every job before
`publish` succeeded, selects `npm-publish` and chooses "Approve and deploy".

**Confirm:** the run's `publish` job shows the operator's approval, and the release issue (#11) records the run's URL.

### O8. Close out the release

**Operator only.**

**Where:** the operator's machine (npm), the repository's settings (O4 and O5) and the release issue.

**When:** after the install check passes.

1. With a fresh interactive `npm login`, deprecate the placeholders and remove their dist-tag, then log out:

   ```sh
   npm deprecate @ocelle/tokens@0.0.0-bootstrap.0 "Placeholder. Install 1.0.0 or later."
   npm dist-tag rm @ocelle/tokens bootstrap
   npm logout
   ```

   Repeat the first two lines with `@ocelle/styles` and `@ocelle/elements`.
2. Confirm that no credential remains: `npm whoami` answers that the operator is not logged in; the operator's
   npm "Access Tokens" page lists no token that can publish an `@ocelle` package; the repository and the
   `npm-publish` environment have no secret.
3. Re-confirm every setting of O4 and O5, the agents' GitHub identity included, with the three checks of O5's
   confirmation: the operator is still the repository's only admin; the organisation's "People" page, filtered by
   role to "Owner", does not list the agents' identity; and no GitHub App installed on the repository has write
   access to the "Administration" permission.
4. Close #11 with the run's URL and the result of the install check.

**Confirm:** `npm view @ocelle/tokens dist-tags` (and styles and elements) shows `latest: 1.0.0` and no
`bootstrap`; the release issue is closed with the record.

## Dry run

Every pull request runs `.github/workflows/release-dry-run.yml`: the release's own pre-approval job graph
(`release-base`, `gates`, `prepare`) with no publish job, no environment and no identity token. Its check
**Release dry run** is green only when all three jobs ran and passed; a skipped or failed job makes it red.

## Pre-tag pull request

An agent or the operator opens one pull request on the release day that:

- sets the date of each package's `1.0.0` changelog entry to the release day (`## 1.0.0 - <YYYY-MM-DD>`);
- leaves each changelog's "Unreleased" section empty;
- for the first release, writes into `gates/release/first-release-base` the full SHA of the parent of mission 030's
  squash commit on `main`, the base of the release run's mutation range.

The operator confirms the date and that the pull request's **Release dry run** check is green (not red, not skipped;
re-running its failed jobs otherwise) before merging it, and pushes the tag (O7) on the merged commit. If the tag
slips past that day, a new pre-tag pull request corrects the date first.

## Tag and approval

O7: the operator pushes the tag and approves the `npm-publish` deployment. The workflow then publishes the tarballs
it verified before the approval (never a rebuild), `@ocelle/tokens`, `@ocelle/styles` and `@ocelle/elements` in that
order, each with `npm publish <tarball> --access public --provenance`, skipping a version the registry already has.

## Install check

The workflow's last job, `install-check`, installs the three packages at the released version from the public
registry on a clean runner, resolves every declared entry point and checks each package's provenance against this
repository, `release.yml`, the tag's ref and the tag's commit. The operator can repeat it from a clone:

```sh
node gates/bin/install-check.ts --version 1.0.0 --repository Ocelle-HQ/ocelle-components --commit <tag commit>
```

A consumer verifies the signatures and provenance of an install with `npm audit signatures`. When the check passes,
the operator does O8.

## Failure procedure

The `v*` tag moves only in case 1 below, and only through the operator's ruleset bypass (O5).

**A partial publish (some packages on the registry, the run failed):** in the failed run, use **"Re-run failed
jobs"**. It re-runs `publish` (and `install-check`) with the artifact and the digests of the run the operator
already approved, asks for the environment approval again, and skips what is already on the registry. Use "Re-run
all jobs" only when the failed run's artifact has expired, and record why in the release issue: it re-runs every gate
and repacks, so the remaining packages would come from new tarballs.

1. **Failure before any publish** (every `npm view <name>@<version>` answers `E404`; for example a red gate, a
   `check-tag` or workflow bug, a failed rehearsal, or a rejected approval): the operator deletes the `v<version>` tag
   through the bypass, the fix lands through a normal pull request (with a new pre-tag pull request if the date
   changes), and the operator tags the same version on the new `main` commit. The release issue (#11) records the old
   and new commit SHA, the failed run's URL and the reason.
2. **Failure after a partial publish that a re-run cannot fix** (at least one package of the version is on the
   registry): the tag of that version is never moved or re-pushed, because the published packages name its commit in
   their provenance. The release continues as lockstep `<x.y.z+1>` through a version-bump pull request that contains
   exactly:
   - the `version` of `packages/tokens/package.json`, `packages/styles/package.json` and
     `packages/elements/package.json` set to `<x.y.z+1>`;
   - the `@ocelle/tokens` peer of styles and elements set to `workspace:^<x.y.z+1>`;
   - the `workspace:<x.y.z+1>` pins of `@ocelle/elements` and `@ocelle/tokens` in `storybook/package.json`;
   - `pnpm-lock.yaml` as `pnpm install` rewrites it;
   - the peer range `^<x.y.z+1>` in the peer sentences of the styles and elements READMEs and in the install sections
     of all three READMEs;
   - in each package's changelog, a dated `<x.y.z+1>` entry that names the fix, and the `<x.y.z>` entry kept with a
     line saying which packages of it were published and that `<x.y.z+1>` supersedes it; "Unreleased" empty.

   The operator then tags `v<x.y.z+1>` (O7) on the merged commit. After the install check of `<x.y.z+1>` passes, the
   operator (never the workflow) deprecates the published `<x.y.z>` versions with a message naming `<x.y.z+1>`.
3. **A wrong tarball that is already published:** the same version-bump pull request as case 2. For the first release
   that is what "a wrong tarball means `1.0.1`" refers to: a published version is never unpublished or overwritten.
