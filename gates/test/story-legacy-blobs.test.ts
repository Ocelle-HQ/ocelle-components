import { describe, expect, it, vi } from "vitest";
import { committedLegacyFile } from "../lib/story-legacy-inputs.ts";

const path = "packages/elements/test/scenarios/dialog.ts";
const revision = "a".repeat(40);
const contents = "café\n";
// Git blob IDs include the UTF-8 byte count and the final newline.
const sha1 = "572eb43fe8e34fb87d01c69e01151ff696022924";
const sha256 = "d52214664fb57627ace4ae8b3a48ce6888fab394b35345b242a9a2163ac64940";
const entry = `100644 blob ${sha1}\t${path}`;

function transport(listing: string, bytes = contents) {
  return vi.fn((args: readonly string[]) => args[0] === "ls-tree" ? listing : bytes);
}

describe("committed legacy file identity", () => {
  it.each([
    { mode: "100644", id: sha1, commit: revision },
    { mode: "100755", id: sha256, commit: "b".repeat(64) },
  ])("reads the exact literal path and verifies the bytes for mode $mode", ({ mode, id, commit }) => {
    const git = transport(`${mode} blob ${id}\t${path}\0`);
    expect(committedLegacyFile(git, commit, path)).toEqual({ mode, id, contents });
    expect(git.mock.calls).toEqual([
      [["ls-tree", "--full-tree", "-z", commit, "--", `:(literal)${path}`]],
      [["cat-file", "blob", id]],
    ]);
  });

  it.each([
    [`v${revision}`, path],
    [`${revision}^`, path],
    ["a", path],
    [revision, `/${path}`],
    [revision, `${path}/`],
  ])("rejects a partial match in %s or %s before reading Git", (commit, file) => {
    const git = transport("");
    expect(() => committedLegacyFile(git, commit, file)).toThrow("expected an exact revision and repository-relative file");
    expect(git).not.toHaveBeenCalled();
  });

  it("distinguishes an absent path from malformed output", () => {
    expect(committedLegacyFile(transport(""), revision, path)).toBeUndefined();
  });

  it.each([
    ["symbolic link", `120000 blob ${sha1}\t${path}\0`],
    ["wrong object type", `100644 tree ${sha1}\t${path}\0`],
    ["abbreviated ID", `100644 blob abcd\t${path}\0`],
    ["prefixed header", `x${entry}\0`],
    ["trailing metadata", `100644 blob ${sha1}x\t${path}\0`],
    ["different file", `${entry}.bak\0`],
    ["unterminated record", entry],
    ["extra record", `${entry}\0${entry}\0`],
    ["empty second record", `${entry}\0\0`],
    ["trailing bytes", `${entry}\0x`],
  ])("refuses a listing with %s", (_reason, listing) => {
    expect(() => committedLegacyFile(transport(listing), revision, path))
      .toThrow(`expected a committed regular file at ${path}`);
  });

  it("refuses a blob whose contents lost the final newline", () => {
    expect(() => committedLegacyFile(transport(`${entry}\0`, contents.trimEnd()), revision, path))
      .toThrow(`expected committed UTF-8 bytes at ${path}`);
  });
});
