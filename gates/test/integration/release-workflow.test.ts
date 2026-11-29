import { cpSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { baseEnv, cleanUp, repo, runGate, tempDir } from "./workspace.ts";

// 030 US3 (T045; FR-026; contracts/release-workflow.md § release-workflow gate): gates/bin/release-workflow.ts as a
// script with --root, from another working directory: on the repository's own workflows, and on a copy of them
// without release.yml. The plants of gates/plants/release-workflow/ prove each rule through the same entry.
const timeout = 60_000;

function gate(root: string): ReturnType<typeof runGate> {
  return runGate("gates/bin/release-workflow.ts", ["--root", root], { cwd: tempDir("cwd"), env: baseEnv() });
}

afterEach(cleanUp);

describe("gates/bin/release-workflow.ts (030 US3)", () => {
  it(
    "exits 0 on the repository's release workflows, naming the files and the rules",
    async () => {
      const workflows = readdirSync(join(repo, ".github/workflows")).filter((name) => /\.ya?ml$/.test(name)).length;
      const ran = await gate(repo);
      expect({ code: ran.code, stdout: ran.stdout, stderr: ran.stderr }).toEqual({ code: 0, stdout: [`release-workflow: ${String(workflows + 1)} files checked against 28 rules, no finding`], stderr: [] });
    },
    timeout,
  );

  it(
    "exits 2 with file-missing for a root without release.yml",
    async () => {
      const root = tempDir("release-workflow");
      cpSync(join(repo, ".github"), join(root, ".github"), { recursive: true });
      rmSync(join(root, ".github/workflows/release.yml"), { force: true });
      const ran = await gate(root);
      expect({ code: ran.code, stdout: ran.stdout, stderr: ran.stderr }).toEqual({ code: 2, stdout: [], stderr: ["release-workflow: could not run: .github/workflows/release.yml: file-missing: the file is missing"] });
    },
    timeout,
  );
});
