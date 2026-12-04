import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

import { admitRow, historyBase, payload, readBounded, reportExit, selectRows } from "../bin/issue-55-stock.mjs";

const button = "packages/elements/src/ocelle-button.ts:";
const group = [
  { lane: "button-1", ordinal: 236, files: `${button}601-630`, lines: 30 },
  { lane: "button-2", ordinal: 237, files: `${button}631-660`, lines: 30 },
  { lane: "button-3", ordinal: 238, files: `${button}661-674,packages/elements/src/ocelle-code-block.ts:1-30`, lines: 44 },
];

function plan() {
  return execFileSync(process.execPath, ["gates/bin/mutation.ts", "--base", historyBase, "--plan"], { encoding: "utf8" });
}

test("admits exactly the three historical-base ordinary rows at the pinned payload", () => {
  assert.equal(execFileSync("git", ["rev-parse", payload], { encoding: "utf8" }).trim(), payload);
  assert.deepEqual(selectRows(plan()), group);
});

test("rejects a changed plan and a matrix row that drops the original sibling input", () => {
  const genuine = plan();
  const tampered = genuine.replace(",packages/elements/src/ocelle-code-block.ts:1-30", "");
  assert.notEqual(tampered, genuine);
  assert.throws(() => selectRows(tampered), /plan digest/);
  assert.deepEqual(admitRow("button-3", 238, group[2].files, 44), group[2]);
  assert.throws(() => admitRow("button-3", 238, `${button}661-674`, 14), /matrix row/);
  assert.throws(() => admitRow("button-3", 237, group[2].files, 44), /matrix row/);
});

test("keeps bounded regular evidence and rejects missing, symlink and oversized reports", () => {
  const temp = mkdtempSync(join(tmpdir(), "button-receipt-"));
  try {
    const report = join(temp, "report.json");
    const link = join(temp, "link.json");
    assert.equal(readBounded(report, 3).state, "absent");
    writeFileSync(report, "abc");
    const complete = readBounded(report, 3);
    assert.deepEqual({ state: complete.state, bytes: complete.bytes, sha256: complete.sha256, text: complete.data?.toString() }, {
      state: "complete", bytes: 3, sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", text: "abc",
    });
    symlinkSync(report, link);
    assert.equal(readBounded(link, 3).state, "nonregular");
    assert.equal(readBounded(report, 2).state, "oversized");
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("a passing gate needs complete receipts and an unsuccessful gate stays unsuccessful", () => {
  assert.deepEqual(
    [reportExit(0, true), reportExit(0, false), reportExit(1, true), reportExit(124, false)],
    [0, 2, 1, 124],
  );
});

test("the capture entry fails closed without a complete report for its exact stock scope", () => {
  const temp = mkdtempSync(join(tmpdir(), "button-stock-capture-"));
  const harness = resolve("tooling/speckit/bin/issue-55-stock.mjs");
  const raw = join(temp, "raw");
  const report = join(temp, "reports", "mutation", "mutation-elements.json");
  mkdirSync(raw);
  mkdirSync(join(temp, "reports", "mutation"), { recursive: true });
  symlinkSync(resolve("gates"), join(temp, "gates"));
  symlinkSync(resolve("tooling"), join(temp, "tooling"));
  writeFileSync(join(raw, "stdout"), "stock exit 0\n");
  writeFileSync(join(raw, "stderr"), "");
  function run(name) {
    const out = join(temp, name);
    mkdirSync(out);
    const result = spawnSync(process.execPath, [harness, "capture", out, raw, "button-1", "236", group[0].files, "30", "0"], {
      cwd: temp, encoding: "utf8",
    });
    assert.ifError(result.error);
    return { status: result.status, receiptPath: join(out, "capture.json") };
  }
  function reportAt(line) {
    writeFileSync(report, JSON.stringify({
      files: { "packages/elements/src/ocelle-button.ts": { mutants: [{
        id: "1", status: "Killed", mutatorName: "BooleanLiteral", replacement: "false",
        location: { start: { line, column: 1 }, end: { line, column: 2 } },
      }] } },
    }));
  }
  try {
    const absent = run("absent");
    assert.equal(absent.status, 2);
    assert.equal(JSON.parse(readFileSync(absent.receiptPath, "utf8")).files.report.state, "absent");
    reportAt(660);
    const outside = run("outside");
    assert.equal(outside.status, 2);
    assert.equal(JSON.parse(readFileSync(outside.receiptPath, "utf8")).complete, false);
    reportAt(601);
    const exact = run("exact");
    assert.equal(exact.status, 0);
    const receipt = JSON.parse(readFileSync(exact.receiptPath, "utf8"));
    assert.equal(receipt.complete, true);
    assert.equal(receipt.mutants, 1);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
