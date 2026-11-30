import { afterEach, describe, expect, it } from "vitest";
import { fixture, stubRegistry, writeTarballs } from "../install-check-fixtures.ts";
import { baseEnv, cleanUp, runGate, tempDir } from "./workspace.ts";

// 030 US4 (T054; contracts/install-check.md): gates/bin/install-check.ts as a script, from another working directory.
// `--from-tarballs` on fixture tarballs runs real npm (no registry read: the fixtures have no dependency) and Chromium
// on 127.0.0.1 under the strict CSP; the usage errors exit 2 naming the missing value. No test reaches a registry.
const timeout = 120_000;

afterEach(cleanUp);

describe("install-check as a script", () => {
  it(
    "--from-tarballs exits 0 on good tarballs with the one summary line",
    async () => {
      const dir = tempDir("install-check-tarballs");
      writeTarballs(dir, fixture());
      const registry = await stubRegistry(undefined);
      try {
        const ran = await runGate("gates/bin/install-check.ts", ["--from-tarballs", dir, "--registry", registry.url], { cwd: tempDir("install-check-cwd"), env: baseEnv() });
        expect(ran).toEqual({
          code: 0,
          stdout: ["install-check: the tarballs of @ocelle/tokens, @ocelle/styles and @ocelle/elements 1.0.0: no finding (no provenance step; the peer step checks the declared peer only)"],
          stderr: [],
        });
      } finally {
        await registry.close();
      }
    },
    timeout,
  );

  it(
    "--from-tarballs exits 1 with the finding line on a tarball that lacks a declared export",
    async () => {
      const dir = tempDir("install-check-tarballs");
      const packages = fixture();
      writeTarballs(dir, { ...packages, styles: Object.fromEntries(Object.entries(packages.styles).filter(([path]) => path !== "dist/base.css")) });
      const registry = await stubRegistry(undefined);
      try {
        const ran = await runGate("gates/bin/install-check.ts", ["--from-tarballs", dir, "--registry", registry.url], { cwd: tempDir("install-check-cwd"), env: baseEnv() });
        expect(ran.code).toBe(1);
        expect(ran.stdout).toEqual(['@ocelle/styles@1.0.0: install-check: entry-point-unresolved: exports "./base.css" names dist/base.css, which the installed package does not hold', "install-check: 1 finding"]);
      } finally {
        await registry.close();
      }
    },
    timeout,
  );

  it("exits 2 naming the missing value of a registry run", async () => {
    const ran = await runGate("gates/bin/install-check.ts", ["--version", "1.0.0", "--repository", "Ocelle-HQ/ocelle-components"], { cwd: tempDir("install-check-cwd"), env: baseEnv() });
    expect(ran).toEqual({ code: 2, stdout: [], stderr: ["could not run: --commit is required"] });
  });
});
