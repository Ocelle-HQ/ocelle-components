import { execFileSync, spawnSync } from "node:child_process";
import { closeSync, constants, cpSync, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

/** The scratch checkout can prove its config location through descriptors independently of the gate. */
function canLocateConfig(root: string, name: string): boolean {
  if (process.platform !== "linux") return false;
  try {
    const at = realpathSync(root);
    const parent = openSync(at, constants.O_RDONLY | constants.O_DIRECTORY);
    try {
      const parentDescriptor = `/proc/self/fd/${String(parent)}`;
      const config = openSync(join(parentDescriptor, name), constants.O_RDONLY | constants.O_NONBLOCK);
      try {
        return readlinkSync(parentDescriptor) === at && readlinkSync(`/proc/self/fd/${String(config)}`) === join(at, name);
      } finally {
        closeSync(config);
      }
    } finally {
      closeSync(parent);
    }
  } catch {
    return false;
  }
}

it("lists the exact affected root Vitest result and none for independent root prose", () => {
  const fixtureRoot = fileURLToPath(new URL("../../", import.meta.url));
  // The repo-tree builder materializes node_modules; the workspace state file it copies names the producing checkout.
  const state = JSON.parse(
    readFileSync(join(fixtureRoot, "node_modules/.pnpm-workspace-state-v1.json"), "utf8"),
  ) as { projects: Record<string, { name?: string }> };
  const source = Object.entries(state.projects).find(([, project]) => project.name === "ocelle-components")?.[0];
  expect(source).toBeDefined();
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
    const expected = (plants: readonly string[], stderr = plants.map((plant) => `note: affected: ${plant}, by ${config}`)) => ({
      code: 0,
      stdout: `plants: affected since HEAD: ${String(plants.length)} of ${String(all.length)} plants selected, none judged (--list)`,
      stderr,
    });
    writeFileSync(join(root, "README.md"), "Independent root prose\n");
    expect(list()).toEqual(expected([]));
    const at = join(root, config);
    writeFileSync(at, `${readFileSync(at, "utf8")}\n// A root Vitest edit\n`);
    const configResult = canLocateConfig(root, config)
      ? expected(readers) : expected(all, [`note: affected: every plant, by ${config} (not mapped)`]);
    expect(list()).toEqual(configResult);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}, 20_000);
