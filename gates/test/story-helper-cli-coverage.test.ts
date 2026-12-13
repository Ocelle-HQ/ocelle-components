import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasCommittedStoryHelperFile, readWorkingStoryHelperFile } from "../bin/story-evidence.ts";

function withFixture(check: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "story-cli-helper-"));
  try {
    check(root);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

describe("story helper CLI inputs", () => {
  it("probes only the literal path at the requested committed revision", () => {
    withFixture((root) => {
      const probe = "evidence/replay[1].json";
      const git = (args: readonly string[]): string => execFileSync("git", [
        "-c", "user.name=Replay fixture", "-c", "user.email=replay-fixture@example.com",
        "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", ...args,
      ], { cwd: root, encoding: "utf8" });
      git(["init", "--quiet"]);
      mkdirSync(join(root, "evidence"));
      writeFileSync(join(root, "evidence/replay1.json"), "similarly named fixture");
      git(["add", "--all"]);
      git(["commit", "--quiet", "-s", "-m", "record the neighboring fixture"]);
      const before = git(["rev-parse", "HEAD"]).trim();
      writeFileSync(join(root, probe), "literal helper declaration");
      const calls: string[][] = [];
      const observedGit = (args: readonly string[]): string => {
        calls.push([...args]);
        return git(args);
      };
      expect(hasCommittedStoryHelperFile(observedGit, before, probe)).toBe(false);
      git(["add", "--all"]);
      git(["commit", "--quiet", "-s", "-m", "record the literal helper declaration"]);
      const after = git(["rev-parse", "HEAD"]).trim();
      expect(hasCommittedStoryHelperFile(observedGit, after, probe)).toBe(true);
      expect(calls).toEqual([
        ["ls-tree", "--full-tree", "-z", before, "--", `:(literal)${probe}`],
        ["ls-tree", "--full-tree", "-z", after, "--", `:(literal)${probe}`],
      ]);
    });
  });

  it("distinguishes a missing entry from regular UTF-8 bytes and an empty file", () => {
    withFixture((root) => {
      const path = join(root, "replay-test-helpers.json");
      expect(readWorkingStoryHelperFile(path)).toBeUndefined();
      writeFileSync(path, "");
      expect(readWorkingStoryHelperFile(path)).toBe("");
      const contents = '{"caption":"café ✓"}\n';
      writeFileSync(path, contents);
      expect(readWorkingStoryHelperFile(path)).toBe(contents);
    });
  });

  it("rejects a directory and a symlink to readable regular bytes", () => {
    withFixture((root) => {
      const path = join(root, "replay-test-helpers.json");
      const target = join(root, "target.json");
      writeFileSync(target, "{}\n");
      symlinkSync(target, path);
      const problem = new Error("expected a regular working file");
      expect(() => readWorkingStoryHelperFile(path)).toThrow(problem);
      expect(() => readWorkingStoryHelperFile(root)).toThrow(problem);
    });
  });

  it("rejects incomplete UTF-8 while retaining a real replacement character", () => {
    withFixture((root) => {
      const path = join(root, "replay-test-helpers.json");
      const contents = '{"caption":"\uFFFD"}\n';
      writeFileSync(path, contents);
      expect(readWorkingStoryHelperFile(path)).toBe(contents);
      writeFileSync(path, Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a]));
      expect(() => readWorkingStoryHelperFile(path)).toThrow(new Error("working file is not valid UTF-8"));
    });
  });
});
