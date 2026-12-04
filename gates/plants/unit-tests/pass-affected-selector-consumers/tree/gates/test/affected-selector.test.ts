import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

it("lists every root Vitest reader with the real affected selector, and none for independent root prose", () => {
  const fixtureRoot = fileURLToPath(new URL("../../", import.meta.url));
  // The normal repo-tree builder links directly to its producing checkout. The link's target can itself be a link.
  const modules = readlinkSync(join(fixtureRoot, "node_modules"));
  expect(isAbsolute(modules)).toBe(true);
  const source = dirname(modules);
  const root = mkdtempSync(join(tmpdir(), "ocelle-affected-selector-"));
  try {
    const registry = "gates/gates.json";
    const workflow = ".github/workflows/ci.yml";
    const contract = "specs/001-repository-foundation/contracts/ci-checks.md";
    const config = "vitest.config.ts";
    for (const path of [registry, workflow, contract, config, "gates/plants"]) {
      const into = join(root, path);
      mkdirSync(dirname(into), { recursive: true });
      cpSync(join(source, path), into, { recursive: true });
    }
    const gates = (JSON.parse(readFileSync(join(root, registry), "utf8")) as { id: string }[]).map(({ id }) => id);
    const cases = (gate: string): string[] => readdirSync(join(root, "gates/plants", gate), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && (gate !== "plants" || existsSync(join(root, "gates/plants", gate, entry.name, "plant.json"))))
      .map(({ name }) => `${gate}/${name}`).sort();
    const all = [...gates, "plants"].flatMap(cases);
    const readers = ["typecheck", "lint", "unit-tests", "mutation"].flatMap(cases);
    const git = (...args: string[]): void => {
      execFileSync("git", ["-c", "user.name=Plant", "-c", "user.email=plant@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root });
    };
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "Plant selection baseline");

    const list = () => {
      const ran = spawnSync(process.execPath, [join(source, "gates/bin/plants.ts"), "--root", root, "--affected", "HEAD", "--list"], { cwd: root, encoding: "utf8", timeout: 10_000 });
      return { code: ran.status, stdout: ran.stdout.trim(), stderr: ran.stderr.trim().split("\n").filter(Boolean) };
    };
    const expected = (plants: readonly string[]) => ({
      code: 0,
      stdout: `plants: affected since HEAD: ${String(plants.length)} of ${String(all.length)} plants selected, none judged (--list)`,
      stderr: plants.map((plant) => `note: affected: ${plant}, by ${config}`),
    });
    writeFileSync(join(root, "README.md"), "Independent root prose\n");
    expect(list()).toEqual(expected([]));
    const at = join(root, config);
    writeFileSync(at, `${readFileSync(at, "utf8")}\n// A root Vitest edit\n`);
    expect(list()).toEqual(expected(readers));
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}, 20_000);
