import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Browser } from "playwright";
import type { OcelleWorkflowCanvas } from "../../src/components/organisms/ocelle-workflow-canvas/index.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasLayoutEntry, WorkflowCanvasViewport } from "../../src/shared/workflow-canvas-types.ts";
import { launch, policy, serve, visit } from "./serve.ts";
import type { Recorded, Served, Visit } from "./serve.ts";

const baselineRevision = "81f6b5ea41140459dbf8622bbf8c4b4e13372678";
const driverRoot = realpathSync(fileURLToPath(new URL("../../../..", import.meta.url)));
const elementsPath = "packages/elements";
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

class BenchmarkError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

function failureCode(error: unknown, fallback: string): string {
  return error instanceof BenchmarkError ? error.code : fallback;
}

interface Worktree {
  readonly root: string;
  readonly revision: string;
}

function gitLine(output: Buffer): string {
  return output.toString().replace(/\n$/u, "");
}

function repository() {
  let env = { ...process.env };
  const git = (...args: readonly string[]) => execFileSync("/usr/bin/git", args, {
    cwd: driverRoot, env, stdio: ["ignore", "pipe", "pipe"],
  });
  const localGitVariables = new Set(gitLine(git("rev-parse", "--local-env-vars")).split("\n"));
  env = Object.fromEntries(Object.entries(env).filter(([name]) => !localGitVariables.has(name)));

  const commonDir = realpathSync(gitLine(git("rev-parse", "--path-format=absolute", "--git-common-dir")));
  const worktrees: Worktree[] = [];
  for (const record of git("worktree", "list", "--porcelain", "-z").toString().split("\0\0")) {
    const [location, head, ...attributes] = record.split("\0");
    if (!location?.startsWith("worktree ") || !head?.startsWith("HEAD ")
      || attributes.some((field) => field === "prunable" || field.startsWith("prunable "))) continue;
    const root = location.slice("worktree ".length);
    const revision = head.slice("HEAD ".length);
    if (isAbsolute(root) && /^[0-9a-f]{40}$/u.test(revision)) worktrees.push({ root, revision });
  }
  return { commonDir, git, worktrees };
}

type Repository = ReturnType<typeof repository>;

function registeredWorktree(repo: Repository, directory: string): Worktree {
  // Resolve aliases for identity only. All later paths come from Git's registry entry.
  let physical: string;
  try {
    physical = realpathSync(directory);
  } catch {
    throw new BenchmarkError("worktree-path-unavailable");
  }
  const [worktree, duplicate] = repo.worktrees.filter(({ root }) => root === physical);
  if (worktree === undefined || duplicate !== undefined) throw new BenchmarkError("worktree-not-registered");
  return worktree;
}

function worktreeGit(repo: Repository, worktree: Worktree, ...args: readonly string[]): Buffer {
  return repo.git("-C", worktree.root, ...args);
}

function verifyWorktree(repo: Repository, worktree: Worktree, expected: string): string {
  const revParse = (...args: readonly string[]) => gitLine(worktreeGit(repo, worktree, "rev-parse", ...args));
  if (realpathSync(worktree.root) !== worktree.root || revParse("--show-toplevel") !== worktree.root
    || realpathSync(revParse("--path-format=absolute", "--git-common-dir")) !== repo.commonDir) {
    throw new BenchmarkError("worktree-identity-changed");
  }
  if (worktree.revision !== expected || revParse("HEAD") !== expected) throw new BenchmarkError("worktree-revision-mismatch");
  const tree = revParse("HEAD^{tree}");
  if (!/^[0-9a-f]{40}$/u.test(tree)) throw new BenchmarkError("worktree-tree-invalid");
  return tree;
}

type WorktreeFile = typeof bundlePath | ".node-version" | "package.json" | "pnpm-lock.yaml";

function readWorktreeFile(worktree: Worktree, name: WorktreeFile): Buffer {
  const path = join(worktree.root, name);
  if (realpathSync(path) !== path || !statSync(path).isFile()) throw new BenchmarkError("worktree-file-not-contained");
  return readFileSync(path);
}

function trackedFile(repo: Repository, worktree: Worktree, name: Exclude<WorktreeFile, typeof bundlePath>): Buffer {
  const bytes = readWorktreeFile(worktree, name);
  if (!bytes.equals(repo.git("cat-file", "blob", `${worktree.revision}:${name}`))) {
    throw new BenchmarkError("tracked-worktree-file-changed");
  }
  return bytes;
}

function checkout(repo: Repository, worktree: Worktree, expected: string) {
  const tree = verifyWorktree(repo, worktree, expected);
  if (worktreeGit(repo, worktree, "status", "--porcelain").length > 0) throw new BenchmarkError("worktree-dirty");
  const bytes = readWorktreeFile(worktree, bundlePath);
  if (bytes.length === 0) throw new BenchmarkError("worktree-bundle-empty");
  const node = trackedFile(repo, worktree, ".node-version").toString().trim();
  if (`v${node}` !== process.version) throw new BenchmarkError("worktree-node-mismatch");
  const pkg = JSON.parse(trackedFile(repo, worktree, "package.json").toString()) as {
    readonly packageManager: string;
    readonly devDependencies: Readonly<Record<string, string>>;
  };
  return {
    worktree,
    receipt: {
      revision: expected, tree,
      bundle: { path: bundlePath, bytes: bytes.length, sha256: sha256(bytes) },
      lockSha256: sha256(trackedFile(repo, worktree, "pnpm-lock.yaml")),
      pins: { node, pnpm: pkg.packageManager, playwright: pkg.devDependencies.playwright, vite: pkg.devDependencies.vite },
    },
  };
}

type Checkout = ReturnType<typeof checkout>;

async function verifyServed(server: Served, value: Checkout): Promise<void> {
  const response = await fetch(`${server.origin}/ocelle-elements.js`, { signal: AbortSignal.timeout(10_000) });
  const digest = sha256(new Uint8Array(await response.arrayBuffer()));
  if (!response.ok || response.headers.get("content-security-policy") !== policy || digest !== value.receipt.bundle.sha256) {
    throw new BenchmarkError("served-bundle-or-policy-mismatch");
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

async function perform(page: Visit["page"], route: Route): Promise<Observation> {
  const point = await page.evaluate((next) => window.ocelleCanvasClippingBenchmark.prepare(next), route);
  if (route === "pointer-capture") await page.mouse.click(point.x, point.y);
  else await page.keyboard.press("Enter");
  return page.evaluate(() => window.ocelleCanvasClippingBenchmark.observe());
}

function reachedTarget(observation: Observation): boolean {
  return observation.input?.trusted === true && observation.input.intendedTarget;
}

function requireTrusted(observation: Observation): void {
  if (!reachedTarget(observation)) {
    throw new BenchmarkError("trusted-input-target-mismatch");
  }
}

function capturedClip(observation: Observation): boolean {
  const clip = observation.input?.clipped;
  return clip?.before === true && !clip.after && clip.fixedGeometry;
}

function recordedViewport(entry: RequestEvent): boolean {
  if (entry.type !== eventNames.viewport || typeof entry.detail !== "object" || entry.detail === null) return false;
  const { viewport } = entry.detail as { readonly viewport?: Partial<WorkflowCanvasViewport> | null };
  return typeof viewport === "object" && viewport !== null
    && Number.isFinite(viewport.x) && Number.isFinite(viewport.y) && viewport.scale === 1;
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

function diagnosticCounts({ violations, outside, failed, console }: Recorded) {
  return { violations: violations.length, outside: outside.length, failed: failed.length, console: console.length };
}

function receiptObservation(observation: Observation, nodeIds: ReadonlySet<string>, labels: ReadonlySet<string>): Observation {
  const { active, requests } = observation;
  return {
    ...observation,
    active: active === null || labels.has(active) ? active : "other",
    requests: requests.map((entry) => {
      const { type, detail } = entry;
      if (type === eventNames.selection && typeof detail === "object" && detail !== null) {
        const { nodeId } = detail as { readonly nodeId?: unknown };
        if (typeof nodeId === "string" && nodeIds.has(nodeId)) return { type, detail: { nodeId } };
      }
      if (recordedViewport(entry)) {
        const { x, y, scale } = (detail as { readonly viewport: WorkflowCanvasViewport }).viewport;
        return { type, detail: { viewport: { x, y, scale } } };
      }
      return { type, detail: "unreported" };
    }),
  };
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
  const nodeIds = new Set(recipe.graph.nodes.map(({ id }) => id));
  const labels = new Set(["Reveal step", ...recipe.graph.nodes.map(({ label }) => label)]);
  const expectedEdges = size === 12 ? 14 : 126;
  const samples: Sample[] = [];
  const observations: Partial<Record<Route, Observation>> = {};
  let setup: BrowserFixture["setup"] | undefined;
  let opened: Visit | undefined;
  let diagnostics: ReturnType<typeof diagnosticCounts> | undefined;
  let failure: string | undefined;
  let stage = "fixture-open-failed";
  const contexts = browser.contexts();
  try {
    if (recipe.graph.connections.length !== expectedEdges) throw new BenchmarkError("fixture-edge-count-mismatch");
    opened = await visit(browser, server.origin, "workflow-canvas.html");
    stage = "fixture-setup-failed";
    const { page } = opened;
    await page.setViewportSize(viewport);
    await page.evaluate(mount, { ...recipe, host, clip, eventNames });
    setup = await page.evaluate(() => window.ocelleCanvasClippingBenchmark.setup);
    if (setup.host[0] !== host.width || setup.host[1] !== host.height || setup.viewport[0] !== viewport.width
      || setup.viewport[1] !== viewport.height || setup.dpr !== 1 || setup.paintedEdges !== expectedEdges) {
      throw new BenchmarkError("fixture-geometry-mismatch");
    }
    stage = "keyboard-selection-failed";
    const accepted = await perform(page, "keyboard-selection");
    observations["keyboard-selection"] = receiptObservation(accepted, nodeIds, labels);
    requireTrusted(accepted);
    const [selection] = accepted.requests;
    if (accepted.requests.length !== 1 || selection?.type !== eventNames.selection
      || typeof selection.detail !== "object" || selection.detail === null
      || (selection.detail as { readonly nodeId?: unknown }).nodeId !== "step-1") {
      throw new BenchmarkError("keyboard-selection-request-mismatch");
    }
    stage = "pointer-capture-failed";
    const captured = await perform(page, "pointer-capture");
    observations["pointer-capture"] = receiptObservation(captured, nodeIds, labels);
    requireTrusted(captured);
    if (!capturedClip(captured)) throw new BenchmarkError("pointer-capture-paint-mismatch");
    stage = "named-reveal-failed";
    const reveal = await perform(page, "named-reveal");
    observations["named-reveal"] = receiptObservation(reveal, nodeIds, labels);
    requireTrusted(reveal);
    stage = "timed-update-failed";
    for (let index = 0; index < warmup + measured; index += 1) {
      const sample = await page.evaluate((step) => window.ocelleCanvasClippingBenchmark.measure(step), index);
      samples.push(sample);
    }
  } catch (error) {
    failure = `${stage}: ${failureCode(error, "unexpected-error")}`;
  } finally {
    try {
      if (opened !== undefined) diagnostics = diagnosticCounts(await opened.finish());
    } catch {
      failure ??= "fixture-cleanup-failed";
    }
    await Promise.allSettled(browser.contexts().filter((context) => !contexts.includes(context)).map((context) => context.close()));
  }
  if (diagnostics !== undefined) {
    const { violations, outside, failed, console } = diagnostics;
    if (violations + outside + failed + console > 0) {
      failure ??= "fixture-diagnostics-present";
    }
  }
  if (samples.some((sample) => sample.requests !== 0 || !Number.isFinite(sample.elapsedMs) || !sample.projectionMatches)) {
    failure ??= "timed-update-observation-mismatch";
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

async function measure(repo: Repository, driver: Worktree, baseline: Checkout, candidate: Checkout): Promise<void> {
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
  let stage = "fixture-server-start-failed";
  const trials = [];
  try {
    oldServer = await serve({ dir: join(baseline.worktree.root, elementsPath) });
    newServer = await serve({ dir: join(candidate.worktree.root, elementsPath) });
    stage = "served-bundle-verification-failed";
    await Promise.all([verifyServed(oldServer, baseline), verifyServed(newServer, candidate)]);
    stage = "browser-launch-failed";
    browser = await launch();
    chromium = browser.version();
    const builds = { baseline: oldServer, candidate: newServer };
    stage = "trial-run-failed";
    for (const scheduled of schedule) {
      trials.push({ ...scheduled, ...await trial(browser, builds[scheduled.build], scheduled.size, scheduled.clip) });
    }
    stage = "final-verification-failed";
    const finalRepo = repository();
    if (finalRepo.commonDir !== repo.commonDir) throw new BenchmarkError("driver-repository-changed");
    verifyWorktree(finalRepo, registeredWorktree(finalRepo, driver.root), driver.revision);
    for (const value of [baseline, candidate]) {
      const { revision, bundle, tree, lockSha256 } = value.receipt;
      const final = checkout(finalRepo, registeredWorktree(finalRepo, value.worktree.root), revision).receipt;
      if (bundle.sha256 !== final.bundle.sha256 || tree !== final.tree || lockSha256 !== final.lockSha256) {
        throw new BenchmarkError("checkout-changed-during-measurement");
      }
    }
  } catch (error) {
    fatalError = `${stage}: ${failureCode(error, "unexpected-error")}`;
  } finally {
    const cleanup = await Promise.allSettled([browser?.close(), newServer?.close(), oldServer?.close()]);
    if (cleanup.some(({ status }) => status === "rejected")) fatalError ??= "benchmark-cleanup-failed";
  }
  const incomplete = trials.filter(({ status }) => status === "incomplete").length;
  const candidateMisses = trials.filter(({ build, captureOutcome, namedOutcome, status }) =>
    build === "candidate" && status === "complete" && (captureOutcome !== "intercepted" || (namedOutcome !== "proposal" && namedOutcome !== "local-focus"))).length;
  const expectedTrials = schedule.length;
  const omittedTrials = schedule.slice(trials.length);
  console.log(JSON.stringify({
    baseline: baseline.receipt, candidate: candidate.receipt,
    versions: { node: process.version, chromium, platform: process.platform, arch: process.arch,
      pnpmPin: candidate.receipt.pins.pnpm, playwrightPin: candidate.receipt.pins.playwright, vitePin: candidate.receipt.pins.vite },
    configuration: { viewport, host, dpr: 1, warmup, measured, expectedTrials },
    trials, omittedTrials, fatalError,
    counts: { expected: expectedTrials, complete: trials.length - incomplete, incomplete, omitted: omittedTrials.length, candidateMisses },
    wallMs: performance.now() - totalStart,
  }, null, 2));
  if (fatalError !== undefined || incomplete + omittedTrials.length + candidateMisses > 0) process.exitCode = 1;
}

async function main(): Promise<void> {
  let stage = "arguments";
  try {
    const { values } = parseArgs({ options: {
      "baseline-worktree": { type: "string" }, "candidate-worktree": { type: "string" },
    } });
    const baselineDirectory = values["baseline-worktree"];
    const candidateDirectory = values["candidate-worktree"];
    if (baselineDirectory === undefined || candidateDirectory === undefined) throw new BenchmarkError("missing-worktree-arguments");

    stage = "repository";
    const repo = repository();
    const driver = registeredWorktree(repo, driverRoot);
    verifyWorktree(repo, driver, driver.revision);
    stage = "baseline";
    const baselineWorktree = registeredWorktree(repo, baselineDirectory);
    stage = "candidate";
    const candidateWorktree = registeredWorktree(repo, candidateDirectory);
    if (baselineWorktree.root === candidateWorktree.root || candidateWorktree.root === driver.root || baselineWorktree.root === driver.root
      || baselineWorktree.revision === candidateWorktree.revision) throw new BenchmarkError("worktrees-not-isolated");
    stage = "baseline";
    const baseline = checkout(repo, baselineWorktree, baselineRevision);
    stage = "candidate";
    const candidate = checkout(repo, candidateWorktree, driver.revision);
    if (JSON.stringify(baseline.receipt.pins) !== JSON.stringify(candidate.receipt.pins)) {
      throw new BenchmarkError("worktree-toolchain-mismatch");
    }
    stage = "measurement";
    await measure(repo, driver, baseline, candidate);
  } catch (error) {
    process.stderr.write(`${JSON.stringify({ stage, error: failureCode(error, "unexpected-error"),
      ...(stage === "arguments" ? { usage: "--baseline-worktree PATH --candidate-worktree PATH" } : {}),
    })}\n`);
    process.exitCode = 1;
  }
}

if (import.meta.main) await main();
