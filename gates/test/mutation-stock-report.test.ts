import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { mutation, run } from "../bin/mutation.ts";
import { entry } from "../lib/cli.ts";
import { runTool } from "../lib/spawn.ts";
import { base, capture, configuredStryker, context, elementsReportPath, fakeGit, fakeRepo, mutant, newFilesDiff, reportPath, strykerReport } from "./mutation-fakes.ts";

vi.mock(import("../lib/spawn.ts"), () => ({ runTool: vi.fn() }));

const element = "packages/elements/src/owned.ts";
const gate = "gates/lib/owned.ts";
const secondGate = "gates/lib/secondary.ts";
const source = "export const owned = true;\n";

describe("mutation report ownership by mode", () => {
  it.each([
    { mode: "ordinary", flags: [], stock: true, related: undefined },
    { mode: "grouped", flags: ["--shadow-grouped"], stock: false, related: undefined },
    { mode: "related", flags: ["--shadow-grouped", "--shadow-related-elements"], stock: false, related: { related: true } },
    { mode: "compact", flags: ["--shadow-compact-elements"], stock: false, related: undefined },
  ])("keeps the existing $mode report route", async ({ flags, stock, related }) => {
    const report = strykerReport({ [element]: [mutant("owned", 1, "Killed")] });
    const direct = fakeRepo({ [element]: source }, configuredStryker(() => "Killed"));
    const stryker = vi.fn(direct.stryker);
    const stockStryker = vi.fn(() => Promise.resolve({ exitCode: 0, stdout: "", stderr: "", report }));
    const { io } = capture();
    const result = await mutation(context(["--base", base, "--files", element, ...flags]), {
      git: fakeGit(newFilesDiff({ [element]: 1 })),
      ...direct,
      stryker,
      stockStryker,
    }, io);
    expect(result).toBe(0);
    const ranges = [`${element}:1-1`];
    const expectedStock = stock ? [[ranges, { elements: true, file: "stryker.elements.config.json", report: elementsReportPath }]] : [];
    const expectedDirect = stock ? [] : [related === undefined ? [ranges, "stryker.elements.config.json"]
      : [ranges, "stryker.elements.config.json", related]];
    expect(stockStryker.mock.calls).toEqual(expectedStock);
    expect(stryker.mock.calls).toEqual(expectedDirect);
  });
});

describe("stock report file lifecycle through the ordinary entry point", () => {
  it.each([
    { action: "publish", verdict: 1, remaining: ["mutation.json"] },
    { action: "missing", verdict: 2, remaining: [] },
    { action: "obstruct", verdict: 2, remaining: ["mutation.json"] },
    { action: "removed", verdict: 2, remaining: [] },
  ] as const)("classifies and cleans up when the child report is $action", async ({ action, verdict, remaining }) => {
    const root = await mkdtemp(join(tmpdir(), "ocelle-stock-report-"));
    const alias = join(root, reportPath);
    const report = strykerReport({ [gate]: [mutant("owned", 1, "Survived")] });
    const fake = fakeGit(newFilesDiff({ [gate]: 1, [secondGate]: 1 }));
    try {
      await mkdir(join(root, "gates", "lib"), { recursive: true });
      await writeFile(join(root, gate), source);
      await writeFile(join(root, secondGate), source);
      vi.mocked(runTool).mockImplementation(async (command, args, cwd) => {
        if (command === "git") return fake(args);
        const [driver, binary, owned, ...rest] = args;
        expect({ command, cwd, binary, rest }).toEqual({
          command: process.execPath,
          cwd: root,
          binary: join(root, "node_modules", "@stryker-mutator", "core", "bin", "stryker.js"),
          rest: ["run", "stryker.config.json", "--mutate", `${gate}:1-1,${secondGate}:1-1`],
        });
        if (driver === undefined || owned === undefined) throw new Error("Missing private stock arguments");
        const directory = dirname(owned);
        expect(dirname(driver)).toBe(directory);
        expect(relative(dirname(alias), directory)).toMatch(/^\.gate-[^/]+$/);
        expect(existsSync(alias)).toBe(false);
        expect((await readFile(driver, "utf8")).trim()).not.toBe("");
        if (action === "publish" || action === "obstruct") await writeFile(owned, report);
        if (action === "obstruct") await mkdir(alias);
        if (action === "removed") await rm(directory, { recursive: true });
        return { exitCode: 1, stdout: "", stderr: "" };
      });
      const { io, out, err } = capture();
      expect(await entry(run, ["--root", root, "--base", base], io)).toBe(verdict);
      expect(await readdir(dirname(alias))).toEqual(remaining);
      const published = action === "publish";
      const finding = `${gate}:1: mutation: ConditionalExpression: Survived`;
      const diagnostic = action === "obstruct" ? "rename" : "Stryker wrote no report";
      expect(await readFile(alias, "utf8").catch(() => undefined)).toBe(published ? report : undefined);
      expect(out.join("\n").includes(finding)).toBe(published);
      expect(err.join("\n").includes(diagnostic)).toBe(!published);
    } finally {
      vi.mocked(runTool).mockReset();
      await rm(root, { recursive: true, force: true });
    }
  });
});
