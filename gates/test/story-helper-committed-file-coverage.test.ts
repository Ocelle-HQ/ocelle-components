import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { committedStoryFile } from "../lib/story-test-overlay.ts";

const file = "test/committed observer.test.ts";
const invalidTextFile = "test/incomplete-caption.test.ts";
const historicalText = 'export const caption = "café";\n';
const currentText = 'export const caption = "confirm ✓";\n';
const invalidText = Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a]);
const regularFileError = new Error("expected an exact committed regular file");

type Git = Parameters<typeof committedStoryFile>[0];
type ObjectFormat = "sha1" | "sha256";

interface Fixture {
  readonly git: Git;
  readonly historical: string;
  readonly current: string;
}

function withRepository(format: ObjectFormat, check: (fixture: Fixture) => void): void {
  const root = mkdtempSync(join(tmpdir(), "story-committed-file-"));
  const git: Git = (args) => execFileSync("git", [
    "-c", "user.name=Committed File Fixture", "-c", "user.email=committed-file-fixture@example.com",
    "-c", "commit.gpgsign=false", "-c", "core.fileMode=true", "-c", "core.hooksPath=/dev/null", ...args,
  ], { cwd: root, encoding: "utf8" });
  const commit = (title: string) => {
    git(["add", "--all"]);
    git(["commit", "--quiet", "-s", "-m", title]);
    return git(["rev-parse", "HEAD"]).trim();
  };
  try {
    git(["init", "--quiet", `--object-format=${format}`]);
    const target = join(root, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, historicalText, { mode: 0o644 });
    const historical = commit("record the regular historical test blob");
    writeFileSync(target, currentText);
    chmodSync(target, 0o755);
    writeFileSync(join(root, invalidTextFile), invalidText);
    const current = commit("record the executable current blob and incomplete caption fixture");
    check({ git, historical, current });
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

function blobAt(git: Git, revision: string, path: string): string {
  return git(["rev-parse", `${revision}:${path}`]).trim();
}

describe("committed story file reads", () => {
  it.each([{ format: "sha1", length: 40 }, { format: "sha256", length: 64 }] as const)(
    "reads exact historical and current $format blobs with their original UTF-8 bytes",
    ({ format, length }) => {
      withRepository(format, ({ git, historical, current }) => {
        const old = blobAt(git, historical, file);
        const next = blobAt(git, current, file);
        expect(old).toHaveLength(length);
        expect(next).toHaveLength(length);
        expect(git(["ls-tree", "--full-tree", "-z", historical, "--", `:(literal)${file}`])).toBe(`100644 blob ${old}\t${file}\0`);
        expect(git(["ls-tree", "--full-tree", "-z", current, "--", `:(literal)${file}`])).toBe(`100755 blob ${next}\t${file}\0`);
        expect(committedStoryFile(git, historical, file)).toEqual({ id: old, contents: historicalText });
        expect(committedStoryFile(git, current, file)).toEqual({ id: next, contents: currentText });
      });
    },
  );

  it("returns undefined for a missing file at the requested revision", () => {
    withRepository("sha1", ({ git, historical, current }) => {
      expect(blobAt(git, current, invalidTextFile)).toHaveLength(40);
      expect(committedStoryFile(git, historical, invalidTextFile)).toBeUndefined();
    });
  });

  it.each([
    { boundary: "an empty path segment", path: "test//committed observer.test.ts" },
    { boundary: "a control character", path: "test/committed\tobserver.test.ts" },
    { boundary: "a delete character", path: "test/committed\x7fobserver.test.ts" },
  ])("refuses $boundary before invoking Git", ({ path }) => {
    withRepository("sha1", ({ git, historical }) => {
      const calls: string[] = [];
      const observed: Git = (args) => {
        calls.push(args.join(" "));
        return git(args);
      };
      expect(() => committedStoryFile(observed, historical, path))
        .toThrow(new Error("expected a literal repository-relative path"));
      expect(calls).toEqual([]);
    });
  });

  it("refuses the tracked directory entry as a regular file", () => {
    withRepository("sha1", ({ git, historical }) => {
      expect(git(["ls-tree", "--full-tree", "-z", historical, "--", ":(literal)test"])).toMatch(/^040000 tree /u);
      expect(() => committedStoryFile(git, historical, "test")).toThrow(regularFileError);
    });
  });

  it.each([
    { field: "an unsupported file mode", replace: (entry: string) => entry.replace(/^100644/u, "100600") },
    { field: "an invalid prefix before the otherwise valid tree header", replace: (entry: string) => `malformed ${entry}` },
    { field: "an invalid suffix after the otherwise valid tree header", replace: (entry: string) => entry.replace("\t", "!\t") },
    { field: "a shortened object ID", replace: (entry: string, id: string) => entry.replace(id, id.slice(1)) },
    { field: "a different filename", replace: (entry: string) => entry.replace(file, "test/neighbor.test.ts") },
    { field: "a missing record terminator", replace: (entry: string) => entry.slice(0, -1) },
    { field: "a second listing record", replace: (entry: string) => entry.repeat(2) },
    { field: "an extra terminator after the exact listing record", replace: (entry: string) => `${entry}\0` },
  ])("rejects $field in an otherwise normal tree listing", ({ replace }) => {
    withRepository("sha1", ({ git, historical }) => {
      const id = blobAt(git, historical, file);
      const calls: string[] = [];
      const observed: Git = (args) => {
        calls.push(args.join(" "));
        const result = git(args);
        return args[0] === "ls-tree" ? replace(result, id) : result;
      };
      expect(committedStoryFile(git, historical, file)).toEqual({ id, contents: historicalText });
      expect(() => committedStoryFile(observed, historical, file)).toThrow(regularFileError);
      expect(calls).toEqual([`ls-tree --full-tree -z ${historical} -- :(literal)${file}`]);
    });
  });

  it("rejects the changed decoding of a real committed incomplete caption", () => {
    withRepository("sha1", ({ git, current }) => {
      const id = blobAt(git, current, invalidTextFile);
      expect(git(["cat-file", "blob", id])).toBe("caf\uFFFD\n");
      expect(() => committedStoryFile(git, current, invalidTextFile)).toThrow(new Error("committed file is not valid UTF-8"));
    });
  });
});
