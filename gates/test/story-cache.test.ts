import { describe, expect, it } from "vitest";
import { browserIdentity, checkKey } from "../lib/story-cache.ts";
import type { BrowserIdentity, BrowserProbe, StoryCacheCheck, StoryCacheRuntime } from "../lib/story-cache.ts";

const bundled = "/browser-cache/chromium-1248/chrome-linux64/chrome";
const headless = "/browser-cache/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const provided = "/browser-pin/chromium";
const browser = { path: bundled, size: 500, modified: 10, version: "Chromium 156" };
const shell = { path: headless, size: 440, modified: 30, version: "Chromium Headless 156" };
const override = { path: "/resolved/chromium", size: 600, modified: 70, version: "Chromium 155" };

function probe(details: Partial<BrowserProbe> = {}): BrowserProbe {
  return {
    bundledChromium: () => bundled,
    file: (path) => {
      if (path === bundled) return { ...browser, regular: true };
      if (path === headless) return { ...shell, regular: true };
      return { ...override, regular: true };
    },
    version: (path) => path === bundled ? ` ${browser.version}\n` : path === headless ? shell.version : override.version,
    ...details,
  };
}

describe("browser cache identity", () => {
  it.each([undefined, ""])("identifies both bundled binaries with override %s", (value) => {
    expect(browserIdentity(value, probe())).toEqual({ browser, headless: shell });
  });

  it("uses only the explicit override and fingerprints the resolved executable", () => {
    const onlyOverride = probe({
      bundledChromium: () => {
        throw new Error("bundle lookup should not run for an explicit override");
      },
      version: (path) => path === override.path ? override.version : "",
    });
    expect(browserIdentity(provided, onlyOverride)).toEqual({ browser: override });
  });

  it("refuses identity when bundled Chromium has no recognized headless path", () => {
    expect(browserIdentity(undefined, probe({ bundledChromium: () => "/browser-cache/Chromium.app/Chromium" }))).toBeNull();
  });

  it("does not inspect binaries for an executable whose name extends the supported Chromium path", () => {
    const inspected: string[] = [];
    const unrecognized = probe({
      bundledChromium: () => `${bundled}-wrapper`,
      file: (path) => {
        inspected.push(path);
        return { ...browser, path, regular: true };
      },
    });
    expect(browserIdentity(undefined, unrecognized)).toBeNull();
    expect(inspected).toEqual([]);
  });

  it("refuses identity when the resolved headless path is an alias for full Chromium", () => {
    const alias = probe({ file: () => ({ ...browser, regular: true }) });
    expect(browserIdentity(undefined, alias)).toBeNull();
  });

  it("refuses identity when the browser discovery throws", () => {
    const absent = probe({
      bundledChromium: () => {
        throw new Error("bundle lookup unavailable");
      },
    });
    expect(browserIdentity(undefined, absent)).toBeNull();
  });

  it.each([bundled, headless])("refuses the default identity when %s cannot be inspected", (unavailable) => {
    const files = probe();
    const absent = probe({
      file: (path) => {
        if (path === unavailable) throw new Error("binary unavailable");
        return files.file(path);
      },
    });
    expect(browserIdentity(undefined, absent)).toBeNull();
  });

  it("does not substitute a bundled browser when the configured override fails to start", () => {
    const failed = probe({
      version: (path) => {
        if (path === override.path) throw new Error("binary unavailable");
        return browser.version;
      },
    });
    expect(browserIdentity(provided, failed)).toBeNull();
  });

  it("refuses a blank version for either bundled executable", () => {
    expect(browserIdentity(undefined, probe({ version: (path) => path === headless ? "  \n" : browser.version }))).toBeNull();
    expect(browserIdentity(undefined, probe({ version: (path) => path === bundled ? "  \n" : shell.version }))).toBeNull();
  });

  it.each([
    { regular: false },
    { size: 0 },
    { size: -1 },
    { size: Number.NaN },
    { modified: Number.NaN },
  ])("refuses the explicit executable when its metadata is invalid: %j", (invalid) => {
    expect(browserIdentity(provided, probe({ file: () => ({ ...override, regular: true, ...invalid }) }))).toBeNull();
  });
});

const selection = { changed: ["test/answer.test.ts", "test/helper.ts"], deleted: [], extra: [], changedLines: {} };
const phase = {
  mode: "base" as const,
  revision: "phase-base",
  overlay: "phase-test-overlay",
  expected: [],
  missingModules: [],
  selection,
};
const runtime: StoryCacheRuntime = {
  browser: { browser, headless: shell },
  environment: {},
  node: "v26.13.0",
  platform: "linux",
  architecture: "x64",
  pnpm: "12.16.1",
  tree: () => "tree-111",
  blob: (_revision, path) => `test content for ${path}`,
  runnerFile: (path) => `file content for ${path}`,
};
const setup = "pnpm run setup:offline";
const initial = () => checkKey(phase, setup, runtime);

describe("phase cache key", () => {
  it("reuses identical source trees and overlay blobs after a history fold", () => {
    const folded = { ...phase, revision: "new-base-sha", overlay: "new-overlay-sha" };
    const before = initial();
    expect(before).toMatchObject({ key: /^[a-f0-9]{64}$/, reusable: true });
    expect(checkKey(folded, setup, runtime)).toEqual(before);
  });

  it("fingerprints the tested Git tree, which includes the committed lockfile and Vitest config", () => {
    const changed = {
      ...runtime,
      tree: (revision: string) => revision === phase.revision ? "new-tree-with-lockfile-or-config" : runtime.tree(revision),
    };
    expect(checkKey(phase, setup, changed).key).not.toBe(initial().key);
  });

  it("reads overlay blobs from the declared commit and includes test support as well as runnable tests", () => {
    for (const file of selection.changed) {
      const changed: StoryCacheRuntime = {
        ...runtime,
        blob: (revision, path) => revision === phase.overlay && path === file ? "updated blob" : runtime.blob(revision, path),
      };
      expect(checkKey(phase, setup, changed).key).not.toBe(initial().key);
    }
  });

  it("does not look up overlay blobs for a check without an overlay", () => {
    const noOverlay: StoryCacheCheck = { ...phase, overlay: undefined };
    const noLookup: StoryCacheRuntime = {
      ...runtime,
      blob: () => {
        throw new Error("a HEAD key must not read an overlay blob");
      },
    };
    const outcome = checkKey(noOverlay, setup, noLookup);
    expect(outcome.reusable).toBe(true);
    expect(outcome.key).not.toBe(initial().key);
  });

  it("distinguishes no overlay from an overlay with no changed test blobs", () => {
    const noBlobs = { ...phase, selection: { ...selection, changed: [] } };
    const withoutOverlay = { ...noBlobs, overlay: undefined };
    expect(checkKey(withoutOverlay, setup, runtime).key).not.toBe(checkKey(noBlobs, setup, runtime).key);
  });

  it.each([
    "gates/bin/story-evidence.ts",
    "gates/lib/story-cache.ts",
    "gates/lib/test-evidence.ts",
    "gates/lib/story-selection.ts",
    "gates/lib/vitest-run.ts",
    "gates/lib/spawn.ts",
    ".specify/extensions/story/story-config.yml",
    ".specify/extensions/story/scripts/common.sh",
    ".specify/extensions/story/scripts/red.sh",
    ".specify/extensions/story/scripts/tdd-check.sh",
  ])("invalidates replay when active runner input %s changes", (changed) => {
    const runtimeChanged: StoryCacheRuntime = {
      ...runtime,
      runnerFile: (path) => path === changed ? "edited runner input" : runtime.runnerFile(path),
    };
    expect(checkKey(phase, setup, runtimeChanged).key).not.toBe(initial().key);
  });

  it.each(["OCELLE_CHROMIUM_PATH", "PLAYWRIGHT_BROWSERS_PATH", "NODE_OPTIONS", "TZ", "LANG", "LC_ALL"])(
    "invalidates replay when environment variable %s changes",
    (name) => {
      const environment = { [name]: "different" };
      expect(checkKey(phase, setup, { ...runtime, environment }).key).not.toBe(initial().key);
    },
  );

  it("treats unset and empty environment settings alike", () => {
    const environment = { PLAYWRIGHT_BROWSERS_PATH: "" };
    expect(checkKey(phase, setup, { ...runtime, environment })).toEqual(initial());
  });

  it.each<BrowserIdentity>([
    { browser: { ...browser, version: "Chromium 157" }, headless: shell },
    { browser: { ...browser, modified: browser.modified + 1 }, headless: shell },
    { browser: { ...browser, size: browser.size + 1 }, headless: shell },
    { browser, headless: { ...shell, version: "Headless 157" } },
    { browser, headless: { ...shell, path: "/different/shell" } },
  ])("invalidates replay when the observed browser identity changes: %j", (identity) => {
    expect(checkKey(phase, setup, { ...runtime, browser: identity }).key).not.toBe(initial().key);
  });

  it.each([
    { node: "v26.14.0" },
    { platform: "darwin" },
    { architecture: "arm64" },
    { pnpm: "12.16.2" },
  ])("invalidates replay when the observed toolchain changes: %j", (changed) => {
    expect(checkKey(phase, setup, { ...runtime, ...changed }).key).not.toBe(initial().key);
  });

  it("invalidates setup, selection, expected assertions, missing modules and mode independently", () => {
    const before = initial();
    expect(checkKey(phase, setup + " --silent", runtime).key).not.toBe(before.key);
    for (const change of [
      { mode: "fix" as const },
      { selection: { ...selection, extra: ["another.test.ts"] } },
      { expected: [{ file: "test/answer.test.ts", project: "gates", test: "submits the answer" }] },
      { missingModules: ["new-element.ts"] },
    ]) {
      expect(checkKey({ ...phase, ...change }, setup, runtime).key).not.toBe(before.key);
    }
  });

  it("still labels a fresh proof without making unverifiable evidence reusable", () => {
    const missingBrowser = checkKey(phase, setup, { ...runtime, browser: null });
    const missingPnpmVersion = checkKey(phase, setup, { ...runtime, pnpm: "" });
    expect([missingBrowser.reusable, missingPnpmVersion.reusable]).toEqual([false, false]);
    expect(missingBrowser.key).toMatch(/^[a-f0-9]{64}$/);
    expect(missingPnpmVersion.key).toMatch(/^[a-f0-9]{64}$/);
    expect(missingBrowser.key).not.toBe(initial().key);
    expect(missingPnpmVersion.key).not.toBe(initial().key);
  });
});

const verifiedHelper = {
  label: "phase",
  path: "test/answer.test.ts",
  helpers: ["settledOffset", "reportField"],
  producer: "1".repeat(40),
  producerBlob: "2".repeat(40),
  finalBlob: "3".repeat(40),
  effectiveBlob: "4".repeat(40),
  contents: 'function settledOffset() { return 0; }\nfunction reportField() { return "scroll"; }\n',
};

it("binds reuse to the verified historical helper overlay instead of only the final test blob", () => {
  const withHelpers = { ...phase, testHelperOverlays: [verifiedHelper] };
  const measured = checkKey(withHelpers, setup, runtime);
  expect(measured).toMatchObject({ reusable: true, key: /^[a-f0-9]{64}$/ });
  expect(checkKey({ ...withHelpers, testHelperOverlays: [{ ...verifiedHelper }] }, setup, runtime)).toEqual(measured);
  expect(measured.key).not.toBe(initial().key);
  const altered = { ...withHelpers, testHelperOverlays: [{ ...verifiedHelper, effectiveBlob: "5".repeat(40) }] };
  expect(checkKey(altered, setup, runtime).key).not.toBe(measured.key);
});

it("keys the configured replay on the test-helper composer bytes", () => {
  const withHelpers = { ...phase, testHelperOverlays: [verifiedHelper] };
  const changed: StoryCacheRuntime = { ...runtime,
    runnerFile: (path) => path === "gates/lib/story-test-overlay.ts" ? "changed historical helper composer" : runtime.runnerFile(path),
  };
  expect(checkKey(withHelpers, setup, changed).key).not.toBe(checkKey(withHelpers, setup, runtime).key);
});

const legacyBase = {
  ...phase,
  legacy: {
    inputs: {
      producer: "1".repeat(40),
      candidate: "2".repeat(40),
      base: "3".repeat(40),
      replayBase: "4".repeat(40),
      upstream: "5".repeat(40),
      descriptorBlob: "6".repeat(40),
      producerScopeBlob: "7".repeat(40),
      witnessPaths: [
        "packages/elements/test/answer.test.ts",
        "packages/elements/test/browser/answer.test.ts",
      ],
      support: [
        {
          path: "packages/elements/test/scenarios/answer.ts",
          baseBlob: "8".repeat(40),
          producerBlob: "8".repeat(40),
          finalBlob: "9".repeat(40),
          effectiveBlob: "8".repeat(40),
          effectiveMode: "100644",
        },
        {
          path: "packages/elements/test/scenarios/answer-witness.ts",
          baseBlob: null,
          producerBlob: "a".repeat(40),
          finalBlob: "b".repeat(40),
          effectiveBlob: "a".repeat(40),
          effectiveMode: "100644",
        },
      ],
    },
    witnesses: [
      { path: "packages/elements/test/answer.test.ts", blob: "c".repeat(40), mode: "100644" },
      { path: "packages/elements/test/browser/answer.test.ts", blob: "d".repeat(40), mode: "100644" },
    ],
    selected: [
      { project: "elements (chromium)", file: "packages/elements/test/answer.test.ts" },
      { project: "elements-browser", file: "packages/elements/test/browser/answer.test.ts" },
    ],
  } as const,
};

it("fingerprints the legacy parser only for a legacy cache identity", () => {
  const withHelpers = { ...phase, testHelperOverlays: [verifiedHelper] };
  const changed: StoryCacheRuntime = {
    ...runtime,
    runnerFile: (path) => path === "gates/lib/story-legacy-inputs.ts" ? "changed legacy parser" : runtime.runnerFile(path),
  };
  expect(checkKey(phase, setup, changed)).toEqual(checkKey(phase, setup, runtime));
  expect(checkKey(withHelpers, setup, changed)).toEqual(checkKey(withHelpers, setup, runtime));
  const baseline = checkKey(legacyBase, setup, runtime);
  expect(checkKey(legacyBase, setup, runtime)).toEqual(baseline);
  expect(checkKey(legacyBase, setup, changed).key).not.toBe(baseline.key);
});

it("keys the legacy support material independently of ordinary replay inputs", () => {
  const { legacy } = legacyBase;
  const [scenario, witnessAdapter] = legacy.inputs.support;
  const changed = {
    ...legacyBase,
    legacy: {
      ...legacy,
      inputs: {
        ...legacy.inputs,
        support: [{ ...scenario, effectiveBlob: "e".repeat(40) }, witnessAdapter] as const,
      },
    },
  };
  const ordinary = checkKey(phase, setup, runtime);
  const legacyStock = checkKey(legacyBase, setup, runtime);
  const legacyChanged = checkKey(changed, setup, runtime);
  expect([ordinary.reusable, legacyStock.reusable, legacyChanged.reusable]).toEqual([true, true, true]);
  expect(legacyChanged.key).not.toBe(legacyStock.key);
  expect(legacyStock.key).not.toBe(ordinary.key);
  expect(legacyChanged.key).not.toBe(ordinary.key);
});
