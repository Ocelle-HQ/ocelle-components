import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const payload = "7200ba9edcbdebe26fcfe2486a7831e60caf93ad";
export const historyBase = "b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f";

const expectedDigest = "c56e71afa6080ac8a81dd1cd1ac93f839a23e08e395cc094fd55feed81ee0c20";
const limit = 8 * 1024 * 1024;
const button = "packages/elements/src/ocelle-button.ts:";
const arms = [
  { lane: "button-1", ordinal: 236, files: `${button}601-630`, lines: 30 },
  { lane: "button-2", ordinal: 237, files: `${button}631-660`, lines: 30 },
  { lane: "button-3", ordinal: 238, files: `${button}661-674,packages/elements/src/ocelle-code-block.ts:1-30`, lines: 44 },
];

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function selectRows(contents) {
  if (digest(contents) !== expectedDigest) throw new Error("ordinary mutation plan digest differs");
  const plan = JSON.parse(contents);
  if (!Array.isArray(plan) || plan.length !== 622 || !arms.every(({ ordinal, files, lines }) =>
    plan[ordinal - 1]?.files === files && plan[ordinal - 1]?.lines === lines)) {
    throw new Error("ordinary mutation plan rows differ");
  }
  return arms;
}

export function admitRow(lane, ordinal, files, lines) {
  const match = arms.find((arm) => arm.lane === lane && arm.ordinal === ordinal && arm.files === files && arm.lines === lines);
  if (match === undefined) throw new Error("unexpected stock mutation matrix row");
  return match;
}

/** Capture at most maxBytes + 1 and refuse special files, including on replacing the path before opening it. */
export function readBounded(path, maxBytes = limit) {
  const entry = lstatSync(path, { throwIfNoEntry: false });
  if (entry === undefined) return { state: "absent" };
  if (!entry.isFile()) return { state: "nonregular" };
  if (entry.size > maxBytes) return { state: "oversized", bytes: entry.size };

  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.dev !== entry.dev || stat.ino !== entry.ino) return { state: "nonregular" };
    if (stat.size > maxBytes) return { state: "oversized", bytes: stat.size };
    const buffer = Buffer.alloc(maxBytes + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const read = readSync(fd, buffer, offset, buffer.length - offset, null);
      if (read === 0) break;
      offset += read;
    }
    if (offset > maxBytes) return { state: "oversized", bytes: offset };
    if (offset !== stat.size) return { state: "incomplete", bytes: offset };
    const data = buffer.subarray(0, offset);
    return { state: "complete", data, bytes: data.length, sha256: digest(data) };
  } finally {
    closeSync(fd);
  }
}

export function reportExit(gateExit, complete) {
  if (!Number.isSafeInteger(gateExit) || gateExit < 0 || gateExit > 255) return 2;
  return gateExit === 0 && !complete ? 2 : gateExit;
}

async function inventory(report, row, gate, output) {
  const ranges = row.files.split(",").map((entry) => {
    const match = /^(.+):(\d+)-(\d+)$/.exec(entry);
    if (match === null) throw new Error("expected a single-file mutation range");
    const start = Number(match[2]), end = Number(match[3]);
    return { path: match[1], ranges: [{ start, end }], lines: end - start + 1, entry };
  });
  const { compactMutantInventory } = await import(pathToFileURL(resolve("gates/lib/mutation/report.ts")));
  return compactMutantInventory({ report: report.toString("utf8"), exitCode: gate, output }, ranges);
}

function store(out, filename, capture) {
  const { data, ...raw } = capture;
  if (data === undefined) return raw;
  const sanitized = spawnSync("bash", ["tooling/speckit/bin/redact-sandbox-paths.sh"], { input: data, maxBuffer: limit });
  if (sanitized.status !== 0 || sanitized.stdout.length > limit) return { ...raw, state: "redaction-failed" };
  writeFileSync(join(out, filename), sanitized.stdout, { flag: "wx" });
  return { ...raw, artifactFile: filename, artifactSha256: digest(sanitized.stdout) };
}

async function capture(out, raw, row, gate) {
  const stdout = readBounded(join(raw, "stdout"));
  const stderr = readBounded(join(raw, "stderr"));
  const report = readBounded("reports/mutation/mutation-elements.json");
  const checked = report.data === undefined || stdout.data === undefined || stderr.data === undefined
    ? { ok: false, cause: "missing full report or gate diagnostics" }
    : await inventory(report.data, row, gate, stdout.data.toString("utf8") + stderr.data.toString("utf8"));
  const files = {
    stdout: store(out, "gate.stdout", stdout),
    stderr: store(out, "gate.stderr", stderr),
    report: store(out, "mutation-elements.json", report),
  };
  const complete = checked.ok && Object.values(files).every((file) => file.state === "complete");
  writeFileSync(join(out, "capture.json"), JSON.stringify({
    gateExit: gate, complete, files, ...(checked.ok ? { mutants: checked.mutants.length } : { cause: "exact raw report was incomplete or failed selection validation" }),
  }) + "\n", { flag: "wx" });
  return reportExit(gate, complete);
}

async function main(args) {
  if (args[0] === "select" && args.length === 2) {
    console.log(JSON.stringify(selectRows(readFileSync(args[1]))));
    return 0;
  }
  if (args[0] === "admit" && args.length === 5) {
    console.log(JSON.stringify(admitRow(args[1], Number(args[2]), args[3], Number(args[4]))));
    return 0;
  }
  if (args[0] === "capture" && args.length === 8) {
    return capture(args[1], args[2], admitRow(args[3], Number(args[4]), args[5], Number(args[6])), Number(args[7]));
  }
  throw new Error("usage: issue-55-stock <select plan | admit lane ordinal files lines | capture out raw lane ordinal files lines exit>");
}

if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
