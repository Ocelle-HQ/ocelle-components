import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatFinding } from "../lib/findings.ts";
import type { GateResult } from "../lib/findings.ts";
import { actionPath, ciPath, dryRunPath, releasePath, releaseWorkflowVerdict, workflowRules } from "../lib/release-workflow-rules.ts";
import type { WorkflowTexts } from "../lib/release-workflow-rules.ts";

// 030 US3 (T036; FR-026; research.md R-13; contracts/release-workflow.md § release-workflow gate): the release-workflow
// gate's rules on in-memory YAML. The planned release.yml, release-dry-run.yml, ci.yml and release-prepare action are
// written here (the shape of contracts/release-workflow.md); they pass every rule. Each case plants one defect and
// asserts the gate's exact finding lines, `<file>:<line>: release-workflow: <rule>: <message>`, the line being that of
// the key the finding names. A local action (`uses: ./...`) is not remote; a file that does not parse exits 2
// (file-missing). The last tests read the repository's own files.
const checkout = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1";
const upload = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2";
const download = "actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2";
const setupNode = "actions/setup-node@820762786026740c76f36085b0efc47a31fe5020 # v7.0.0";

const graph = (on: string, gatesWith: string, checkTag: string, prepareWith: string): string => `name: Release
on:
${on}
permissions:
  contents: read
jobs:
  release-base:
    runs-on: ubuntu-24.04
    outputs:
      base: \${{ steps.base.outputs.base }}
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
          fetch-depth: 0
      - uses: ./.github/actions/setup
      - id: base
        env:
          SHA: \${{ github.sha }}
        run: node gates/bin/release-step.ts base
  gates:
    needs: release-base
    uses: ./.github/workflows/ci.yml
    with:
${gatesWith}
  prepare:
    needs: gates
    runs-on: ubuntu-24.04
    outputs:
      sha256-tokens: \${{ steps.prepare.outputs.sha256-tokens }}
      sha256-styles: \${{ steps.prepare.outputs.sha256-styles }}
      sha256-elements: \${{ steps.prepare.outputs.sha256-elements }}
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
          fetch-depth: 0
      - uses: ./.github/actions/setup
      - env:
          TAG: \${{ github.ref_name }}
          SHA: \${{ github.sha }}
        run: node gates/bin/release-step.ts ${checkTag}
      - id: prepare
        uses: ./.github/actions/release-prepare
${prepareWith}      - uses: ${upload}
        with:
          name: release-tarballs
          path: \${{ steps.prepare.outputs.tarballs }}/*.tgz
`;

const release = `${graph("  push:\n    tags: [\"v*\"]", "      base: ${{ needs.release-base.outputs.base }}\n      release: true", "check-tag", "        with:\n          tag: ${{ github.ref_name }}\n")}  publish:
    needs: prepare
    runs-on: ubuntu-24.04
    environment: npm-publish
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
          sparse-checkout: |
            .node-version
            gates/
          sparse-checkout-cone-mode: false
      - uses: ${setupNode}
        with:
          node-version-file: .node-version
          registry-url: https://registry.npmjs.org
      - uses: ${download}
        with:
          name: release-tarballs
          path: \${{ runner.temp }}/release-tarballs
      - env:
          TARBALLS: \${{ runner.temp }}/release-tarballs
          SHA256_TOKENS: \${{ needs.prepare.outputs.sha256-tokens }}
          SHA256_STYLES: \${{ needs.prepare.outputs.sha256-styles }}
          SHA256_ELEMENTS: \${{ needs.prepare.outputs.sha256-elements }}
        run: node gates/bin/release-step.ts publish
  install-check:
    needs: publish
    runs-on: ubuntu-24.04
    permissions:
      contents: read
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
      - uses: ./.github/actions/setup
      - env:
          TAG: \${{ github.ref_name }}
        run: node gates/bin/install-check.ts --version "\${TAG#v}" --repository Ocelle-HQ/ocelle-components
`.replace("permissions:\n  contents: read\njobs:", "permissions:\n  contents: read\nconcurrency:\n  group: release\n  cancel-in-progress: false\njobs:");

const dryRun = `${graph("  pull_request:", "      release: false", "check-tag --no-tag", "")}  verdict:
    name: Release dry run
    needs: [release-base, gates, prepare]
    if: always()
    runs-on: ubuntu-24.04
    steps:
      - env:
          BASE: \${{ needs.release-base.result }}
          GATES: \${{ needs.gates.result }}
          PREPARE: \${{ needs.prepare.result }}
        run: |
          test "$BASE" = success
          test "$GATES" = success
          test "$PREPARE" = success
`
  .replace("name: Release\n", "name: Release dry run\n")
  .replace("permissions:\n  contents: read\njobs:", "permissions:\n  contents: read\nconcurrency:\n  group: release-dry-run-${{ github.event.pull_request.number }}\n  cancel-in-progress: true\njobs:");

const ci = `name: CI
on:
  pull_request:
  workflow_call:
    inputs:
      base:
        type: string
        required: false
      release:
        type: boolean
        required: false
        default: false
permissions:
  contents: read
jobs:
  typecheck:
    name: Typecheck
    runs-on: ubuntu-24.04
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
      - uses: ./.github/actions/setup
      - run: pnpm run gate:typecheck
  mutation-plan:
    name: Mutation plan
    runs-on: ubuntu-24.04
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
          fetch-depth: 0
      - uses: ./.github/actions/setup
      - env:
          BASE: \${{ inputs.base || github.event.pull_request.base.sha }}
        run: pnpm --silent run gate:mutation -- --base "$BASE" --plan
  signoff:
    name: Sign-off
    if: \${{ !inputs.release }}
    runs-on: ubuntu-24.04
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false
          fetch-depth: 0
      - uses: ./.github/actions/setup
      - env:
          BASE: \${{ github.event.pull_request.base.sha }}
          HEAD: \${{ github.event.pull_request.head.sha }}
        run: pnpm run gate:signoff -- --range "$BASE..$HEAD"
`;

const action = `name: Release prepare
inputs:
  tag:
    required: false
    default: ""
outputs:
  sha256-tokens:
    value: \${{ steps.digest.outputs.sha256-tokens }}
runs:
  using: composite
  steps:
    - name: Build
      shell: bash
      run: pnpm --filter "./packages/*" -r build
    - name: Release readiness
      shell: bash
      env:
        TAG: \${{ inputs.tag }}
      run: pnpm run gate:release-readiness
    - name: Pack
      id: pack
      shell: bash
      run: for dir in packages/tokens packages/styles packages/elements; do (cd "$dir" && pnpm pack --pack-destination "$RUNNER_TEMP/t"); done
    - name: Digest
      id: digest
      shell: bash
      run: node gates/bin/release-step.ts digest
    - name: Pack contents
      shell: bash
      run: pnpm run gate:pack-contents -- --tarballs "$RUNNER_TEMP/t"
    - name: Publish dry run
      shell: bash
      run: node gates/bin/release-step.ts dry-run
    - name: Install check on a copy
      shell: bash
      run: node gates/bin/install-check.ts --from-tarballs "$RUNNER_TEMP/copy"
    - name: Provenance proof
      shell: bash
      run: node gates/bin/install-check.ts --rehearse
`;

const planned: Required<Omit<WorkflowTexts, "others">> = { release, dryRun, ci, action };
type Which = keyof typeof planned;
const paths: Record<Which, string> = { release: releasePath, dryRun: dryRunPath, ci: ciPath, action: actionPath };

/** The 1-based line of the `nth` line (from 1) of a text that contains `needle`; 0 when there is none. */
function lineOf(text: string, needle: string, nth = 1): number {
  const lines = text.split("\n");
  const found = lines.map((line, index) => (line.includes(needle) ? index + 1 : 0)).filter((line) => line > 0);
  return found[nth - 1] ?? 0;
}

/** A text with `old` replaced by `new` once, failing the test (never silently) when `old` is not in it. */
function swap(text: string, old: string, replacement: string): string {
  expect(text.includes(old), `the fixture holds ${JSON.stringify(old)}`).toBe(true);
  return text.replace(old, replacement);
}

/** The finding lines (or the cause) of the gate on the planned files with some of them changed. */
function lines(changed: Partial<WorkflowTexts> = {}): readonly string[] {
  const result: GateResult = releaseWorkflowVerdict({ ...planned, ...changed });
  return result.exit === 1 ? result.findings.map(formatFinding) : result.exit === 0 ? [] : [result.cause];
}

/** The finding line of a rule at the line of `needle` (the `nth` match) in the changed file. */
function at(which: Which, text: string, needle: string, rule: string, message: string, nth = 1): string {
  return `${paths[which]}:${String(lineOf(text, needle, nth))}: release-workflow: ${rule}: ${message}`;
}

interface Case {
  readonly rule: string;
  readonly name: string;
  readonly change: () => Partial<Record<Which, string>>;
  readonly expected: (changed: Partial<Record<Which, string>>) => string[];
}

const publishEnv = "          TARBALLS: ${{ runner.temp }}/release-tarballs\n";
const verdictFail = "the verdict job must need exactly release-base, gates and prepare";

const cases: readonly Case[] = [
  {
    rule: "trigger",
    name: "release.yml also runs on workflow_dispatch",
    change: () => ({ release: swap(release, '    tags: ["v*"]\n', '    tags: ["v*"]\n  workflow_dispatch:\n') }),
    expected: (c) => [at("release", c.release ?? "", "on:", "trigger", 'release.yml must run only on push of tags v* (on: push: tags: ["v*"], nothing else)')],
  },
  {
    rule: "trigger",
    name: "release.yml runs on pushed tags of any name",
    change: () => ({ release: swap(release, '    tags: ["v*"]\n', '    tags: ["*"]\n') }),
    expected: (c) => [at("release", c.release ?? "", "on:", "trigger", 'release.yml must run only on push of tags v* (on: push: tags: ["v*"], nothing else)')],
  },
  {
    rule: "trigger",
    name: "the dry run also runs on workflow_dispatch",
    change: () => ({ dryRun: swap(dryRun, "  pull_request:\n", "  pull_request:\n  workflow_dispatch:\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "on:", "trigger", "release-dry-run.yml must run only on pull_request")],
  },
  {
    rule: "workflow-permissions",
    name: "release.yml grants contents: write at the workflow level",
    change: () => ({ release: swap(release, "permissions:\n  contents: read\nconcurrency", "permissions:\n  contents: write\nconcurrency") }),
    expected: (c) => [at("release", c.release ?? "", "permissions:", "workflow-permissions", "the workflow-level permissions must be exactly contents: read")],
  },
  {
    rule: "workflow-permissions",
    name: "the dry run has no workflow-level permissions",
    change: () => ({ dryRun: swap(dryRun, "permissions:\n  contents: read\nconcurrency", "concurrency") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "name: Release dry run", "workflow-permissions", "the workflow-level permissions must be exactly contents: read")],
  },
  {
    rule: "id-token-outside-publish",
    name: "the prepare job is granted id-token: write",
    change: () => ({ release: swap(release, "  prepare:\n    needs: gates\n    runs-on: ubuntu-24.04\n", "  prepare:\n    needs: gates\n    runs-on: ubuntu-24.04\n    permissions:\n      id-token: write\n") }),
    expected: (c) => [at("release", c.release ?? "", "id-token: write", "id-token-outside-publish", "job prepare is granted id-token, but only the publish job bound to the npm-publish environment may be")],
  },
  {
    rule: "id-token-outside-publish",
    name: "a ci.yml job is granted write-all, which holds id-token",
    change: () => ({ ci: swap(ci, "    name: Typecheck\n", "    name: Typecheck\n    permissions: write-all\n") }),
    expected: (c) => [at("ci", c.ci ?? "", "permissions: write-all", "id-token-outside-publish", "job typecheck is granted id-token, but only the publish job bound to the npm-publish environment may be")],
  },
  {
    rule: "publish-not-in-environment",
    name: "the publish job runs without the npm-publish environment (its id-token is then outside it too)",
    change: () => ({ release: swap(release, "    environment: npm-publish\n", "") }),
    expected: (c) => [
      at("release", c.release ?? "", "  publish:", "publish-not-in-environment", "the publish job must run in the environment npm-publish, whose approval gates the publish"),
      at("release", c.release ?? "", "id-token: write", "id-token-outside-publish", "job publish is granted id-token, but only the publish job bound to the npm-publish environment may be"),
    ],
  },
  {
    rule: "publish-not-in-environment",
    name: "release.yml has no publish job",
    change: () => ({ release: release.slice(0, release.indexOf("  publish:\n")) }),
    expected: (c) => [
      at("release", c.release ?? "", "jobs:", "publish-not-in-environment", "release.yml has no publish job bound to the npm-publish environment"),
      at("release", c.release ?? "", "jobs:", "publish-needs-prepare", "there is no publish job"),
      at("release", c.release ?? "", "jobs:", "install-check-needs-publish", "there is no install-check job"),
    ],
  },
  {
    rule: "publish-extra-write",
    name: "the publish job also holds packages: write",
    change: () => ({ release: swap(release, "      id-token: write\n", "      id-token: write\n      packages: write\n") }),
    expected: (c) => [at("release", c.release ?? "", "packages: write", "publish-extra-write", "the publish job may hold only contents: read and id-token: write, not packages: write")],
  },
  {
    rule: "publish-extra-write",
    name: "the publish job is granted contents: write",
    change: () => ({ release: swap(release, "      contents: read\n      id-token: write\n", "      contents: write\n      id-token: write\n") }),
    expected: (c) => [at("release", c.release ?? "", "contents: write", "publish-extra-write", "the publish job may hold only contents: read and id-token: write, not contents: write")],
  },
  {
    rule: "dry-run-can-publish",
    name: "the dry run's verdict job is bound to an environment and granted id-token",
    change: () => ({ dryRun: swap(dryRun, "    if: always()\n", "    if: always()\n    environment: npm-publish\n    permissions:\n      id-token: write\n") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "environment: npm-publish", "dry-run-can-publish", "job verdict of the dry run is bound to an environment"),
      at("dryRun", c.dryRun ?? "", "id-token: write", "dry-run-can-publish", "the dry run may not be granted id-token"),
    ],
  },
  {
    rule: "dry-run-can-publish",
    name: "the dry run runs npm publish",
    change: () => ({ dryRun: swap(dryRun, '          test "$PREPARE" = success\n', '          test "$PREPARE" = success\n          npm publish ./x.tgz\n') }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "        run: |", "dry-run-can-publish", "the dry run runs npm publish; its publish dry run is release-step dry-run in the release-prepare action")],
  },
  {
    rule: "unpinned-action",
    name: "an action is referenced by a tag, in release.yml and in the action",
    change: () => ({
      release: swap(release, `      - uses: ${setupNode}\n`, "      - uses: actions/setup-node@v7\n"),
      action: swap(action, "  steps:\n    - name: Build\n", "  steps:\n    - uses: pnpm/action-setup@v6\n    - name: Build\n"),
    }),
    expected: (c) => [
      at("action", c.action ?? "", "pnpm/action-setup@v6", "unpinned-action", "pnpm/action-setup@v6 is not pinned by a full commit SHA"),
      at("release", c.release ?? "", "actions/setup-node@v7", "unpinned-action", "actions/setup-node@v7 is not pinned by a full commit SHA"),
    ],
  },
  {
    rule: "unpinned-action",
    name: "a local action (./...) is not remote and needs no SHA",
    change: () => ({ action: swap(action, "  steps:\n    - name: Build\n", "  steps:\n    - uses: ./.github/actions/setup\n    - name: Build\n") }),
    expected: () => [],
  },
  {
    rule: "persisted-credentials",
    name: "a checkout keeps its credentials, in release.yml and in ci.yml",
    change: () => ({
      release: swap(release, `      - uses: ${checkout}\n        with:\n          persist-credentials: false\n      - uses: ./.github/actions/setup\n      - env:\n          TAG: \${{ github.ref_name }}\n        run: node gates/bin/install-check.ts`, `      - uses: ${checkout}\n      - uses: ./.github/actions/setup\n      - env:\n          TAG: \${{ github.ref_name }}\n        run: node gates/bin/install-check.ts`),
      ci: swap(ci, "        with:\n          persist-credentials: false\n      - uses: ./.github/actions/setup\n      - run: pnpm run gate:typecheck", "        with:\n          persist-credentials: true\n      - uses: ./.github/actions/setup\n      - run: pnpm run gate:typecheck"),
    }),
    expected: (c) => [
      at("ci", c.ci ?? "", checkout, "persisted-credentials", "actions/checkout must set persist-credentials: false"),
      at("release", c.release ?? "", checkout, "persisted-credentials", "actions/checkout must set persist-credentials: false", 4),
    ],
  },
  {
    rule: "secret-read",
    name: "a step reads a secret, and the gates job passes its secrets on",
    change: () => ({
      release: swap(swap(release, publishEnv, `${publishEnv}          REGISTRY_KEY: \${{ secrets.REGISTRY_KEY }}\n`), "      release: true\n", "      release: true\n    secrets: inherit\n"),
    }),
    // The dry run's gates job passes no secrets, so its graph differs from release.yml's too.
    expected: (c) => [
      `${dryRunPath}:${String(lineOf(dryRun, "  gates:"))}: release-workflow: dry-run-graph: gates's secrets differs from release.yml's`,
      at("release", c.release ?? "", "secrets: inherit", "secret-read", "passes secrets to a called workflow; no secret may be read"),
      at("release", c.release ?? "", "REGISTRY_KEY:", "secret-read", "reads secrets.REGISTRY_KEY; no secret but GITHUB_TOKEN may be read"),
    ],
  },
  {
    rule: "secret-read",
    name: "secrets.GITHUB_TOKEN may be read",
    change: () => ({ release: swap(release, publishEnv, `${publishEnv}          GH: \${{ secrets.GITHUB_TOKEN }}\n`) }),
    expected: () => [],
  },
  {
    rule: "token-env",
    name: "a step sets NODE_AUTH_TOKEN, and a script exports NPM_TOKEN",
    change: () => ({
      release: swap(release, publishEnv, `${publishEnv}          NODE_AUTH_TOKEN: \${{ github.token }}\n`),
      action: swap(action, "      run: node gates/bin/release-step.ts dry-run\n", '      run: export NPM_TOKEN="$X"; node gates/bin/release-step.ts dry-run\n'),
    }),
    expected: (c) => [
      at("action", c.action ?? "", "export NPM_TOKEN", "token-env", "sets NODE_AUTH_TOKEN or NPM_TOKEN; publishing uses trusted publishing, with no token"),
      at("release", c.release ?? "", "NODE_AUTH_TOKEN:", "token-env", "sets NODE_AUTH_TOKEN; publishing uses trusted publishing, with no token"),
    ],
  },
  {
    rule: "destructive-npm",
    name: "a step runs npm dist-tag, and another npm deprecate",
    change: () => ({ release: `${release}      - run: npm dist-tag add @ocelle/tokens@1.0.0 latest\n      - run: npm deprecate @ocelle/tokens@0.0.0-bootstrap.0 placeholder\n` }),
    expected: (c) => [
      at("release", c.release ?? "", "npm dist-tag", "destructive-npm", "runs npm unpublish, deprecate or dist-tag, which no workflow may"),
      at("release", c.release ?? "", "npm deprecate", "destructive-npm", "runs npm unpublish, deprecate or dist-tag, which no workflow may"),
    ],
  },
  {
    rule: "gates-inputs",
    name: "the dry run's gates job passes a base",
    change: () => ({ dryRun: swap(dryRun, "      release: false\n", "      base: ${{ needs.release-base.outputs.base }}\n      release: false\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "      base: ${{ needs", "gates-inputs", "the dry run's gates job may not pass a base: mutation runs on the pull request's own range")],
  },
  {
    rule: "gates-inputs",
    name: "release.yml's gates job takes its base from elsewhere, needs nothing and calls another workflow",
    change: () => ({ release: swap(release, "    needs: release-base\n    uses: ./.github/workflows/ci.yml\n    with:\n      base: ${{ needs.release-base.outputs.base }}\n", "    uses: ./.github/workflows/other.yml\n    with:\n      base: ${{ github.event.before }}\n") }),
    // The dry run's gates job still needs release-base and calls ci.yml, so its graph differs from release.yml's too.
    expected: (c) => [
      `${dryRunPath}:${String(lineOf(dryRun, "    needs: release-base"))}: release-workflow: dry-run-graph: gates's needs differs from release.yml's`,
      `${dryRunPath}:${String(lineOf(dryRun, "    uses: ./.github/workflows/ci.yml"))}: release-workflow: dry-run-graph: gates's uses differs from release.yml's`,
      at("release", c.release ?? "", "  gates:", "gates-inputs", "the gates job must need release-base"),
      at("release", c.release ?? "", "uses: ./.github/workflows/other.yml", "gates-inputs", "the gates job must call ./.github/workflows/ci.yml"),
      at("release", c.release ?? "", "base: ${{ github.event.before }}", "gates-inputs", "release.yml's gates job must pass base: ${{ needs.release-base.outputs.base }}"),
    ],
  },
  {
    rule: "prepare-needs-gates",
    name: "prepare needs only release-base, in both workflows",
    change: () => ({ release: swap(release, "  prepare:\n    needs: gates\n", "  prepare:\n    needs: release-base\n"), dryRun: swap(dryRun, "  prepare:\n    needs: gates\n", "  prepare:\n    needs: release-base\n") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "    needs: release-base", "prepare-needs-gates", "the prepare job must need gates", 2),
      at("release", c.release ?? "", "    needs: release-base", "prepare-needs-gates", "the prepare job must need gates", 2),
    ],
  },
  {
    rule: "publish-needs-prepare",
    name: "publish needs gates instead of prepare",
    change: () => ({ release: swap(release, "  publish:\n    needs: prepare\n", "  publish:\n    needs: gates\n") }),
    expected: (c) => [at("release", c.release ?? "", "    needs: gates", "publish-needs-prepare", "the publish job must need prepare", 2)],
  },
  {
    rule: "install-check-needs-publish",
    name: "install-check needs nothing",
    change: () => ({ release: swap(release, "  install-check:\n    needs: publish\n", "  install-check:\n") }),
    expected: (c) => [at("release", c.release ?? "", "  install-check:", "install-check-needs-publish", "the install-check job must need publish")],
  },
  {
    rule: "publish-builds",
    name: "the publish job builds with pnpm and runs the shared setup",
    change: () => ({ release: swap(release, `      - uses: ${download}\n`, `      - uses: ./.github/actions/setup\n      - run: pnpm --filter "./packages/*" -r build\n      - uses: ${download}\n`) }),
    expected: (c) => [
      at("release", c.release ?? "", "      - uses: ./.github/actions/setup", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified", 3),
      at("release", c.release ?? "", "-r build", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified"),
    ],
  },
  {
    rule: "publish-builds",
    name: "the publish job runs npm install",
    change: () => ({ release: swap(release, `      - uses: ${download}\n`, `      - run: npm install --ignore-scripts\n      - uses: ${download}\n`) }),
    expected: (c) => [at("release", c.release ?? "", "npm install", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified")],
  },
  {
    rule: "publish-order",
    name: "the publish job runs npm publish after release-step publish",
    change: () => ({ release: swap(release, "        run: node gates/bin/release-step.ts publish\n", '        run: node gates/bin/release-step.ts publish\n      - run: npm publish "$RUNNER_TEMP"/x.tgz --access public\n') }),
    expected: (c) => [at("release", c.release ?? "", "run: npm publish", "publish-order", "runs npm publish; the only publishing step is release-step publish, whose order is fixed")],
  },
  {
    rule: "publish-order",
    name: "the publish job has no release-step publish step, and prepare runs it",
    change: () => ({
      release: swap(swap(release, "        run: node gates/bin/release-step.ts publish\n", "        run: echo nothing\n"), "        run: node gates/bin/release-step.ts check-tag\n", "        run: node gates/bin/release-step.ts check-tag && node gates/bin/release-step.ts publish\n"),
      dryRun: swap(dryRun, "        run: node gates/bin/release-step.ts check-tag --no-tag\n", "        run: node gates/bin/release-step.ts check-tag --no-tag && node gates/bin/release-step.ts publish\n"),
    }),
    expected: (c) => [
      at("release", c.release ?? "", "check-tag && node", "publish-order", "runs release-step publish outside the publish job"),
      at("release", c.release ?? "", "    steps:", "publish-order", "the publish job must have exactly one release-step publish step, not 0", 3),
    ],
  },
  {
    rule: "publish-verifies-checksums",
    name: "release-step publish reads its digests from a file in the artifact",
    change: () => ({
      release: swap(release, "          SHA256_TOKENS: ${{ needs.prepare.outputs.sha256-tokens }}\n          SHA256_STYLES: ${{ needs.prepare.outputs.sha256-styles }}\n          SHA256_ELEMENTS: ${{ needs.prepare.outputs.sha256-elements }}\n        run: node gates/bin/release-step.ts publish\n", '        run: . "$TARBALLS/SHA256SUMS" && node gates/bin/release-step.ts publish\n'),
    }),
    expected: (c) => [at("release", c.release ?? "", "SHA256SUMS", "publish-verifies-checksums", "release-step publish must receive the digests of prepare's job outputs (SHA256_TOKENS, SHA256_STYLES, SHA256_ELEMENTS from needs.prepare.outputs.sha256-*)")],
  },
  {
    rule: "publish-verifies-checksums",
    name: "one digest comes from elsewhere",
    change: () => ({ release: swap(release, "          SHA256_STYLES: ${{ needs.prepare.outputs.sha256-styles }}\n", "          SHA256_STYLES: ${{ needs.prepare.outputs.sha256-tokens }}\n") }),
    expected: (c) => [at("release", c.release ?? "", "run: node gates/bin/release-step.ts publish", "publish-verifies-checksums", "release-step publish must receive the digests of prepare's job outputs (SHA256_STYLES from needs.prepare.outputs.sha256-*)")],
  },
  {
    rule: "publish-node-pin",
    name: "the publish job sets up Node by a version literal",
    change: () => ({ release: swap(release, "          node-version-file: .node-version\n", "          node-version: 26\n") }),
    expected: (c) => [at("release", c.release ?? "", setupNode, "publish-node-pin", "the publish job must set up Node with actions/setup-node, node-version-file: .node-version and registry-url: https://registry.npmjs.org")],
  },
  {
    rule: "publish-node-pin",
    name: "the publish job checks out the whole tree",
    change: () => ({ release: swap(release, "          sparse-checkout: |\n            .node-version\n            gates/\n          sparse-checkout-cone-mode: false\n", "") }),
    expected: (c) => [at("release", c.release ?? "", checkout, "publish-node-pin", "the publish job must check out only .node-version and gates/ (sparse-checkout)", 3)],
  },
  {
    rule: "node-pin",
    name: "prepare runs release-step with no setup step before it, in both workflows",
    change: () => ({
      release: swap(release, "          fetch-depth: 0\n      - uses: ./.github/actions/setup\n      - env:\n          TAG", "          fetch-depth: 0\n      - env:\n          TAG"),
      dryRun: swap(dryRun, "          fetch-depth: 0\n      - uses: ./.github/actions/setup\n      - env:\n          TAG", "          fetch-depth: 0\n      - env:\n          TAG"),
    }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "      - env:", "node-pin", "job prepare runs node or pnpm before ./.github/actions/setup sets up the pinned Node"),
      at("release", c.release ?? "", "      - env:", "node-pin", "job prepare runs node or pnpm before ./.github/actions/setup sets up the pinned Node"),
    ],
  },
  {
    rule: "node-pin",
    name: "the install-check job runs node with no setup",
    change: () => ({ release: swap(release, "          persist-credentials: false\n      - uses: ./.github/actions/setup\n      - env:\n          TAG: ${{ github.ref_name }}\n        run: node gates/bin/install-check.ts", "          persist-credentials: false\n      - env:\n          TAG: ${{ github.ref_name }}\n        run: node gates/bin/install-check.ts") }),
    expected: (c) => [at("release", c.release ?? "", "      - env:", "node-pin", "job install-check runs node or pnpm before ./.github/actions/setup sets up the pinned Node", 3)],
  },
  {
    rule: "digest-after-pack",
    name: "the pack-contents gate runs between the pack and the digest",
    change: () => {
      const digestStep = "    - name: Digest\n      id: digest\n      shell: bash\n      run: node gates/bin/release-step.ts digest\n";
      const contents = '    - name: Pack contents\n      shell: bash\n      run: pnpm run gate:pack-contents -- --tarballs "$RUNNER_TEMP/t"\n';
      return { action: swap(action, digestStep + contents, contents + digestStep) };
    },
    expected: (c) => [at("action", c.action ?? "", "- name: Pack contents", "digest-after-pack", "the step directly after pnpm pack must be release-step digest")],
  },
  {
    rule: "digest-after-pack",
    name: "the action does not pack",
    change: () => ({ action: swap(action, "pnpm pack --pack-destination", "cp -r . ") }),
    expected: (c) => [at("action", c.action ?? "", "  steps:", "digest-after-pack", "the action has no pnpm pack step")],
  },
  {
    rule: "rehearse-in-prepare",
    name: "the action runs neither install-check --from-tarballs nor --rehearse",
    change: () => ({ action: action.slice(0, action.indexOf("    - name: Install check on a copy\n")) }),
    expected: (c) => [
      at("action", c.action ?? "", "  steps:", "rehearse-in-prepare", "the action does not run install-check --from-tarballs"),
      at("action", c.action ?? "", "  steps:", "rehearse-in-prepare", "the action does not run install-check --rehearse"),
    ],
  },
  {
    rule: "dry-run-via-release-step",
    name: "the action runs npm publish --dry-run itself",
    change: () => ({ action: swap(action, "      run: node gates/bin/release-step.ts dry-run\n", '      run: for t in "$RUNNER_TEMP"/t/*.tgz; do npm publish "$t" --dry-run; done\n') }),
    expected: (c) => [
      at("action", c.action ?? "", "  steps:", "dry-run-via-release-step", "the action does not run release-step dry-run"),
      at("action", c.action ?? "", "npm publish", "dry-run-via-release-step", "the action runs npm publish itself; its publish dry run is release-step dry-run"),
    ],
  },
  {
    rule: "dry-run-graph",
    name: "the dry run's prepare lacks a step release.yml's has",
    change: () => ({ dryRun: swap(dryRun, `      - uses: ${upload}\n        with:\n          name: release-tarballs\n          path: \${{ steps.prepare.outputs.tarballs }}/*.tgz\n`, "") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "    steps:", "dry-run-graph", "prepare's step 5 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)", 2)],
  },
  {
    rule: "dry-run-graph",
    name: "the dry run's release-prepare step passes a with: key release.yml's lacks",
    change: () => ({ dryRun: swap(dryRun, "        uses: ./.github/actions/release-prepare\n", "        uses: ./.github/actions/release-prepare\n        with:\n          skip: \"true\"\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "      - id: prepare", "dry-run-graph", "prepare's step 4 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)")],
  },
  {
    rule: "dry-run-graph",
    name: "the dry run's check-tag runs without --no-tag, and its release-base has other outputs",
    change: () => ({ dryRun: swap(swap(dryRun, "check-tag --no-tag", "check-tag"), "      base: ${{ steps.base.outputs.base }}\n", "      base: ${{ github.sha }}\n") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "    outputs:", "dry-run-graph", "release-base's outputs differs from release.yml's"),
      at("dryRun", c.dryRun ?? "", "      - env:", "dry-run-graph", "prepare's step 3 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)"),
    ],
  },
  {
    rule: "dry-run-graph",
    name: "the dry run has a publish job",
    change: () => ({ dryRun: `${dryRun}  publish:\n    needs: prepare\n    runs-on: ubuntu-24.04\n    steps:\n      - run: echo publish\n` }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "  publish:", "dry-run-graph", "job publish is not in release.yml's pre-approval graph; the dry run's only other job is verdict")],
  },
  {
    rule: "dry-run-graph",
    name: "the release's four allowed differences (release: true, base, check-tag, tag) are no finding",
    change: () => ({}),
    expected: () => [],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job runs without if: always()",
    change: () => ({ dryRun: swap(dryRun, "    if: always()\n", "") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "  verdict:", "dry-run-verdict", "the verdict job must run with if: always(), so a skipped job cannot leave the check green")],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job does not need prepare",
    change: () => ({ dryRun: swap(dryRun, "    needs: [release-base, gates, prepare]\n", "    needs: [release-base, gates]\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "needs: [release-base, gates]", "dry-run-verdict", verdictFail)],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job is named otherwise, reads only two results, and prepare carries its name",
    change: () => ({ dryRun: swap(swap(swap(dryRun, "    name: Release dry run\n", "    name: Dry run\n"), "          PREPARE: ${{ needs.prepare.result }}\n", ""), "  prepare:\n    needs: gates\n", "  prepare:\n    name: Release dry run\n    needs: gates\n") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "    name: Release dry run", "dry-run-verdict", "job prepare also carries the name Release dry run"),
      at("dryRun", c.dryRun ?? "", "    name: Dry run", "dry-run-verdict", "the verdict job must be named Release dry run"),
      at("dryRun", c.dryRun ?? "", "    steps:", "dry-run-verdict", "the verdict job's run step must fail unless needs.release-base.result, needs.gates.result and needs.prepare.result are all success", 3),
    ],
  },
  {
    rule: "dry-run-concurrency",
    name: "the dry run has no concurrency group",
    change: () => ({ dryRun: swap(dryRun, "concurrency:\n  group: release-dry-run-${{ github.event.pull_request.number }}\n  cancel-in-progress: true\n", "") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "name: Release dry run", "dry-run-concurrency", "the dry run's concurrency must be group release-dry-run-${{ github.event.pull_request.number }} with cancel-in-progress: true")],
  },
  {
    rule: "dry-run-concurrency",
    name: "the dry run's concurrency does not cancel a superseded run",
    change: () => ({ dryRun: swap(dryRun, "  cancel-in-progress: true\n", "  cancel-in-progress: false\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "concurrency:", "dry-run-concurrency", "the dry run's concurrency must be group release-dry-run-${{ github.event.pull_request.number }} with cancel-in-progress: true")],
  },
  {
    rule: "signoff-skip-scope",
    name: "the Sign-off job is also skipped on some pull requests",
    change: () => ({ ci: swap(ci, "    if: ${{ !inputs.release }}\n", "    if: ${{ !inputs.release && github.event.pull_request.head.repo.fork }}\n") }),
    expected: (c) => [at("ci", c.ci ?? "", "    if: ${{", "signoff-skip-scope", "the Sign-off job's only condition must be ${{ !inputs.release }}, so it runs on every pull request")],
  },
  {
    rule: "signoff-skip-scope",
    name: "the Sign-off range reads the base input",
    change: () => ({ ci: swap(ci, "          BASE: ${{ github.event.pull_request.base.sha }}\n          HEAD", "          BASE: ${{ inputs.base || github.event.pull_request.base.sha }}\n          HEAD") }),
    expected: (c) => [at("ci", c.ci ?? "", "      - env:", "signoff-skip-scope", "the Sign-off range must be the pull request's (github.event.pull_request.base.sha to head.sha)", 2)],
  },
  {
    rule: "release-input-caller",
    name: "the dry run's gates job passes release: true",
    change: () => ({ dryRun: swap(dryRun, "      release: false\n", "      release: true\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "release: true", "release-input-caller", "the gates job must pass release: false")],
  },
  {
    rule: "release-input-caller",
    name: "ci.yml's release input defaults to true",
    change: () => ({ ci: swap(ci, "        default: false\n", "        default: true\n") }),
    expected: (c) => [at("ci", c.ci ?? "", "      release:", "release-input-caller", "ci.yml must declare the release input under workflow_call as a boolean with default false")],
  },
];

describe("release-workflow rules on the planned files (030 FR-026, research.md R-13)", () => {
  it("names the twenty-eight rules of the contract, in its order", () => {
    expect(workflowRules).toEqual([
      "trigger", "workflow-permissions", "id-token-outside-publish", "publish-not-in-environment", "publish-extra-write", "dry-run-can-publish",
      "unpinned-action", "persisted-credentials", "secret-read", "token-env", "destructive-npm", "gates-inputs", "prepare-needs-gates",
      "publish-needs-prepare", "install-check-needs-publish", "publish-builds", "publish-order", "publish-verifies-checksums", "publish-node-pin",
      "node-pin", "digest-after-pack", "rehearse-in-prepare", "dry-run-via-release-step", "dry-run-graph", "dry-run-verdict", "dry-run-concurrency",
      "signoff-skip-scope", "release-input-caller",
    ]);
  });

  it("passes the planned files with the pass line", () => {
    expect(releaseWorkflowVerdict(planned)).toEqual({ exit: 0, summary: "release-workflow: 4 files checked against 28 rules, no finding" });
  });

  it("has a case for every rule, and no case of a rule the gate lacks", () => {
    expect([...new Set(cases.map((item) => item.rule))].sort()).toEqual([...workflowRules].sort());
  });

  it.each(cases.map((item) => [item.rule, item.name, item] as const))("%s: %s", (_rule, _name, item) => {
    const changed = item.change();
    expect(lines(changed)).toEqual(item.expected(changed));
  });
});

describe("release-input-caller in the other workflows", () => {
  it("fails another workflow that passes ci.yml's release input, and passes one that calls ci.yml without it", () => {
    const caller = (inputs: string): string => `on:\n  push:\njobs:\n  check:\n    uses: ./.github/workflows/ci.yml\n${inputs}`;
    const other = { path: ".github/workflows/other.yml", text: caller("    with:\n      release: true\n") };
    const quiet = { path: ".github/workflows/quiet.yml", text: caller("") };
    expect({ other: lines({ others: [other] }), quiet: lines({ others: [quiet] }) }).toEqual({
      other: [".github/workflows/other.yml:7: release-workflow: release-input-caller: job check passes ci.yml's release input; only release.yml (true) and release-dry-run.yml (false) do"],
      quiet: [],
    });
  });

  it("fails a release input declared under another trigger of ci.yml", () => {
    const changed = swap(ci, "  pull_request:\n", "  pull_request:\n  workflow_dispatch:\n    inputs:\n      release:\n        type: boolean\n");
    expect(lines({ ci: changed })).toEqual([`${ciPath}:${String(lineOf(changed, "      release:"))}: release-workflow: release-input-caller: the release input is declared under workflow_dispatch; only workflow_call may declare it`]);
  });
});

describe("file-missing (exit 2)", () => {
  it("exits 2 naming a file that is missing, that does not parse, or that is not a mapping", () => {
    const verdicts = [releaseWorkflowVerdict({ ...planned, release: undefined }), releaseWorkflowVerdict({ ...planned, action: 'name: x\nruns: ["a"\n' }), releaseWorkflowVerdict({ ...planned, dryRun: "- a\n- b\n" })];
    expect(verdicts.map((verdict) => (verdict.exit === 2 ? verdict.cause.replace(/ \(.*\)$/, "") : `exit ${String(verdict.exit)}`))).toEqual([
      `release-workflow: could not run: ${releasePath}: file-missing: the file is missing`,
      `release-workflow: could not run: ${actionPath}: file-missing: the file does not parse as YAML`,
      `release-workflow: could not run: ${dryRunPath}: file-missing: the file is not a YAML mapping`,
    ]);
  });

  it("exits 2 for a duplicated key, which YAML does not allow", () => {
    const verdict = releaseWorkflowVerdict({ ...planned, ci: `${ci}permissions:\n  contents: write\n` });
    expect(verdict.exit === 2 ? verdict.cause.startsWith(`release-workflow: could not run: ${ciPath}: file-missing: the file does not parse as YAML`) : verdict).toBe(true);
  });
});

// Phase 3 review round 1 (R1-01): the edges of each rule that the mutation run found untested. Each case plants one
// defect, or one difference a rule allows, and asserts the exact finding lines. Steps are named here where the plain
// fixture puts the key a finding names on the step's first line, so that the line of that key is what is tested.
const pnpmSetup = `pnpm/action-setup@${"a".repeat(40)}`;
const publishNode = `      - uses: ${setupNode}\n        with:\n          node-version-file: .node-version\n          registry-url: https://registry.npmjs.org\n`;
const publishCheckout = `      - uses: ${checkout}\n        with:\n          persist-credentials: false\n          sparse-checkout: |\n            .node-version\n            gates/\n          sparse-checkout-cone-mode: false\n`;
const prepareSetupRelease = "      - uses: ./.github/actions/setup\n      - env:\n          TAG: ${{ github.ref_name }}\n          SHA: ${{ github.sha }}\n        run: node gates/bin/release-step.ts check-tag\n";
const prepareSetupDryRun = prepareSetupRelease.replace("check-tag\n", "check-tag --no-tag\n");
const installCheckRun = "      - uses: ./.github/actions/setup\n      - env:\n          TAG: ${{ github.ref_name }}\n        run: node gates/bin/install-check.ts";
const dryPrepare = dryRun.slice(dryRun.indexOf("  prepare:\n"), dryRun.indexOf("  verdict:\n"));
const nodePin = (id: string): string => `job ${id} runs node or pnpm before ./.github/actions/setup sets up the pinned Node`;
const publishPin = "the publish job must set up Node with actions/setup-node, node-version-file: .node-version and registry-url: https://registry.npmjs.org";
const sparsePin = "the publish job must check out only .node-version and gates/ (sparse-checkout)";
const verdictStep = "the verdict job's run step must fail unless needs.release-base.result, needs.gates.result and needs.prepare.result are all success";

const edges: readonly Case[] = [
  {
    rule: "trigger",
    name: "the dry run's trigger may be the bare name pull_request",
    change: () => ({ dryRun: swap(dryRun, "on:\n  pull_request:\n", "on: pull_request\n") }),
    expected: () => [],
  },
  {
    rule: "id-token-outside-publish",
    name: "ci.yml grants id-token at the workflow level",
    change: () => ({ ci: swap(ci, "permissions:\n  contents: read\njobs:", "permissions:\n  contents: read\n  id-token: write\njobs:") }),
    expected: (c) => [at("ci", c.ci ?? "", "  id-token: write", "id-token-outside-publish", "id-token is granted at the workflow level; only the publish job bound to the npm-publish environment may have it")],
  },
  {
    rule: "id-token-outside-publish",
    name: "id-token: none grants nothing",
    change: () => ({ release: swap(release, "  prepare:\n    needs: gates\n", "  prepare:\n    needs: gates\n    permissions:\n      id-token: none\n") }),
    expected: () => [],
  },
  {
    rule: "id-token-outside-publish",
    name: "a ci.yml job bound to npm-publish may not hold id-token either",
    change: () => ({ ci: swap(ci, "    name: Typecheck\n", "    name: Typecheck\n    environment: npm-publish\n    permissions:\n      id-token: write\n") }),
    expected: (c) => [at("ci", c.ci ?? "", "      id-token: write", "id-token-outside-publish", "job typecheck is granted id-token, but only the publish job bound to the npm-publish environment may be")],
  },
  {
    rule: "publish-not-in-environment",
    name: "the publish job runs in another environment",
    change: () => ({ release: swap(release, "    environment: npm-publish\n", "    environment: staging\n") }),
    expected: (c) => [
      at("release", c.release ?? "", "environment: staging", "publish-not-in-environment", "the publish job must run in the environment npm-publish, whose approval gates the publish"),
      at("release", c.release ?? "", "id-token: write", "id-token-outside-publish", "job publish is granted id-token, but only the publish job bound to the npm-publish environment may be"),
    ],
  },
  {
    rule: "publish-not-in-environment",
    name: "the publish job names npm-publish in the long form",
    change: () => ({ release: swap(release, "    environment: npm-publish\n", "    environment:\n      name: npm-publish\n") }),
    expected: () => [],
  },
  {
    rule: "publish-extra-write",
    name: "the publish job has no permissions",
    change: () => ({ release: swap(release, "    permissions:\n      contents: read\n      id-token: write\n", "") }),
    expected: (c) => [at("release", c.release ?? "", "  publish:", "publish-extra-write", "the publish job's permissions must be exactly contents: read and id-token: write")],
  },
  {
    rule: "publish-extra-write",
    name: "the publish job is granted write-all",
    change: () => ({ release: swap(release, "    permissions:\n      contents: read\n      id-token: write\n", "    permissions: write-all\n") }),
    expected: (c) => [at("release", c.release ?? "", "permissions: write-all", "publish-extra-write", "the publish job's permissions must be exactly contents: read and id-token: write")],
  },
  {
    rule: "publish-extra-write",
    name: "the publish job's permissions lack contents: read",
    change: () => ({ release: swap(release, "      contents: read\n      id-token: write\n", "      id-token: write\n") }),
    expected: (c) => [at("release", c.release ?? "", "    permissions:", "publish-extra-write", "the publish job's permissions lack contents: read")],
  },
  {
    rule: "dry-run-can-publish",
    name: "a dry-run job is granted write-all",
    change: () => ({ dryRun: swap(dryRun, "    if: always()\n", "    if: always()\n    permissions: write-all\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "permissions: write-all", "dry-run-can-publish", "job verdict of the dry run is granted write-all")],
  },
  {
    rule: "unpinned-action",
    name: "a named step uses an action by tag, and a ci.yml job calls a remote reusable workflow by tag",
    change: () => ({
      action: swap(action, "  steps:\n    - name: Build\n", "  steps:\n    - name: Setup pnpm\n      uses: pnpm/action-setup@v6\n    - name: Build\n"),
      ci: `${ci}  reuse:\n    uses: octo-org/shared/.github/workflows/check.yml@v1\n`,
    }),
    expected: (c) => [
      at("action", c.action ?? "", "uses: pnpm/action-setup@v6", "unpinned-action", "pnpm/action-setup@v6 is not pinned by a full commit SHA"),
      at("ci", c.ci ?? "", "uses: octo-org/shared", "unpinned-action", "octo-org/shared/.github/workflows/check.yml@v1 is not pinned by a full commit SHA"),
    ],
  },
  {
    rule: "persisted-credentials",
    name: "persist-credentials may be the quoted string false",
    change: () => ({ release: swap(release, "          persist-credentials: false\n          sparse-checkout:", '          persist-credentials: "false"\n          sparse-checkout:') }),
    expected: () => [],
  },
  {
    rule: "secret-read",
    name: "secrets is read with a blank before the dot, and by index",
    change: () => ({ release: swap(release, publishEnv, `${publishEnv}          ONE: \${{ secrets . REGISTRY_KEY }}\n          TWO: \${{ secrets ['REGISTRY_KEY'] }}\n`) }),
    expected: (c) => [
      at("release", c.release ?? "", "ONE:", "secret-read", "reads secrets.REGISTRY_KEY; no secret but GITHUB_TOKEN may be read"),
      at("release", c.release ?? "", "TWO:", "secret-read", "reads secrets.[...]; no secret but GITHUB_TOKEN may be read"),
    ],
  },
  {
    rule: "secret-read",
    name: "a secrets key outside a job's own keys passes no secret: workflow_call's declaration, and a step input",
    change: () => ({
      ci: swap(ci, "  workflow_call:\n    inputs:\n", "  workflow_call:\n    secrets: {}\n    inputs:\n"),
      release: swap(release, "          persist-credentials: false\n          sparse-checkout:", "          persist-credentials: false\n          secrets: none\n          sparse-checkout:"),
    }),
    expected: () => [],
  },
  {
    rule: "token-env",
    name: "a step sets NPM_TOKEN in its env, and a script sets NODE_AUTH_TOKEN with a blank before =",
    change: () => ({
      release: swap(release, publishEnv, `${publishEnv}          NPM_TOKEN: none\n`),
      action: swap(action, "      run: node gates/bin/release-step.ts dry-run\n", '      run: NODE_AUTH_TOKEN ="$X" node gates/bin/release-step.ts dry-run\n'),
    }),
    expected: (c) => [
      at("action", c.action ?? "", "NODE_AUTH_TOKEN =", "token-env", "sets NODE_AUTH_TOKEN or NPM_TOKEN; publishing uses trusted publishing, with no token"),
      at("release", c.release ?? "", "NPM_TOKEN: none", "token-env", "sets NPM_TOKEN; publishing uses trusted publishing, with no token"),
    ],
  },
  {
    rule: "destructive-npm",
    name: "a step runs npm unpublish with two blanks",
    change: () => ({ release: `${release}      - run: npm  unpublish @ocelle/tokens@1.0.0\n` }),
    expected: (c) => [at("release", c.release ?? "", "npm  unpublish", "destructive-npm", "runs npm unpublish, deprecate or dist-tag, which no workflow may")],
  },
  {
    rule: "gates-inputs",
    name: "the dry run has no gates job",
    change: () => ({ dryRun: swap(dryRun, "  gates:\n    needs: release-base\n    uses: ./.github/workflows/ci.yml\n    with:\n      release: false\n", "") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "jobs:", "gates-inputs", "there is no gates job calling ci.yml"),
      at("dryRun", c.dryRun ?? "", "jobs:", "dry-run-graph", "job gates is missing from the dry run"),
    ],
  },
  {
    rule: "gates-inputs",
    name: "the gates job needs another job besides release-base, in both workflows",
    change: () => ({
      release: swap(release, "    needs: release-base\n    uses: ./.github/workflows/ci.yml\n", "    needs: [release-base, prepare]\n    uses: ./.github/workflows/ci.yml\n"),
      dryRun: swap(dryRun, "    needs: release-base\n    uses: ./.github/workflows/ci.yml\n", "    needs: [release-base, prepare]\n    uses: ./.github/workflows/ci.yml\n"),
    }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "needs: [release-base, prepare]", "gates-inputs", "the gates job must need release-base"),
      at("release", c.release ?? "", "needs: [release-base, prepare]", "gates-inputs", "the gates job must need release-base"),
    ],
  },
  {
    rule: "prepare-needs-gates",
    name: "the dry run has no prepare job",
    change: () => ({ dryRun: swap(dryRun, dryPrepare, "") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "jobs:", "prepare-needs-gates", "there is no prepare job"),
      at("dryRun", c.dryRun ?? "", "jobs:", "dry-run-graph", "job prepare is missing from the dry run"),
    ],
  },
  {
    rule: "publish-order",
    name: "a named step of another job runs npm publish, and another release-step publish",
    change: () => ({ release: `${release}      - name: Publish\n        run: npm publish x.tgz\n      - name: Again\n        run: node gates/bin/release-step.ts publish\n` }),
    expected: (c) => [
      at("release", c.release ?? "", "run: npm publish x.tgz", "publish-order", "runs npm publish; the only publishing step is release-step publish, whose order is fixed"),
      at("release", c.release ?? "", "run: node gates/bin/release-step.ts publish", "publish-order", "runs release-step publish outside the publish job", 2),
    ],
  },
  {
    rule: "publish-builds",
    name: "named steps of the publish job use the release-prepare action, set up pnpm and run npm ci with two blanks",
    change: () => ({
      release: swap(release, `      - uses: ${download}\n`, `      - name: Prepare\n        uses: ./.github/actions/release-prepare\n      - name: Pnpm\n        uses: ${pnpmSetup}\n      - name: Install\n        run: npm  ci\n      - uses: ${download}\n`),
    }),
    expected: (c) => [
      at("release", c.release ?? "", "uses: ./.github/actions/release-prepare", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified", 2),
      at("release", c.release ?? "", `uses: ${pnpmSetup}`, "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified"),
      at("release", c.release ?? "", "run: npm  ci", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified"),
    ],
  },
  {
    rule: "publish-node-pin",
    name: "the publish job sets up Node before its checkout, and lists the sparse paths in another order with trailing blanks",
    change: () => ({
      release: swap(release, publishCheckout + publishNode, `      - name: Node\n  ${publishNode.slice(2).replace("- uses:", "  uses:")}      - name: Checkout\n  ${publishCheckout.slice(2).replace("- uses:", "  uses:").replace("            .node-version\n            gates/\n", "            gates/  \n            .node-version\n")}`),
    }),
    expected: () => [],
  },
  {
    rule: "publish-node-pin",
    name: "named steps of the publish job set up Node from another file and check out the whole tree",
    change: () => ({
      release: swap(release, publishCheckout + publishNode, `      - name: Checkout\n        uses: ${checkout}\n        with:\n          persist-credentials: false\n      - name: Node\n        uses: ${setupNode}\n        with:\n          node-version-file: .nvmrc\n          registry-url: https://registry.npmjs.org\n`),
    }),
    expected: (c) => [
      at("release", c.release ?? "", `uses: ${checkout}`, "publish-node-pin", sparsePin, 3),
      at("release", c.release ?? "", `uses: ${setupNode}`, "publish-node-pin", publishPin),
    ],
  },
  {
    rule: "publish-node-pin",
    name: "the publish job sets up Node with both node-version-file and node-version",
    change: () => ({ release: swap(release, "          node-version-file: .node-version\n", "          node-version-file: .node-version\n          node-version: 26\n") }),
    expected: (c) => [at("release", c.release ?? "", setupNode, "publish-node-pin", publishPin)],
  },
  {
    rule: "publish-node-pin",
    name: "the publish job's registry-url only starts with npm's",
    change: () => ({ release: swap(release, "          registry-url: https://registry.npmjs.org\n", "          registry-url: https://registry.npmjs.org.example.net\n") }),
    expected: (c) => [at("release", c.release ?? "", setupNode, "publish-node-pin", publishPin)],
  },
  {
    rule: "publish-node-pin",
    name: "the publish job's registry-url only ends with npm's",
    change: () => ({ release: swap(release, "          registry-url: https://registry.npmjs.org\n", "          registry-url: mirror+https://registry.npmjs.org\n") }),
    expected: (c) => [at("release", c.release ?? "", setupNode, "publish-node-pin", publishPin)],
  },
  {
    rule: "publish-node-pin",
    name: "the publish job neither checks out nor sets up Node",
    change: () => ({ release: swap(release, publishCheckout + publishNode, "") }),
    expected: (c) => [
      at("release", c.release ?? "", "    steps:", "publish-node-pin", sparsePin, 3),
      at("release", c.release ?? "", "    steps:", "publish-node-pin", publishPin, 3),
      at("release", c.release ?? "", "      - env:", "node-pin", nodePin("publish"), 2),
    ],
  },
  {
    rule: "node-pin",
    name: "prepare runs the release-prepare action with no setup step and no node step before it, in both workflows",
    change: () => ({ release: swap(release, prepareSetupRelease, ""), dryRun: swap(dryRun, prepareSetupDryRun, "") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "      - id: prepare", "node-pin", nodePin("prepare")),
      at("release", c.release ?? "", "      - id: prepare", "node-pin", nodePin("prepare")),
    ],
  },
  {
    rule: "node-pin",
    name: "the install-check job sets up the pinned Node only after it runs node",
    change: () => ({ release: `${swap(release, installCheckRun, installCheckRun.replace("      - uses: ./.github/actions/setup\n", ""))}      - uses: ./.github/actions/setup\n` }),
    expected: (c) => [at("release", c.release ?? "", "      - env:", "node-pin", nodePin("install-check"), 3)],
  },
  {
    rule: "node-pin",
    name: "a release.yml job other than publish sets up Node with setup-node",
    change: () => ({ release: swap(release, installCheckRun, installCheckRun.replace("      - uses: ./.github/actions/setup\n", `      - uses: ${setupNode}\n        with:\n          node-version-file: .node-version\n`)) }),
    expected: (c) => [at("release", c.release ?? "", "      - env:", "node-pin", nodePin("install-check"), 3)],
  },
  {
    rule: "node-pin",
    name: "a dry-run job named publish sets up Node with setup-node",
    change: () => ({ dryRun: `${dryRun}  publish:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: ${setupNode}\n        with:\n          node-version-file: .node-version\n      - run: node -e 0\n` }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "  publish:", "dry-run-graph", "job publish is not in release.yml's pre-approval graph; the dry run's only other job is verdict"),
      at("dryRun", c.dryRun ?? "", "      - run: node -e 0", "node-pin", nodePin("publish")),
    ],
  },
  {
    rule: "digest-after-pack",
    name: "the action's pack, digest and dry-run commands may hold two blanks",
    change: () => ({
      action: swap(swap(swap(action, "pnpm pack --pack-destination", "pnpm  pack --pack-destination"), "release-step.ts digest", "release-step.ts  digest"), "release-step.ts dry-run", "release-step.ts  dry-run"),
    }),
    expected: () => [],
  },
  {
    rule: "digest-after-pack",
    name: "the pack is the action's last step",
    change: () => ({ action: action.slice(0, action.indexOf("    - name: Digest\n")) }),
    expected: (c) => [
      at("action", c.action ?? "", "  steps:", "rehearse-in-prepare", "the action does not run install-check --from-tarballs"),
      at("action", c.action ?? "", "  steps:", "rehearse-in-prepare", "the action does not run install-check --rehearse"),
      at("action", c.action ?? "", "  steps:", "dry-run-via-release-step", "the action does not run release-step dry-run"),
      at("action", c.action ?? "", "    - name: Pack", "digest-after-pack", "the step directly after pnpm pack must be release-step digest"),
    ],
  },
  {
    rule: "dry-run-graph",
    name: "release.yml has no release-base job",
    change: () => ({ release: swap(release, release.slice(release.indexOf("  release-base:\n"), release.indexOf("  gates:\n")), "") }),
    expected: () => [`${dryRunPath}:${String(lineOf(dryRun, "jobs:"))}: release-workflow: dry-run-graph: job release-base is missing from release.yml`],
  },
  {
    rule: "dry-run-graph",
    name: "the graph ignores the order of needs and of map keys, a job's environment and concurrency, an empty needs or steps list, and needs that are not names",
    change: () => ({
      release: swap(release, "  prepare:\n    needs: gates\n", "  prepare:\n    needs: [gates, release-base]\n    environment: build\n    concurrency: prepare\n"),
      dryRun: swap(
        swap(
          swap(
            swap(dryRun, "  prepare:\n    needs: gates\n", "  prepare:\n    needs: [release-base, gates]\n"),
            "      sha256-tokens: ${{ steps.prepare.outputs.sha256-tokens }}\n      sha256-styles: ${{ steps.prepare.outputs.sha256-styles }}\n      sha256-elements: ${{ steps.prepare.outputs.sha256-elements }}\n",
            "      sha256-elements: ${{ steps.prepare.outputs.sha256-elements }}\n      sha256-styles: ${{ steps.prepare.outputs.sha256-styles }}\n      sha256-tokens: ${{ steps.prepare.outputs.sha256-tokens }}\n",
          ),
          "  release-base:\n    runs-on: ubuntu-24.04\n",
          "  release-base:\n    needs: []\n    runs-on: ubuntu-24.04\n",
        ),
        "    needs: release-base\n    uses: ./.github/workflows/ci.yml\n",
        "    needs: release-base\n    steps: []\n    uses: ./.github/workflows/ci.yml\n",
      ).replace("    needs: [release-base, gates, prepare]\n", "    needs: [release-base, gates, prepare, 7]\n"),
    }),
    expected: () => [],
  },
  {
    rule: "dry-run-graph",
    name: "only release.yml's upload step passes a tag input, which only the release-prepare step may drop",
    change: () => ({ release: swap(release, "          name: release-tarballs\n          path: ${{ steps.prepare.outputs.tarballs }}/*.tgz\n", "          name: release-tarballs\n          path: ${{ steps.prepare.outputs.tarballs }}/*.tgz\n          tag: x\n") }),
    expected: () => [`${dryRunPath}:${String(lineOf(dryRun, `      - uses: ${upload}`))}: release-workflow: dry-run-graph: prepare's step 5 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)`],
  },
  {
    rule: "dry-run-graph",
    name: "the dry run's gates job has no with",
    change: () => ({ dryRun: swap(dryRun, "    with:\n      release: false\n", "") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "  gates:", "dry-run-graph", "gates's with differs from release.yml's"),
      at("dryRun", c.dryRun ?? "", "  gates:", "release-input-caller", "the gates job must pass release: false"),
    ],
  },
  {
    rule: "dry-run-graph",
    name: "the dry run's gates job passes another input",
    change: () => ({ dryRun: swap(dryRun, "      release: false\n", "      release: false\n      extra: x\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "    with:", "dry-run-graph", "gates's with differs from release.yml's", 2)],
  },
  {
    rule: "dry-run-graph",
    name: "the dry run's prepare has neither runs-on nor outputs: one finding each, in key order",
    change: () => ({ dryRun: swap(dryRun, dryPrepare, `  prepare:\n    needs: gates\n${dryPrepare.slice(dryPrepare.indexOf("    steps:\n"))}`) }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "  prepare:", "dry-run-graph", "prepare's outputs differs from release.yml's"),
      at("dryRun", c.dryRun ?? "", "  prepare:", "dry-run-graph", "prepare's runs-on differs from release.yml's"),
    ],
  },
  {
    // Phase 3 review round 2 (R2-01): a list read by a name ends the path, so the "step 1 differs" finding, whose path
    // is jobs.prepare.steps.0, names the job's line and not the line of the list's first item.
    rule: "dry-run-graph",
    name: "the dry run's prepare is a list, not a mapping: every finding names the job's line",
    change: () => ({ dryRun: swap(dryRun, dryPrepare, "  prepare:\n    - runs-on: ubuntu-24.04\n") }),
    expected: (c) => [
      at("dryRun", c.dryRun ?? "", "  prepare:", "prepare-needs-gates", "the prepare job must need gates"),
      at("dryRun", c.dryRun ?? "", "  prepare:", "dry-run-graph", "prepare's needs differs from release.yml's"),
      at("dryRun", c.dryRun ?? "", "  prepare:", "dry-run-graph", "prepare's outputs differs from release.yml's"),
      at("dryRun", c.dryRun ?? "", "  prepare:", "dry-run-graph", "prepare's runs-on differs from release.yml's"),
      at("dryRun", c.dryRun ?? "", "  prepare:", "dry-run-graph", "prepare's step 1 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)"),
    ],
  },
  {
    rule: "dry-run-graph",
    name: "check-tag may hold two blanks, and both release-prepare steps may pass another input",
    change: () => ({
      release: swap(swap(release, "release-step.ts check-tag\n", "release-step.ts  check-tag\n"), "          tag: ${{ github.ref_name }}\n", "          tag: ${{ github.ref_name }}\n          extra: x\n"),
      dryRun: swap(swap(dryRun, "release-step.ts check-tag --no-tag\n", "release-step.ts  check-tag --no-tag\n"), "        uses: ./.github/actions/release-prepare\n", "        uses: ./.github/actions/release-prepare\n        with:\n          extra: x\n"),
    }),
    expected: () => [],
  },
  {
    rule: "dry-run-verdict",
    name: "the dry run has no verdict job",
    change: () => ({ dryRun: dryRun.slice(0, dryRun.indexOf("  verdict:\n")) }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "jobs:", "dry-run-verdict", "the dry run has no verdict job named Release dry run")],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job's if may be the expression ${{ always() }}",
    change: () => ({ dryRun: swap(dryRun, "    if: always()\n", "    if: ${{ always() }}\n") }),
    expected: () => [],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job runs with if: success()",
    change: () => ({ dryRun: swap(dryRun, "    if: always()\n", "    if: success()\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "    if: success()", "dry-run-verdict", "the verdict job must run with if: always(), so a skipped job cannot leave the check green")],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job has a second step that does not compare",
    change: () => ({ dryRun: `${dryRun}      - run: echo done\n` }),
    expected: () => [],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job has a step that uses an action",
    change: () => ({ dryRun: `${dryRun}      - uses: ./.github/actions/setup\n` }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "    steps:", "dry-run-verdict", verdictStep, 3)],
  },
  {
    rule: "dry-run-verdict",
    name: "the verdict job reads the three results but tests none against success",
    change: () => ({ dryRun: dryRun.replaceAll("\" = success\n", "\" = ok\n") }),
    expected: (c) => [at("dryRun", c.dryRun ?? "", "    steps:", "dry-run-verdict", verdictStep, 3)],
  },
  {
    rule: "signoff-skip-scope",
    name: "ci.yml has no signoff job",
    change: () => ({ ci: ci.slice(0, ci.indexOf("  signoff:\n")) }),
    expected: (c) => [at("ci", c.ci ?? "", "jobs:", "signoff-skip-scope", "ci.yml has no signoff job")],
  },
  {
    rule: "signoff-skip-scope",
    name: "the Sign-off job has no if",
    change: () => ({ ci: swap(ci, "    if: ${{ !inputs.release }}\n", "") }),
    expected: (c) => [at("ci", c.ci ?? "", "  signoff:", "signoff-skip-scope", "the Sign-off job's only condition must be ${{ !inputs.release }}, so it runs on every pull request")],
  },
  {
    rule: "signoff-skip-scope",
    name: "the Sign-off step has a condition",
    change: () => ({ ci: swap(ci, "        run: pnpm run gate:signoff", "        if: always()\n        run: pnpm run gate:signoff") }),
    expected: (c) => [at("ci", c.ci ?? "", "        if: always()", "signoff-skip-scope", "a step of the Sign-off job has a condition")],
  },
  {
    rule: "signoff-skip-scope",
    name: "the Sign-off range ends at the pushed commit",
    change: () => ({ ci: swap(ci, "          HEAD: ${{ github.event.pull_request.head.sha }}\n", "          HEAD: ${{ github.sha }}\n") }),
    expected: (c) => [at("ci", c.ci ?? "", "      - env:", "signoff-skip-scope", "the Sign-off range must be the pull request's (github.event.pull_request.base.sha to head.sha)", 2)],
  },
  {
    rule: "release-input-caller",
    name: "release.yml's gates job passes no release input",
    change: () => ({ release: swap(release, "      release: true\n", "") }),
    expected: (c) => [at("release", c.release ?? "", "  gates:", "release-input-caller", "the gates job must pass release: true")],
  },
  {
    rule: "release-input-caller",
    name: "another release.yml job calls ci.yml without the release input",
    change: () => ({ release: `${release}  lint:\n    uses: ./.github/workflows/ci.yml\n` }),
    expected: () => [],
  },
];

describe("release-workflow rule edges (030 phase 3 review round 1, R1-01)", () => {
  it.each(edges.map((item) => [item.rule, item.name, item] as const))("%s: %s", (_rule, _name, item) => {
    const changed = item.change();
    expect(lines(changed)).toEqual(item.expected(changed));
  });

  it("reads ci.yml as called by a path without ./, and ignores the release input of a call to another workflow", () => {
    const text = "on:\n  push:\njobs:\n  bare:\n    uses: .github/workflows/ci.yml\n    with:\n      release: true\n  elsewhere:\n    uses: ./.github/workflows/lint.yml\n    with:\n      release: true\n";
    expect(lines({ others: [{ path: ".github/workflows/other.yml", text }] })).toEqual([
      ".github/workflows/other.yml:7: release-workflow: release-input-caller: job bare passes ci.yml's release input; only release.yml (true) and release-dry-run.yml (false) do",
    ]);
  });

  it("sorts the findings by file, then line, and counts the findings and the files", () => {
    // signoff-skip-scope (ci.yml) is found before release-input-caller (release.yml); the file order reverses that.
    const changed = { ci: ci.slice(0, ci.indexOf("  signoff:\n")), release: swap(release, "      release: true\n", "") };
    const result = releaseWorkflowVerdict({ ...planned, ...changed });
    expect(result.exit === 1 ? { findings: result.findings.map(formatFinding), summary: result.summary } : result).toEqual({
      findings: [at("ci", changed.ci, "jobs:", "signoff-skip-scope", "ci.yml has no signoff job"), at("release", changed.release, "  gates:", "release-input-caller", "the gates job must pass release: true")],
      summary: "release-workflow: 2 findings in 2 files",
    });
  });

  it("names the parser's first error line for a file that does not parse", () => {
    expect(releaseWorkflowVerdict({ ...planned, action: 'name: x\nruns: ["a"\n' })).toEqual({
      exit: 2,
      cause: `release-workflow: could not run: ${actionPath}: file-missing: the file does not parse as YAML (Flow sequence in block collection must be sufficiently indented and end with a ] at line 3, column 1:)`,
    });
  });
});

// The repository's own files (contracts/release-workflow.md): they pass every rule, and hold what the contract asks
// beyond the rules: release.yml's concurrency, the artifact of the three tarballs, and the install check's provenance
// expectations.
describe("the repository's release workflows (030 US3)", () => {
  // A file not there yet reads as empty, so its test fails on its assertion.
  const read = (path: string): string => {
    const url = new URL(`../../${path}`, import.meta.url);
    return existsSync(url) ? readFileSync(url, "utf8") : "";
  };
  const others = (): { path: string; text: string }[] =>
    readdirSync(new URL("../../.github/workflows/", import.meta.url))
      .map((name) => `.github/workflows/${name}`)
      .filter((path) => ![releasePath, dryRunPath, ciPath].includes(path))
      .map((path) => ({ path, text: read(path) }));

  it("pass every rule", () => {
    const texts = { release: read(releasePath), dryRun: read(dryRunPath), ci: read(ciPath), action: read(actionPath), others: others() };
    expect(releaseWorkflowVerdict(texts)).toEqual({ exit: 0, summary: `release-workflow: ${String(4 + texts.others.length)} files checked against 28 rules, no finding` });
  });

  it("release.yml runs one release at a time, never cancelled, uploads only the three tarballs and checks the provenance of the tagged commit", () => {
    const text = read(releasePath);
    expect({
      concurrency: text.includes("concurrency:\n  group: release\n  cancel-in-progress: false\n"),
      artifact: text.includes("          name: release-tarballs\n          path: ${{ steps.prepare.outputs.tarballs }}/*.tgz\n"),
      install: text.includes('node gates/bin/install-check.ts --version "$version" --repository Ocelle-HQ/ocelle-components --commit "$SHA" --workflow .github/workflows/release.yml --ref "refs/tags/v$version"'),
      tag: text.includes("        with:\n          tag: ${{ github.ref_name }}\n"),
    }).toEqual({ concurrency: true, artifact: true, install: true, tag: true });
  });

  it("gates/release/first-release-base holds the full SHA of the main commit merged in phase 0 (reviews/recheck.md)", () => {
    expect(read("gates/release/first-release-base")).toBe("d45efd57402395999fcd7ab8fc29fba2c14a4e88\n");
  });
});
