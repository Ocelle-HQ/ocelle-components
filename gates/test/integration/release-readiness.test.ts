import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readGapInputs, scanHistory } from "../../bin/release-readiness.ts";
import { gapRowFindings, parseGapRows, parseGapTable } from "../../lib/gap-rows.ts";
import { baseEnv, cleanUp, repo, runGate, tempDir } from "./workspace.ts";

// 030 US2 (T023; FR-010, FR-011, FR-014; research.md R-07, R-08, PLAN-FRESH-2-004 (a); contracts/release-readiness-gate.md):
// the gap check with the committed gates/release/gap-rows.json against the inputs of commit 183b20f (the pre-018 main),
// the history scan of this repository's own HEAD, the gate on the branch, and the CLI's exit 2 causes. The two
// history-reading tests first assert a full clone in which 183b20f resolves, and fail (never skip) otherwise; CI checks
// out the unit-test shards with fetch-depth: 0 for them. No line of this file holds a credential-shaped value (FR-045).
const timeout = 120_000;
const before018 = "183b20f";
const script = "gates/bin/release-readiness.ts";

afterEach(cleanUp);

function git(dir: string, args: readonly string[]): string {
  return execFileSync("git", ["-c", "commit.gpgsign=false", ...args], { cwd: dir, env: baseEnv(), encoding: "utf8", maxBuffer: 1 << 28 }).trim();
}

/** A repository file's text, or "" while it does not exist, so each assertion reports what is missing. */
function read(path: string): string {
  return existsSync(join(repo, path)) ? readFileSync(join(repo, path), "utf8") : "";
}

/** The full-history precondition of R-07 and R-08: not a shallow clone, and 183b20f resolves to a commit. */
function history(): { readonly shallow: string; readonly old: string } {
  const old = spawnSync("git", ["cat-file", "-t", before018], { cwd: repo, encoding: "utf8" });
  return { shallow: git(repo, ["rev-parse", "--is-shallow-repository"]), old: old.status === 0 ? old.stdout.trim() : `${before018} does not resolve: ${old.stderr.trim()}` };
}

describe("the gap check against commit 183b20f, the main before mission 018 (research.md R-07)", () => {
  it(
    "reports exactly rows 6, 10 and 15 unmet, each naming the mission 018 element it expected, and every other row met",
    async () => {
      expect(history()).toEqual({ shallow: "false", old: "commit" });
      const into = tempDir("readiness-183b20f");
      const archive = execFileSync("git", ["archive", before018, "--", "packages/elements/custom-elements.json", "packages/tokens/src/source.ts", "packages/styles/src", ":(glob)specs/*/verification.md"], { cwd: repo, maxBuffer: 1 << 28 });
      execFileSync("tar", ["-x", "-C", into], { input: archive });
      const inputs = await readGapInputs(into);
      const { findings, met } = gapRowFindings(parseGapRows(read("gates/release/gap-rows.json")), parseGapTable(read("specs/030-release-v1/sources/issue-1-gap-table.md")), inputs);
      const unmet = findings.map(({ rule, message }) => ({ rule, row: /^row (\d+) /.exec(message)?.[1], message }));
      expect({ rows: unmet.map(({ rule, row }) => `${rule} ${String(row)}`), met }).toEqual({
        rows: ["gap-row-unmet 6", "gap-row-unmet 10", "gap-row-unmet 15"],
        met: 14,
      });
      expect(unmet.map(({ message }) => message)).toEqual([
        expect.stringMatching(/^row 6 \(#498 #510 #517 #520 #523 #533 #280\): missing .*element ocelle-status-indicator/),
        expect.stringMatching(/^row 10 \(#509\): missing .*element ocelle-metric/),
        expect.stringMatching(/^row 15 \(#524 #526\): missing .*element ocelle-pill-tag/),
      ]);
    },
    timeout,
  );
});

describe("the history scan of this repository's own HEAD (research.md R-08, FR-045)", () => {
  it(
    "reads every commit reachable from HEAD and finds no hit",
    async () => {
      expect(history()).toEqual({ shallow: "false", old: "commit" });
      const { commits, hits } = await scanHistory(repo);
      expect({ commits, hits }).toEqual({ commits: Number(git(repo, ["rev-list", "--count", "HEAD"])), hits: [] });
    },
    timeout,
  );
});

describe("pnpm run gate:release-readiness on the branch (FR-014)", () => {
  it(
    "exits 0 with ready (17/17 rows, 0 secrets, version <v>), <v> the version of packages/tokens/package.json",
    () => {
      const version = (JSON.parse(read("packages/tokens/package.json")) as { version: string }).version;
      const ran = spawnSync("pnpm", ["run", "--silent", "gate:release-readiness"], { cwd: repo, env: baseEnv(), encoding: "utf8", maxBuffer: 1 << 26 });
      const out = ran.stdout.trim().split("\n");
      expect({ code: ran.status, last: out.at(-1), stderr: ran.stderr.trim() }).toEqual({
        code: 0,
        last: `release-readiness: ready (17/17 rows, 0 secrets, version ${version})`,
        stderr: "",
      });
      // 030 phase 2 review round 1, R1-02: one line per row, in order, before the summary.
      expect(out.slice(0, -1).map((line) => /^release-readiness: row (\d+) \(#\d+(?: #\d+)*\) met: \S/.exec(line)?.[1])).toEqual(Array.from({ length: 17 }, (_, row) => String(row + 1)));
    },
    timeout,
  );
});

/** A new git repository with one commit of the given files, and a second commit, so a depth-1 clone is shallow. */
function smallRepo(files: Readonly<Record<string, string>>): string {
  const dir = tempDir("readiness-small");
  git(dir, ["init", "-q", "-b", "main"]);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  const identity = ["-c", "user.name=Plant Base", "-c", "user.email=base@example.com"];
  git(dir, [...identity, "add", "-A"]);
  git(dir, [...identity, "commit", "-q", "--allow-empty", "-m", "one"]);
  git(dir, [...identity, "commit", "-q", "--allow-empty", "-m", "two"]);
  return dir;
}

describe("gates/bin/release-readiness.ts: exit 2 (contracts/release-readiness-gate.md)", () => {
  it(
    "exits 2 for a shallow clone: the history scan needs the whole history",
    async () => {
      const source = smallRepo({ "a.txt": "a\n" });
      const shallow = tempDir("readiness-shallow");
      git(shallow, ["clone", "-q", "--depth", "1", `file://${source}`, "."]);
      const ran = await runGate(script, ["--root", shallow], { cwd: repo, env: baseEnv() });
      expect({ code: ran.code, stdout: ran.stdout, stderr: ran.stderr }).toEqual({
        code: 2,
        stdout: [],
        stderr: ["release-readiness: could not run: the clone is shallow; the history scan needs the whole history (check out with fetch-depth: 0)"],
      });
    },
    timeout,
  );

  it(
    "exits 2 for a root that is not the top of a git work tree",
    async () => {
      const outside = tempDir("readiness-outside");
      const ran = await runGate(script, ["--root", outside], { cwd: repo, env: baseEnv() });
      expect({ code: ran.code, stderr: ran.stderr }).toEqual({ code: 2, stderr: ["release-readiness: could not run: the root is not the top of a git work tree"] });
    },
    timeout,
  );

  it(
    "exits 2 for a root that is a directory inside a git work tree, not its top",
    async () => {
      // 030 phase 2 review round 1, R1-02: git finds the work tree, but its top is another directory.
      const inside = join(smallRepo({ "notes/a.txt": "a\n" }), "notes");
      const ran = await runGate(script, ["--root", inside], { cwd: repo, env: baseEnv() });
      expect({ code: ran.code, stderr: ran.stderr }).toEqual({ code: 2, stderr: ["release-readiness: could not run: the root is not the top of a git work tree"] });
    },
    timeout,
  );

  it(
    "exits 2 naming a missing gap-rows.json, and an invalid one with its problem",
    async () => {
      const missing = smallRepo({ "a.txt": "a\n" });
      const invalid = smallRepo({ "gates/release/gap-rows.json": "{}\n" });
      const [absent, broken] = await Promise.all([missing, invalid].map((root) => runGate(script, ["--root", root], { cwd: repo, env: baseEnv() })));
      expect({ absent: [absent?.code, absent?.stderr], broken: [broken?.code, broken?.stderr] }).toEqual({
        absent: [2, ["release-readiness: could not run: gates/release/gap-rows.json is missing"]],
        broken: [2, ["release-readiness: could not run: gates/release/gap-rows.json is invalid: gap-rows.json is not a list of rows"]],
      });
    },
    timeout,
  );

  it(
    "exits 2 for --tag without a value",
    async () => {
      const ran = await runGate(script, ["--root", repo, "--tag"], { cwd: repo, env: baseEnv() });
      expect({ code: ran.code, stderr: ran.stderr }).toEqual({ code: 2, stderr: ["release-readiness: could not run: --tag needs a tag"] });
    },
    timeout,
  );

  it(
    "exits 2 for --tag with an empty value or followed by another option",
    async () => {
      // 030 phase 2 review round 1, R1-02: the other two forms of a --tag with no tag.
      const runs = await Promise.all([["--tag", ""], ["--tag", "--root", repo]].map((tag) => runGate(script, ["--root", repo, ...tag], { cwd: repo, env: baseEnv() })));
      expect(runs.map((ran) => [ran.code, ran.stderr])).toEqual([
        [2, ["release-readiness: could not run: --tag needs a tag"]],
        [2, ["release-readiness: could not run: --tag needs a tag"]],
      ]);
    },
    timeout,
  );
});

/** The files of this repository the gate reads before its history scan, with the given files replaced. */
function inputs(changes: Readonly<Record<string, string>> = {}): Record<string, string> {
  const paths = [
    "gates/release/gap-rows.json",
    "specs/030-release-v1/sources/issue-1-gap-table.md",
    "gates/release/secret-allowlist.json",
    ...["tokens", "styles", "elements"].flatMap((dir) => [`packages/${dir}/package.json`, `packages/${dir}/CHANGELOG.md`]),
    "packages/elements/custom-elements.json",
    "packages/tokens/src/source.ts",
  ];
  return { ...Object.fromEntries(paths.map((path) => [path, read(path)])), ...changes };
}

// 030 phase 2 review round 1, R1-02: the exit 2 causes after the gap rows, and the gap inputs of a checkout.
describe("gates/bin/release-readiness.ts: exit 2 for a package or the history (contracts/release-readiness-gate.md)", () => {
  it(
    "exits 2 naming a tokens package.json that is not an object, or that names no package name and version",
    async () => {
      const manifests = ["3", "null", "[]", '{"version":"1.0.0"}', '{"name":"@ocelle/tokens"}', '{"name":"@ocelle/tokens","version":""}'];
      const runs = await Promise.all(manifests.map((text) => runGate(script, ["--root", smallRepo(inputs({ "packages/tokens/package.json": text }))], { cwd: repo, env: baseEnv() })));
      const cause = (problem: string): (number | string[] | null)[] => [2, [`release-readiness: could not run: packages/tokens/package.json is invalid: ${problem}`]];
      expect(runs.map((ran) => [ran.code, ran.stderr])).toEqual([
        cause("not an object"),
        cause("not an object"),
        cause("not an object"),
        cause("it names no package name and version"),
        cause("it names no package name and version"),
        cause("it names no package name and version"),
      ]);
    },
    timeout,
  );

  it(
    "exits 2 naming git log and its first error line for a repository whose history cannot be read",
    async () => {
      const dir = tempDir("readiness-unborn");
      git(dir, ["init", "-q", "-b", "main"]);
      for (const [path, text] of Object.entries(inputs())) {
        mkdirSync(dirname(join(dir, path)), { recursive: true });
        writeFileSync(join(dir, path), text);
      }
      const ran = await runGate(script, ["--root", dir], { cwd: repo, env: baseEnv() });
      expect({ code: ran.code, stdout: ran.stdout, stderr: ran.stderr }).toEqual({
        code: 2,
        stdout: [],
        stderr: ["release-readiness: could not run: git log failed (exit 128): fatal: ambiguous argument 'HEAD': unknown revision or path not in the working tree."],
      });
    },
    timeout,
  );
});

describe("readGapInputs: the gap inputs of a checkout (research.md R-07)", () => {
  const manifest = JSON.stringify({ modules: [{ kind: "javascript-module", path: "src/a.ts", declarations: [{ kind: "class", tagName: "ocelle-a" }] }] });
  const source = 'export const records = [{ name: "color-canvas" }];\n';

  function checkout(files: Readonly<Record<string, string>>): string {
    const dir = tempDir("readiness-inputs");
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    return dir;
  }

  it(
    "reads the *.css sheets of packages/styles/src/ in name order and the spec directories that hold a verification.md, and none of either without the directory",
    async () => {
      const base = { "packages/elements/custom-elements.json": manifest, "packages/tokens/src/source.ts": source };
      const full = await readGapInputs(checkout({
        ...base,
        "packages/styles/src/b.css": "b {}\n",
        "packages/styles/src/a.css": "a {}\n",
        "packages/styles/src/notes.md": "not a sheet\n",
        "specs/001-x/verification.md": "# V\n",
        "specs/002-y/plan.md": "# P\n",
        "specs/README.md": "# Specs\n",
      }));
      const bare = await readGapInputs(checkout(base));
      expect({
        full: { elements: [...full.elements.keys()], tokens: [...full.tokens], styles: [...full.styles], specs: [...full.specs] },
        bare: { elements: [...bare.elements.keys()], tokens: [...bare.tokens], styles: [...bare.styles], specs: [...bare.specs] },
      }).toEqual({
        full: { elements: ["ocelle-a"], tokens: ["color-canvas"], styles: [["a.css", "a {}\n"], ["b.css", "b {}\n"]], specs: ["001-x"] },
        bare: { elements: ["ocelle-a"], tokens: ["color-canvas"], styles: [], specs: [] },
      });
    },
    timeout,
  );

  it(
    "rejects a checkout without the manifest or the token source, and one whose manifest is invalid, naming the file",
    async () => {
      await expect(readGapInputs(checkout({ "packages/tokens/src/source.ts": source }))).rejects.toThrow("packages/elements/custom-elements.json is missing");
      await expect(readGapInputs(checkout({ "packages/elements/custom-elements.json": manifest }))).rejects.toThrow("packages/tokens/src/source.ts is missing");
      await expect(readGapInputs(checkout({ "packages/elements/custom-elements.json": "{}", "packages/tokens/src/source.ts": source }))).rejects.toThrow(
        "packages/elements/custom-elements.json is invalid: custom-elements.json has no modules list",
      );
    },
    timeout,
  );
});
