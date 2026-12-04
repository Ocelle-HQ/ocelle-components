import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Browser } from "playwright";
import type { OcelleWorkflowCanvas } from "../../src/ocelle-workflow-canvas.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasLayoutEntry, WorkflowCanvasViewport } from "../../src/workflow-canvas-types.ts";
import { launch, policy, serve, visit } from "./serve.ts";
import type { Recorded, Served, Visit } from "./serve.ts";

const baselineRevision = "81f6b5ea41140459dbf8622bbf8c4b4e13372678";
const driverRoot = realpathSync(fileURLToPath(new URL("../../../..", import.meta.url)));
const bundlePath = "packages/elements/dist/browser/ocelle-elements.js";
const viewport = { width: 1060, height: 780 };
const host = { width: 980, height: 660 };
const warmup = 10;
const measured = 40;
const clips = ["polygon", "custom-css", "local-svg"] as const;
const sizes = [12, 96] as const;
const eventNames = {
  selection: "ocelle-workflow-node-select",
  viewport: "ocelle-workflow-canvas-viewport-request",
  position: "ocelle-workflow-canvas-position-request",
  connection: "ocelle-workflow-canvas-connection-request",
};

type Clip = (typeof clips)[number];
type Size = (typeof sizes)[number];
type Route = "keyboard-selection" | "pointer-capture" | "named-reveal";

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function git(root: string, ...args: readonly string[]): string {
  return execFileSync("/usr/bin/git", args, { cwd: root, encoding: "utf8" }).trim();
}

function checkout(directory: string, expected: string) {
  const root = realpathSync(directory);
  if (git(root, "rev-parse", "--show-toplevel") !== root || git(root, "rev-parse", "HEAD") !== expected) {
    throw new Error(`Expected an isolated checkout at ${expected}`);
  }
  if (git(root, "status", "--porcelain") !== "") throw new Error(`Checkout ${expected} has local changes`);
  const artifact = join(root, bundlePath);
  if (realpathSync(artifact) !== artifact) throw new Error(`Use the browser build inside checkout ${expected}`);
  const bytes = readFileSync(artifact);
  if (bytes.length === 0) throw new Error(`The browser build at ${expected} is empty`);
  const node = readFileSync(join(root, ".node-version"), "utf8").trim();
  if (`v${node}` !== process.version) throw new Error(`Checkout ${expected} requires Node ${node}`);
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
    readonly packageManager: string;
    readonly devDependencies: Readonly<Record<string, string>>;
  };
  return {
    root, revision: expected, tree: git(root, "rev-parse", "HEAD^{tree}"),
    bundle: { path: bundlePath, bytes: bytes.length, sha256: sha256(bytes) },
    lockSha256: sha256(readFileSync(join(root, "pnpm-lock.yaml"))),
    pins: { node, pnpm: pkg.packageManager, playwright: pkg.devDependencies.playwright, vite: pkg.devDependencies.vite },
  };
}

type Checkout = ReturnType<typeof checkout>;

async function verifyServed(server: Served, value: Checkout): Promise<void> {
  const response = await fetch(`${server.origin}/ocelle-elements.js`, { signal: AbortSignal.timeout(10_000) });
  const digest = sha256(new Uint8Array(await response.arrayBuffer()));
  if (!response.ok || response.headers.get("content-security-policy") !== policy || digest !== value.bundle.sha256) {
    throw new Error(`Strict-CSP server did not return the verified bundle at ${value.revision}`);
  }
}

function graphRecipe(size: Size): { readonly graph: WorkflowCanvasGraph; readonly layout: readonly WorkflowCanvasLayoutEntry[] } {
  const id = (index: number) => `step-${String(index + 1)}`;
  const nodes = Array.from({ length: size }, (_, index) => ({
    id: id(index), label: `Step ${String(index + 1)}`, kind: "Review", accountableRole: "Reviewer",
    outcomes: [
      ...(index + 1 < size ? [{ id: "next", label: "Next" }] : []),
      ...(index % 3 === 0 && index + 3 < size ? [{ id: "branch", label: "Branch" }] : []),
    ],
  }));
  const connections = nodes.flatMap((node, index) => node.outcomes.map(({ id: outcomeId }) => ({
    sourceId: node.id, outcomeId, destinationId: id(index + (outcomeId === "next" ? 1 : 3)),
  })));
  const layout = nodes.map(({ id: nodeId }, index) => ({
    nodeId, x: 28 + (index % 4) * 232, y: 22 + Math.floor(index / 4) * 120,
  }));
  return { graph: { nodes, connections }, layout };
}

interface RequestEvent {
  readonly type: string;
  readonly detail: unknown;
}

interface InputEvidence {
  readonly trusted: boolean;
  readonly intendedTarget: boolean;
  readonly type: string;
  readonly clipped?: { readonly before: boolean; readonly after: boolean; readonly fixedGeometry: boolean };
}

interface Observation {
  readonly input: InputEvidence | null;
  readonly requests: readonly RequestEvent[];
  readonly active: string | null;
  readonly originalActionFocused: boolean;
  readonly namedControlFocused: boolean;
  readonly originalActionAvailable: boolean;
  readonly paintWitness: boolean;
}

interface Sample {
  readonly elapsedMs: number;
  readonly clipped: boolean;
  readonly viewport: WorkflowCanvasViewport;
  readonly map: readonly number[];
  readonly firstAction: readonly number[];
  readonly projectionMatches: boolean;
  readonly nativeActions: number;
  readonly requests: number;
}

interface BrowserFixture {
  readonly prepare: (route: Route) => Promise<{ readonly x: number; readonly y: number }>;
  readonly observe: () => Promise<Observation>;
  readonly measure: (index: number) => Promise<Sample>;
  readonly setup: { readonly host: readonly number[]; readonly viewport: readonly number[]; readonly dpr: number; readonly paintedEdges: number };
}

declare global {
  interface Window {
    ocelleCanvasClippingBenchmark: BrowserFixture;
  }
}

// Run this function in the page loaded by the existing strict-CSP fixture server.
async function mount(input: ReturnType<typeof graphRecipe> & {
  readonly clip: Clip;
  readonly host: typeof host;
  readonly eventNames: typeof eventNames;
}): Promise<void> {
  const surface = document.createElement("section");
  const root = surface.attachShadow({ mode: "open" });
  const pane = document.createElement("div");
  pane.id = "benchmark-pane";
  const canvas: OcelleWorkflowCanvas = document.createElement("ocelle-workflow-canvas");
  canvas.id = "benchmark-canvas";
  canvas.graph = input.graph;
  canvas.layout = input.layout;
  canvas.viewport = { x: 0, y: 0, scale: 1 };
  canvas.selectedNodeId = "step-1";
  canvas.mode = "read-only";
  const size = `${String(input.host.width)}px; block-size: ${String(input.host.height)}px`;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    :host { display: block; margin: 12px; }
    #benchmark-pane, #benchmark-canvas { box-sizing: border-box; display: block; inline-size: ${size}; }
    svg.benchmark-definitions { position: absolute; width: 0; height: 0; }
  `);
  root.adoptedStyleSheets = [sheet];
  pane.append(canvas);
  root.append(pane);
  document.body.append(surface);

  const requests: RequestEvent[] = [];
  for (const type of Object.values(input.eventNames)) {
    surface.addEventListener(type, (event) => { requests.push({ type, detail: (event as CustomEvent<unknown>).detail }); });
  }

  const nodes = () => [...(canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? [])];
  const frame = () => new Promise<void>((done) => { requestAnimationFrame(() => { done(); }); });
  const settle = async () => {
    await canvas.updateComplete;
    await Promise.all(nodes().map((node) => node.updateComplete));
    await frame();
    await canvas.updateComplete;
    await frame();
    await canvas.updateComplete;
  };
  await document.fonts.ready;
  await settle();

  const map = canvas.shadowRoot?.querySelector<SVGSVGElement>("svg.map");
  const picker = canvas.shadowRoot?.querySelector<HTMLSelectElement>(".navigator select");
  const reveal = canvas.shadowRoot?.querySelector<HTMLButtonElement>(".navigator > button");
  const first = nodes().find(({ nodeId }) => nodeId === "step-1")?.shadowRoot?.querySelector("button");
  const secondNode = nodes().find(({ nodeId }) => nodeId === "step-2");
  const second = secondNode?.shadowRoot?.querySelector("button");
  const secondFace = secondNode?.parentElement;
  if (map == null || picker == null || reveal == null || first == null || second == null || secondFace == null) {
    throw new Error("The native fixture did not mount");
  }

  const bounds = (element: Element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x, y, width, height];
  };
  const paneBounds = pane.getBoundingClientRect();
  const actionBounds = second.getBoundingClientRect();
  const width = paneBounds.width;
  const height = paneBounds.height;
  const notchX = actionBounds.left + actionBounds.width / 2 - paneBounds.left - 8;
  const notchY = actionBounds.top - paneBounds.top + 6;
  const lower = notchY + 4;
  const lip = notchX + 4;
  const wide = `M0 0H${String(width)}V${String(height)}H0Z`;
  const cut = `M0 0H${String(width)}V${String(notchY)}H${String(lip)}Q${String(notchX)} ${String(notchY)} ${String(notchX)} ${String(notchY + 2)}Q${String(notchX)} ${String(lower)} ${String(lip)} ${String(lower)}H${String(width)}V${String(height)}H0Z`;
  const polygon = `polygon(0 0, 100% 0, 100% ${String(notchY)}px, ${String(notchX)}px ${String(notchY)}px, ${String(notchX)}px ${String(lower)}px, 100% ${String(lower)}px, 100% 100%, 0 100%)`;
  const clipsByKind = {
    polygon: ["polygon(0 0, 100% 0, 100% 100%, 0 100%)", polygon],
    "custom-css": [`path("${wide}")`, `path("${cut}")`],
    "local-svg": ["url(#benchmark-wide)", "url(#benchmark-cut)"],
  } as const;
  if (input.clip === "local-svg") {
    const namespace = "http://www.w3.org/2000/svg";
    const definitions = document.createElementNS(namespace, "svg");
    definitions.classList.add("benchmark-definitions");
    definitions.setAttribute("aria-hidden", "true");
    const defs = document.createElementNS(namespace, "defs");
    for (const [id, shape] of [["benchmark-wide", wide], ["benchmark-cut", cut]] as const) {
      const clip = document.createElementNS(namespace, "clipPath");
      clip.id = id;
      clip.setAttribute("clipPathUnits", "userSpaceOnUse");
      const path = document.createElementNS(namespace, "path");
      path.setAttribute("d", shape);
      clip.append(path);
      defs.append(clip);
    }
    definitions.append(defs);
    root.prepend(definitions);
  }
  const [expanded, restricted] = clipsByKind[input.clip];
  const clipSheet = new CSSStyleSheet();
  clipSheet.replaceSync(`#benchmark-pane { clip-path: ${expanded}; } #benchmark-pane.clipped { clip-path: ${restricted}; }`);
  root.adoptedStyleSheets = [sheet, clipSheet];
  await settle();

  const samplePoint = { x: actionBounds.left + actionBounds.width / 2, y: paneBounds.top + notchY + 2 };
  const paints = () => pane.contains(root.elementFromPoint(samplePoint.x, samplePoint.y));
  const active = (): Element | null => {
    let current = document.activeElement;
    while (current?.shadowRoot?.activeElement != null) current = current.shadowRoot.activeElement;
    return current;
  };
  let start = 0;
  let inputEvidence: InputEvidence | null = null;
  let firstOrigin: DOMRect | undefined;
  const observe = async (): Promise<Observation> => {
    await settle();
    const focused = active();
    return {
      input: inputEvidence, requests: requests.slice(start),
      active: focused?.getAttribute("aria-label") ?? focused?.textContent.trim() ?? null,
      originalActionFocused: focused === second, namedControlFocused: focused === reveal,
      originalActionAvailable: second.isConnected && !secondFace.inert,
      paintWitness: paints(),
    };
  };

  window.ocelleCanvasClippingBenchmark = {
    setup: {
      host: [width, height], viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
      paintedEdges: map.querySelectorAll("path.edge").length,
    },
    prepare: async (route) => {
      if (route === "named-reveal") {
        picker.value = "step-2";
        picker.dispatchEvent(new Event("change", { bubbles: true }));
        await settle();
      }
      const target = route === "keyboard-selection" ? first : route === "pointer-capture" ? second : reveal;
      const pointer = route === "pointer-capture";
      const { left, top, width, height } = target.getBoundingClientRect();
      if (!(width > 0 && height > 0) || target.disabled) throw new Error(`The ${route} target is unavailable`);
      if (!pointer) {
        target.focus({ preventScroll: true });
        if (active() !== target) throw new Error(`The ${route} target did not receive focus`);
      }
      start = requests.length;
      inputEvidence = null;
      document.addEventListener(pointer ? "click" : "keydown", (event) => {
        const intendedTarget = event.composedPath().includes(target);
        const base = { trusted: event.isTrusted, intendedTarget, type: event.type };
        inputEvidence = base;
        if (!pointer || !event.isTrusted || !intendedTarget) return;
        const fixed = [...bounds(pane), ...bounds(map), ...bounds(second)];
        const before = paints();
        pane.classList.add("clipped");
        const after = paints();
        const updated = [...bounds(pane), ...bounds(map), ...bounds(second)];
        inputEvidence = { ...base, clipped: { before, after, fixedGeometry: fixed.every((value, index) => updated[index] === value) } };
      }, { capture: true, once: true });
      return { x: left + width / 2, y: top + height / 2 };
    },
    observe,
    measure: async (index) => {
      if (firstOrigin === undefined) {
        const focused = active();
        if (focused instanceof HTMLElement) focused.blur();
        pane.classList.remove("clipped");
        canvas.viewport = { x: 0, y: 0, scale: 1 };
        await settle();
        start = requests.length;
        firstOrigin = first.getBoundingClientRect();
      }
      const clipped = index % 2 === 0;
      const viewport = { x: -(1 + index % 5), y: -(index % 3), scale: 1 };
      const begin = performance.now();
      pane.classList.toggle("clipped", clipped);
      canvas.viewport = viewport;
      await settle();
      const mapRect = bounds(map);
      const action = first.getBoundingClientRect();
      const projectionMatches = Math.abs(action.x - firstOrigin.x - viewport.x) < 0.5
        && Math.abs(action.y - firstOrigin.y - viewport.y) < 0.5;
      const firstAction = [action.x, action.y, action.width, action.height];
      const nativeActions = canvas.shadowRoot?.querySelectorAll(".face:not([inert])").length ?? 0;
      return { elapsedMs: performance.now() - begin, clipped, viewport: canvas.viewport, map: mapRect,
        firstAction, projectionMatches, nativeActions, requests: requests.length - start,
      };
    },
  };
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function perform(page: Visit["page"], route: Route): Promise<Observation> {
  const point = await page.evaluate((next) => window.ocelleCanvasClippingBenchmark.prepare(next), route);
  if (route === "pointer-capture") await page.mouse.click(point.x, point.y);
  else await page.keyboard.press("Enter");
  return page.evaluate(() => window.ocelleCanvasClippingBenchmark.observe());
}

function reachedTarget(observation: Observation): boolean {
  return observation.input?.trusted === true && observation.input.intendedTarget;
}

function requireTrusted(observation: Observation, route: Route): void {
  if (!reachedTarget(observation)) {
    throw new Error(`Trusted input did not reach the intended ${route} target`);
  }
}

function capturedClip(observation: Observation): boolean {
  const clip = observation.input?.clipped;
  return clip?.before === true && !clip.after && clip.fixedGeometry;
}

function recordedViewport(entry: RequestEvent): boolean {
  if (entry.type !== eventNames.viewport || typeof entry.detail !== "object" || entry.detail === null) return false;
  const { viewport } = entry.detail as { readonly viewport?: Partial<WorkflowCanvasViewport> };
  return viewport !== undefined && Number.isFinite(viewport.x) && Number.isFinite(viewport.y) && viewport.scale === 1;
}

function namedOutcome(observation: Observation | undefined): string {
  if (observation === undefined) return "unobserved";
  if (!reachedTarget(observation)) return "unverified";
  const [entry] = observation.requests;
  if (observation.requests.length === 1 && entry !== undefined && recordedViewport(entry) && observation.namedControlFocused) return "proposal";
  if (observation.requests.length === 0 && observation.originalActionFocused && observation.originalActionAvailable) {
    return observation.paintWitness ? "local-focus" : "clipped-local-focus";
  }
  return "unresolved";
}

function timings(samples: readonly Sample[]) {
  if (samples.length !== measured) return null;
  const ascending = samples.map(({ elapsedMs }) => elapsedMs).sort((left, right) => left - right);
  const middle = ascending.length / 2;
  return { medianMs: ((ascending[middle - 1] ?? 0) + (ascending[middle] ?? 0)) / 2,
    p95Ms: ascending[Math.ceil(ascending.length * 0.95) - 1] ?? 0 };
}

async function trial(browser: Browser, server: Served, size: Size, clip: Clip) {
  const begin = performance.now();
  const recipe = graphRecipe(size);
  const expectedEdges = size === 12 ? 14 : 126;
  const samples: Sample[] = [];
  const observations: Partial<Record<Route, Observation>> = {};
  let setup: BrowserFixture["setup"] | undefined;
  let opened: Visit | undefined;
  let diagnostics: Recorded | undefined;
  let failure: string | undefined;
  const contexts = browser.contexts();
  try {
    if (recipe.graph.connections.length !== expectedEdges) throw new Error("The branching recipe has the wrong edge count");
    opened = await visit(browser, server.origin, "workflow-canvas.html");
    const { page } = opened;
    await page.setViewportSize(viewport);
    await page.evaluate(mount, { ...recipe, host, clip, eventNames });
    setup = await page.evaluate(() => window.ocelleCanvasClippingBenchmark.setup);
    if (setup.host[0] !== host.width || setup.host[1] !== host.height || setup.viewport[0] !== viewport.width
      || setup.viewport[1] !== viewport.height || setup.dpr !== 1 || setup.paintedEdges !== expectedEdges) {
      throw new Error("The mounted fixture does not match the fixed geometry and graph");
    }
    const accepted = await perform(page, "keyboard-selection");
    observations["keyboard-selection"] = accepted;
    requireTrusted(accepted, "keyboard-selection");
    const [selection] = accepted.requests;
    if (accepted.requests.length !== 1 || selection?.type !== eventNames.selection
      || typeof selection.detail !== "object" || selection.detail === null
      || (selection.detail as { readonly nodeId?: unknown }).nodeId !== "step-1") {
      throw new Error("The allowed keyboard selection did not emit exactly one request for the intended step");
    }
    const captured = await perform(page, "pointer-capture");
    observations["pointer-capture"] = captured;
    requireTrusted(captured, "pointer-capture");
    if (!capturedClip(captured)) throw new Error("The capture did not remove the paint witness at fixed geometry");
    const reveal = await perform(page, "named-reveal");
    observations["named-reveal"] = reveal;
    requireTrusted(reveal, "named-reveal");
    for (let index = 0; index < warmup + measured; index += 1) {
      const sample = await page.evaluate((step) => window.ocelleCanvasClippingBenchmark.measure(step), index);
      samples.push(sample);
    }
  } catch (error) {
    failure = message(error);
  } finally {
    try {
      diagnostics = await opened?.finish();
    } catch (error) {
      failure ??= message(error);
    }
    await Promise.allSettled(browser.contexts().filter((context) => !contexts.includes(context)).map((context) => context.close()));
  }
  if (diagnostics !== undefined) {
    const { violations, outside, failed, console } = diagnostics;
    if (violations.length + outside.length + failed.length + console.length > 0) {
      failure ??= "Strict-CSP fixture reported a violation, failed or additional network request, or console error";
    }
  }
  if (samples.some((sample) => sample.requests !== 0 || !Number.isFinite(sample.elapsedMs) || !sample.projectionMatches)) {
    failure ??= "A timed host update emitted a request, failed to project the viewport, or contained an invalid timing";
  }
  const complete = failure === undefined && samples.length === warmup + measured;
  const captured = observations["pointer-capture"];
  const named = observations["named-reveal"];
  return {
    size, expectedEdges, clip, setup, status: complete ? "complete" : "incomplete", failure, diagnostics, observations,
    captureOutcome: captured === undefined ? "unobserved" : !reachedTarget(captured) || !capturedClip(captured)
      ? "unverified" : captured.requests.length === 0 ? "intercepted" : "requests-emitted",
    namedOutcome: namedOutcome(named),
    sampleCounts: { warmup: Math.min(samples.length, warmup), measured: Math.max(0, samples.length - warmup) },
    timing: complete ? timings(samples.slice(warmup)) : null,
    samples, wallMs: performance.now() - begin,
  };
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: {
    "baseline-worktree": { type: "string" }, "candidate-worktree": { type: "string" },
  } });
  const baselineDirectory = values["baseline-worktree"];
  const candidateDirectory = values["candidate-worktree"];
  if (baselineDirectory === undefined || candidateDirectory === undefined) {
    throw new Error("Usage: node packages/elements/test/browser/workflow-canvas-clipping-benchmark.ts --baseline-worktree PATH --candidate-worktree PATH");
  }
  const baseline = checkout(baselineDirectory, baselineRevision);
  const candidate = checkout(candidateDirectory, git(driverRoot, "rev-parse", "HEAD"));
  if (baseline.root === candidate.root || candidate.root === driverRoot || baseline.root === driverRoot
    || baseline.revision === candidate.revision || JSON.stringify(baseline.pins) !== JSON.stringify(candidate.pins)) {
    throw new Error("Use two separate build checkouts with different revisions and matching toolchain pins");
  }

  const schedule = sizes.flatMap((size) => clips.flatMap((clip) => [1, 2, 3].flatMap((repetition) => {
    const order = repetition === 2 ? ["candidate", "baseline"] as const : ["baseline", "candidate"] as const;
    return order.map((build, index) => ({ build, size, clip, repetition, order: index + 1 }));
  })));
  const totalStart = performance.now();
  let oldServer: Served | undefined;
  let newServer: Served | undefined;
  let browser: Browser | undefined;
  let chromium: string | undefined;
  let fatalError: string | undefined;
  const trials = [];
  try {
    oldServer = await serve({ dir: join(baseline.root, "packages/elements") });
    newServer = await serve({ dir: join(candidate.root, "packages/elements") });
    await Promise.all([verifyServed(oldServer, baseline), verifyServed(newServer, candidate)]);
    browser = await launch();
    chromium = browser.version();
    const builds = { baseline: oldServer, candidate: newServer };
    for (const scheduled of schedule) {
      trials.push({ ...scheduled, ...await trial(browser, builds[scheduled.build], scheduled.size, scheduled.clip) });
    }
    for (const value of [baseline, candidate]) {
      const final = checkout(value.root, value.revision);
      if (value.bundle.sha256 !== final.bundle.sha256 || value.tree !== final.tree) throw new Error("A checkout changed during measurement");
    }
  } catch (error) {
    fatalError = message(error);
  } finally {
    const cleanup = await Promise.allSettled([browser?.close(), newServer?.close(), oldServer?.close()]);
    const failed = cleanup.find((result) => result.status === "rejected");
    if (failed !== undefined) fatalError ??= message(failed.reason);
  }
  const incomplete = trials.filter(({ status }) => status === "incomplete").length;
  const candidateMisses = trials.filter(({ build, captureOutcome, namedOutcome, status }) =>
    build === "candidate" && status === "complete" && (captureOutcome !== "intercepted" || (namedOutcome !== "proposal" && namedOutcome !== "local-focus"))).length;
  const expectedTrials = schedule.length;
  const omittedTrials = schedule.slice(trials.length);
  console.log(JSON.stringify({
    baseline, candidate, versions: { node: process.version, chromium, platform: process.platform, arch: process.arch,
      pnpmPin: candidate.pins.pnpm, playwrightPin: candidate.pins.playwright, vitePin: candidate.pins.vite },
    configuration: { viewport, host, dpr: 1, warmup, measured, expectedTrials },
    trials, omittedTrials, fatalError,
    counts: { expected: expectedTrials, complete: trials.length - incomplete, incomplete, omitted: omittedTrials.length, candidateMisses },
    wallMs: performance.now() - totalStart,
  }, null, 2));
  if (fatalError !== undefined || incomplete + omittedTrials.length + candidateMisses > 0) process.exitCode = 1;
}

if (import.meta.main) await main();
