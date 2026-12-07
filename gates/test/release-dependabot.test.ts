import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

interface Dependency {
  readonly from?: string;
  readonly dependencies?: Readonly<Record<string, Dependency>>;
  readonly optionalDependencies?: Readonly<Record<string, Dependency>>;
}

interface Resolution {
  readonly name: string;
  readonly version: string;
}

const root = new URL("../../", import.meta.url);

function productionNames(project: Dependency): string[] {
  const edges = [
    ...Object.entries(project.dependencies ?? {}),
    ...Object.entries(project.optionalDependencies ?? {}),
  ];
  return edges.flatMap(([name, dependency]) => [name, dependency.from ?? name, ...productionNames(dependency)]);
}

it("resolves the patched development versions from release triage and leaves them out of production", () => {
  const whyArguments = ["why", "--lockfile-only", "--recursive", "--json", "qs", "minimatch"];
  const resolutions = JSON.parse(
    execFileSync("pnpm", whyArguments, { cwd: root, encoding: "utf8" }),
  ) as Resolution[];
  expect(resolutions.map(({ name, version }) => [name, version]).sort()).toEqual([
    ["minimatch", "11.0.9"],
    ["qs", "6.16.1"],
  ]);

  const production = JSON.parse(execFileSync(
    "pnpm",
    ["list", "--lockfile-only", "--recursive", "--prod", "--depth", "Infinity", "--json"],
    { cwd: root, encoding: "utf8" },
  )) as Dependency[];
  const shipped = production.flatMap(productionNames);
  expect(shipped).not.toContain("qs");
  expect(shipped).not.toContain("minimatch");
});
