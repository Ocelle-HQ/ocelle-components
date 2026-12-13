import { Buffer } from "node:buffer";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { runFirstUseVerifier } from "../../../tooling/speckit/bin/mutation-first-use-acquire.ts";

const script = fileURLToPath(new URL("../../../tooling/speckit/bin/mutation-first-use-acquire.ts", import.meta.url));
const usage = "usage: node tooling/speckit/bin/mutation-first-use-acquire.ts --stdin\n";
const refused = { status: 2, stdout: "", stderr: "mutation first-use acquire: manifest\n" };
const credential = { ...refused, stderr: "mutation first-use acquire: credential\n" };
const limit = 64 * 1024;
const input = JSON.stringify({
  repository: "Ocelle-HQ/ocelle-components", repositoryId: 1442951599, workflowId: 440480346,
  workflow: ".github/workflows/mutation-compact-shadow.yml", workflowBlob: "c".repeat(40),
  run: 55, attempt: 2, pr: 63, prHead: "1".repeat(40), prBase: "2".repeat(40), merge: "3".repeat(40),
  mergeTree: "4".repeat(40), sourceHead: "5".repeat(40), sourceBase: "6".repeat(40), sourceTree: "7".repeat(40),
  runtime: "pinned runner", arm: "chrome-first", jobName: "chrome-first", uploadStep: 6,
  uploadAction: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9",
  artifactName: "mutation-compact-chrome-first-2",
});

function invoke(args: readonly string[], bytes?: string | Uint8Array, nodeArgs: readonly string[] = []) {
  return spawnSync(process.execPath, [...nodeArgs, script, ...args], {
    env: {}, input: bytes, encoding: "utf8", timeout: 8000, maxBuffer: 8192,
  });
}

it("reports fixed usage on the ordinary manual entry without a manifest", () => {
  expect(runFirstUseVerifier).toBeTypeOf("function");
  const result = invoke([]);
  expect(result.status).toBe(2);
  expect(result.stdout).toBe("");
  expect(result.stderr).toBe("usage: node tooling/speckit/bin/mutation-first-use-acquire.ts --stdin\n");
});

it("accepts a manifest from stdin and reaches the credential check without a token", () => {
  expect(invoke(["--stdin"], input)).toMatchObject(credential);
});

it("refuses a legacy pathname even if it names a valid manifest", () => {
  const temp = mkdtempSync(join(tmpdir(), "first-use-entry-"));
  const file = join(temp, "producer-manifest.json");
  try {
    writeFileSync(file, input);
    expect(invoke([file])).toMatchObject({ status: 2, stdout: "", stderr: usage });
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

it("refuses an extra argument before reading stdin", () => {
  expect(invoke(["--stdin", "extra"], input)).toMatchObject({ status: 2, stdout: "", stderr: usage });
});

it.each([
  ["empty input", ""],
  ["malformed JSON", "{"],
  ["malformed UTF-8", Buffer.from([0xff])],
  ["a second JSON document", input + input],
] as const)("refuses %s without echoing the manifest", (_name, bytes) => {
  expect(invoke(["--stdin"], bytes)).toMatchObject(refused);
});

it("accepts a manifest at exactly the input byte limit", () => {
  const bytes = input.padEnd(limit, " ");
  expect(Buffer.byteLength(bytes)).toBe(limit);
  expect(invoke(["--stdin"], bytes)).toMatchObject(credential);
});

it("refuses a valid JSON manifest one byte over the input limit", () => {
  const bytes = input.padEnd(limit + 1, " ");
  expect(Buffer.byteLength(bytes)).toBe(limit + 1);
  expect(invoke(["--stdin"], bytes)).toMatchObject(refused);
});

it("refuses an interactive stdin stream even if valid bytes are available", () => {
  // Mark the real child process's pipe as interactive at the Node stream boundary.
  const terminal = "data:text/javascript,Object.defineProperty(process.stdin,'isTTY',{value:true})";
  expect(invoke(["--stdin"], input, ["--import", terminal])).toMatchObject(refused);
});

it("refuses stalled stdin within its deadline even without EOF", async () => {
  const child = spawn(process.execPath, [script, "--stdin"], { env: {}, signal: AbortSignal.timeout(8000) });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (chunk: string) => { stdout += chunk; });
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => { stderr += chunk; });
  try {
    const [status] = await once(child, "close") as [number | null];
    expect({ status, stdout, stderr }).toEqual(refused);
  } finally {
    child.stdin.destroy();
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}, 10_000);
