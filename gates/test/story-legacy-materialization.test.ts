import { createHash } from "node:crypto";
import {
  chmodSync, fstatSync, linkSync, mkdirSync, mkdtempSync, openSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  legacyProducerWitnesses, resolveLegacyInputs, resolveLegacyWitnesses, restoreLegacyInputs, verifyLegacyInputs,
  type LegacyCheckIdentity,
} from "../lib/story-legacy-inputs.ts";

vi.mock("node:fs", { spy: true });

const pins = { base: "a".repeat(40), replayBase: "b".repeat(40), producer: "c".repeat(40), candidate: "d".repeat(40) };
const parent = "e".repeat(40);
const directory = "packages/elements/test";
const scenario = `${directory}/scenarios/dialog.ts`;
const adapter = `${directory}/scenarios/witness.ts`;
const unit = `${directory}/entry.test.ts`;
const browser = `${directory}/browser/entry.test.ts`;

function blob(text: string): string {
  return createHash("sha1").update(`blob ${String(Buffer.byteLength(text))}\0${text}`).digest("hex");
}

function committed(contents: string) {
  return { mode: "100644", id: blob(contents), contents } as const;
}

const declaration = [
  { path: scenario, producerBlob: blob("old"), finalBlob: blob("new") },
  { path: adapter, producerBlob: blob("legacy"), finalBlob: blob("corrected") },
];
const scope = committed(`${unit}\n${browser}\n`);
const witnesses = [
  { path: unit, mode: "100644", blob: blob("unit") },
  { path: browser, mode: "100755", blob: blob("browser") },
] as const;

function history(producerParent = parent) {
  const entries = new Map<string, string>();
  function put(revision: string, path: string, text: string, mode = "100644"): void {
    entries.set(`${revision}:${path}`, `${mode} blob ${blob(text)}\t${path}\0`);
  }
  for (const revision of [pins.base, pins.replayBase, pins.producer]) put(revision, scenario, "old");
  put(pins.producer, adapter, "legacy");
  put(pins.candidate, scenario, "new");
  put(pins.candidate, adapter, "corrected");
  for (const revision of [pins.producer, pins.candidate]) {
    put(revision, unit, "unit");
    put(revision, browser, "browser", "100755");
  }
  const git = (args: readonly string[]): string => {
    if (args.join(" ") === `rev-parse --verify ${pins.producer}^`) return `${producerParent}\n`;
    if (args[0] !== "ls-tree" || args[3] === undefined || args[5] === undefined) throw new Error("unexpected tree lookup");
    return entries.get(`${args[3]}:${args[5].slice(":(literal)".length)}`) ?? "";
  };
  const resolve = (support = declaration) => resolveLegacyInputs(git, pins, committed(JSON.stringify({ version: 1, support })), scope);
  return { git, put, resolve, remove: (revision: string, path: string) => entries.delete(`${revision}:${path}`) };
}

describe("legacy scenario provenance", () => {
  it.each(["packages/other/test/scenarios/dialog.ts", `${directory}/dialog.ts`, `${directory}/scenarios/data.json`,
    `${directory}/scenarios/dialog.test.ts`, `${directory}/scenarios/dialog.spec.js`])("rejects ineligible support %s before lookup", (path) => {
    const { resolve } = history();
    expect(() => resolve(declaration.map((entry) => entry.path === scenario ? { ...entry, path } : entry)))
      .toThrow(`expected non-runnable scenario support in the witness package at ${path}`);
  });

  it.each([pins.producer, pins.candidate])("rejects a stale support declaration on %s", (revision) => {
    const { put, resolve } = history();
    put(revision, adapter, "other");
    expect(() => resolve()).toThrow(`producer or final support blob does not match the declaration at ${adapter}`);
  });

  it.each([
    [pins.replayBase, "other", "100644"], [pins.replayBase, "old", "100755"],
    [pins.producer, "old", "100755"], [pins.producer, "other", "100644"],
  ])("checks the retained file at %s with bytes %s and mode %s", (revision, text, mode) => {
    const { put, resolve } = history();
    put(revision, scenario, text, mode);
    const support = declaration.map((entry) => revision === pins.producer && entry.path === scenario
      ? { ...entry, producerBlob: blob(text) } : entry);
    expect(() => resolve(support)).toThrow(`legacy support differs from the original or integrated base at ${scenario}`);
  });

  it.each([parent, pins.base])("reads each base path once with producer parent %s", (producerParent) => {
    const { git } = history(producerParent);
    const lookedUp = new Set<string>();
    const inputs = resolveLegacyInputs((args) => {
      const key = args.join(" ");
      if (lookedUp.has(key)) throw new Error("duplicate tree lookup");
      lookedUp.add(key);
      return git(args);
    }, { ...pins, replayBase: pins.base }, committed(JSON.stringify({ version: 1, support: declaration })), scope);
    expect(inputs.support.map(({ baseBlob }) => baseBlob)).toEqual([blob("old"), null]);
  });

  it("requires a retained scenario even when both files first appear at the producer", () => {
    const { remove, resolve } = history();
    remove(pins.base, scenario);
    remove(pins.replayBase, scenario);
    expect(() => resolve()).toThrow("expected one retained and one introduced legacy support file");
  });

  it("rejects two retained files", () => {
    const { put, resolve } = history();
    put(pins.base, adapter, "legacy");
    put(pins.replayBase, adapter, "legacy");
    expect(() => resolve()).toThrow("expected one retained and one introduced legacy support file");
  });

  it("checks the introduced file in the actual parent even when declared first", () => {
    const { put, resolve } = history();
    put(parent, adapter, "intervening adapter");
    expect(() => resolve([...declaration].reverse())).toThrow(`expected the historical producer to introduce ${adapter}`);
  });

  it("preserves both witness identities, including their modes", () => {
    const { git, resolve } = history();
    const inputs = resolve();
    expect(legacyProducerWitnesses(git, inputs)).toEqual(witnesses);
    expect(resolveLegacyWitnesses(git, inputs)).toEqual(witnesses);
  });

  it("reports an absent producer witness on both paths", () => {
    const { git, remove, resolve } = history();
    remove(pins.producer, browser);
    const inputs = resolve();
    expect(() => legacyProducerWitnesses(git, inputs)).toThrow(`expected a committed producer witness at ${browser}`);
    expect(() => resolveLegacyWitnesses(git, inputs)).toThrow(`final witness differs from the committed producer at ${browser}`);
  });

  it("refuses absent, changed and mode-only replacements on the candidate", () => {
    const { git, remove, put, resolve } = history();
    const inputs = resolve();
    const message = `final witness differs from the committed producer at ${unit}`;
    remove(pins.candidate, unit);
    expect(() => resolveLegacyWitnesses(git, inputs)).toThrow(message);
    put(pins.candidate, unit, "other");
    expect(() => resolveLegacyWitnesses(git, inputs)).toThrow(message);
    put(pins.candidate, unit, "unit", "100755");
    expect(() => resolveLegacyWitnesses(git, inputs)).toThrow(message);
  });
});

const roots: string[] = [];
afterEach(() => {
  vi.clearAllMocks();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function checkout() {
  const root = mkdtempSync(join(tmpdir(), "legacy-worktree-"));
  roots.push(root);
  const identity: LegacyCheckIdentity = { inputs: history().resolve(), witnesses };
  for (const [path, contents] of [[scenario, "old"], [adapter, "legacy"], [unit, "unit"], [browser, "browser"]] as const) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), contents);
  }
  chmodSync(join(root, browser), 0o755);
  return { root, identity };
}

describe("restored historical files", () => {
  it("rejects a non-directory worktree or a nonliteral path before restoring", () => {
    const { root, identity } = checkout();
    const message = "expected a literal legacy replay path in the detached worktree";
    expect(() => { restoreLegacyInputs(join(root, unit), () => "", identity); }).toThrow(message);
    expect(() => { restoreLegacyInputs(root, () => "", {
      ...identity, witnesses: [{ ...witnesses[0], path: "../outside" }],
    }); }).toThrow(message);
  });

  it("checks the introduced path before restoring either group, even when a witness is absent", () => {
    const { root, identity } = checkout();
    unlinkSync(join(root, unit));
    linkSync(join(root, adapter), join(root, "alias"));
    expect(() => { restoreLegacyInputs(root, () => "", identity); }).toThrow(`expected an unaliased regular legacy replay path at ${adapter}`);
  });

  it("rejects a symlink at a witness leaf", () => {
    const { root, identity } = checkout();
    unlinkSync(join(root, browser));
    symlinkSync(join(root, unit), join(root, browser));
    expect(() => { restoreLegacyInputs(root, () => "", identity); }).toThrow(`expected an unaliased regular legacy replay path at ${browser}`);
  });

  it("rejects a symlink in a parent directory", () => {
    const { root, identity } = checkout();
    const target = dirname(join(root, browser));
    rmSync(target, { recursive: true });
    symlinkSync(dirname(join(root, unit)), target, "dir");
    expect(() => { restoreLegacyInputs(root, () => "", identity); }).toThrow(`expected an unaliased regular legacy replay path at ${browser}`);
  });

  it("requires every materialized file to exist before checking its bytes", () => {
    const { root, identity } = checkout();
    unlinkSync(join(root, scenario));
    expect(() => { verifyLegacyInputs(root, identity); }).toThrow(`expected an unaliased regular legacy replay path at ${scenario}`);
  });

  it("accepts the executable witness and rejects a mode change with identical contents", () => {
    const { root, identity } = checkout();
    expect(() => { verifyLegacyInputs(root, identity); }).not.toThrow();
    chmodSync(join(root, browser), 0o644);
    expect(() => { verifyLegacyInputs(root, identity); }).toThrow(`materialized legacy replay identity differs at ${browser}`);
  });

  it("rejects substituted support bytes and closes the rejected file descriptor", () => {
    const { root, identity } = checkout();
    writeFileSync(join(root, adapter), "corrected");
    expect(() => { verifyLegacyInputs(root, identity); }).toThrow(`materialized legacy replay identity differs at ${adapter}`);
    const handle = vi.mocked(openSync).mock.results.at(-1);
    if (handle?.type !== "return") throw new Error("missing materialized file handle");
    expect(() => fstatSync(handle.value)).toThrow(/EBADF/);
  });

  it.each([{ isFile: () => false }, { nlink: 2 }])("rejects an identity change between path check and open %#", (change) => {
    const { root, identity } = checkout();
    vi.mocked(fstatSync).mockReturnValueOnce(Object.assign(statSync(join(root, unit)), change));
    expect(() => { verifyLegacyInputs(root, identity); }).toThrow(`materialized legacy replay identity differs at ${unit}`);
  });
});
