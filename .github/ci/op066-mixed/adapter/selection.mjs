import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [checkout, stockPlan] = process.argv.slice(2);
assert.equal(process.argv.length, 4);
const git = (...args) => execFileSync("git", ["-C", checkout, ...args], { encoding: "utf8" }).trim();
const digest = (data) => createHash("sha256").update(data).digest("hex");
assert.equal(git("status", "--porcelain"), "");
assert.equal(digest(readFileSync(stockPlan)), "bbb0916f5b88dbe99d90583629629b3792000418b21e10856270418c034f6519");
const materializer = fileURLToPath(new URL("../pin.mjs", import.meta.url));
assert.equal(digest(readFileSync(materializer)), "7e203fde97bb53ad5314d05de711248c3ce8602055ec3c60657ba0a7764f27c7");
const pinned = execFileSync(process.execPath, [
  materializer, checkout, "aa99e4b8b1266857a267cdef6d0448330a6eb6c4", stockPlan,
]);
assert.equal(digest(pinned), "82ada3ce78a317a7b4b763aee588f65d32165c70eeef002dc768a51c005ef9e6");
process.stdout.write(pinned);
