import { existsSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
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

afterEach(cleanUp);

describe("opt-in pixel text preflight", () => {
  it("observes true colored edges with the pinned RGB profile and genuine grayscale edges when LCD is disabled", async () => {
    const rgb = await runGate(entry, ["preflight", "--mode", "rgb"], { cwd: repo, env: { ...baseEnv(), OCELLE_CHROMIUM_PATH: executable } });
    expect(rgb).toEqual({ code: 0, stdout: [expect.stringMatching(/^Pixel text preflight: rgb, .*colored edge pixels/)], stderr: [] });
    const grayscale = await runGate(entry, ["preflight", "--mode", "grayscale"], { cwd: repo, env: blockedLcd() });
    expect(grayscale).toEqual({ code: 0, stdout: [expect.stringMatching(/^Pixel text preflight: grayscale, .*0 colored edge pixels/)], stderr: [] });
  }, timeout);

  it("rejects a real grayscale override before starting any focused product tests", async () => {
    const bin = tempDir("pixel-pnpm");
    const started = join(bin, "product-tests-started");
    writeFileSync(join(bin, "pnpm"), '#!/bin/sh\nprintf "started" > "$OCELLE_TEST_STARTED"\nexit 97\n', { mode: 0o755 });
    const env = blockedLcd();
    const ran = await runGate(entry, ["run", "--profile", "lcd-compat"], {
      cwd: repo, env: { ...env, PATH: [bin, env.PATH ?? ""].join(delimiter), OCELLE_TEST_STARTED: started },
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
});
