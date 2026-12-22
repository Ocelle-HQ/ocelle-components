import { execFileSync, spawn } from "node:child_process";
import { accessSync, constants, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { arch, platform, release, tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fileDigest, observePixels, pinnedFontDigest, receiptEnv, rgbConfig, sampleSource } from "../../../packages/elements/test/pixel-text-node.ts";
import type { Observation, Route } from "../../../packages/elements/test/pixel-text-node.ts";
import { pixelTextCase, rasterMode, sampleMarkup, sampleRules } from "../../../packages/elements/test/pixel-text-sample.ts";
import { launch, serve } from "../../../packages/tokens/test/browser/serve.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const schema = "ocelle-pixel-text/v1";
const repositoryName = "Ocelle-HQ/ocelle-components";
type Mode = "rgb" | "grayscale";
type VerifiedObservation = Observation & { readonly mode: Mode };
const paths = ["source", "fixture"] as const;
/** The node test of a case's stem: the atoms 076 co-located, the rest still flat under test/. */
const coLocated: Record<string, true> = { "copy-field": true, link: true, "segmented-choice": true };
const nodeTest = (file: string): string =>
  coLocated[file] === true ? `packages/elements/src/components/atoms/ocelle-${file}/${file}.test.ts` : `packages/elements/test/${file}.test.ts`;
const links = [nodeTest("link"), "packages/elements/test/browser/link.test.ts"];
const guard = "packages/elements/test/browser/link-subpixel.test.ts";
const cases = [
  ["link", "US5-7:"],
  ["copy-field", "US4-11:"],
  ["segmented-choice", "the focus ring of a keyboard-focused segment is a 3 px color-focus border just outside it in the default variant"],
  ["listbox", "the focus ring of a keyboard-focused option is drawn in color-focus just outside all four edges, with the pointer on the next option and on the previous one"],
  ["tabs", "the focus ring of a keyboard-focused tab is drawn in color-focus just outside all four edges, beside the selected tab"],
] as const;

function read(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const hash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const numeric = (value: unknown): boolean => typeof value === "string" && /^[1-9]\d*$/.test(value);
const capturedMode = (value: unknown): value is Mode => value === "rgb" || value === "grayscale";

function validSample(sample: unknown, mode: Mode, pinned: boolean): boolean {
  if (!object(sample) || sample.mode !== mode || !hash(sample.digest) || !object(sample.font) || !object(sample.pixels)) return false;
  const { font, pixels } = sample;
  if (font.isCustomFont !== pinned || typeof font.familyName !== "string" || typeof font.postScriptName !== "string"
    || typeof font.glyphCount !== "number" || !Number.isSafeInteger(font.glyphCount) || font.glyphCount < 1
    || (pinned && !/Schibsted\s*Grotesk/i.test(font.familyName))) return false;
  const keys = ["width", "height", "black", "white", "grayscaleEdges", "coloredEdges", "rgbEdges", "bgrEdges"] as const;
  if (!keys.every((key) => typeof pixels[key] === "number" && Number.isSafeInteger(pixels[key]) && pixels[key] >= 0)) return false;
  const numbers = pixels as unknown as Observation["normal"]["pixels"];
  return numbers.width > 0 && numbers.height > 0
    && numbers.black + numbers.white + numbers.grayscaleEdges + numbers.coloredEdges === numbers.width * numbers.height
    && numbers.rgbEdges + numbers.bgrEdges <= numbers.coloredEdges && rasterMode(numbers) === mode;
}

function validObservation(value: unknown, route: Route): value is VerifiedObservation {
  if (!object(value) || value.route !== route || value.scale !== 1 || !capturedMode(value.mode)
    || !hash(value.fontDigest) || !hash(value.sampleDigest) || !object(value.browser) || !object(value.fontconfig)) return false;
  const { browser, fontconfig, mode } = value;
  return (browser.flavor === "chromium" || browser.flavor === "chromium-headless-shell")
    && numeric(browser.revision) && typeof browser.version === "string" && /^\d+\.\d+\.\d+\.\d+$/.test(browser.version)
    && hash(browser.digest) && Array.isArray(browser.rasterArgs) && browser.rasterArgs.every((arg) => typeof arg === "string")
    && typeof fontconfig.match === "string" && fontconfig.match !== "" && hash(fontconfig.digest) && hash(fontconfig.settingsDigest)
    && validSample(value.normal, mode, false) && validSample(value.pinned, mode, true);
}

function sameBrowser(a: Observation, b: Observation): boolean {
  return a.browser.flavor === b.browser.flavor && a.browser.revision === b.browser.revision
    && a.browser.version === b.browser.version && a.browser.digest === b.browser.digest;
}

function consistent(a: Observation, b: Observation): boolean {
  return sameBrowser(a, b) && a.mode === b.mode && a.sampleDigest === b.sampleDigest && a.fontDigest === b.fontDigest;
}

async function hostedReference(file: string): Promise<VerifiedObservation> {
  const data = read(file);
  if (!object(data) || data.schema !== schema || data.kind !== "hosted-unit" || !object(data.host) || !capturedMode(data.mode)
    || !Array.isArray(data.observations) || data.observations.length !== paths.length) {
    throw new Error(`incomplete hosted Unit reference ${basename(file)}`);
  }
  const { host, observations } = data;
  const [source, fixture] = observations as unknown[];
  if (host.repository !== repositoryName
    || typeof host.revision !== "string" || !/^[a-f0-9]{40}$/.test(host.revision) || !numeric(host.run) || !numeric(host.attempt)
    || !numeric(host.jobId) || host.job !== "unit-tests-shard" || host.shard !== "0"
    || host.platform !== "linux" || host.architecture !== "x64" || typeof host.image !== "string" || host.image === ""
    || typeof host.imageVersion !== "string" || host.imageVersion === ""
    || !validObservation(source, "source") || !validObservation(fixture, "fixture") || data.mode !== source.mode || !consistent(source, fixture)) {
    throw new Error(`incomplete hosted Unit reference ${basename(file)}`);
  }
  if (source.fontDigest !== pinnedFontDigest()) throw new Error("hosted Unit reference uses different pinned font bytes. Measure this checkout again.");
  if (source.sampleDigest !== await fileDigest(sampleSource)) throw new Error("hosted Unit reference uses different glyph sample bytes. Measure this checkout again.");
  return source;
}

function placed(dir: string, route: Route): VerifiedObservation {
  const value = read(join(dir, `${route}.json`));
  if (!validObservation(value, route)) throw new Error(`invalid ${route} pixel observation`);
  return value;
}

async function preflight(dir: string, mode: Mode): Promise<Observation> {
  const override = process.env.OCELLE_CHROMIUM_PATH;
  if (override !== undefined && override !== "") {
    try {
      accessSync(override, constants.R_OK | constants.X_OK);
    } catch {
      throw new Error(`Chromium override ${basename(override)} cannot be read. Check OCELLE_CHROMIUM_PATH and run pnpm run setup:online.`);
    }
  }
  if (mode === "rgb") process.env.FONTCONFIG_FILE = rgbConfig;
  const served = await serve();
  try {
    const browser = await launch();
    try {
      const page = await browser.newPage({ deviceScaleFactor: 1 });
      await page.goto(`${served.origin}/index.html`);
      await page.evaluate(({ markup, rules }) => {
        document.body.innerHTML = markup;
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(rules);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      }, { markup: sampleMarkup, rules: sampleRules });
      await observePixels(page.mainFrame(), page, "preflight");
      const observed = placed(dir, "preflight");
      if (observed.mode !== mode) {
        const flags = observed.browser.rasterArgs.join(" ");
        throw new Error(`expected ${mode}, observed ${observed.mode} (${observed.browser.flavor} ${observed.browser.revision}, ${flags}). Check FONTCONFIG_FILE and any OCELLE_CHROMIUM_PATH wrapper.`);
      }
      return observed;
    } finally {
      await browser.close();
    }
  } finally {
    await served.close();
  }
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function workspaceVitestCli(): string {
  try {
    const cli = realpathSync(join(root, "node_modules", "vitest", "vitest.mjs"));
    accessSync(cli, constants.R_OK);
    return cli;
  } catch (error) {
    throw new Error("the workspace Vitest CLI cannot be read. Run pnpm run setup:online.", { cause: error });
  }
}

async function focused(dir: string, products: boolean): Promise<readonly Observation[]> {
  const files = products ? [...new Set([...cases.flatMap(([file]) => [nodeTest(file), `packages/elements/test/browser/${file}.test.ts`]), guard])] : links;
  const names = products ? [pixelTextCase, ...cases.map(([, test]) => test), "precondition: this browser draws subpixel text"] : [pixelTextCase];
  const report = join(dir, "vitest.json");
  const args = [workspaceVitestCli(), "run", "--project", "elements", "--project", "elements-browser", "--reporter=default", "--reporter=json", `--outputFile=${report}`, "-t", names.map(escapeRegex).join("|"), ...files];
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`focused Vitest exited ${String(code)}`));
    });
  });
  const result = read(report) as { testResults: { name: string; assertionResults: { title: string; status: string }[] }[] };
  const proveCase = (path: string, name: string): void => {
    const found = result.testResults.find(({ name }) => name === join(root, path));
    if (found?.assertionResults.filter((test) => test.title.startsWith(name) && test.status === "passed").length !== 1) {
      throw new Error(`missing passed pixel test ${path} / ${name}`);
    }
  };
  for (const link of links) proveCase(link, pixelTextCase);
  if (products) {
    for (const [file, test] of cases) {
      proveCase(nodeTest(file), test);
      proveCase(`packages/elements/test/browser/${file}.test.ts`, test);
    }
    proveCase(guard, "precondition: this browser draws subpixel text");
    proveCase(guard, "US5-7:");
  }
  return paths.map((route) => placed(dir, route));
}

function hosted(): Record<string, string> | undefined {
  if (process.env.GITHUB_ACTIONS !== "true") return undefined;
  const { GITHUB_REPOSITORY: repository, GITHUB_RUN_ID: run, GITHUB_RUN_ATTEMPT: attempt, GITHUB_JOB: job, OCELLE_PIXEL_TEXT_SHARD: shard } = process.env;
  const { ImageOS: image, ImageVersion: imageVersion } = process.env;
  const revision = execFileSync("/usr/bin/git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  if (repository !== repositoryName || !numeric(run) || !numeric(attempt) || job !== "unit-tests-shard" || shard !== "0" || revision !== process.env.GITHUB_SHA
    || image === undefined || image === "" || imageVersion === undefined || imageVersion === "") {
    throw new Error("observation is outside the exact opted-in Unit test shard");
  }
  return { repository, run: String(run), attempt: String(attempt), job, shard, revision, image, imageVersion, platform: platform(), architecture: arch(), kernel: release() };
}

export async function main(args: readonly string[]): Promise<void> {
  const [action, flag, value] = args;
  const directory = mkdtempSync(join(tmpdir(), "ocelle-pixel-text-"));
  const previousReceipts = process.env[receiptEnv];
  const previousFontconfig = process.env.FONTCONFIG_FILE;
  process.env[receiptEnv] = directory;
  try {
    if (action === "observe" && args.length === 1) {
      const host = hosted();
      const observations = await focused(directory, false);
      const [source, fixture] = observations;
      if (source === undefined || fixture === undefined || !consistent(source, fixture)) throw new Error("normal test launchers disagree on pixel observations");
      console.log(`Pixel text observation: ${JSON.stringify({ schema, kind: host === undefined ? "local-unit" : "hosted-unit", host, mode: source.mode, observations })}`);
      return;
    }
    if (action === "preflight" && flag === "--mode" && capturedMode(value) && args.length === 3) {
      const observed = await preflight(directory, value);
      console.log(`Pixel text preflight: ${observed.mode}, ${observed.browser.flavor} ${observed.browser.revision}, ${String(observed.normal.pixels.coloredEdges)} colored edge pixels`);
      return;
    }
    if (action === "run" && value !== undefined && args.length === 3 && (flag === "--reference" || (flag === "--profile" && value === "lcd-compat"))) {
      const reference = flag === "--reference" ? await hostedReference(value) : undefined;
      const observed = await preflight(directory, reference?.mode ?? "rgb");
      if (reference !== undefined && !consistent(reference, observed)) throw new Error("local browser flavor, pin or sample does not match the hosted Unit reference");
      const observations = await focused(directory, true);
      if (!observations.every((route) => consistent(observed, route))) throw new Error("a normal test launcher did not retain the verified pixel text profile");
      console.log(`Pixel text: ${reference === undefined ? "LCD compatibility" : "measured hosted Unit profile"}, five paired pixel cases and the independent RGB link guard passed.`);
      return;
    }
    throw new Error("usage: pixel-text observe | preflight --mode rgb|grayscale | run --reference <receipt.json> | run --profile lcd-compat");
  } finally {
    if (previousReceipts === undefined) delete process.env.OCELLE_PIXEL_TEXT_RECEIPTS;
    else process.env[receiptEnv] = previousReceipts;
    if (previousFontconfig === undefined) delete process.env.FONTCONFIG_FILE;
    else process.env.FONTCONFIG_FILE = previousFontconfig;
    rmSync(directory, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(`Pixel text: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
  }
}
