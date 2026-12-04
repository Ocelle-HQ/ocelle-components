import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, it } from "vitest";
import { baseEnv, repo } from "./workspace.ts";

it("enters the advisory Mutation matrix command and requires a measured runtime", () => {
  const child = spawnSync(process.execPath, [join(repo, "gates/bin/mutation-compact-shadow.ts"), "matrix"], {
    cwd: repo, env: baseEnv(), encoding: "utf8", timeout: 5_000,
  });

  expect(child.error).toBeUndefined();
  expect(child.signal).toBeNull();
  expect({ status: child.status, stdout: child.stdout, stderr: child.stderr }).toEqual({
    status: 2,
    stdout: "",
    stderr: "a measured runtime is required\n",
  });
}, 10_000);
