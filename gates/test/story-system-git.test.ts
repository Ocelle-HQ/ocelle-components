import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { openFixReplay, swapCausalFixture } from "../bin/story-evidence.ts";

const roots: string[] = [];

afterEach(() => {
  vi.unstubAllEnvs();
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

function checkout() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "story-system-git-")));
  roots.push(root);
  const git = (...args: string[]) => execFileSync("/usr/bin/git", args, { cwd: root, encoding: "utf8" }).trim();
  git("init", "--quiet");
  // Forward every invocation so the assertion detects lookup itself, independently of Git's exit status.
  const shadow = join(root, "git");
  writeFileSync(shadow, '#!/bin/sh\n: > "$0.used"\nexec /usr/bin/git "$@"\n', { mode: 0o755 });
  vi.stubEnv("PATH", root + delimiter + (process.env.PATH ?? ""));
  return { root, git, marker: shadow + ".used" };
}

it("ignores a shadow Git when checking ordinary replay for a declaration", () => {
  const { root, git, marker } = checkout();
  const tree = git("write-tree");
  expect(openFixReplay(root, join(root, "reviews", "phase-1"), tree)).toBeUndefined();
  expect(existsSync(marker)).toBe(false);
});

it("ignores a shadow Git when restoring the causal fixture blob", () => {
  const { root, git, marker } = checkout();
  const path = "gates/test/fixtures/registry/gates.json";
  const fixture = join(root, path);
  mkdirSync(dirname(fixture), { recursive: true });
  const original = '{"answer":"old"}\n';
  writeFileSync(fixture, original);
  const oldBlob = git("hash-object", "-w", path);
  writeFileSync(fixture, '{"answer":"new"}\n');
  const newBlob = git("hash-object", "-w", path);
  swapCausalFixture(root, { path, oldBlob, newBlob });
  expect(readFileSync(fixture, "utf8")).toBe(original);
  expect(existsSync(marker)).toBe(false);
});
