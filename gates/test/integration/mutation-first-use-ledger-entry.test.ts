import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it } from "vitest";
import { baseEnv, repo } from "./workspace.ts";

const script = join(repo, "gates/bin/mutation-first-use-ledger.ts");

it("enters the advisory first-use Mutation ledger and reports usage", () => {
  const child = spawnSync(process.execPath, [script], { cwd: repo, env: baseEnv(), encoding: "utf8", timeout: 5_000 });

  expect(child.error).toBeUndefined();
  expect(child.signal).toBeNull();
  expect({ status: child.status, stdout: child.stdout, stderr: child.stderr }).toEqual({
    status: 2,
    stdout: "",
    stderr: "usage: mutation-first-use-ledger <plan.json> <observations.json>\n",
  });
}, 10_000);

it("imports the advisory first-use Mutation ledger without running its CLI", () => {
  const moduleUrl = JSON.stringify(pathToFileURL(script).href);
  const child = spawnSync(process.execPath, ["--input-type=module", "--eval", `await import(${moduleUrl})`], {
    cwd: repo, env: baseEnv(), encoding: "utf8", timeout: 5_000,
  });

  expect(child.error).toBeUndefined();
  expect(child.signal).toBeNull();
  expect({ status: child.status, stdout: child.stdout, stderr: child.stderr }).toEqual({ status: 0, stdout: "", stderr: "" });
}, 10_000);
