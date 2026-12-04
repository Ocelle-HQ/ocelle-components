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

type Changed = Partial<Record<Which, string>>;

/**
 * An expected finding line: the line itself, or `[file, needle, rule, message, nth?]`, the finding of `rule` at the line
 * of the `nth` match of `needle` in that file as changed (the planned file when the case leaves it as it is; see `at`).
 */
type Expected = string | readonly [which: Which, needle: string, rule: string, message: string, nth?: number];

/** A case: the rule it is for, its name, the change to the planned files, and the exact finding lines expected. */
type Case = readonly [rule: string, name: string, change: () => Changed, expected: readonly Expected[]];

/** A change of one planned file, by its name (`edit.release(old, replacement)`): `old` replaced by `replacement` once (see `swap`). */
const edit = Object.fromEntries(
  (Object.keys(planned) as Which[]).map((which) => [which, (old: string, replacement: string): (() => Changed) => () => ({ [which]: swap(planned[which] ?? "", old, replacement) })]),
) as Record<Which, (old: string, replacement: string) => () => Changed>;

/** The gate's finding lines on the planned files with a case's change (`actual`), and the lines the case expects (`wanted`). */
function outcome(change: () => Changed, expected: readonly Expected[]): { actual: readonly string[]; wanted: string[] } {
  const changed = change();
  const wanted = expected.map((line) => (typeof line === "string" ? line : at(line[0], changed[line[0]] ?? planned[line[0]] ?? "", line[1], line[2], line[3], line[4])));
  return { actual: lines(changed), wanted };
}

const publishEnv = "          TARBALLS: ${{ runner.temp }}/release-tarballs\n";
const verdictFail = "the verdict job must need exactly release-base, gates and prepare";

const cases: readonly Case[] = [
  ["trigger", "release.yml also runs on workflow_dispatch", edit.release('    tags: ["v*"]\n', '    tags: ["v*"]\n  workflow_dispatch:\n'), [["release", "on:", "trigger", 'release.yml must run only on push of tags v* (on: push: tags: ["v*"], nothing else)']]],
  ["trigger", "release.yml runs on pushed tags of any name", edit.release('    tags: ["v*"]\n', '    tags: ["*"]\n'), [["release", "on:", "trigger", 'release.yml must run only on push of tags v* (on: push: tags: ["v*"], nothing else)']]],
  ["trigger", "the dry run also runs on workflow_dispatch", edit.dryRun("  pull_request:\n", "  pull_request:\n  workflow_dispatch:\n"), [["dryRun", "on:", "trigger", "release-dry-run.yml must run only on pull_request"]]],
  ["workflow-permissions", "release.yml grants contents: write at the workflow level", edit.release("permissions:\n  contents: read\nconcurrency", "permissions:\n  contents: write\nconcurrency"), [["release", "permissions:", "workflow-permissions", "the workflow-level permissions must be exactly contents: read"]]],
  ["workflow-permissions", "the dry run has no workflow-level permissions", edit.dryRun("permissions:\n  contents: read\nconcurrency", "concurrency"), [["dryRun", "name: Release dry run", "workflow-permissions", "the workflow-level permissions must be exactly contents: read"]]],
  ["id-token-outside-publish", "the prepare job is granted id-token: write", edit.release("  prepare:\n    needs: gates\n    runs-on: ubuntu-24.04\n", "  prepare:\n    needs: gates\n    runs-on: ubuntu-24.04\n    permissions:\n      id-token: write\n"), [["release", "id-token: write", "id-token-outside-publish", "job prepare is granted id-token, but only the publish job bound to the npm-publish environment may be"]]],
  ["id-token-outside-publish", "a ci.yml job is granted write-all, which holds id-token", edit.ci("    name: Typecheck\n", "    name: Typecheck\n    permissions: write-all\n"), [["ci", "permissions: write-all", "id-token-outside-publish", "job typecheck is granted id-token, but only the publish job bound to the npm-publish environment may be"]]],
  [
    "publish-not-in-environment",
    "the publish job runs without the npm-publish environment (its id-token is then outside it too)",
    edit.release("    environment: npm-publish\n", ""),
    [
      ["release", "  publish:", "publish-not-in-environment", "the publish job must run in the environment npm-publish, whose approval gates the publish"],
      ["release", "id-token: write", "id-token-outside-publish", "job publish is granted id-token, but only the publish job bound to the npm-publish environment may be"],
    ],
  ],
  [
    "publish-not-in-environment",
    "release.yml has no publish job",
    () => ({ release: release.slice(0, release.indexOf("  publish:\n")) }),
    [
      ["release", "jobs:", "publish-not-in-environment", "release.yml has no publish job bound to the npm-publish environment"],
      ["release", "jobs:", "publish-needs-prepare", "there is no publish job"],
      ["release", "jobs:", "install-check-needs-publish", "there is no install-check job"],
    ],
  ],
  ["publish-extra-write", "the publish job also holds packages: write", edit.release("      id-token: write\n", "      id-token: write\n      packages: write\n"), [["release", "packages: write", "publish-extra-write", "the publish job may hold only contents: read and id-token: write, not packages: write"]]],
  ["publish-extra-write", "the publish job is granted contents: write", edit.release("      contents: read\n      id-token: write\n", "      contents: write\n      id-token: write\n"), [["release", "contents: write", "publish-extra-write", "the publish job may hold only contents: read and id-token: write, not contents: write"]]],
  [
    "dry-run-can-publish",
    "the dry run's verdict job is bound to an environment and granted id-token",
    edit.dryRun("    if: always()\n", "    if: always()\n    environment: npm-publish\n    permissions:\n      id-token: write\n"),
    [
      ["dryRun", "environment: npm-publish", "dry-run-can-publish", "job verdict of the dry run is bound to an environment"],
      ["dryRun", "id-token: write", "dry-run-can-publish", "the dry run may not be granted id-token"],
    ],
  ],
  ["dry-run-can-publish", "the dry run runs npm publish", edit.dryRun('          test "$PREPARE" = success\n', '          test "$PREPARE" = success\n          npm publish ./x.tgz\n'), [["dryRun", "        run: |", "dry-run-can-publish", "the dry run runs npm publish; its publish dry run is release-step dry-run in the release-prepare action"]]],
  [
    "unpinned-action",
    "an action is referenced by a tag, in release.yml and in the action",
    () => ({
      release: swap(release, `      - uses: ${setupNode}\n`, "      - uses: actions/setup-node@v7\n"),
      action: swap(action, "  steps:\n    - name: Build\n", "  steps:\n    - uses: pnpm/action-setup@v6\n    - name: Build\n"),
    }),
    [
      ["action", "pnpm/action-setup@v6", "unpinned-action", "pnpm/action-setup@v6 is not pinned by a full commit SHA"],
      ["release", "actions/setup-node@v7", "unpinned-action", "actions/setup-node@v7 is not pinned by a full commit SHA"],
    ],
  ],
  ["unpinned-action", "a local action (./...) is not remote and needs no SHA", edit.action("  steps:\n    - name: Build\n", "  steps:\n    - uses: ./.github/actions/setup\n    - name: Build\n"), []],
  [
    "persisted-credentials",
    "a checkout keeps its credentials, in release.yml and in ci.yml",
    () => ({
      release: swap(release, `      - uses: ${checkout}\n        with:\n          persist-credentials: false\n      - uses: ./.github/actions/setup\n      - env:\n          TAG: \${{ github.ref_name }}\n        run: node gates/bin/install-check.ts`, `      - uses: ${checkout}\n      - uses: ./.github/actions/setup\n      - env:\n          TAG: \${{ github.ref_name }}\n        run: node gates/bin/install-check.ts`),
      ci: swap(ci, "        with:\n          persist-credentials: false\n      - uses: ./.github/actions/setup\n      - run: pnpm run gate:typecheck", "        with:\n          persist-credentials: true\n      - uses: ./.github/actions/setup\n      - run: pnpm run gate:typecheck"),
    }),
    [
      ["ci", checkout, "persisted-credentials", "actions/checkout must set persist-credentials: false"],
      ["release", checkout, "persisted-credentials", "actions/checkout must set persist-credentials: false", 4],
    ],
  ],
  // The dry run's gates job passes no secrets, so its graph differs from release.yml's too.
  [
    "secret-read",
    "a step reads a secret, and the gates job passes its secrets on",
    () => ({
      release: swap(swap(release, publishEnv, `${publishEnv}          REGISTRY_KEY: \${{ secrets.REGISTRY_KEY }}\n`), "      release: true\n", "      release: true\n    secrets: inherit\n"),
    }),
    [
      `${dryRunPath}:${String(lineOf(dryRun, "  gates:"))}: release-workflow: dry-run-graph: gates's secrets differs from release.yml's`,
      ["release", "secrets: inherit", "secret-read", "passes secrets to a called workflow; no secret may be read"],
      ["release", "REGISTRY_KEY:", "secret-read", "reads secrets.REGISTRY_KEY; no secret but GITHUB_TOKEN may be read"],
    ],
  ],
  ["secret-read", "secrets.GITHUB_TOKEN may be read", edit.release(publishEnv, `${publishEnv}          GH: \${{ secrets.GITHUB_TOKEN }}\n`), []],
  [
    "token-env",
    "a step sets NODE_AUTH_TOKEN, and a script exports NPM_TOKEN",
    () => ({
      release: swap(release, publishEnv, `${publishEnv}          NODE_AUTH_TOKEN: \${{ github.token }}\n`),
      action: swap(action, "      run: node gates/bin/release-step.ts dry-run\n", '      run: export NPM_TOKEN="$X"; node gates/bin/release-step.ts dry-run\n'),
    }),
    [
      ["action", "export NPM_TOKEN", "token-env", "sets NODE_AUTH_TOKEN or NPM_TOKEN; publishing uses trusted publishing, with no token"],
      ["release", "NODE_AUTH_TOKEN:", "token-env", "sets NODE_AUTH_TOKEN; publishing uses trusted publishing, with no token"],
    ],
  ],
  [
    "destructive-npm",
    "a step runs npm dist-tag, and another npm deprecate",
    () => ({ release: `${release}      - run: npm dist-tag add @ocelle/tokens@1.0.0 latest\n      - run: npm deprecate @ocelle/tokens@0.0.0-bootstrap.0 placeholder\n` }),
    [
      ["release", "npm dist-tag", "destructive-npm", "runs npm unpublish, deprecate or dist-tag, which no workflow may"],
      ["release", "npm deprecate", "destructive-npm", "runs npm unpublish, deprecate or dist-tag, which no workflow may"],
    ],
  ],
  ["gates-inputs", "the dry run's gates job passes a base", edit.dryRun("      release: false\n", "      base: ${{ needs.release-base.outputs.base }}\n      release: false\n"), [["dryRun", "      base: ${{ needs", "gates-inputs", "the dry run's gates job may not pass a base: mutation runs on the pull request's own range"]]],
  // The dry run's gates job still needs release-base and calls ci.yml, so its graph differs from release.yml's too.
  [
    "gates-inputs",
    "release.yml's gates job takes its base from elsewhere, needs nothing and calls another workflow",
    edit.release("    needs: release-base\n    uses: ./.github/workflows/ci.yml\n    with:\n      base: ${{ needs.release-base.outputs.base }}\n", "    uses: ./.github/workflows/other.yml\n    with:\n      base: ${{ github.event.before }}\n"),
    [
      `${dryRunPath}:${String(lineOf(dryRun, "    needs: release-base"))}: release-workflow: dry-run-graph: gates's needs differs from release.yml's`,
      `${dryRunPath}:${String(lineOf(dryRun, "    uses: ./.github/workflows/ci.yml"))}: release-workflow: dry-run-graph: gates's uses differs from release.yml's`,
      ["release", "  gates:", "gates-inputs", "the gates job must need release-base"],
      ["release", "uses: ./.github/workflows/other.yml", "gates-inputs", "the gates job must call ./.github/workflows/ci.yml"],
      ["release", "base: ${{ github.event.before }}", "gates-inputs", "release.yml's gates job must pass base: ${{ needs.release-base.outputs.base }}"],
    ],
  ],
  [
    "prepare-needs-gates",
    "prepare needs only release-base, in both workflows",
    () => ({ release: swap(release, "  prepare:\n    needs: gates\n", "  prepare:\n    needs: release-base\n"), dryRun: swap(dryRun, "  prepare:\n    needs: gates\n", "  prepare:\n    needs: release-base\n") }),
    [
      ["dryRun", "    needs: release-base", "prepare-needs-gates", "the prepare job must need gates", 2],
      ["release", "    needs: release-base", "prepare-needs-gates", "the prepare job must need gates", 2],
    ],
  ],
  ["publish-needs-prepare", "publish needs gates instead of prepare", edit.release("  publish:\n    needs: prepare\n", "  publish:\n    needs: gates\n"), [["release", "    needs: gates", "publish-needs-prepare", "the publish job must need prepare", 2]]],
  ["install-check-needs-publish", "install-check needs nothing", edit.release("  install-check:\n    needs: publish\n", "  install-check:\n"), [["release", "  install-check:", "install-check-needs-publish", "the install-check job must need publish"]]],
  [
    "publish-builds",
    "the publish job builds with pnpm and runs the shared setup",
    edit.release(`      - uses: ${download}\n`, `      - uses: ./.github/actions/setup\n      - run: pnpm --filter "./packages/*" -r build\n      - uses: ${download}\n`),
    [
      ["release", "      - uses: ./.github/actions/setup", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified", 3],
      ["release", "-r build", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified"],
    ],
  ],
  ["publish-builds", "the publish job runs npm install", edit.release(`      - uses: ${download}\n`, `      - run: npm install --ignore-scripts\n      - uses: ${download}\n`), [["release", "npm install", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified"]]],
  ["publish-order", "the publish job runs npm publish after release-step publish", edit.release("        run: node gates/bin/release-step.ts publish\n", '        run: node gates/bin/release-step.ts publish\n      - run: npm publish "$RUNNER_TEMP"/x.tgz --access public\n'), [["release", "run: npm publish", "publish-order", "runs npm publish; the only publishing step is release-step publish, whose order is fixed"]]],
  [
    "publish-order",
    "the publish job has no release-step publish step, and prepare runs it",
    () => ({
      release: swap(swap(release, "        run: node gates/bin/release-step.ts publish\n", "        run: echo nothing\n"), "        run: node gates/bin/release-step.ts check-tag\n", "        run: node gates/bin/release-step.ts check-tag && node gates/bin/release-step.ts publish\n"),
      dryRun: swap(dryRun, "        run: node gates/bin/release-step.ts check-tag --no-tag\n", "        run: node gates/bin/release-step.ts check-tag --no-tag && node gates/bin/release-step.ts publish\n"),
    }),
    [
      ["release", "check-tag && node", "publish-order", "runs release-step publish outside the publish job"],
      ["release", "    steps:", "publish-order", "the publish job must have exactly one release-step publish step, not 0", 3],
    ],
  ],
  [
    "publish-verifies-checksums",
    "release-step publish reads its digests from a file in the artifact",
    () => ({
      release: swap(release, "          SHA256_TOKENS: ${{ needs.prepare.outputs.sha256-tokens }}\n          SHA256_STYLES: ${{ needs.prepare.outputs.sha256-styles }}\n          SHA256_ELEMENTS: ${{ needs.prepare.outputs.sha256-elements }}\n        run: node gates/bin/release-step.ts publish\n", '        run: . "$TARBALLS/SHA256SUMS" && node gates/bin/release-step.ts publish\n'),
    }),
    [["release", "SHA256SUMS", "publish-verifies-checksums", "release-step publish must receive the digests of prepare's job outputs (SHA256_TOKENS, SHA256_STYLES, SHA256_ELEMENTS from needs.prepare.outputs.sha256-*)"]],
  ],
  ["publish-verifies-checksums", "one digest comes from elsewhere", edit.release("          SHA256_STYLES: ${{ needs.prepare.outputs.sha256-styles }}\n", "          SHA256_STYLES: ${{ needs.prepare.outputs.sha256-tokens }}\n"), [["release", "run: node gates/bin/release-step.ts publish", "publish-verifies-checksums", "release-step publish must receive the digests of prepare's job outputs (SHA256_STYLES from needs.prepare.outputs.sha256-*)"]]],
  ["publish-node-pin", "the publish job sets up Node by a version literal", edit.release("          node-version-file: .node-version\n", "          node-version: 26\n"), [["release", setupNode, "publish-node-pin", "the publish job must set up Node with actions/setup-node, node-version-file: .node-version and registry-url: https://registry.npmjs.org"]]],
  ["publish-node-pin", "the publish job checks out the whole tree", edit.release("          sparse-checkout: |\n            .node-version\n            gates/\n          sparse-checkout-cone-mode: false\n", ""), [["release", checkout, "publish-node-pin", "the publish job must check out only .node-version and gates/ (sparse-checkout)", 3]]],
  [
    "node-pin",
    "prepare runs release-step with no setup step before it, in both workflows",
    () => ({
      release: swap(release, "          fetch-depth: 0\n      - uses: ./.github/actions/setup\n      - env:\n          TAG", "          fetch-depth: 0\n      - env:\n          TAG"),
      dryRun: swap(dryRun, "          fetch-depth: 0\n      - uses: ./.github/actions/setup\n      - env:\n          TAG", "          fetch-depth: 0\n      - env:\n          TAG"),
    }),
    [
      ["dryRun", "      - env:", "node-pin", "job prepare runs node or pnpm before ./.github/actions/setup sets up the pinned Node"],
      ["release", "      - env:", "node-pin", "job prepare runs node or pnpm before ./.github/actions/setup sets up the pinned Node"],
    ],
  ],
  ["node-pin", "the install-check job runs node with no setup", edit.release("          persist-credentials: false\n      - uses: ./.github/actions/setup\n      - env:\n          TAG: ${{ github.ref_name }}\n        run: node gates/bin/install-check.ts", "          persist-credentials: false\n      - env:\n          TAG: ${{ github.ref_name }}\n        run: node gates/bin/install-check.ts"), [["release", "      - env:", "node-pin", "job install-check runs node or pnpm before ./.github/actions/setup sets up the pinned Node", 3]]],
  [
    "digest-after-pack",
    "the pack-contents gate runs between the pack and the digest",
    () => {
      const digestStep = "    - name: Digest\n      id: digest\n      shell: bash\n      run: node gates/bin/release-step.ts digest\n";
      const contents = '    - name: Pack contents\n      shell: bash\n      run: pnpm run gate:pack-contents -- --tarballs "$RUNNER_TEMP/t"\n';
      return { action: swap(action, digestStep + contents, contents + digestStep) };
    },
    [["action", "- name: Pack contents", "digest-after-pack", "the step directly after pnpm pack must be release-step digest"]],
  ],
  ["digest-after-pack", "the action does not pack", edit.action("pnpm pack --pack-destination", "cp -r . "), [["action", "  steps:", "digest-after-pack", "the action has no pnpm pack step"]]],
  [
    "rehearse-in-prepare",
    "the action runs neither install-check --from-tarballs nor --rehearse",
    () => ({ action: action.slice(0, action.indexOf("    - name: Install check on a copy\n")) }),
    [
      ["action", "  steps:", "rehearse-in-prepare", "the action does not run install-check --from-tarballs"],
      ["action", "  steps:", "rehearse-in-prepare", "the action does not run install-check --rehearse"],
    ],
  ],
  [
    "dry-run-via-release-step",
    "the action runs npm publish --dry-run itself",
    edit.action("      run: node gates/bin/release-step.ts dry-run\n", '      run: for t in "$RUNNER_TEMP"/t/*.tgz; do npm publish "$t" --dry-run; done\n'),
    [
      ["action", "  steps:", "dry-run-via-release-step", "the action does not run release-step dry-run"],
      ["action", "npm publish", "dry-run-via-release-step", "the action runs npm publish itself; its publish dry run is release-step dry-run"],
    ],
  ],
  ["dry-run-graph", "the dry run's prepare lacks a step release.yml's has", edit.dryRun(`      - uses: ${upload}\n        with:\n          name: release-tarballs\n          path: \${{ steps.prepare.outputs.tarballs }}/*.tgz\n`, ""), [["dryRun", "    steps:", "dry-run-graph", "prepare's step 5 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)", 2]]],
  ["dry-run-graph", "the dry run's release-prepare step passes a with: key release.yml's lacks", edit.dryRun("        uses: ./.github/actions/release-prepare\n", "        uses: ./.github/actions/release-prepare\n        with:\n          skip: \"true\"\n"), [["dryRun", "      - id: prepare", "dry-run-graph", "prepare's step 4 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)"]]],
  [
    "dry-run-graph",
    "the dry run's check-tag runs without --no-tag, and its release-base has other outputs",
    () => ({ dryRun: swap(swap(dryRun, "check-tag --no-tag", "check-tag"), "      base: ${{ steps.base.outputs.base }}\n", "      base: ${{ github.sha }}\n") }),
    [
      ["dryRun", "    outputs:", "dry-run-graph", "release-base's outputs differs from release.yml's"],
      ["dryRun", "      - env:", "dry-run-graph", "prepare's step 3 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)"],
    ],
  ],
  ["dry-run-graph", "the dry run has a publish job", () => ({ dryRun: `${dryRun}  publish:\n    needs: prepare\n    runs-on: ubuntu-24.04\n    steps:\n      - run: echo publish\n` }), [["dryRun", "  publish:", "dry-run-graph", "job publish is not in release.yml's pre-approval graph; the dry run's only other job is verdict"]]],
  ["dry-run-graph", "the release's four allowed differences (release: true, base, check-tag, tag) are no finding", () => ({}), []],
  ["dry-run-verdict", "the verdict job runs without if: always()", edit.dryRun("    if: always()\n", ""), [["dryRun", "  verdict:", "dry-run-verdict", "the verdict job must run with if: always(), so a skipped job cannot leave the check green"]]],
  ["dry-run-verdict", "the verdict job does not need prepare", edit.dryRun("    needs: [release-base, gates, prepare]\n", "    needs: [release-base, gates]\n"), [["dryRun", "needs: [release-base, gates]", "dry-run-verdict", verdictFail]]],
  [
    "dry-run-verdict",
    "the verdict job is named otherwise, reads only two results, and prepare carries its name",
    () => ({ dryRun: swap(swap(swap(dryRun, "    name: Release dry run\n", "    name: Dry run\n"), "          PREPARE: ${{ needs.prepare.result }}\n", ""), "  prepare:\n    needs: gates\n", "  prepare:\n    name: Release dry run\n    needs: gates\n") }),
    [
      ["dryRun", "    name: Release dry run", "dry-run-verdict", "job prepare also carries the name Release dry run"],
      ["dryRun", "    name: Dry run", "dry-run-verdict", "the verdict job must be named Release dry run"],
      ["dryRun", "    steps:", "dry-run-verdict", "the verdict job's run step must fail unless needs.release-base.result, needs.gates.result and needs.prepare.result are all success", 3],
    ],
  ],
  ["dry-run-concurrency", "the dry run has no concurrency group", edit.dryRun("concurrency:\n  group: release-dry-run-${{ github.event.pull_request.number }}\n  cancel-in-progress: true\n", ""), [["dryRun", "name: Release dry run", "dry-run-concurrency", "the dry run's concurrency must be group release-dry-run-${{ github.event.pull_request.number }} with cancel-in-progress: true"]]],
  ["dry-run-concurrency", "the dry run's concurrency does not cancel a superseded run", edit.dryRun("  cancel-in-progress: true\n", "  cancel-in-progress: false\n"), [["dryRun", "concurrency:", "dry-run-concurrency", "the dry run's concurrency must be group release-dry-run-${{ github.event.pull_request.number }} with cancel-in-progress: true"]]],
  ["signoff-skip-scope", "the Sign-off job is also skipped on some pull requests", edit.ci("    if: ${{ !inputs.release }}\n", "    if: ${{ !inputs.release && github.event.pull_request.head.repo.fork }}\n"), [["ci", "    if: ${{", "signoff-skip-scope", "the Sign-off job's only condition must be ${{ !inputs.release }}, so it runs on every pull request"]]],
  ["signoff-skip-scope", "the Sign-off range reads the base input", edit.ci("          BASE: ${{ github.event.pull_request.base.sha }}\n          HEAD", "          BASE: ${{ inputs.base || github.event.pull_request.base.sha }}\n          HEAD"), [["ci", "      - env:", "signoff-skip-scope", "the Sign-off range must be the pull request's (github.event.pull_request.base.sha to head.sha)", 2]]],
  ["release-input-caller", "the dry run's gates job passes release: true", edit.dryRun("      release: false\n", "      release: true\n"), [["dryRun", "release: true", "release-input-caller", "the gates job must pass release: false"]]],
  ["release-input-caller", "ci.yml's release input defaults to true", edit.ci("        default: false\n", "        default: true\n"), [["ci", "      release:", "release-input-caller", "ci.yml must declare the release input under workflow_call as a boolean with default false"]]],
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
    expect([...new Set(cases.map(([rule]) => rule))].sort()).toEqual([...workflowRules].sort());
  });

  it.each(cases)("%s: %s", (_rule, _name, change, expected) => {
    const { actual, wanted } = outcome(change, expected);
    expect(actual).toEqual(wanted);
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
  ["trigger", "the dry run's trigger may be the bare name pull_request", edit.dryRun("on:\n  pull_request:\n", "on: pull_request\n"), []],
  ["id-token-outside-publish", "ci.yml grants id-token at the workflow level", edit.ci("permissions:\n  contents: read\njobs:", "permissions:\n  contents: read\n  id-token: write\njobs:"), [["ci", "  id-token: write", "id-token-outside-publish", "id-token is granted at the workflow level; only the publish job bound to the npm-publish environment may have it"]]],
  ["id-token-outside-publish", "id-token: none grants nothing", edit.release("  prepare:\n    needs: gates\n", "  prepare:\n    needs: gates\n    permissions:\n      id-token: none\n"), []],
  ["id-token-outside-publish", "a ci.yml job bound to npm-publish may not hold id-token either", edit.ci("    name: Typecheck\n", "    name: Typecheck\n    environment: npm-publish\n    permissions:\n      id-token: write\n"), [["ci", "      id-token: write", "id-token-outside-publish", "job typecheck is granted id-token, but only the publish job bound to the npm-publish environment may be"]]],
  [
    "publish-not-in-environment",
    "the publish job runs in another environment",
    edit.release("    environment: npm-publish\n", "    environment: staging\n"),
    [
      ["release", "environment: staging", "publish-not-in-environment", "the publish job must run in the environment npm-publish, whose approval gates the publish"],
      ["release", "id-token: write", "id-token-outside-publish", "job publish is granted id-token, but only the publish job bound to the npm-publish environment may be"],
    ],
  ],
  ["publish-not-in-environment", "the publish job names npm-publish in the long form", edit.release("    environment: npm-publish\n", "    environment:\n      name: npm-publish\n"), []],
  ["publish-extra-write", "the publish job has no permissions", edit.release("    permissions:\n      contents: read\n      id-token: write\n", ""), [["release", "  publish:", "publish-extra-write", "the publish job's permissions must be exactly contents: read and id-token: write"]]],
  ["publish-extra-write", "the publish job is granted write-all", edit.release("    permissions:\n      contents: read\n      id-token: write\n", "    permissions: write-all\n"), [["release", "permissions: write-all", "publish-extra-write", "the publish job's permissions must be exactly contents: read and id-token: write"]]],
  ["publish-extra-write", "the publish job's permissions lack contents: read", edit.release("      contents: read\n      id-token: write\n", "      id-token: write\n"), [["release", "    permissions:", "publish-extra-write", "the publish job's permissions lack contents: read"]]],
  ["dry-run-can-publish", "a dry-run job is granted write-all", edit.dryRun("    if: always()\n", "    if: always()\n    permissions: write-all\n"), [["dryRun", "permissions: write-all", "dry-run-can-publish", "job verdict of the dry run is granted write-all"]]],
  [
    "unpinned-action",
    "a named step uses an action by tag, and a ci.yml job calls a remote reusable workflow by tag",
    () => ({
      action: swap(action, "  steps:\n    - name: Build\n", "  steps:\n    - name: Setup pnpm\n      uses: pnpm/action-setup@v6\n    - name: Build\n"),
      ci: `${ci}  reuse:\n    uses: octo-org/shared/.github/workflows/check.yml@v1\n`,
    }),
    [
      ["action", "uses: pnpm/action-setup@v6", "unpinned-action", "pnpm/action-setup@v6 is not pinned by a full commit SHA"],
      ["ci", "uses: octo-org/shared", "unpinned-action", "octo-org/shared/.github/workflows/check.yml@v1 is not pinned by a full commit SHA"],
    ],
  ],
  ["persisted-credentials", "persist-credentials may be the quoted string false", edit.release("          persist-credentials: false\n          sparse-checkout:", '          persist-credentials: "false"\n          sparse-checkout:'), []],
  [
    "secret-read",
    "secrets is read with a blank before the dot, and by index",
    edit.release(publishEnv, `${publishEnv}          ONE: \${{ secrets . REGISTRY_KEY }}\n          TWO: \${{ secrets ['REGISTRY_KEY'] }}\n`),
    [
      ["release", "ONE:", "secret-read", "reads secrets.REGISTRY_KEY; no secret but GITHUB_TOKEN may be read"],
      ["release", "TWO:", "secret-read", "reads secrets.[...]; no secret but GITHUB_TOKEN may be read"],
    ],
  ],
  [
    "secret-read",
    "a secrets key outside a job's own keys passes no secret: workflow_call's declaration, and a step input",
    () => ({
      ci: swap(ci, "  workflow_call:\n    inputs:\n", "  workflow_call:\n    secrets: {}\n    inputs:\n"),
      release: swap(release, "          persist-credentials: false\n          sparse-checkout:", "          persist-credentials: false\n          secrets: none\n          sparse-checkout:"),
    }),
    [],
  ],
  [
    "token-env",
    "a step sets NPM_TOKEN in its env, and a script sets NODE_AUTH_TOKEN with a blank before =",
    () => ({
      release: swap(release, publishEnv, `${publishEnv}          NPM_TOKEN: none\n`),
      action: swap(action, "      run: node gates/bin/release-step.ts dry-run\n", '      run: NODE_AUTH_TOKEN ="$X" node gates/bin/release-step.ts dry-run\n'),
    }),
    [
      ["action", "NODE_AUTH_TOKEN =", "token-env", "sets NODE_AUTH_TOKEN or NPM_TOKEN; publishing uses trusted publishing, with no token"],
      ["release", "NPM_TOKEN: none", "token-env", "sets NPM_TOKEN; publishing uses trusted publishing, with no token"],
    ],
  ],
  ["destructive-npm", "a step runs npm unpublish with two blanks", () => ({ release: `${release}      - run: npm  unpublish @ocelle/tokens@1.0.0\n` }), [["release", "npm  unpublish", "destructive-npm", "runs npm unpublish, deprecate or dist-tag, which no workflow may"]]],
  [
    "gates-inputs",
    "the dry run has no gates job",
    edit.dryRun("  gates:\n    needs: release-base\n    uses: ./.github/workflows/ci.yml\n    with:\n      release: false\n", ""),
    [
      ["dryRun", "jobs:", "gates-inputs", "there is no gates job calling ci.yml"],
      ["dryRun", "jobs:", "dry-run-graph", "job gates is missing from the dry run"],
    ],
  ],
  [
    "gates-inputs",
    "the gates job needs another job besides release-base, in both workflows",
    () => ({
      release: swap(release, "    needs: release-base\n    uses: ./.github/workflows/ci.yml\n", "    needs: [release-base, prepare]\n    uses: ./.github/workflows/ci.yml\n"),
      dryRun: swap(dryRun, "    needs: release-base\n    uses: ./.github/workflows/ci.yml\n", "    needs: [release-base, prepare]\n    uses: ./.github/workflows/ci.yml\n"),
    }),
    [
      ["dryRun", "needs: [release-base, prepare]", "gates-inputs", "the gates job must need release-base"],
      ["release", "needs: [release-base, prepare]", "gates-inputs", "the gates job must need release-base"],
    ],
  ],
  [
    "prepare-needs-gates",
    "the dry run has no prepare job",
    edit.dryRun(dryPrepare, ""),
    [
      ["dryRun", "jobs:", "prepare-needs-gates", "there is no prepare job"],
      ["dryRun", "jobs:", "dry-run-graph", "job prepare is missing from the dry run"],
    ],
  ],
  [
    "publish-order",
    "a named step of another job runs npm publish, and another release-step publish",
    () => ({ release: `${release}      - name: Publish\n        run: npm publish x.tgz\n      - name: Again\n        run: node gates/bin/release-step.ts publish\n` }),
    [
      ["release", "run: npm publish x.tgz", "publish-order", "runs npm publish; the only publishing step is release-step publish, whose order is fixed"],
      ["release", "run: node gates/bin/release-step.ts publish", "publish-order", "runs release-step publish outside the publish job", 2],
    ],
  ],
  [
    "publish-builds",
    "named steps of the publish job use the release-prepare action, set up pnpm and run npm ci with two blanks",
    () => ({
      release: swap(release, `      - uses: ${download}\n`, `      - name: Prepare\n        uses: ./.github/actions/release-prepare\n      - name: Pnpm\n        uses: ${pnpmSetup}\n      - name: Install\n        run: npm  ci\n      - uses: ${download}\n`),
    }),
    [
      ["release", "uses: ./.github/actions/release-prepare", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified", 2],
      ["release", `uses: ${pnpmSetup}`, "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified"],
      ["release", "run: npm  ci", "publish-builds", "the publish job may not build, pack or install; it publishes the tarballs prepare verified"],
    ],
  ],
  [
    "publish-node-pin",
    "the publish job sets up Node before its checkout, and lists the sparse paths in another order with trailing blanks",
    () => ({
      release: swap(release, publishCheckout + publishNode, `      - name: Node\n  ${publishNode.slice(2).replace("- uses:", "  uses:")}      - name: Checkout\n  ${publishCheckout.slice(2).replace("- uses:", "  uses:").replace("            .node-version\n            gates/\n", "            gates/  \n            .node-version\n")}`),
    }),
    [],
  ],
  [
    "publish-node-pin",
    "named steps of the publish job set up Node from another file and check out the whole tree",
    () => ({
      release: swap(release, publishCheckout + publishNode, `      - name: Checkout\n        uses: ${checkout}\n        with:\n          persist-credentials: false\n      - name: Node\n        uses: ${setupNode}\n        with:\n          node-version-file: .nvmrc\n          registry-url: https://registry.npmjs.org\n`),
    }),
    [
      ["release", `uses: ${checkout}`, "publish-node-pin", sparsePin, 3],
      ["release", `uses: ${setupNode}`, "publish-node-pin", publishPin],
    ],
  ],
  ["publish-node-pin", "the publish job sets up Node with both node-version-file and node-version", edit.release("          node-version-file: .node-version\n", "          node-version-file: .node-version\n          node-version: 26\n"), [["release", setupNode, "publish-node-pin", publishPin]]],
  ["publish-node-pin", "the publish job's registry-url only starts with npm's", edit.release("          registry-url: https://registry.npmjs.org\n", "          registry-url: https://registry.npmjs.org.example.net\n"), [["release", setupNode, "publish-node-pin", publishPin]]],
  ["publish-node-pin", "the publish job's registry-url only ends with npm's", edit.release("          registry-url: https://registry.npmjs.org\n", "          registry-url: mirror+https://registry.npmjs.org\n"), [["release", setupNode, "publish-node-pin", publishPin]]],
  [
    "publish-node-pin",
    "the publish job neither checks out nor sets up Node",
    edit.release(publishCheckout + publishNode, ""),
    [
      ["release", "    steps:", "publish-node-pin", sparsePin, 3],
      ["release", "    steps:", "publish-node-pin", publishPin, 3],
      ["release", "      - env:", "node-pin", nodePin("publish"), 2],
    ],
  ],
  [
    "node-pin",
    "prepare runs the release-prepare action with no setup step and no node step before it, in both workflows",
    () => ({ release: swap(release, prepareSetupRelease, ""), dryRun: swap(dryRun, prepareSetupDryRun, "") }),
    [
      ["dryRun", "      - id: prepare", "node-pin", nodePin("prepare")],
      ["release", "      - id: prepare", "node-pin", nodePin("prepare")],
    ],
  ],
  ["node-pin", "the install-check job sets up the pinned Node only after it runs node", () => ({ release: `${swap(release, installCheckRun, installCheckRun.replace("      - uses: ./.github/actions/setup\n", ""))}      - uses: ./.github/actions/setup\n` }), [["release", "      - env:", "node-pin", nodePin("install-check"), 3]]],
  ["node-pin", "a release.yml job other than publish sets up Node with setup-node", edit.release(installCheckRun, installCheckRun.replace("      - uses: ./.github/actions/setup\n", `      - uses: ${setupNode}\n        with:\n          node-version-file: .node-version\n`)), [["release", "      - env:", "node-pin", nodePin("install-check"), 3]]],
  [
    "node-pin",
    "a dry-run job named publish sets up Node with setup-node",
    () => ({ dryRun: `${dryRun}  publish:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: ${setupNode}\n        with:\n          node-version-file: .node-version\n      - run: node -e 0\n` }),
    [
      ["dryRun", "  publish:", "dry-run-graph", "job publish is not in release.yml's pre-approval graph; the dry run's only other job is verdict"],
      ["dryRun", "      - run: node -e 0", "node-pin", nodePin("publish")],
    ],
  ],
  [
    "digest-after-pack",
    "the action's pack, digest and dry-run commands may hold two blanks",
    () => ({
      action: swap(swap(swap(action, "pnpm pack --pack-destination", "pnpm  pack --pack-destination"), "release-step.ts digest", "release-step.ts  digest"), "release-step.ts dry-run", "release-step.ts  dry-run"),
    }),
    [],
  ],
  [
    "digest-after-pack",
    "the pack is the action's last step",
    () => ({ action: action.slice(0, action.indexOf("    - name: Digest\n")) }),
    [
      ["action", "  steps:", "rehearse-in-prepare", "the action does not run install-check --from-tarballs"],
      ["action", "  steps:", "rehearse-in-prepare", "the action does not run install-check --rehearse"],
      ["action", "  steps:", "dry-run-via-release-step", "the action does not run release-step dry-run"],
      ["action", "    - name: Pack", "digest-after-pack", "the step directly after pnpm pack must be release-step digest"],
    ],
  ],
  ["dry-run-graph", "release.yml has no release-base job", edit.release(release.slice(release.indexOf("  release-base:\n"), release.indexOf("  gates:\n")), ""), [`${dryRunPath}:${String(lineOf(dryRun, "jobs:"))}: release-workflow: dry-run-graph: job release-base is missing from release.yml`]],
  [
    "dry-run-graph",
    "the graph ignores the order of needs and of map keys, a job's environment and concurrency, an empty needs or steps list, and needs that are not names",
    () => ({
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
    [],
  ],
  ["dry-run-graph", "only release.yml's upload step passes a tag input, which only the release-prepare step may drop", edit.release("          name: release-tarballs\n          path: ${{ steps.prepare.outputs.tarballs }}/*.tgz\n", "          name: release-tarballs\n          path: ${{ steps.prepare.outputs.tarballs }}/*.tgz\n          tag: x\n"), [`${dryRunPath}:${String(lineOf(dryRun, `      - uses: ${upload}`))}: release-workflow: dry-run-graph: prepare's step 5 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)`]],
  [
    "dry-run-graph",
    "the dry run's gates job has no with",
    edit.dryRun("    with:\n      release: false\n", ""),
    [
      ["dryRun", "  gates:", "dry-run-graph", "gates's with differs from release.yml's"],
      ["dryRun", "  gates:", "release-input-caller", "the gates job must pass release: false"],
    ],
  ],
  ["dry-run-graph", "the dry run's gates job passes another input", edit.dryRun("      release: false\n", "      release: false\n      extra: x\n"), [["dryRun", "    with:", "dry-run-graph", "gates's with differs from release.yml's", 2]]],
  [
    "dry-run-graph",
    "the dry run's prepare has neither runs-on nor outputs: one finding each, in key order",
    edit.dryRun(dryPrepare, `  prepare:\n    needs: gates\n${dryPrepare.slice(dryPrepare.indexOf("    steps:\n"))}`),
    [
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's outputs differs from release.yml's"],
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's runs-on differs from release.yml's"],
    ],
  ],
  // Phase 3 review round 4 (T085): the mutation shard gates/lib/release-workflow-rules.ts:181-210 reported four regex
  // mutants of the command patterns Survived (the whole-file run had timed them out): \s for \s+ in npm publish and in
  // release-step publish, and the class before node, pnpm or npx negated or turned to \S. Once these patterns were
  // functions, the whole-file run reported five mutants of the pinned-reference pattern Survived too: each anchor
  // dropped, and the path of a reusable workflow cut to one character or its class negated.
  ["dry-run-can-publish", "the dry run runs npm publish with two blanks", edit.dryRun('          test "$PREPARE" = success\n', '          test "$PREPARE" = success\n          npm  publish ./x.tgz\n'), [["dryRun", "        run: |", "dry-run-can-publish", "the dry run runs npm publish; its publish dry run is release-step dry-run in the release-prepare action"]]],
  ["publish-order", "the publish job's release-step publish may hold two blanks", edit.release("        run: node gates/bin/release-step.ts publish\n", "        run: node gates/bin/release-step.ts  publish\n"), []],
  ["node-pin", "a word that only ends in node runs no node", edit.release(installCheckRun, `      - run: echo inode x\n${installCheckRun}`), []],
  ["node-pin", "a command line that runs node after a blank runs node", edit.release(installCheckRun, `      - run: cd gates && node -e 0\n${installCheckRun}`), [["release", "      - run: cd gates && node -e 0", "node-pin", nodePin("install-check")]]],
  ["unpinned-action", "a remote reusable workflow pinned by a full commit SHA is pinned", () => ({ ci: `${ci}  reuse:\n    uses: octo-org/shared/.github/workflows/check.yml@${"a".repeat(40)}\n` }), []],
  [
    "unpinned-action",
    "a reference with a scheme before owner/repo, and a ref one character longer than a SHA, are not pinned",
    edit.action("  steps:\n    - name: Build\n", `  steps:\n    - uses: docker://alpine/git@${"a".repeat(40)}\n    - uses: ${pnpmSetup}0\n    - name: Build\n`),
    [
      ["action", "docker://alpine/git@", "unpinned-action", `docker://alpine/git@${"a".repeat(40)} is not pinned by a full commit SHA`],
      ["action", `${pnpmSetup}0`, "unpinned-action", `${pnpmSetup}0 is not pinned by a full commit SHA`],
    ],
  ],
  // Phase 3 review round 4 (O4-01): the keys are compared in UTF-16 code-unit order, as a bare sort() put them: an
  // upper-case letter before a lower-case one and `-` before `_`, which neither the keys' own order nor the locale's
  // (localeCompare) gives.
  [
    "dry-run-graph",
    "release.yml's prepare has keys the dry run's lacks: one finding each, in code-unit order",
    edit.release("  prepare:\n    needs: gates\n", "  prepare:\n    needs: gates\n    timeout_minutes: 5\n    timeout-minutes: 5\n    Zone: x\n"),
    [
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's Zone differs from release.yml's"],
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's timeout-minutes differs from release.yml's"],
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's timeout_minutes differs from release.yml's"],
    ],
  ],
  // Phase 3 review round 2 (R2-01): a list read by a name ends the path, so the "step 1 differs" finding, whose path
  // is jobs.prepare.steps.0, names the job's line and not the line of the list's first item.
  [
    "dry-run-graph",
    "the dry run's prepare is a list, not a mapping: every finding names the job's line",
    edit.dryRun(dryPrepare, "  prepare:\n    - runs-on: ubuntu-24.04\n"),
    [
      ["dryRun", "  prepare:", "prepare-needs-gates", "the prepare job must need gates"],
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's needs differs from release.yml's"],
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's outputs differs from release.yml's"],
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's runs-on differs from release.yml's"],
      ["dryRun", "  prepare:", "dry-run-graph", "prepare's step 1 differs from release.yml's (the allowed differences: check-tag --no-tag, and no tag for the release-prepare action)"],
    ],
  ],
  [
    "dry-run-graph",
    "check-tag may hold two blanks, and both release-prepare steps may pass another input",
    () => ({
      release: swap(swap(release, "release-step.ts check-tag\n", "release-step.ts  check-tag\n"), "          tag: ${{ github.ref_name }}\n", "          tag: ${{ github.ref_name }}\n          extra: x\n"),
      dryRun: swap(swap(dryRun, "release-step.ts check-tag --no-tag\n", "release-step.ts  check-tag --no-tag\n"), "        uses: ./.github/actions/release-prepare\n", "        uses: ./.github/actions/release-prepare\n        with:\n          extra: x\n"),
    }),
    [],
  ],
  ["dry-run-verdict", "the dry run has no verdict job", () => ({ dryRun: dryRun.slice(0, dryRun.indexOf("  verdict:\n")) }), [["dryRun", "jobs:", "dry-run-verdict", "the dry run has no verdict job named Release dry run"]]],
  ["dry-run-verdict", "the verdict job's if may be the expression ${{ always() }}", edit.dryRun("    if: always()\n", "    if: ${{ always() }}\n"), []],
  ["dry-run-verdict", "the verdict job runs with if: success()", edit.dryRun("    if: always()\n", "    if: success()\n"), [["dryRun", "    if: success()", "dry-run-verdict", "the verdict job must run with if: always(), so a skipped job cannot leave the check green"]]],
  ["dry-run-verdict", "the verdict job has a second step that does not compare", () => ({ dryRun: `${dryRun}      - run: echo done\n` }), []],
  ["dry-run-verdict", "the verdict job has a step that uses an action", () => ({ dryRun: `${dryRun}      - uses: ./.github/actions/setup\n` }), [["dryRun", "    steps:", "dry-run-verdict", verdictStep, 3]]],
  ["dry-run-verdict", "the verdict job reads the three results but tests none against success", () => ({ dryRun: dryRun.replaceAll("\" = success\n", "\" = ok\n") }), [["dryRun", "    steps:", "dry-run-verdict", verdictStep, 3]]],
  ["signoff-skip-scope", "ci.yml has no signoff job", () => ({ ci: ci.slice(0, ci.indexOf("  signoff:\n")) }), [["ci", "jobs:", "signoff-skip-scope", "ci.yml has no signoff job"]]],
  ["signoff-skip-scope", "the Sign-off job has no if", edit.ci("    if: ${{ !inputs.release }}\n", ""), [["ci", "  signoff:", "signoff-skip-scope", "the Sign-off job's only condition must be ${{ !inputs.release }}, so it runs on every pull request"]]],
  ["signoff-skip-scope", "the Sign-off step has a condition", edit.ci("        run: pnpm run gate:signoff", "        if: always()\n        run: pnpm run gate:signoff"), [["ci", "        if: always()", "signoff-skip-scope", "a step of the Sign-off job has a condition"]]],
  ["signoff-skip-scope", "the Sign-off range ends at the pushed commit", edit.ci("          HEAD: ${{ github.event.pull_request.head.sha }}\n", "          HEAD: ${{ github.sha }}\n"), [["ci", "      - env:", "signoff-skip-scope", "the Sign-off range must be the pull request's (github.event.pull_request.base.sha to head.sha)", 2]]],
  ["release-input-caller", "release.yml's gates job passes no release input", edit.release("      release: true\n", ""), [["release", "  gates:", "release-input-caller", "the gates job must pass release: true"]]],
  ["release-input-caller", "another release.yml job calls ci.yml without the release input", () => ({ release: `${release}  lint:\n    uses: ./.github/workflows/ci.yml\n` }), []],
];

describe("release-workflow rule edges (030 phase 3 review round 1, R1-01)", () => {
  it.each(edges)("%s: %s", (_rule, _name, change, expected) => {
    const { actual, wanted } = outcome(change, expected);
    expect(actual).toEqual(wanted);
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
