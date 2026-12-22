import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { afterEach, describe, expect, it } from "vitest";
import { baseEnv, cleanUp, repo, runGate, tempDir } from "./workspace.ts";

const entry = "tooling/speckit/bin/pixel-text.ts";
const timeout = 60_000;
const executable = chromium.executablePath();

function blockedLcd(): Record<string, string> {
  const wrapper = join(tempDir("pixel-chromium"), "chromium-wrapper");
  writeFileSync(wrapper, '#!/bin/sh\nexec "$OCELLE_TEST_CHROMIUM_EXECUTABLE" --disable-lcd-text "$@"\n', { mode: 0o755 });
  return { ...baseEnv(), OCELLE_CHROMIUM_PATH: wrapper, OCELLE_TEST_CHROMIUM_EXECUTABLE: executable };
}

interface ChildRequest {
  readonly command: string;
  readonly args: readonly string[];
  readonly cwd: string;
  readonly receipts: string;
  readonly fontconfig: string;
}

function watchFocusedLaunch(env: Record<string, string>) {
  const directory = tempDir("pixel-child-observer");
  const preload = join(directory, "observe-children.mjs");
  const started = join(directory, "children.jsonl");
  writeFileSync(preload, `import childProcess from "node:child_process";
import { appendFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const record = (command, args, options) => {
  const env = options?.env ?? process.env;
  appendFileSync(process.env.OCELLE_TEST_CHILD_REQUESTS, JSON.stringify({
    command, args, cwd: options?.cwd, receipts: env.OCELLE_PIXEL_TEXT_RECEIPTS, fontconfig: env.FONTCONFIG_FILE,
  }) + "\\n");
};
const execute = childProcess.execFileSync;
childProcess.execFileSync = (command, ...parameters) => {
  const [args, options] = parameters;
  if (args?.[0] === "rev-parse" && args[1] === "HEAD") record(command, args, options);
  return execute(command, ...parameters);
};
const spawn = childProcess.spawn;
childProcess.spawn = (command, ...parameters) => {
  const [args, options] = parameters;
  const previous = command === "pnpm" && args?.[0] === "exec" && args[1] === "vitest" && args[2] === "run";
  const current = command === process.execPath && args?.[0]?.endsWith("/vitest.mjs") && args[1] === "run";
  if (previous || current) {
    record(command, args, options);
    throw new Error("focused-launch probe stopped before Vitest");
  }
  return spawn(command, ...parameters);
};
syncBuiltinESMExports();
`);
  const nodeOptions = [env.NODE_OPTIONS, `--import=${pathToFileURL(preload).href}`].filter(Boolean).join(" ");
  return { started, env: { ...env, NODE_OPTIONS: nodeOptions, OCELLE_TEST_CHILD_REQUESTS: started } };
}

afterEach(cleanUp);

describe("opt-in pixel text preflight", () => {
  it("observes true colored edges with the pinned RGB profile and genuine grayscale edges when LCD is disabled", async () => {
    const rgb = await runGate(entry, ["preflight", "--mode", "rgb"], { cwd: repo, env: { ...baseEnv(), OCELLE_CHROMIUM_PATH: executable } });
    expect(rgb).toEqual({ code: 0, stdout: [expect.stringMatching(/^Pixel text preflight: rgb, .*colored edge pixels/)], stderr: [] });
    const grayscale = await runGate(entry, ["preflight", "--mode", "grayscale"], { cwd: repo, env: blockedLcd() });
    expect(grayscale).toEqual({ code: 0, stdout: [expect.stringMatching(/^Pixel text preflight: grayscale, .*0 colored edge pixels/)], stderr: [] });
  }, timeout);

  it("rejects a real grayscale override before starting any focused product tests", async () => {
    const { env, started } = watchFocusedLaunch(blockedLcd());
    const ran = await runGate(entry, ["run", "--profile", "lcd-compat"], {
      cwd: repo, env,
    });
    expect({ ...ran, productTestsStarted: existsSync(started) }).toEqual({
      code: 2,
      stdout: [],
      stderr: [expect.stringMatching(/^Pixel text: expected rgb, observed grayscale .*--disable-lcd-text/)],
      productTestsStarted: false,
    });
  }, timeout);

  it("rejects a partially recorded hosted reference before using its mode", async () => {
    const reference = join(tempDir("pixel-reference"), "reference.json");
    writeFileSync(reference, JSON.stringify({ schema: "ocelle-pixel-text/v1", kind: "hosted-unit", mode: "rgb", observations: [{ route: "source" }] }));
    const ran = await runGate(entry, ["run", "--reference", reference], { cwd: repo, env: baseEnv() });
    expect(ran).toEqual({ code: 2, stdout: [], stderr: [expect.stringMatching(/^Pixel text: incomplete hosted Unit reference /)] });
  }, timeout);

  it("names a missing Chromium override without silently substituting a browser", async () => {
    const missing = join(tempDir("pixel-executable"), "missing");
    const ran = await runGate(entry, ["preflight", "--mode", "rgb"], { cwd: repo, env: { ...baseEnv(), OCELLE_CHROMIUM_PATH: missing } });
    expect(ran).toEqual({ code: 2, stdout: [], stderr: [`Pixel text: Chromium override missing cannot be read. Check OCELLE_CHROMIUM_PATH and run pnpm run setup:online.`] });
  }, timeout);

  it("rejects a complete reference with different font bytes before launching Chromium", async () => {
    const reference = join(tempDir("pixel-font-reference"), "reference.json");
    const digest = "a".repeat(64);
    const sampleDigest = "b".repeat(64);
    const pixels = { width: 3, height: 1, black: 1, white: 1, grayscaleEdges: 0, coloredEdges: 1, rgbEdges: 1, bgrEdges: 0 };
    const normal = { mode: "rgb", pixels, digest, font: { familyName: "Liberation Sans", postScriptName: "LiberationSans", isCustomFont: false, glyphCount: 1 } };
    const pinned = { ...normal, font: { familyName: "Schibsted Grotesk", postScriptName: "SchibstedGrotesk-Regular", isCustomFont: true, glyphCount: 1 } };
    const observation = {
      mode: "rgb", scale: 1, normal, pinned, fontDigest: digest, sampleDigest,
      browser: { flavor: "chromium", version: "156.0.8078.4", revision: "1248", digest, rasterArgs: [] },
      fontconfig: { match: "LiberationSans|1|1|1", digest, settingsDigest: digest },
    };
    writeFileSync(reference, JSON.stringify({
      schema: "ocelle-pixel-text/v1", kind: "hosted-unit", mode: "rgb",
      host: { repository: "Ocelle-HQ/ocelle-components", revision: "b".repeat(40), run: "1", attempt: "1", jobId: "2", job: "unit-tests-shard", shard: "0", platform: "linux", architecture: "x64", image: "ubuntu24", imageVersion: "20261201.1" },
      observations: ["source", "fixture"].map((route) => ({ ...observation, route })),
    }));
    const ran = await runGate(entry, ["run", "--reference", reference], {
      cwd: repo, env: { ...baseEnv(), OCELLE_CHROMIUM_PATH: join(tempDir("pixel-not-launched"), "missing") },
    });
    expect(ran).toEqual({ code: 2, stdout: [], stderr: ["Pixel text: hosted Unit reference uses different pinned font bytes. Measure this checkout again."] });
  }, timeout);
});

it("uses the pinned executables and inherited observation environment before focused Vitest starts", async () => {
  const revision = execFileSync("/usr/bin/git", ["rev-parse", "HEAD"], { cwd: repo, encoding: "utf8" }).trim();
  const fontconfig = join(repo, "packages/elements/test/browser/subpixel/fonts.conf");
  const { env, started } = watchFocusedLaunch({
    ...baseEnv(), FONTCONFIG_FILE: fontconfig, GITHUB_ACTIONS: "true", GITHUB_REPOSITORY: "Ocelle-HQ/ocelle-components",
    GITHUB_RUN_ID: "1", GITHUB_RUN_ATTEMPT: "1", GITHUB_JOB: "unit-tests-shard", GITHUB_SHA: revision,
    OCELLE_PIXEL_TEXT_SHARD: "0", ImageOS: "ubuntu24", ImageVersion: "fixture",
  });
  const ran = await runGate(entry, ["observe"], { cwd: repo, env });
  expect(ran).toEqual({ code: 2, stdout: [], stderr: ["Pixel text: focused-launch probe stopped before Vitest"] });
  const requests = readFileSync(started, "utf8").trimEnd().split("\n").map((line) => JSON.parse(line) as ChildRequest);
  const [git, vitest] = requests;
  const installed = realpathSync(join(repo, "node_modules/vitest/vitest.mjs"));
  const receipts = vitest?.receipts ?? "";
  expect(receipts).toMatch(/(?:^|\/)ocelle-pixel-text-[^/]+$/);
  expect(git).toEqual({ command: "/usr/bin/git", args: ["rev-parse", "HEAD"], cwd: repo, receipts, fontconfig });
  expect(vitest).toEqual({
    command: process.execPath, cwd: repo, receipts, fontconfig,
    args: [installed, "run", "--project", "elements", "--project", "elements-browser", "--reporter=default", "--reporter=json",
      `--outputFile=${join(receipts, "vitest.json")}`, "-t", "pixel text observation paints the ordinary and pinned fonts", "packages/elements/src/components/atoms/ocelle-link/link.test.ts", "packages/elements/test/browser/link.test.ts"],
  });
  expect(requests).toHaveLength(2);
  expect(existsSync(receipts)).toBe(false);
}, timeout);
