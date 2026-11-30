import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { atLeast, base, checkTag, classifyView, digest, dryRun, packageTarballs, publish, releasePackages, retryBound, retryInterval } from "../lib/release-steps.ts";
import type { Clock, Command, CommandResult, Manifest, Tarball } from "../lib/release-steps.ts";

// 030 US3 (T035; FR-020 to FR-025; research.md R-02, R-10; contracts/release-workflow.md § release-step): the release
// steps with an injected git, npm and clock. `base`: the tagged commit's parent once a v* tag is reachable from it,
// else gates/release/first-release-base; `check-tag`: the tag against the shared version and the commit against
// origin/main, and `--no-tag`; `digest`: the SHA-256 outputs; `dry-run`: npm publish --dry-run only for a package the
// registry does not have; `publish`: the digests first, npm at least 11.5.1, the order tokens, styles, elements, skips,
// retries every 30 s for at most 10 minutes, a failed publish re-checked before any retry, a failure stopping before
// the next package, never unpublish, deprecate or dist-tag.
const sha = "1".repeat(40);
const parent = "2".repeat(40);
const first = "3".repeat(40);

const ok = (stdout = ""): CommandResult => ({ exitCode: 0, stdout, stderr: "" });
const fail = (exitCode: number, stderr = "", stdout = ""): CommandResult => ({ exitCode, stdout, stderr });
const notFound = fail(1, "npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/@ocelle%2ftokens - Not found");
const networkError = fail(1, "npm error code ECONNRESET\nnpm error network aborted");

/** A command fake: each call is recorded and answered by the first rule whose prefix its arguments start with. */
function fake(rules: readonly (readonly [string, CommandResult | (() => CommandResult)])[]): { readonly run: Command; readonly calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    run: (args) => {
      const line = args.join(" ");
      calls.push(line);
      const rule = rules.find(([prefix]) => line.startsWith(prefix));
      const answer = rule?.[1] ?? fail(127, `no fake answer for ${line}`);
      return Promise.resolve(typeof answer === "function" ? answer() : answer);
    },
  };
}

/** A fake clock: sleeping moves the time on, and every sleep is recorded. */
function clock(): Clock & { readonly sleeps: number[] } {
  let time = 1_000_000;
  const sleeps: number[] = [];
  return {
    sleeps,
    now: () => time,
    sleep: (milliseconds) => {
      sleeps.push(milliseconds);
      time += milliseconds;
      return Promise.resolve();
    },
  };
}

/** Answers that run through a list, the last one repeated. */
function sequence(...answers: readonly CommandResult[]): () => CommandResult {
  let index = 0;
  return () => answers[Math.min(index++, answers.length - 1)] ?? ok();
}

const version = "1.0.0";
const files: readonly Tarball[] = [
  { file: "ocelle-elements-1.0.0.tgz", bytes: new TextEncoder().encode("elements tarball") },
  { file: "ocelle-styles-1.0.0.tgz", bytes: new TextEncoder().encode("styles tarball") },
  { file: "ocelle-tokens-1.0.0.tgz", bytes: new TextEncoder().encode("tokens tarball") },
];
const hex = (text: string): string => createHash("sha256").update(text).digest("hex");
const expected = { "sha256-tokens": hex("tokens tarball"), "sha256-styles": hex("styles tarball"), "sha256-elements": hex("elements tarball") };
const dir = "/release/tarballs";
const view = (name: string): string => `view ${name}@${version} version --json`;
const published = ok(JSON.stringify(version));
const publishOf = (pkg: string): string => `publish ${join(dir, `ocelle-${pkg}-1.0.0.tgz`)} --access public --provenance`;
const dryRunOf = (pkg: string): string => `publish ${join(dir, `ocelle-${pkg}-1.0.0.tgz`)} --dry-run`;
const npm11 = ["--version", ok("11.6.2\n")] as const;

describe("release-step base (PLAN-FRESH-3-001 (a))", () => {
  it("returns the tagged commit's parent when a v* tag is reachable from the parent", async () => {
    const git = fake([[`rev-parse --verify ${sha}^`, ok(`${parent}\n`)], [`tag --merged ${parent} --list v*`, ok("v0.9.0\nv1.0.0\n")]]);
    expect(await base(sha, `${first}\n`, git.run)).toEqual({
      exit: 0,
      lines: [`base: ${parent}, the parent of ${sha} (v* tags reachable from it: v0.9.0, v1.0.0)`],
      errors: [],
      outputs: [["base", parent]],
    });
  });

  it("returns gates/release/first-release-base when no v* tag is reachable from the parent, after checking it is a commit", async () => {
    const git = fake([[`rev-parse --verify ${sha}^`, ok(`${parent}\n`)], [`tag --merged ${parent} --list v*`, ok("")], [`rev-parse --verify ${first}^{commit}`, ok(`${first}\n`)]]);
    const result = await base(sha, `${first}\n`, git.run);
    expect({ result, calls: git.calls }).toEqual({
      result: { exit: 0, lines: [`base: ${first}, from gates/release/first-release-base (no v* tag is reachable from ${parent})`], errors: [], outputs: [["base", first]] },
      calls: [`rev-parse --verify ${sha}^`, `tag --merged ${parent} --list v*`, `rev-parse --verify ${first}^{commit}`],
    });
  });

  it("exits 2 when the first-release base is not one full SHA, is not a commit, or the commit has no parent", async () => {
    const noTag = (known: CommandResult): Command => fake([[`rev-parse --verify ${sha}^`, ok(parent)], [`tag --merged ${parent} --list v*`, ok("")], [`rev-parse --verify ${first}^{commit}`, known]]).run;
    expect([
      await base(sha, "abc123\n", noTag(ok(first))),
      await base(sha, `${first}\n${first}\n`, noTag(ok(first))),
      await base(sha, first, noTag(fail(128, "fatal: Needed a single revision"))),
      await base(sha, first, fake([[`rev-parse --verify ${sha}^`, fail(128, "fatal: bad revision")]]).run),
      await base(sha, first, fake([[`rev-parse --verify ${sha}^`, ok(parent)], ["tag", fail(128, "fatal: bad object")]]).run),
    ].map(({ exit, errors, outputs }) => ({ exit, errors, outputs }))).toEqual([
      { exit: 2, errors: ["base: gates/release/first-release-base does not hold one full commit SHA"], outputs: [] },
      { exit: 2, errors: ["base: gates/release/first-release-base does not hold one full commit SHA"], outputs: [] },
      { exit: 2, errors: [`base: ${first} of gates/release/first-release-base is not a commit of this checkout (exit 128: fatal: Needed a single revision)`], outputs: [] },
      { exit: 2, errors: [`base: ${sha} has no parent commit (exit 128: fatal: bad revision)`], outputs: [] },
      { exit: 2, errors: [`base: cannot list the v* tags reachable from ${parent} (exit 128: fatal: bad object)`], outputs: [] },
    ]);
  });
});

describe("release-step check-tag (contracts/release-workflow.md)", () => {
  const manifests = (styles = version): Manifest[] => [
    { dir: "tokens", name: "@ocelle/tokens", version },
    { dir: "styles", name: "@ocelle/styles", version: styles },
    { dir: "elements", name: "@ocelle/elements", version },
  ];
  const onMain = fake([[`merge-base --is-ancestor ${sha} origin/main`, ok()]]);

  it("passes a tag v<version> on a commit that is an ancestor of origin/main", async () => {
    expect(await checkTag({ tag: "v1.0.0", sha, manifests: manifests() }, onMain.run)).toEqual({ exit: 0, lines: [`check-tag: v1.0.0 is the version of the three packages, and ${sha} is on origin/main`], errors: [], outputs: [] });
  });

  it("fails a tag that is not v<version>", async () => {
    const result = await checkTag({ tag: "v1.0.1", sha, manifests: manifests() }, onMain.run);
    expect({ exit: result.exit, lines: result.lines }).toEqual({ exit: 1, lines: ["check-tag: tag-mismatch: the tag v1.0.1 is not v1.0.0, the version of the three packages"] });
  });

  it("fails packages whose versions differ, naming the package", async () => {
    const result = await checkTag({ tag: "v1.0.0", sha, manifests: manifests("1.0.1") }, onMain.run);
    expect({ exit: result.exit, lines: result.lines }).toEqual({ exit: 1, lines: ["check-tag: version-mismatch: @ocelle/styles has version 1.0.1, @ocelle/tokens 1.0.0"] });
  });

  it("fails a commit that is not an ancestor of origin/main, and exits 2 when the test cannot run", async () => {
    const off = await checkTag({ tag: "v1.0.0", sha, manifests: manifests() }, fake([["merge-base", fail(1)]]).run);
    const broken = await checkTag({ tag: "v1.0.0", sha, manifests: manifests() }, fake([["merge-base", fail(128, "fatal: Not a valid object name origin/main")]]).run);
    expect({ off: { exit: off.exit, lines: off.lines }, broken: { exit: broken.exit, errors: broken.errors } }).toEqual({
      off: { exit: 1, lines: [`check-tag: not-on-main: ${sha} is not an ancestor of origin/main`] },
      broken: { exit: 2, errors: [`check-tag: cannot test whether ${sha} is an ancestor of origin/main (exit 128: fatal: Not a valid object name origin/main)`] },
    });
  });

  it("with --no-tag checks one shared version and that origin/main resolves, and says the tag comparison and the ancestor test are skipped", async () => {
    const git = fake([["rev-parse --verify --quiet origin/main^{commit}", ok(parent)]]);
    const result = await checkTag({ sha, manifests: manifests() }, git.run);
    expect({ result, calls: git.calls }).toEqual({
      result: { exit: 0, lines: ["check-tag: no tag given: the tag comparison and the ancestor test are skipped; the three packages share version 1.0.0 and origin/main resolves"], errors: [], outputs: [] },
      calls: ["rev-parse --verify --quiet origin/main^{commit}"],
    });
  });

  it("with --no-tag fails differing versions and an origin/main that does not resolve", async () => {
    const result = await checkTag({ sha, manifests: manifests("1.1.0") }, fake([["rev-parse", fail(1)]]).run);
    expect({ exit: result.exit, lines: result.lines }).toEqual({
      exit: 1,
      lines: ["check-tag: version-mismatch: @ocelle/styles has version 1.1.0, @ocelle/tokens 1.0.0", "check-tag: no-origin-main: origin/main does not resolve in this checkout (check out with fetch-depth: 0)"],
    });
  });
});

describe("release-step digest (PLAN-A11Y-SECURITY-1-004)", () => {
  it("writes the SHA-256 of each tarball as the outputs sha256-tokens, sha256-styles and sha256-elements, in the publish order", () => {
    expect(digest(files)).toEqual({
      exit: 0,
      lines: [`sha256-tokens: ${expected["sha256-tokens"]} (ocelle-tokens-1.0.0.tgz)`, `sha256-styles: ${expected["sha256-styles"]} (ocelle-styles-1.0.0.tgz)`, `sha256-elements: ${expected["sha256-elements"]} (ocelle-elements-1.0.0.tgz)`],
      errors: [],
      outputs: [["sha256-tokens", expected["sha256-tokens"]], ["sha256-styles", expected["sha256-styles"]], ["sha256-elements", expected["sha256-elements"]]],
    });
  });

  it("exits 2 for a missing, a doubled or a stray tarball, and ignores files that are not tarballs", () => {
    const extra = (file: string): Tarball[] => [...files, { file, bytes: new Uint8Array() }];
    expect([digest(files.slice(1)), digest(extra("ocelle-tokens-1.0.1.tgz")), digest(extra("other-1.0.0.tgz")), digest(extra("notes.txt"))].map(({ exit, errors }) => ({ exit, errors }))).toEqual([
      { exit: 2, errors: ["digest: 0 tarballs of @ocelle/elements (expected one ocelle-elements-<version>.tgz)"] },
      { exit: 2, errors: ["digest: 2 tarballs of @ocelle/tokens (expected one ocelle-tokens-<version>.tgz)"] },
      { exit: 2, errors: ["digest: the tarball other-1.0.0.tgz belongs to none of the three packages"] },
      { exit: 0, errors: [] },
    ]);
  });

  it("reads each package's version from its tarball's name, tokens, styles and elements in that order", () => {
    const tarballs = packageTarballs(files);
    expect(typeof tarballs === "string" ? tarballs : tarballs.map(({ pkg, file, version: v }) => [pkg.name, file, v])).toEqual([
      ["@ocelle/tokens", "ocelle-tokens-1.0.0.tgz", "1.0.0"],
      ["@ocelle/styles", "ocelle-styles-1.0.0.tgz", "1.0.0"],
      ["@ocelle/elements", "ocelle-elements-1.0.0.tgz", "1.0.0"],
    ]);
    expect(releasePackages.map(({ name, output, env }) => [name, output, env])).toEqual([
      ["@ocelle/tokens", "sha256-tokens", "SHA256_TOKENS"],
      ["@ocelle/styles", "sha256-styles", "SHA256_STYLES"],
      ["@ocelle/elements", "sha256-elements", "SHA256_ELEMENTS"],
    ]);
  });
});

describe("classifyView (npm view <name>@<v> version --json)", () => {
  it("reads the version as found, E404 or no output as not there, and anything else as an error", () => {
    expect([
      classifyView(published, version),
      classifyView(ok('["0.9.0","1.0.0"]'), version),
      classifyView(notFound, version),
      classifyView(fail(1, "", '{"error":{"code":"E404","summary":"Not Found"}}'), version),
      classifyView(ok("\n"), version),
      classifyView(networkError, version),
      classifyView(ok('"0.9.0"'), version),
      classifyView(ok("not json"), version),
    ]).toEqual([
      { state: "found" },
      { state: "found" },
      { state: "absent" },
      { state: "absent" },
      { state: "absent" },
      { state: "error", detail: "exit 1: npm error code ECONNRESET" },
      { state: "error", detail: 'npm view printed "0.9.0", not 1.0.0' },
      { state: "error", detail: "npm view printed no JSON: not json" },
    ]);
  });
});

describe("release-step dry-run (operator decision PLAN-FRESH-2-001 (a))", () => {
  it("runs npm publish <tgz> --dry-run, and nothing else, for each package the registry does not have", async () => {
    const npm = fake([["view", notFound], ["publish", ok()]]);
    const result = await dryRun({ dir, files }, npm.run, clock());
    expect({ result, calls: npm.calls }).toEqual({
      result: { exit: 0, lines: ["@ocelle/tokens@1.0.0: dry run passed", "@ocelle/styles@1.0.0: dry run passed", "@ocelle/elements@1.0.0: dry run passed"], errors: [], outputs: [] },
      calls: [view("@ocelle/tokens"), dryRunOf("tokens"), view("@ocelle/styles"), dryRunOf("styles"), view("@ocelle/elements"), dryRunOf("elements")],
    });
  });

  it("reports a package already published as dry run skipped, with no npm publish call at all", async () => {
    const npm = fake([["view", published], ["publish", ok()]]);
    const result = await dryRun({ dir, files }, npm.run, clock());
    expect({ result, publishes: npm.calls.filter((call) => call.startsWith("publish")) }).toEqual({
      result: { exit: 0, lines: ["@ocelle/tokens@1.0.0: already published, dry run skipped", "@ocelle/styles@1.0.0: already published, dry run skipped", "@ocelle/elements@1.0.0: already published, dry run skipped"], errors: [], outputs: [] },
      publishes: [],
    });
  });

  it("after a partial publish skips tokens and dry-runs styles and elements", async () => {
    const npm = fake([[view("@ocelle/tokens"), published], ["view", notFound], ["publish", ok()]]);
    const result = await dryRun({ dir, files }, npm.run, clock());
    expect({ lines: result.lines, publishes: npm.calls.filter((call) => call.startsWith("publish")) }).toEqual({
      lines: ["@ocelle/tokens@1.0.0: already published, dry run skipped", "@ocelle/styles@1.0.0: dry run passed", "@ocelle/elements@1.0.0: dry run passed"],
      publishes: [dryRunOf("styles"), dryRunOf("elements")],
    });
  });

  it("retries an npm view error every 30 s and fails naming the package once 10 minutes have passed", async () => {
    const time = clock();
    const npm = fake([["view", networkError]]);
    const result = await dryRun({ dir, files }, npm.run, time);
    expect({ result, views: npm.calls.length, sleeps: [...new Set(time.sleeps)], waited: time.sleeps.reduce((sum, ms) => sum + ms, 0) }).toEqual({
      result: { exit: 1, lines: ["dry-run: registry-unreachable: @ocelle/tokens@1.0.0: npm view failed for 10 minutes (exit 1: npm error code ECONNRESET)"], errors: [], outputs: [] },
      views: retryBound / retryInterval + 1,
      sleeps: [retryInterval],
      waited: retryBound,
    });
  });

  it("fails naming the package when its dry run fails, and runs nothing for the next package", async () => {
    const npm = fake([["view", notFound], [dryRunOf("styles"), fail(1, "npm error code EPUBLISHCONFLICT")], ["publish", ok()]]);
    const result = await dryRun({ dir, files }, npm.run, clock());
    expect({ result, last: npm.calls.at(-1) }).toEqual({
      result: { exit: 1, lines: ["@ocelle/tokens@1.0.0: dry run passed", "dry-run: dry-run-failed: @ocelle/styles@1.0.0: npm publish --dry-run failed (exit 1: npm error code EPUBLISHCONFLICT)"], errors: [], outputs: [] },
      last: dryRunOf("styles"),
    });
  });
});

describe("release-step publish (FR-023 to FR-025)", () => {
  const publishes = (calls: readonly string[]): string[] => calls.filter((call) => call.startsWith("publish"));

  it("publishes all three new packages in the order tokens, styles, elements, each with --access public --provenance", async () => {
    const npm = fake([npm11, ["view", notFound], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, clock());
    expect({ result, calls: npm.calls }).toEqual({
      result: { exit: 0, lines: ["@ocelle/tokens@1.0.0: published", "@ocelle/styles@1.0.0: published", "@ocelle/elements@1.0.0: published"], errors: [], outputs: [] },
      calls: ["--version", view("@ocelle/tokens"), publishOf("tokens"), view("@ocelle/styles"), publishOf("styles"), view("@ocelle/elements"), publishOf("elements")],
    });
  });

  it("skips and reports every package already published", async () => {
    const npm = fake([npm11, ["view", published], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, clock());
    expect({ lines: result.lines, exit: result.exit, publishes: publishes(npm.calls) }).toEqual({
      lines: ["@ocelle/tokens@1.0.0: already published, skipped", "@ocelle/styles@1.0.0: already published, skipped", "@ocelle/elements@1.0.0: already published, skipped"],
      exit: 0,
      publishes: [],
    });
  });

  it("after a partial publish (tokens on the registry) publishes styles and elements only", async () => {
    const npm = fake([npm11, [view("@ocelle/tokens"), published], ["view", notFound], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, clock());
    expect({ lines: result.lines, publishes: publishes(npm.calls) }).toEqual({
      lines: ["@ocelle/tokens@1.0.0: already published, skipped", "@ocelle/styles@1.0.0: published", "@ocelle/elements@1.0.0: published"],
      publishes: [publishOf("styles"), publishOf("elements")],
    });
  });

  it("retries an npm view network error after 30 s and publishes once the registry answers", async () => {
    const time = clock();
    const npm = fake([npm11, [view("@ocelle/tokens"), sequence(networkError, networkError, notFound)], ["view", notFound], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, time);
    expect({ exit: result.exit, sleeps: time.sleeps, tokens: npm.calls.filter((call) => call.includes("@ocelle/tokens") || call.includes("ocelle-tokens")) }).toEqual({
      exit: 0,
      sleeps: [retryInterval, retryInterval],
      tokens: [view("@ocelle/tokens"), view("@ocelle/tokens"), view("@ocelle/tokens"), publishOf("tokens")],
    });
  });

  it("fails naming the package when npm view keeps failing for 10 minutes, and publishes nothing after it", async () => {
    const time = clock();
    const npm = fake([npm11, [view("@ocelle/tokens"), published], ["view", networkError], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, time);
    expect({ result, publishes: publishes(npm.calls), waited: time.sleeps.reduce((sum, ms) => sum + ms, 0) }).toEqual({
      result: { exit: 1, lines: ["@ocelle/tokens@1.0.0: already published, skipped", "publish: registry-unreachable: @ocelle/styles@1.0.0: npm view failed for 10 minutes (exit 1: npm error code ECONNRESET)"], errors: [], outputs: [] },
      publishes: [],
      waited: retryBound,
    });
  });

  it("re-checks a failed publish with npm view before any retry, and reports and skips a version that is now visible", async () => {
    const time = clock();
    const npm = fake([npm11, [view("@ocelle/tokens"), sequence(notFound, published)], ["view", notFound], [publishOf("tokens"), fail(1, "npm error code E504 gateway timeout")], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, time);
    expect({ lines: result.lines, exit: result.exit, sleeps: time.sleeps, tokens: npm.calls.filter((call) => call.includes("tokens")) }).toEqual({
      lines: ["@ocelle/tokens@1.0.0: on the registry after a failed publish (exit 1: npm error code E504 gateway timeout), skipped", "@ocelle/styles@1.0.0: published", "@ocelle/elements@1.0.0: published"],
      exit: 0,
      sleeps: [],
      tokens: [view("@ocelle/tokens"), publishOf("tokens"), view("@ocelle/tokens")],
    });
  });

  it("retries a failed publish that is not visible after 30 s, and stops naming the package once 10 minutes have passed, before the next package", async () => {
    const time = clock();
    const npm = fake([npm11, ["view", notFound], [publishOf("styles"), fail(1, "npm error code E503")], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, time);
    const styles = npm.calls.filter((call) => call === publishOf("styles")).length;
    expect({ result, styles, elements: npm.calls.filter((call) => call.includes("elements")), waited: time.sleeps.reduce((sum, ms) => sum + ms, 0) }).toEqual({
      result: { exit: 1, lines: ["@ocelle/tokens@1.0.0: published", "publish: publish-failed: @ocelle/styles@1.0.0: npm publish failed for 10 minutes (exit 1: npm error code E503)"], errors: [], outputs: [] },
      styles: retryBound / retryInterval + 1,
      elements: [],
      waited: retryBound,
    });
  });

  it("publishes nothing and calls no npm when a tarball's SHA-256 differs from prepare's digest (digest-mismatch)", async () => {
    const npm = fake([npm11, ["view", notFound], ["publish", ok()]]);
    const wrong = { ...expected, "sha256-styles": "0".repeat(64) };
    const result = await publish({ dir, files, expected: wrong }, npm.run, clock());
    expect({ result, calls: npm.calls }).toEqual({
      result: { exit: 1, lines: [`publish: digest-mismatch: @ocelle/styles: ocelle-styles-1.0.0.tgz has SHA-256 ${expected["sha256-styles"]}, prepare packed ${"0".repeat(64)}; nothing published`], errors: [], outputs: [] },
      calls: [],
    });
  });

  it("exits 2 and calls no npm when an expected digest is missing or not a SHA-256", async () => {
    const npm = fake([npm11, ["view", notFound], ["publish", ok()]]);
    const result = await publish({ dir, files, expected: { "sha256-tokens": expected["sha256-tokens"], "sha256-styles": "", "sha256-elements": "abc" } }, npm.run, clock());
    expect({ exit: result.exit, errors: result.errors, calls: npm.calls }).toEqual({ exit: 2, errors: ["publish: no expected digest for sha256-styles, sha256-elements (from needs.prepare.outputs)"], calls: [] });
  });

  it("fails before any registry call when npm is older than 11.5.1, naming the version", async () => {
    const npm = fake([["--version", ok("10.9.9\n")], ["view", notFound], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, clock());
    expect({ result, calls: npm.calls }).toEqual({
      result: { exit: 1, lines: ["publish: npm-too-old: npm 10.9.9 is older than 11.5.1, the first version with trusted publishing; nothing published"], errors: [], outputs: [] },
      calls: ["--version"],
    });
  });

  it("never runs npm unpublish, deprecate or dist-tag, on any path", async () => {
    const paths = [
      fake([npm11, ["view", notFound], ["publish", ok()]]),
      fake([npm11, ["view", sequence(notFound, networkError)], ["publish", fail(1, "npm error code E500")]]),
      fake([npm11, ["view", published]]),
    ];
    for (const npm of paths) await publish({ dir, files, expected }, npm.run, clock());
    expect(paths.flatMap((npm) => npm.calls).filter((call) => /^(?:unpublish|deprecate|dist-tag)\b/.test(call) || /\b(?:unpublish|deprecate|dist-tag)\b/.test(call))).toEqual([]);
    expect(paths.map((npm) => npm.calls.length > 1)).toEqual([true, true, true]);
  });
});

describe("atLeast (npm 11.5.1, research.md R-01)", () => {
  it("compares major, minor and patch as numbers", () => {
    expect([atLeast("11.5.1", "11.5.1"), atLeast("11.10.0", "11.5.1"), atLeast("12.0.0", "11.5.1"), atLeast("11.5.0", "11.5.1"), atLeast("10.99.99", "11.5.1"), atLeast("11.4.9", "11.5.1"), atLeast("eleven", "11.5.1")]).toEqual([true, true, true, false, false, false, false]);
  });
});

// Phase 3 review round 1 (R1-02): the edges the mutation run found untested. A failed command's detail is its first
// non-blank line of stderr, else of stdout, cut at 200 characters, or the bare exit code; the tag list and npm view's
// output are trimmed; a tag mismatch is reported only when the versions agree; an expected digest is exactly 64 hex
// digits; a failing `npm --version` cannot run (exit 2); and a version reads from its start, each part whole.
describe("release-steps edges (030 phase 3 review round 1, R1-02)", () => {
  const manifests: Manifest[] = [
    { dir: "tokens", name: "@ocelle/tokens", version },
    { dir: "styles", name: "@ocelle/styles", version: "1.0.1" },
    { dir: "elements", name: "@ocelle/elements", version },
  ];
  const noParent = (result: CommandResult): Command => fake([[`rev-parse --verify ${sha}^`, result]]).run;

  it("words a failed command's detail from stderr, else stdout, trimmed, first line only, at most 200 characters, else the exit code", async () => {
    const long = "e".repeat(250);
    const results = [
      await base(sha, first, noParent(fail(128, "", "fatal: from stdout\nsecond line"))),
      await base(sha, first, noParent(fail(128, "  \n", "fatal: stderr blank, stdout read"))),
      await base(sha, first, noParent(fail(128, "\n  fatal: after a blank line\nmore"))),
      await base(sha, first, noParent(fail(128))),
      await base(sha, first, noParent(fail(128, long))),
    ];
    expect(results).toEqual([
      { exit: 2, lines: [], errors: [`base: ${sha} has no parent commit (exit 128: fatal: from stdout)`], outputs: [] },
      { exit: 2, lines: [], errors: [`base: ${sha} has no parent commit (exit 128: fatal: stderr blank, stdout read)`], outputs: [] },
      { exit: 2, lines: [], errors: [`base: ${sha} has no parent commit (exit 128: fatal: after a blank line)`], outputs: [] },
      { exit: 2, lines: [], errors: [`base: ${sha} has no parent commit (exit 128)`], outputs: [] },
      { exit: 2, lines: [], errors: [`base: ${sha} has no parent commit (exit 128: ${"e".repeat(200)})`], outputs: [] },
    ]);
  });

  it("trims each listed tag", async () => {
    const git = fake([[`rev-parse --verify ${sha}^`, ok(`${parent}\n`)], [`tag --merged ${parent} --list v*`, ok("  v0.9.0  \n\tv1.0.0\n")]]);
    expect((await base(sha, first, git.run)).lines).toEqual([`base: ${parent}, the parent of ${sha} (v* tags reachable from it: v0.9.0, v1.0.0)`]);
  });

  it("exits 2 with no package manifest", async () => {
    expect(await checkTag({ tag: "v1.0.0", sha, manifests: [] }, fake([]).run)).toEqual({ exit: 2, lines: [], errors: ["check-tag: no package manifest"], outputs: [] });
  });

  it("reports only the version mismatch when the versions differ and the tag matches none of them", async () => {
    const result = await checkTag({ tag: "v2.0.0", sha, manifests }, fake([["merge-base", ok()]]).run);
    expect(result).toEqual({ exit: 1, lines: ["check-tag: version-mismatch: @ocelle/styles has version 1.0.1, @ocelle/tokens 1.0.0"], errors: [], outputs: [] });
  });

  it("reads npm view's output trimmed, and cuts what it quotes at 200 characters", () => {
    const junk = "x".repeat(250);
    const other = JSON.stringify("9".repeat(250));
    expect([classifyView(ok(`  ${JSON.stringify(version)}  \n`), version), classifyView(ok(`${junk}\n`), version), classifyView(ok(`${other}\n`), version)]).toEqual([
      { state: "found" },
      { state: "error", detail: `npm view printed no JSON: ${"x".repeat(200)}` },
      { state: "error", detail: `npm view printed ${other.slice(0, 200)}, not 1.0.0` },
    ]);
  });

  it("exits 2 for dry-run and publish when the tarballs are not one per package, with no npm call", async () => {
    const npm = fake([npm11, ["view", notFound], ["publish", ok()]]);
    const results = [await dryRun({ dir, files: files.slice(1) }, npm.run, clock()), await publish({ dir, files: files.slice(1), expected }, npm.run, clock())];
    expect({ results, calls: npm.calls }).toEqual({
      results: [
        { exit: 2, lines: [], errors: ["dry-run: 0 tarballs of @ocelle/elements (expected one ocelle-elements-<version>.tgz)"], outputs: [] },
        { exit: 2, lines: [], errors: ["publish: 0 tarballs of @ocelle/elements (expected one ocelle-elements-<version>.tgz)"], outputs: [] },
      ],
      calls: [],
    });
  });

  it("exits 2 for an expected digest with a character before or after its 64 hex digits, or with none at all", async () => {
    const npm = fake([npm11, ["view", notFound], ["publish", ok()]]);
    const results = [
      await publish({ dir, files, expected: { ...expected, "sha256-tokens": `x${expected["sha256-tokens"]}` } }, npm.run, clock()),
      await publish({ dir, files, expected: { ...expected, "sha256-styles": `${expected["sha256-styles"]}0` } }, npm.run, clock()),
      await publish({ dir, files, expected: { "sha256-tokens": expected["sha256-tokens"], "sha256-styles": expected["sha256-styles"] } }, npm.run, clock()),
    ];
    expect({ results: results.map(({ exit, errors }) => ({ exit, errors })), calls: npm.calls }).toEqual({
      results: [
        { exit: 2, errors: ["publish: no expected digest for sha256-tokens (from needs.prepare.outputs)"] },
        { exit: 2, errors: ["publish: no expected digest for sha256-styles (from needs.prepare.outputs)"] },
        { exit: 2, errors: ["publish: no expected digest for sha256-elements (from needs.prepare.outputs)"] },
      ],
      calls: [],
    });
  });

  it("exits 2, publishing nothing, when npm --version fails", async () => {
    const npm = fake([["--version", fail(127, "npm: command not found")], ["view", notFound], ["publish", ok()]]);
    const result = await publish({ dir, files, expected }, npm.run, clock());
    expect({ result, calls: npm.calls }).toEqual({
      result: { exit: 2, lines: [], errors: ["publish: cannot run npm --version (exit 127: npm: command not found)"], outputs: [] },
      calls: ["--version"],
    });
  });

  it("reads a version from its start, trimmed, with every digit of each part", () => {
    expect([atLeast(" 11.5.1\n", "11.5.1"), atLeast("v11.5.1", "11.5.1"), atLeast("x12.0.0", "11.5.1"), atLeast("11.5.10", "11.5.9"), atLeast("11.5.9", "11.5.10")]).toEqual([true, false, false, true, false]);
  });
});

// Research.md R-10: the publish job runs gates/bin/release-step.ts from a sparse checkout without `pnpm install`, so
// the entry and every module it reaches import only Node built-ins and repository files under gates/.
describe("release-step's import graph (research.md R-10)", () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const specifiers = (file: string): string[] => [...readFileSync(file, "utf8").matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s+"([^"]+)";?/gm)].map((match) => String(match[1]));

  it("reaches only node: built-ins and files under gates/ from gates/bin/release-step.ts", () => {
    const seen = new Set<string>();
    const outside: string[] = [];
    const visit = (file: string): void => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const specifier of specifiers(file)) {
        if (specifier.startsWith("node:")) continue;
        if (!specifier.startsWith(".")) outside.push(`${file.slice(root.length + 1)}: ${specifier}`);
        else visit(resolve(dirname(file), specifier));
      }
    };
    visit(join(root, "gates/bin/release-step.ts"));
    const files = [...seen].map((file) => file.slice(root.length + 1)).sort();
    expect({ outside, gates: files.every((file) => file.startsWith("gates/")), lib: files.includes("gates/lib/release-steps.ts") }).toEqual({ outside: [], gates: true, lib: true });
  });
});
