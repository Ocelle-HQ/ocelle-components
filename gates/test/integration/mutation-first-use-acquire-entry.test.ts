import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const script = fileURLToPath(new URL("../../../tooling/speckit/bin/mutation-first-use-acquire.ts", import.meta.url));

it("reports fixed usage on the ordinary manual entry without a manifest", () => {
  const result = spawnSync(process.execPath, [script], { encoding: "utf8", timeout: 5000 });
  expect(result.status).toBe(2);
  expect(result.stdout).toBe("");
  expect(result.stderr).toBe("usage: node tooling/speckit/bin/mutation-first-use-acquire.ts <producer-manifest.json>\n");
});
