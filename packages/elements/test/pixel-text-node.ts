import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, readFileSync, readlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { chromium } from "playwright";
import type { Frame, Page } from "playwright";
import { glyphPixels, rasterMode, sampleIds, sampleText } from "./pixel-text-sample.ts";
import type { GlyphPixels, RasterMode } from "./pixel-text-sample.ts";
import { decodePng } from "./pixels.ts";

const fontRoot = new URL("../../tokens/fonts/", import.meta.url);
const fontName = "SchibstedGrotesk-wght.woff2";
export const rgbConfig = fileURLToPath(new URL("./browser/subpixel/fonts.conf", import.meta.url));
export const receiptEnv = "OCELLE_PIXEL_TEXT_RECEIPTS";
export const sampleSource = fileURLToPath(new URL("./pixel-text-sample.ts", import.meta.url));

export type Route = "source" | "fixture" | "preflight";
interface BrowserIdentity {
  readonly flavor: "chromium" | "chromium-headless-shell";
  readonly revision: string;
  readonly version: string;
  readonly digest: string;
  readonly rasterArgs: readonly string[];
}

interface Font {
  readonly familyName: string;
  readonly postScriptName: string;
  readonly isCustomFont: boolean;
  readonly glyphCount: number;
}

interface DomNode {
  readonly nodeId: number;
  readonly attributes?: readonly string[];
  readonly children?: readonly DomNode[];
  readonly contentDocument?: DomNode;
}

interface Sample {
  readonly pixels: GlyphPixels;
  readonly mode: RasterMode;
  readonly font: Font;
  readonly digest: string;
}

export interface Observation {
  readonly route: Route;
  readonly browser: BrowserIdentity;
  readonly normal: Sample;
  readonly pinned: Sample;
  readonly fontDigest: string;
  readonly sampleDigest: string;
  readonly fontconfig: { readonly match: string; readonly digest: string; readonly settingsDigest: string };
  readonly scale: number;
  readonly mode: RasterMode;
}

function sha(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function fileDigest(path: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest("hex");
}

export function pinnedFontDigest(): string {
  const info = JSON.parse(readFileSync(new URL("SOURCE.json", fontRoot), "utf8")) as { files: { path: string; sha256: string }[] };
  const digest = sha(readFileSync(new URL(fontName, fontRoot)));
  if (info.files.find(({ path }) => path === `fonts/${fontName}`)?.sha256 !== digest) throw new Error("vendored Schibsted Grotesk font does not match its pin");
  return digest;
}

/** Recursively enter the normal browser-mode iframe as well as plain fixture pages. */
function nodeFor(node: DomNode, id: string): number | undefined {
  if (node.attributes?.some((value, index, attrs) => index % 2 === 0 && value === "id" && attrs[index + 1] === id) === true) return node.nodeId;
  for (const child of [...node.children ?? [], ...node.contentDocument === undefined ? [] : [node.contentDocument]]) {
    const found = nodeFor(child, id);
    if (found !== undefined) return found;
  }
  return undefined;
}

async function browserIdentity(page: Page): Promise<BrowserIdentity> {
  const browser = page.context().browser();
  if (browser === null) throw new Error("the pixel page is not attached to a Chromium browser");
  const session = await browser.newBrowserCDPSession();
  const { pid, version } = await (async () => {
    try {
      const { processInfo } = await session.send("SystemInfo.getProcessInfo");
      return { pid: processInfo.find(({ type }) => type === "browser")?.id, version: (await session.send("Browser.getVersion")).product.split("/").at(-1) };
    } finally {
      await session.detach();
    }
  })();
  if (pid === undefined || !Number.isSafeInteger(pid) || pid < 1) throw new Error("Chromium did not identify its browser process");
  // Chromium restricts Browser.getBrowserCommandLine to automation-enabled launches. Observe the CDP-owned process
  // on Linux directly so the required launch arguments and wrappers stay exactly the same.
  const binary = readlinkSync(`/proc/${String(pid)}/exe`);
  const args = readFileSync(`/proc/${String(pid)}/cmdline`, "utf8").split("\0");
  const flavor = basename(binary) === "chrome-headless-shell" ? "chromium-headless-shell" : "chromium";
  const require = createRequire(import.meta.url);
  const playwrightRequire = createRequire(require.resolve("playwright/package.json"));
  const manifest = JSON.parse(readFileSync(join(dirname(playwrightRequire.resolve("playwright-core/package.json")), "browsers.json"), "utf8")) as {
    browsers: { name: string; revision: string; browserVersion?: string }[];
  };
  const pinned = manifest.browsers.find(({ name }) => name === flavor);
  if (pinned === undefined || version === undefined || pinned.browserVersion !== version) throw new Error(`Chromium ${version ?? "unknown"} does not match the Playwright pin`);
  const cache = dirname(dirname(dirname(chromium.executablePath())));
  const expected = flavor === "chromium" ? chromium.executablePath()
    : join(cache, `chromium_headless_shell-${pinned.revision}`, "chrome-headless-shell-linux64", "chrome-headless-shell");
  const digest = await fileDigest(binary);
  if (binary !== expected && digest !== await fileDigest(expected)) throw new Error(`${flavor} executable bytes differ from the Playwright pin`);
  const rasterArgs = args.filter((arg) => /^--(?:disable-lcd-text|disable-font-subpixel-positioning|headless|font-render-hinting|force-color-profile|force-device-scale-factor|disable-gpu|use-gl)(?:=[\w.-]+)?$/.test(arg));
  return { flavor, revision: pinned.revision, version, digest, rasterArgs };
}

async function fontconfig(font: Font): Promise<Observation["fontconfig"]> {
  const [match = "", file] = execFileSync("/usr/bin/fc-match", ["-f", "%{postscriptname}|%{rgba}|%{hintstyle}|%{lcdfilter}\n%{file}", `${font.familyName}:weight=regular`], { encoding: "utf8" }).split("\n");
  if (!match.startsWith(`${font.postScriptName}|`) || file === undefined || file === "") {
    throw new Error(`fontconfig could not locate the actual ${font.postScriptName} system font`);
  }
  return { match, digest: await fileDigest(file), settingsDigest: await fileDigest(process.env.FONTCONFIG_FILE ?? "/etc/fonts/fonts.conf") };
}

/** Read both fonts and real pixels in the caller's actual browser frame. */
export async function observePixels(frame: Frame, page: Page, route: Route): Promise<RasterMode> {
  const scale = await frame.evaluate(async (text) => {
    const fonts = await document.fonts.load('400 28px "Schibsted Grotesk"', text);
    await document.fonts.ready;
    if (fonts.length === 0) throw new Error("the pinned Schibsted Grotesk face was not loaded");
    return devicePixelRatio;
  }, sampleText);
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument", { depth: -1, pierce: true });
    const read = async (id: string, custom: boolean): Promise<Sample> => {
      const nodeId = nodeFor(root, id);
      if (nodeId === undefined) throw new Error(`missing pixel sample ${id}`);
      const fonts = (await session.send("CSS.getPlatformFontsForNode", { nodeId })).fonts.filter(({ glyphCount }) => glyphCount > 0);
      const font = fonts[0];
      if (font === undefined || fonts.length !== 1 || font.isCustomFont !== custom || (custom && !/Schibsted\s*Grotesk/i.test(font.familyName))) {
        throw new Error(`unexpected actual font for ${id}`);
      }
      const bytes = await frame.locator(`#${id}`).screenshot({ scale: "css" });
      const pixels = glyphPixels(await decodePng(bytes, (input) => Promise.resolve(inflateSync(input))));
      const mode = rasterMode(pixels);
      if (mode === undefined) throw new Error(`unverified glyph edges in ${id}`);
      return { pixels, mode, font, digest: sha(bytes) };
    };
    const normal = await read(sampleIds[0], false);
    const pinned = await read(sampleIds[1], true);
    const output = process.env[receiptEnv];
    if (output !== undefined) {
      if (normal.mode !== pinned.mode || scale !== 1) throw new Error(`inconsistent glyph modes or device scale in ${route}`);
      const observation: Observation = {
        route, normal, pinned, scale, mode: normal.mode, browser: await browserIdentity(page),
        fontDigest: pinnedFontDigest(), sampleDigest: await fileDigest(sampleSource), fontconfig: await fontconfig(normal.font),
      };
      writeFileSync(join(output, `${route}.json`), JSON.stringify(observation), { flag: "wx" });
    }
    return normal.mode;
  } finally {
    await session.detach();
  }
}
