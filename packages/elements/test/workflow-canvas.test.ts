import { afterEach, describe, expect, it, vi } from "vitest";
import { commands, page } from "vitest/browser";
import type { OcelleWorkflowCanvas } from "../src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";
import { OcelleWorkflowNode } from "../src/components/organisms/ocelle-workflow-node/ocelle-workflow-node.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasLayoutEntry, WorkflowCanvasMode, WorkflowCanvasNode, WorkflowCanvasViewport, WorkflowCanvasViewportRequestDetail } from "../src/shared/workflow-canvas-types.ts";
import { inProcessDriver } from "./in-process.ts";
import { workflowContrast } from "./scenarios/workflow-node.ts";

const tag = "test-workflow-canvas";
// With no source module on the phase base, mount the same unregistered tag.
const canvasModule = import.meta.glob<typeof import("../src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts")>(
  "../src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts", { eager: true },
)["../src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts"];
if (canvasModule !== undefined) customElements.define(tag, class extends canvasModule.OcelleWorkflowCanvas {});

const driver = inProcessDriver();
const initialViewport = { x: 0, y: 0, scale: 1 };
const namedSteps: readonly WorkflowCanvasNode[] = [
  { id: "review", label: "Initial review", kind: "Approval", accountableRole: "Reviewer", outcomes: [{ id: "approved", label: "Approved" }, { id: "rejected", label: "Rejected" }] },
  { id: "publish", label: "Publish", kind: "Publication", accountableRole: "Author", outcomes: [{ id: "approved", label: "Published" }], invalid: true },
  { id: "revise", label: "Revise", kind: "Planning", accountableRole: "Author", outcomes: [] },
];
const initialGraph: WorkflowCanvasGraph = {
  nodes: namedSteps,
  connections: [
    { sourceId: "review", outcomeId: "approved", destinationId: "publish" },
    { sourceId: "review", outcomeId: "rejected", destinationId: "revise" },
  ],
};
const initialLayout: readonly WorkflowCanvasLayoutEntry[] = [
  { nodeId: "review", x: 30, y: 20 },
  { nodeId: "publish", x: 321, y: 20 },
  { nodeId: "revise", x: 1080, y: 20 },
];

const selection = "ocelle-workflow-node-select";
const viewport = "ocelle-workflow-canvas-viewport-request";
const position = "ocelle-workflow-canvas-position-request";
const requestTypes = [selection, viewport, position, "ocelle-workflow-canvas-connection-request"];

interface Request {
  readonly type: string;
  readonly detail: unknown;
  readonly bubbles: boolean;
  readonly composed: boolean;
  readonly cancelable: boolean;
}

interface Fixture {
  readonly canvas: OcelleWorkflowCanvas;
  readonly before: HTMLButtonElement;
  readonly after: HTMLButtonElement;
  readonly pane: HTMLElement;
  readonly frame: HTMLElement;
  readonly sheet: CSSStyleSheet;
  readonly requests: Request[];
  readonly activity: string[];
}

function control(text: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  return button;
}

function fixtureStyles(paneWidth: number): string {
  return `
    #canvas-pane { overflow: auto; inline-size: ${String(paneWidth)}px; block-size: 490px; }
    #canvas-frame { inline-size: 720px; block-size: 430px; }
    #canvas-frame.move-away { transform: translateX(-1200px); }
    ${tag} { display: block; inline-size: 720px; block-size: 430px; }
  `;
}

async function settle(canvas: OcelleWorkflowCanvas): Promise<void> {
  await canvas.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await canvas.updateComplete;
  await Promise.all([...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].map((step) => step.updateComplete));
}

async function mount(nested = false): Promise<Fixture> {
  await driver.mount("");
  const canvas = document.createElement(tag) as OcelleWorkflowCanvas;
  canvas.graph = structuredClone(initialGraph);
  canvas.layout = structuredClone(initialLayout);
  canvas.viewport = { ...initialViewport };
  canvas.selectedNodeId = "publish";
  canvas.mode = "author";

  const host = document.createElement("section");
  host.id = "workflow-canvas-host";
  host.setAttribute("aria-label", "Workflow fixture");
  const before = control("Before canvas");
  const after = control("After canvas");
  const pane = document.createElement("div");
  pane.id = "canvas-pane";
  const frame = document.createElement("div");
  frame.id = "canvas-frame";
  frame.append(canvas);
  pane.append(frame);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(fixtureStyles(760));
  if (nested) {
    const root = host.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [sheet];
    root.append(before, pane, after);
  } else {
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    host.append(before, pane, after);
  }

  const requests: Request[] = [];
  const activity: string[] = [];
  for (const type of requestTypes) {
    host.addEventListener(type, (event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      requests.push({ type, detail: structuredClone(detail), bubbles: event.bubbles, composed: event.composed, cancelable: event.cancelable });
      activity.push(type);
    });
  }
  host.addEventListener("click", (event) => {
    if (event.composedPath().some((target) => target instanceof OcelleWorkflowNode)) {
      activity.push(event.defaultPrevented ? "prevented click" : "native click");
    }
  });
  document.body.append(host);
  await settle(canvas);
  return { canvas, before, after, pane, frame, sheet, requests, activity };
}

function getNode(canvas: OcelleWorkflowCanvas, id: string): OcelleWorkflowNode | undefined {
  return [...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].find((node) => node.nodeId === id);
}

function action(canvas: OcelleWorkflowCanvas, id: string): HTMLButtonElement {
  const found = getNode(canvas, id)?.shadowRoot?.querySelector("button");
  expect(found, `the canvas presents the existing native node action for ${id}`).toBeInstanceOf(HTMLButtonElement);
  if (found === undefined || found === null) throw new Error(`Canvas action missing for ${id}`);
  return found;
}

function active(): Element | null {
  let current: Element | null = document.activeElement;
  while (current?.shadowRoot?.activeElement !== null && current?.shadowRoot?.activeElement !== undefined) {
    current = current.shadowRoot.activeElement;
  }
  return current;
}

function focusId(canvas: OcelleWorkflowCanvas): string | null {
  const focused = active();
  return [...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []]
    .find((node) => node.shadowRoot?.querySelector("button") === focused)?.nodeId ?? null;
}

function point(button: HTMLButtonElement) {
  const rect = button.getBoundingClientRect();
  return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
}

async function click(button: HTMLButtonElement): Promise<void> {
  await commands.pointerPath([{ ...point(button), down: true, up: true }]);
}

function revealControls(canvas: OcelleWorkflowCanvas) {
  const picker = canvas.shadowRoot?.querySelector("select");
  const button = [...canvas.shadowRoot?.querySelectorAll("button") ?? []].find((candidate) =>
    /^reveal\b/i.test(candidate.getAttribute("aria-label") ?? candidate.textContent.trim()),
  );
  expect(picker, "named navigation supplies a native destination picker").toBeInstanceOf(HTMLSelectElement);
  expect(button, "named navigation supplies a native reveal action").toBeInstanceOf(HTMLButtonElement);
  if (picker === null || picker === undefined || button === undefined) throw new Error("Named navigation controls missing");
  return { picker, button };
}

async function askReveal(canvas: OcelleWorkflowCanvas, id: string): Promise<HTMLButtonElement> {
  const { picker, button } = revealControls(canvas);
  expect([...picker.options].map((option) => option.value)).toContain(id);
  picker.value = id;
  picker.dispatchEvent(new Event("change", { bubbles: true }));
  await settle(canvas);
  button.focus({ preventScroll: true });
  await commands.press("Enter");
  return button;
}

function selectRequest(nodeId: string): Request {
  return { type: selection, detail: { nodeId }, bubbles: true, composed: true, cancelable: false };
}

function lastViewport(requests: readonly Request[]): WorkflowCanvasViewport {
  const entry = requests.at(-1);
  expect(entry).toMatchObject({ type: viewport, bubbles: true, composed: true, cancelable: false, detail: { viewport: {} } });
  const requested = (entry?.detail as WorkflowCanvasViewportRequestDetail | undefined)?.viewport;
  if (requested === undefined) throw new Error("Viewport request missing");
  expect([requested.x, requested.y, requested.scale].every(Number.isFinite)).toBe(true);
  expect(requested.scale).toBeGreaterThan(0);
  return requested;
}

async function tabGroup(fixture: Fixture, reverse = false): Promise<(string | null)[]> {
  const start = reverse ? fixture.after : fixture.before;
  const exit = reverse ? fixture.before : fixture.after;
  start.focus();
  const seen: (string | null)[] = [];
  for (let step = 0; step < 12; step += 1) {
    await commands.press("Tab", reverse ? ["Shift"] : []);
    if (active() === exit) break;
    seen.push(focusId(fixture.canvas));
  }
  expect(active(), "native Tab reaches the neighboring control").toBe(exit);
  return seen.filter((id) => id !== null);
}

async function axTreeNamedGroup(label: string): Promise<boolean> {
  const tree = await commands.axTree("workflow-canvas-host", "subtree");
  return tree.some(({ role, name }) => role === "group" && name === label);
}

async function axButtons(): Promise<string[]> {
  return (await commands.axTree("workflow-canvas-host", "subtree"))
    .filter(({ role }) => role === "button").map(({ name }) => name);
}

afterEach(() => { document.body.replaceChildren(); });

function commandButton(canvas: OcelleWorkflowCanvas, name: string): HTMLButtonElement {
  const button = [...canvas.shadowRoot?.querySelectorAll("button") ?? []].find((candidate) => candidate.textContent.trim() === name);
  expect(button, `the canvas exposes the native ${name} command`).toBeInstanceOf(HTMLButtonElement);
  if (button === undefined) throw new Error("Canvas command missing");
  return button;
}

async function openCommands(canvas: OcelleWorkflowCanvas): Promise<void> {
  const summary = canvas.shadowRoot?.querySelector("summary");
  expect(summary?.textContent.trim(), "the native disclosure provides Canvas controls").toBe("Canvas controls");
  if (summary === undefined || summary === null) throw new Error("Canvas controls missing");
  summary.focus({ preventScroll: true });
  await commands.press("Enter");
  await expect.poll(() => canvas.shadowRoot?.querySelector("details[open] button")).toBeInstanceOf(HTMLButtonElement);
}

function dockButton(canvas: OcelleWorkflowCanvas, command: "out" | "fit" | "in"): HTMLButtonElement | null {
  return canvas.shadowRoot?.querySelector<HTMLButtonElement>(`button[value="${command}"]`) ?? null;
}

function measuredDockButton(canvas: OcelleWorkflowCanvas, command: "out" | "fit" | "in"): HTMLButtonElement {
  const button = dockButton(canvas, command);
  expect(button, `the canvas exposes a native ${command} command`).toBeInstanceOf(HTMLButtonElement);
  if (button === null) throw new Error("The native zoom and fit command is missing");
  return button;
}

function resizeCanvas(sheet: CSSStyleSheet, width: number, height: number): void {
  sheet.insertRule(`#canvas-pane, #canvas-frame, ${tag} { inline-size: ${String(width)}px; block-size: ${String(height)}px; }`, sheet.cssRules.length);
}

const unavailableFitCases = ["empty", "unpositioned", "insufficient measured room"] as const;

async function unavailableFitFixture(
  reason: typeof unavailableFitCases[number],
  mode: WorkflowCanvasMode = "author",
): Promise<Fixture> {
  const fixture = await mount(true);
  const { canvas, sheet } = fixture;
  canvas.mode = mode;
  if (reason === "empty") canvas.graph = { nodes: [], connections: [] };
  if (reason !== "insufficient measured room") canvas.layout = [];
  resizeCanvas(sheet, reason === "insufficient measured room" ? 160 : 360, 620);
  await document.fonts.ready;
  await settle(canvas);
  return fixture;
}

async function reachableCanvasControls(fixture: Fixture, reverse = false): Promise<Element[]> {
  const start = reverse ? fixture.after : fixture.before;
  const exit = reverse ? fixture.before : fixture.after;
  start.focus({ preventScroll: true });
  const result: Element[] = [];
  for (let step = 0; step < 24; step += 1) {
    await commands.press("Tab", reverse ? ["Shift"] : []);
    const previous = active();
    if (previous === exit) return result;
    if (previous !== null) result.push(previous);
  }
  expect(active(), "the neighboring control is reachable by sequential Tab").toBe(exit);
  return result;
}

function mapOf(canvas: OcelleWorkflowCanvas): SVGSVGElement {
  const map = canvas.shadowRoot?.querySelector<SVGSVGElement>("svg.map");
  if (map === null || map === undefined) throw new Error("Workflow map missing");
  return map;
}

function reserveFixtureMapHeight(canvas: OcelleWorkflowCanvas, sheet: CSSStyleSheet): void {
  const relationships = canvas.shadowRoot?.querySelector(".relationships")?.getBoundingClientRect().height ?? 0;
  sheet.insertRule(`#canvas-frame, ${tag} { block-size: ${String(430 + relationships)}px; }`, sheet.cssRules.length);
}

function fixtureMapCenter(canvas: OcelleWorkflowCanvas, clip?: DOMRectReadOnly): { x: number; y: number } {
  const map = mapOf(canvas).getBoundingClientRect();
  const bounds = clip ?? map;
  return {
    x: (Math.max(0, map.left, bounds.left) + Math.min(innerWidth, map.right, bounds.right)) / 2,
    y: (Math.max(0, map.top, bounds.top) + Math.min(innerHeight, map.bottom, bounds.bottom)) / 2,
  };
}

function measuredRevealViewport(canvas: OcelleWorkflowCanvas, button: HTMLButtonElement, center = fixtureMapCenter(canvas)): WorkflowCanvasViewport {
  const original = elementCenter(button);
  const transform = mapOf(canvas).getScreenCTM();
  if (transform === null) throw new Error("Expected a measured SVG map for Reveal");
  const delta = new DOMPoint(center.x - original.x, center.y - original.y, 0, 0).matrixTransform(transform.inverse());
  const { x, y, scale } = canvas.viewport;
  return { x: x + delta.x, y: y + delta.y, scale };
}

function mapTopIn(canvas: OcelleWorkflowCanvas, host: HTMLElement): number {
  return mapOf(canvas).getBoundingClientRect().top - host.getBoundingClientRect().top;
}

function squarePaintAlpha(handle: SVGRectElement): number {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) throw new Error("The hit paint fixture needs a native canvas color sample");
  const style = getComputedStyle(handle);
  const alpha = (paint: string, opacity: string): number => {
    if (paint === "none") return 0;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = paint;
    context.fillRect(0, 0, 1, 1);
    return (context.getImageData(0, 0, 1, 1).data[3] ?? 0) * Number(opacity) * Number(style.opacity);
  };
  return Math.max(alpha(style.fill, style.fillOpacity), alpha(style.stroke, style.strokeOpacity));
}

function moveHandle(canvas: OcelleWorkflowCanvas, nodeId: string): SVGRectElement {
  const handle = mapOf(canvas).querySelector(`rect.move-handle[data-node-id="${nodeId}"]`);
  expect(handle, "the visible node has its own pointer-only layout affordance").toBeInstanceOf(SVGRectElement);
  if (!(handle instanceof SVGRectElement)) throw new Error("Workflow move handle missing");
  return handle;
}

function displayedOrigin(canvas: OcelleWorkflowCanvas, id: string): readonly [number, number] {
  const object = getNode(canvas, id)?.parentElement?.parentElement;
  if (!(object instanceof SVGForeignObjectElement)) throw new Error("Workflow face missing");
  return [object.x.baseVal.value, object.y.baseVal.value];
}

function alignedIncidents(canvas: OcelleWorkflowCanvas): void {
  const edges = [...mapOf(canvas).querySelectorAll<SVGPathElement>("path.edge")];
  const face = getNode(canvas, "publish")?.parentElement;
  const object = face?.parentElement;
  if (!(object instanceof SVGForeignObjectElement)) throw new Error("Workflow face missing");
  const [x, y] = displayedOrigin(canvas, "publish");
  const incoming = edges[0]?.getPointAtLength(edges[0].getTotalLength());
  const outgoing = edges[2]?.getPointAtLength(0);
  expect(incoming?.x).toBeCloseTo(x);
  expect(incoming?.y).toBeCloseTo(y + object.height.baseVal.value / 2);
  expect(outgoing?.x).toBeCloseTo(x + object.width.baseVal.value);
  expect(outgoing?.y).toBeCloseTo(y + object.height.baseVal.value / 2);
}

function presentationRequest(type: string, detail: unknown): Request {
  return { type, detail, bubbles: true, composed: true, cancelable: false };
}

async function arranging(): Promise<Fixture> {
  const fixture = await mount(true);
  const { canvas } = fixture;
  canvas.graph = {
    ...initialGraph, connections: [...initialGraph.connections, { sourceId: "publish", outcomeId: "approved", destinationId: "revise" }],
  };
  canvas.layout = [
    { nodeId: "review", x: 25, y: 35 },
    { nodeId: "publish", x: 135, y: 35 },
    { nodeId: "revise", x: 246, y: 35 },
  ];
  canvas.viewport = { x: 18, y: 24, scale: 2 };
  await settle(canvas);
  return fixture;
}

function elementCenter(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

async function previewMove(fixture: Fixture) {
  const { canvas } = fixture;
  const map = mapOf(canvas);
  const handle = moveHandle(canvas, "publish");
  let pointerId = -1;
  handle.addEventListener("pointerdown", (event) => { pointerId = event.pointerId; }, { once: true });
  const down = elementCenter(handle);
  const end = { x: down.x + 40, y: down.y - 20 };
  await commands.pointerPath([{ ...down, down: true }, end]);
  await settle(canvas);
  expect(map.hasPointerCapture(pointerId), "real pointer capture is active during the visible preview").toBe(true);
  expect(displayedOrigin(canvas, "publish")).toEqual([328, 74]);
  alignedIncidents(canvas);
  return { end, map, pointerId };
}

async function assertFitCentersEitherLimitingAxis(): Promise<void> {
  const { canvasFitViewport } = await import("../src/shared/workflow-canvas-viewport.ts");
  expect(canvasFitViewport([
    { x: 60, y: 80, width: 30, height: 20 },
    { x: 10, y: -20, width: 20, height: 25 },
  ], 100, 80, 5)).toEqual({ x: 17.5, y: 15, scale: 0.5 });
  expect(canvasFitViewport([
    { x: -15, y: 20, width: 25, height: 25 },
    { x: 85, y: 40, width: 35, height: 30 },
  ], 100, 140, 10)).toEqual({ x: 16.75, y: 41.5, scale: 0.45 });
}

async function assertExactAndImpossibleFit(): Promise<void> {
  const { canvasFitViewport } = await import("../src/shared/workflow-canvas-viewport.ts");
  const exact = { x: -5, y: 7, width: 64, height: 40 };
  expect(canvasFitViewport([exact], 80, 56, 8)).toEqual({ x: 13, y: 1, scale: 1 });
  expect(canvasFitViewport([{ ...exact, width: 65 }], 80, 56, 8)).toBeNull();
  expect(canvasFitViewport([{ x: 0, y: 0, width: 20, height: 20 }, { ...exact, x: 12 }], 80, 56, 8)).toBeNull();
  expect(canvasFitViewport([{ ...exact, width: Number.NaN }], 80, 56, 8)).toBeNull();
  expect(canvasFitViewport([], 80, 56, 8)).toBeNull();
}

async function assertMeasuredCaptureFrame(): Promise<void> {
  const { canvasGestureFrame, sameCanvasGestureFrame } = await import("../src/shared/workflow-canvas-viewport.ts");
  const map = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  Object.assign(map.style, { display: "block", width: "80px", height: "60px" });
  document.body.append(map);
  const initial = canvasGestureFrame(map);
  expect(initial).toMatchObject({ width: 80, height: 60 });
  if (initial === null) throw new Error("The visible SVG needs a capture frame");
  expect(sameCanvasGestureFrame(initial, map)).toBe(true);

  map.style.width = "0px";
  expect(canvasGestureFrame(map)).toBeNull();
  expect(sameCanvasGestureFrame(initial, map)).toBe(false);
  map.style.width = "80px";
  map.style.height = "0px";
  expect(canvasGestureFrame(map)).toBeNull();
  expect(sameCanvasGestureFrame(initial, map)).toBe(false);
  map.style.height = "60px";
  map.style.transform = "scaleX(0)";
  expect(canvasGestureFrame(map)).toBeNull();
  expect(sameCanvasGestureFrame(initial, map)).toBe(false);
}

async function assertNativeCaptureLoss(): Promise<void> {
  const fixture = await arranging();
  const { canvas, requests } = fixture;
  const { end, map, pointerId } = await previewMove(fixture);
  map.dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: pointerId + 1 }));
  await settle(canvas);
  expect(displayedOrigin(canvas, "publish")).toEqual([328, 74]);
  expect(map.hasPointerCapture(pointerId)).toBe(true);
  const lost: number[] = [];
  const ownRelease = vi.spyOn(map, "releasePointerCapture");
  map.addEventListener("lostpointercapture", (event) => { lost.push(event.pointerId); });
  map.releasePointerCapture(pointerId);
  await commands.pointerPath([end]);
  await expect.poll(() => displayedOrigin(canvas, "publish")).toEqual([288, 94]);
  expect(lost).toEqual([pointerId]);
  expect(ownRelease.mock.calls).toEqual([[pointerId]]);
  ownRelease.mockRestore();
  await commands.pointerPath([{ ...end, up: true }]);
  expect(requests).toEqual([]);
}

async function assertDisconnectEndsCapture(): Promise<void> {
  const listeners = vi.spyOn(document, "addEventListener");
  const fixture = await arranging();
  const { canvas, frame, requests } = fixture;
  const options = listeners.mock.calls.find(([type]) => type === "keydown")?.[2];
  listeners.mockRestore();
  const signal = typeof options === "object" ? options.signal : undefined;
  expect(signal?.aborted).toBe(false);
  const { end, map, pointerId } = await previewMove(fixture);
  const cancelFrame = vi.spyOn(window, "cancelAnimationFrame");
  canvas.remove();
  const canceledFrames = cancelFrame.mock.calls;
  cancelFrame.mockRestore();
  expect(signal?.aborted).toBe(true);
  expect(canceledFrames).toHaveLength(1);
  expect(map.hasPointerCapture(pointerId)).toBe(false);
  frame.append(canvas);
  await commands.pointerPath([{ ...end, up: true }]);
  await settle(canvas);
  expect(displayedOrigin(canvas, "publish")).toEqual([288, 94]);
  expect(requests).toEqual([]);
}

async function assertRepeatedPointerDown(): Promise<void> {
  const fixture = await arranging();
  const { canvas, requests } = fixture;
  const { end, map, pointerId } = await previewMove(fixture);
  map.dispatchEvent(new PointerEvent("pointerdown", { pointerId, isPrimary: true, button: 0, clientX: end.x, clientY: end.y }));
  await settle(canvas);
  expect(displayedOrigin(canvas, "publish")).toEqual([328, 74]);
  await commands.pointerPath([{ ...end, up: true }]);
  await settle(canvas);
  expect(requests).toEqual([presentationRequest(position, { nodeId: "publish", position: { x: 155, y: 25 } })]);
}

async function assertBubblingAfterFrameChange(): Promise<void> {
  const fixture = await arranging();
  const { canvas, pane, sheet, requests } = fixture;
  sheet.insertRule("#canvas-pane { block-size: 330px; }", sheet.cssRules.length);
  await settle(canvas);
  const { end, map, pointerId } = await previewMove(fixture);
  pane.addEventListener("pointermove", () => { pane.scrollTop = 28; }, { capture: true, once: true });
  const stillCaptured: boolean[] = [];
  pane.addEventListener("pointermove", () => { stillCaptured.push(map.hasPointerCapture(pointerId)); }, { once: true });
  await commands.pointerPath([{ x: end.x + 5, y: end.y }]);
  expect(stillCaptured).toEqual([false]);
  await expect.poll(() => displayedOrigin(canvas, "publish")).toEqual([288, 94]);
  await commands.pointerPath([{ x: end.x + 5, y: end.y, up: true }]);
  expect(requests).toEqual([]);
}

async function assertEscapeHandling(): Promise<void> {
  const fixture = await arranging();
  const { canvas, requests } = fixture;
  const escaped: boolean[] = [];
  document.addEventListener("keydown", (event) => { escaped.push(event.defaultPrevented); }, { once: true });
  await commands.press("Escape");
  const { end, map, pointerId } = await previewMove(fixture);
  document.addEventListener("keydown", (event) => { escaped.push(event.defaultPrevented); }, { once: true });
  await commands.press("Shift");
  expect(map.hasPointerCapture(pointerId)).toBe(true);
  expect(displayedOrigin(canvas, "publish")).toEqual([328, 74]);
  document.addEventListener("keydown", (event) => { escaped.push(event.defaultPrevented); }, { once: true });
  await commands.press("Escape");
  await expect.poll(() => displayedOrigin(canvas, "publish")).toEqual([288, 94]);
  expect(escaped).toEqual([false, false, true]);
  await commands.pointerPath([{ ...end, up: true }]);
  expect(requests).toEqual([]);
}

async function assertStaleModeAtPointerStart(): Promise<void> {
  const { canvas, pane, requests } = await arranging();
  const handle = moveHandle(canvas, "publish");
  const origin = elementCenter(handle);
  const map = mapOf(canvas);
  const nativeHits: boolean[] = [];
  const setCapture = vi.spyOn(map, "setPointerCapture");
  pane.addEventListener("pointerdown", (event) => {
    nativeHits.push(event.isTrusted && event.composedPath().includes(handle));
    canvas.mode = "read-only";
  }, { capture: true, once: true });
  await commands.pointerPath([{ ...origin, down: true }, { x: origin.x + 40, y: origin.y - 20 }]);
  const captures = setCapture.mock.calls;
  setCapture.mockRestore();
  await settle(canvas);
  expect(nativeHits).toEqual([true]);
  expect(captures).toEqual([]);
  expect(displayedOrigin(canvas, "publish")).toEqual([288, 94]);
  expect(map.querySelectorAll(".move-handle")).toHaveLength(0);
  await commands.pointerPath([{ x: origin.x + 40, y: origin.y - 20, up: true }]);
  expect(requests).toEqual([]);
}

async function assertLivePointerAdmission(invalidated: "clip" | "graph"): Promise<void> {
  const { canvas, pane, sheet, requests } = await arranging();
  const handle = moveHandle(canvas, "publish");
  const down = elementCenter(handle);
  const end = { x: down.x + 40, y: down.y - 20 };
  const map = mapOf(canvas);
  const nativeHits: boolean[] = [];
  const setCapture = vi.spyOn(map, "setPointerCapture");
  pane.addEventListener("pointerdown", (event) => {
    nativeHits.push(event.isTrusted && event.composedPath().includes(handle));
    if (invalidated === "clip") {
      // CSSOM changes the hit geometry without a host attribute mutation.
      sheet.insertRule("#canvas-pane { clip-path: inset(0 45% 0 0); }", sheet.cssRules.length);
    } else {
      canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== "publish") };
    }
  }, { capture: true, once: true });
  await commands.pointerPath([{ ...down, down: true }, end, { ...end, up: true }]);
  const captures = setCapture.mock.calls;
  setCapture.mockRestore();
  await settle(canvas);
  expect(nativeHits).toEqual([true]);
  expect(captures).toEqual([]);
  expect(requests).toEqual([]);
  expect(canvas.layout.find(({ nodeId }) => nodeId === "publish")).toEqual({ nodeId: "publish", x: 135, y: 35 });
}

async function assertSingleAxisDrag(dx: number, dy: number, next: { x: number; y: number }): Promise<void> {
  const { canvas, requests } = await arranging();
  const down = elementCenter(moveHandle(canvas, "publish"));
  const end = { x: down.x + dx, y: down.y + dy };
  await commands.pointerPath([{ ...down, down: true }, end, { ...end, up: true }]);
  await settle(canvas);
  expect(requests).toEqual([presentationRequest(position, { nodeId: "publish", position: next })]);
  expect(displayedOrigin(canvas, "publish")).toEqual([288, 94]);
}

async function assertNonPanningPointerInputs(): Promise<void> {
  const { canvas, requests } = await arranging();
  const map = mapOf(canvas);
  const bounds = map.getBoundingClientRect();
  const origin = { x: bounds.right - 8, y: bounds.bottom - 55 };
  expect(canvas.shadowRoot?.elementFromPoint(origin.x, origin.y), "the stationary gesture starts on the painted map background").toBe(map);
  let pointerId = -1;
  const down: boolean[] = [];
  const released: boolean[] = [];
  map.addEventListener("pointerdown", (event) => {
    pointerId = event.pointerId;
    down.push(event.isTrusted && event.isPrimary && event.composedPath()[0] === map);
  }, { once: true });
  map.addEventListener("pointerup", (event) => {
    released.push(event.isTrusted && event.pointerId === pointerId && map.hasPointerCapture(pointerId));
  }, { capture: true, once: true });
  await commands.pointerPath([{ ...origin, down: true }]);
  expect(down).toEqual([true]);
  expect(map.hasPointerCapture(pointerId), "the trusted stationary press acquires native pointer capture").toBe(true);
  await commands.pointerPath([{ ...origin, up: true }]);
  expect(released).toEqual([true]);
  expect(map.hasPointerCapture(pointerId)).toBe(false);
  expect(requests, "releasing the captured primary press at the same origin emits no presentation request").toEqual([]);

  let rightPointerId = -1;
  const rightDown: boolean[] = [];
  map.addEventListener("pointerdown", (event) => {
    rightPointerId = event.pointerId;
    rightDown.push(event.isTrusted && event.button === 2 && event.composedPath()[0] === map);
  }, { once: true });
  await commands.pointerPath([{ ...origin, down: true, button: "right" }]);
  expect(rightDown).toEqual([true]);
  expect(map.hasPointerCapture(rightPointerId), "a trusted right press on the same background cannot acquire capture").toBe(false);
  await commands.pointerPath([{ x: origin.x - 32, y: origin.y + 24, up: true, button: "right" }]);
  await settle(canvas);
  expect(displayedOrigin(canvas, "publish")).toEqual([288, 94]);
  expect(requests).toEqual([]);
}

async function assertSeparateHandleCoverage(cover: "pane clip" | "later card"): Promise<void> {
  const { canvas, sheet, requests } = await arranging();
  if (cover === "pane clip") {
    sheet.insertRule("#canvas-pane { inline-size: 480px; }", sheet.cssRules.length);
  } else {
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === "revise" ? { ...entry, x: 231 } : entry);
  }
  await settle(canvas);
  const handle = moveHandle(canvas, "publish");
  const publish = action(canvas, "publish");
  publish.focus({ preventScroll: true });
  expect(active()).toBe(publish);
  expect(getComputedStyle(handle).visibility).toBe("hidden");
  const bounds = handle.getBoundingClientRect();
  expect(canvas.shadowRoot?.elementFromPoint(bounds.left + 2, bounds.top + 2)).not.toBe(handle);
  expect(requests).toEqual([]);
}

async function assertMoveHandleFocusInsetCoverage(): Promise<number> {
  const fixture = await arranging();
  const { canvas, pane, sheet, requests } = fixture;
  canvas.viewport = initialViewport;
  canvas.selectedNodeId = "review";
  canvas.layout = [{ nodeId: "review", x: 330, y: 100 }, { nodeId: "publish", x: 80, y: 100 }];
  await settle(canvas);
  const review = action(canvas, "review");
  const publish = action(canvas, "publish");
  const publishHandle = moveHandle(canvas, "publish");
  const reviewObject = getNode(canvas, "review")?.closest("foreignObject");
  const publishObject = getNode(canvas, "publish")?.closest("foreignObject");
  const marker = reviewObject?.nextElementSibling;
  if (!(marker instanceof SVGRectElement) || publishObject == null) throw new Error("The fixture needs both painted cards and the focus bounds");
  const button = review.getBoundingClientRect();
  const outline = marker.getBoundingClientRect();
  const gap = (button.left - outline.left) / 2;
  expect(gap).toBeGreaterThan(0);
  review.focus({ preventScroll: true });
  expect(active()).toBe(review);
  const graph = canvas.graph;
  const layout = [
    { nodeId: "review", x: 330, y: 100 },
    { nodeId: "publish", x: 80 + outline.left + gap - publishHandle.getBoundingClientRect().right, y: 100 },
  ];
  const clipLeft = outline.left - pane.getBoundingClientRect().left - 1;
  const clipRule = sheet.insertRule(`#canvas-pane { clip-path: inset(0 0 0 ${String(clipLeft)}px); }`, sheet.cssRules.length);
  canvas.layout = layout;
  await settle(canvas);
  expect(getComputedStyle(publishHandle).visibility).toBe("hidden");
  expect(active()).toBe(review);
  expect(await axButtons()).toContain("Initial review");
  expect(requests).toEqual([]);

  sheet.deleteRule(clipRule);
  await expect.poll(() => publishHandle.hasAttribute("data-ready")).toBe(true);
  const handle = publishHandle.getBoundingClientRect();
  expect(publishObject.getBoundingClientRect().right).toBeLessThan(outline.left);
  expect(handle.right).toBeGreaterThan(outline.left);
  expect(handle.right).toBeLessThan(button.left);
  expect(publishHandle.hasAttribute("data-ready")).toBe(true);
  expect(canvas.shadowRoot?.elementFromPoint(outline.left + gap / 2, handle.top + handle.height / 2)).toBe(publishHandle);
  expect(active(), "a ready later Move handle covering only the focus inset recovers to Publish").toBe(publish);
  expect(await axButtons()).not.toContain("Initial review");
  expect(requests).toEqual([]);
  expect([pane.scrollLeft, pane.scrollTop]).toEqual([0, 0]);
  expect(await reachableCanvasControls(fixture)).not.toContain(review);
  await click(review);
  expect(requests, "the covered step cannot activate even away from the handle's paint").toEqual([]);
  const coveringPaint = squarePaintAlpha(publishHandle);

  await askReveal(canvas, "review");
  await settle(canvas);
  expect(active()).toBe(review);
  expect(await axButtons()).toContain("Initial review");
  expect(publishHandle.hasAttribute("data-ready")).toBe(false);
  expect(canvas.graph).toBe(graph);
  expect(canvas.layout).toBe(layout);
  expect(canvas.selectedNodeId).toBe("review");
  expect([pane.scrollLeft, pane.scrollTop]).toEqual([0, 0]);
  expect(requests).toEqual([]);
  await commands.press("Enter");
  expect(requests).toEqual([selectRequest("review")]);
  return coveringPaint;
}

async function assertMoveStrokeCoverage(edge: "horizontal" | "vertical" | "above" | "corner"): Promise<void> {
  const { canvas, pane, sheet, requests } = await arranging();
  sheet.insertRule("#canvas-frame { transform: scale(1.5, 1.75); transform-origin: left top; }", sheet.cssRules.length);
  sheet.insertRule("#canvas-pane { block-size: 620px; }", sheet.cssRules.length);
  canvas.viewport = initialViewport;
  canvas.selectedNodeId = "review";
  canvas.layout = [{ nodeId: "review", x: 260, y: 100 }, { nodeId: "publish", x: 45, y: 100 }];
  await settle(canvas);
  const review = action(canvas, "review");
  const publish = action(canvas, "publish");
  const handle = moveHandle(canvas, "publish");
  const marker = getNode(canvas, "review")?.closest("foreignObject")?.nextElementSibling;
  const card = getNode(canvas, "publish")?.closest("foreignObject");
  const matrix = mapOf(canvas).getScreenCTM();
  if (!(marker instanceof SVGRectElement) || card == null || matrix === null) throw new Error("The transformed fixture needs both card layers");
  const outline = marker.getBoundingClientRect();
  const before = handle.getBoundingClientRect();
  const stroke = Number.parseFloat(getComputedStyle(handle).strokeWidth) / 2;
  const strokeX = stroke * matrix.a;
  const strokeY = stroke * matrix.d;
  const hit = {
    horizontal: { x: outline.left + strokeX / 10, y: before.top + before.height / 2 },
    vertical: { x: outline.left + 10, y: outline.bottom - strokeY / 10 },
    above: { x: outline.left + 10, y: outline.top + strokeY / 10 },
    corner: { x: outline.right - strokeX / 10, y: outline.bottom - strokeY / 10 },
  }[edge];
  const place = (factor: number) => {
    const target = {
      horizontal: { left: outline.left - before.width - strokeX * factor, top: before.top },
      vertical: { left: outline.left - 8, top: outline.bottom + strokeY * factor },
      above: { left: outline.left - 8, top: outline.top - before.height - strokeY * factor },
      corner: { left: outline.right + strokeX * factor, top: outline.bottom + strokeY * factor },
    }[edge];
    canvas.layout = [
      { nodeId: "review", x: 260, y: 100 },
      { nodeId: "publish", x: 45 + (target.left - before.left) / matrix.a, y: 100 + (target.top - before.top) / matrix.d },
    ];
  };
  review.focus({ preventScroll: true });
  expect(active()).toBe(review);

  place(1.5);
  await settle(canvas);
  expect(handle.hasAttribute("data-ready")).toBe(true);
  expect(canvas.shadowRoot?.elementFromPoint(hit.x, hit.y)).not.toBe(handle);
  expect(active()).toBe(review);

  place(0.8);
  await settle(canvas);
  const fill = handle.getBoundingClientRect();
  const cardBounds = card.getBoundingClientRect();
  const gaps = {
    horizontal: [outline.left - fill.right, outline.left - cardBounds.right],
    vertical: [fill.top - outline.bottom, cardBounds.top - outline.bottom],
    above: [outline.top - fill.bottom, outline.left - cardBounds.right],
    corner: [fill.left - outline.right, fill.top - outline.bottom, cardBounds.top - outline.bottom],
  }[edge];
  expect(gaps.every((gap) => gap > 0)).toBe(true);
  expect(handle.hasAttribute("data-ready")).toBe(true);
  expect(canvas.shadowRoot?.elementFromPoint(hit.x, hit.y)).toBe(handle);
  expect(active(), "the browser-painted SVG stroke alone covers the focus inset").toBe(publish);
  expect(await axButtons()).not.toContain("Initial review");
  expect([pane.scrollLeft, pane.scrollTop]).toEqual([0, 0]);
  expect(requests).toEqual([]);
}

async function assertPanelCoverageRecovery(): Promise<void> {
  const { canvas, requests } = await arranging();
  const publish = action(canvas, "publish");
  const face = getNode(canvas, "publish")?.parentElement;
  expect(face?.inert).toBe(false);
  await openCommands(canvas);
  await expect.poll(() => face?.inert).toBe(true);
  const summary = canvas.shadowRoot?.querySelector("summary");
  summary?.focus({ preventScroll: true });
  await commands.press("Enter");
  await expect.poll(() => face?.inert).toBe(false);
  publish.focus({ preventScroll: true });
  expect(active()).toBe(publish);
  expect(action(canvas, "publish")).toBe(publish);
  expect(requests).toEqual([]);
}

async function assertStaleFrameAtPointerRelease(change: "view" | "scroll"): Promise<void> {
  const fixture = await arranging();
  const { canvas, requests, pane, sheet } = fixture;
  sheet.insertRule("#canvas-pane { block-size: 330px; }", sheet.cssRules.length);
  await settle(canvas);
  const { end } = await previewMove(fixture);
  pane.addEventListener("pointerup", () => {
    if (change === "view") canvas.viewport = { ...canvas.viewport };
    else pane.scrollTop = 28;
  }, { capture: true, once: true });
  await commands.pointerPath([{ ...end, up: true }]);
  await settle(canvas);
  expect(requests).toEqual([]);
  expect(displayedOrigin(canvas, "publish")).toEqual([288, 94]);
}

async function assertConstrainedFit(axis: "width" | "height"): Promise<void> {
  const { canvas, requests, sheet } = await arranging();
  sheet.insertRule(`${tag} { ${axis === "width" ? "inline-size: 155px" : "block-size: 155px"}; }`, sheet.cssRules.length);
  const view = canvas.viewport;
  await settle(canvas);
  const fit = measuredDockButton(canvas, "fit");
  expect(fit.disabled).toBe(true);
  await click(fit);
  await settle(canvas);
  expect(requests).toEqual([]);
  expect(canvas.viewport).toBe(view);
  expect(active()).not.toBe(fit);
}

async function assertVerticallyLimitedFit(): Promise<void> {
  const { canvas, pane, sheet, requests } = await arranging();
  sheet.insertRule(`#canvas-frame, ${tag} { block-size: 460px; }`, sheet.cssRules.length);
  canvas.mode = "read-only";
  canvas.layout = [
    { nodeId: "review", x: 25, y: -300 },
    { nodeId: "publish", x: 30, y: 0 },
    { nodeId: "revise", x: 40, y: 325 },
  ];
  const graph = canvas.graph;
  const layout = canvas.layout;
  pane.addEventListener(viewport, (event) => {
    canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
  });
  await settle(canvas);
  measuredDockButton(canvas, "fit").focus({ preventScroll: true });
  await commands.press("Enter");
  await settle(canvas);
  const fitted = lastViewport(requests);
  expect(fitted.scale).toBeLessThan(1);
  const bounds = mapOf(canvas).getBoundingClientRect();
  const cards = [...mapOf(canvas).querySelectorAll("foreignObject")].map((face) => face.getBoundingClientRect());
  for (const card of cards) {
    expect(card.left).toBeGreaterThan(bounds.left);
    expect(card.top).toBeGreaterThan(bounds.top);
    expect(card.right).toBeLessThan(bounds.right);
    expect(card.bottom).toBeLessThan(bounds.bottom);
  }
  const left = Math.min(...cards.map((card) => card.left));
  const right = Math.max(...cards.map((card) => card.right));
  expect((left + right) / 2).toBeCloseTo((bounds.left + bounds.right) / 2, 1);
  expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
  expect(canvas.graph).toBe(graph);
  expect(canvas.layout).toBe(layout);
}

async function assertUnpositionedNumericMove(): Promise<void> {
  const { canvas, requests } = await arranging();
  canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "publish");
  await settle(canvas);
  const { picker } = revealControls(canvas);
  picker.value = "publish";
  picker.dispatchEvent(new Event("change", { bubbles: true }));
  await settle(canvas);
  await openCommands(canvas);
  expect(commandButton(canvas, "Move step").disabled).toBe(true);
  expect(mapOf(canvas).querySelector('.move-handle[data-node-id="publish"]')).toBeNull();
  const fields = [...canvas.shadowRoot?.querySelectorAll<HTMLInputElement>("form input") ?? []];
  expect(fields.map(({ disabled, value }) => ({ disabled, value }))).toEqual([
    { disabled: true, value: "" }, { disabled: true, value: "" },
  ]);
  expect(requests).toEqual([]);
}

async function assertStaleModeAtFormSubmit(): Promise<void> {
  const { canvas, pane, requests } = await arranging();
  const supplied = canvas.layout;
  await openCommands(canvas);
  const form = canvas.shadowRoot?.querySelector("form");
  const x = form?.querySelector<HTMLInputElement>('input[name="x"]');
  if (form === null || form === undefined || x === null || x === undefined) throw new Error("The move form is missing");
  x.value = "140";
  form.addEventListener("submit", () => { canvas.mode = "read-only"; }, { capture: true, once: true });
  commandButton(canvas, "Move step").focus({ preventScroll: true });
  await commands.press("Enter");
  await settle(canvas);
  expect(canvas.mode).toBe("read-only");
  expect(canvas.layout).toBe(supplied);
  expect(action(canvas, "review")).toBe(active());
  expect([pane.scrollLeft, pane.scrollTop]).toEqual([0, 0]);
  expect(requests).toEqual([]);
}

async function assertStaleNamedPositionInput(): Promise<void> {
  const { canvas, requests } = await arranging();
  const supplied = canvas.layout;
  const { picker } = revealControls(canvas);
  picker.value = "publish";
  picker.dispatchEvent(new Event("change", { bubbles: true }));
  await settle(canvas);
  await openCommands(canvas);
  const move = commandButton(canvas, "Move step");
  const form = move.form;
  const x = form?.querySelector<HTMLInputElement>('input[name="x"]');
  const y = form?.querySelector<HTMLInputElement>('input[name="y"]');
  if (form === null || x === null || x === undefined || y === null || y === undefined) throw new Error("The move form is missing");
  x.value = "";
  y.value = "35";
  form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
  x.value = "136";
  y.value = "";
  form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
  expect(requests).toEqual([]);
  expect([x.value, y.value]).toEqual(["135", "35"]);

  x.value = "136";
  form.addEventListener("submit", () => {
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== "publish") };
  }, { capture: true, once: true });
  move.focus({ preventScroll: true });
  await commands.press("Enter");
  await settle(canvas);
  expect(canvas.layout).toBe(supplied);
  expect(form.isConnected).toBe(false);
  expect(picker.value).toBe("review");
  expect(requests, "the removed Move step subject cannot submit coordinates for another step").toEqual([]);
}

async function assertOverflowingZoom(): Promise<void> {
  const { canvas, requests } = await arranging();
  const supplied = { x: Number.MAX_VALUE, y: 0, scale: 1 };
  canvas.viewport = supplied;
  await settle(canvas);
  await openCommands(canvas);
  const button = commandButton(canvas, "Zoom in");
  button.focus({ preventScroll: true });
  await commands.press("Enter");
  await settle(canvas);
  expect(requests).toEqual([]);
  expect(canvas.viewport).toBe(supplied);
  expect(active()).toBe(button);
}

async function assertNarrowFitWithSelfLoop(): Promise<void> {
  const { canvas, pane, sheet, requests } = await arranging();
  const review = initialGraph.nodes[0];
  if (review === undefined) throw new Error("The fixture needs its initial review step");
  canvas.mode = "read-only";
  canvas.graph = {
    nodes: [review],
    connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "review" }],
  };
  canvas.layout = [{ nodeId: "review", x: 25, y: 35 }];
  const graph = canvas.graph;
  const layout = canvas.layout;
  pane.addEventListener(viewport, (event) => {
    canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
  }, { once: true });
  await settle(canvas);
  const map = mapOf(canvas);
  const { button, object, outline } = fitWitness(canvas, "review");
  const actualInlinePaint = () => {
    const { edge, arrow } = measuredDirectionalRoute(canvas);
    const route = edge.getBBox();
    const tip = arrow.getBBox();
    const focus = outline.getBBox();
    const face = object.getBBox();
    const stroke = Number.parseFloat(getComputedStyle(edge).strokeWidth) / 2;
    return {
      left: Math.min(face.x, focus.x, route.x - stroke, tip.x),
      right: Math.max(face.x + face.width, focus.x + focus.width, route.x + route.width + stroke, tip.x + tip.width),
    };
  };
  const measured = object.getBBox();
  const before = actualInlinePaint();
  // Fit the painted curve and native outline in space smaller than the old half-card-height estimate.
  const width = Math.ceil(before.right - before.left + 3);
  expect(width).toBeGreaterThan(before.right - before.left);
  expect(width).toBeLessThan(measured.width + measured.height / 2);
  resizeCanvas(sheet, width, 640);
  await settle(canvas);
  expect(map.clientWidth).toBe(width);
  const fit = measuredDockButton(canvas, "fit");
  expect(fit.disabled, "the actual painted self-loop and full native outline fit the measured map").toBe(false);
  await keyboardActivate(fit);
  await settle(canvas);
  const fitted = lastViewport(requests);
  const routed = measuredDirectionalRoute(canvas).edge.getBBox();
  expect(routed.x).toBeGreaterThan(0);
  expect(routed.x + routed.width).toBeLessThan(map.clientWidth);
  const after = actualInlinePaint();
  expect(after.left).toBeGreaterThan(0);
  expect(after.right).toBeLessThan(map.clientWidth);
  expect((after.left + after.right) / 2).toBeCloseTo(map.clientWidth / 2, 1);
  expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
  expect(canvas.viewport).toEqual(fitted);
  expect(canvas.graph).toBe(graph);
  expect(canvas.layout).toBe(layout);
  button.focus({ preventScroll: true });
  expect(active()).toBe(button);
}

async function assertReleasedBeforeFrame(canvas: OcelleWorkflowCanvas, map: SVGSVGElement, pointerId: number): Promise<void> {
  await canvas.updateComplete;
  expect(map.hasPointerCapture(pointerId)).toBe(false);
}

async function assertSharedCommandSurvivesModeSwitch(fixture: Fixture, scroll: readonly number[]): Promise<void> {
  const { canvas, pane, requests } = fixture;
  await openCommands(canvas);
  const shared = commandButton(canvas, "Pan left");
  shared.focus({ preventScroll: true });
  expect(canvas.shadowRoot?.querySelector("form")).toBeNull();
  canvas.mode = "author";
  await settle(canvas);
  canvas.mode = "read-only";
  await settle(canvas);
  expect(active()).toBe(shared);
  expect(canvas.shadowRoot?.querySelector("form")).toBeNull();
  expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  expect(requests).toEqual([]);
}

async function assertStationaryCancellation(cause: "viewport" | "graph" | "width" | "height" | "transform"): Promise<void> {
  const fixture = await arranging();
  const { canvas, pane, sheet, requests } = fixture;
  sheet.insertRule("#canvas-pane { block-size: 330px; }", sheet.cssRules.length);
  await settle(canvas);
  const { end, map, pointerId } = await previewMove(fixture);
  if (cause === "viewport") canvas.viewport = { ...canvas.viewport };
  if (cause === "graph") canvas.graph = { ...canvas.graph };
  if (cause === "width") sheet.insertRule(`${tag} { inline-size: 690px; }`, sheet.cssRules.length);
  if (cause === "height") sheet.insertRule(`${tag} { block-size: 408px; }`, sheet.cssRules.length);
  if (cause === "transform") sheet.insertRule("#canvas-frame { transform: translateX(3px); }", sheet.cssRules.length);
  const supplied = { graph: canvas.graph, layout: canvas.layout, viewport: canvas.viewport };
  await expect.poll(() => displayedOrigin(canvas, "publish")).toEqual([288, 94]);
  expect(map.hasPointerCapture(pointerId)).toBe(false);
  alignedIncidents(canvas);
  expect(pane.scrollTop).toBe(0);
  expect(requests).toEqual([]);
  await commands.pointerPath([{ ...end, up: true }]);
  await settle(canvas);
  expect(requests).toEqual([]);
  expect(canvas.graph).toBe(supplied.graph);
  expect(canvas.layout).toBe(supplied.layout);
  expect(canvas.viewport).toBe(supplied.viewport);
}

async function oneCardReadOnly(): Promise<Fixture> {
  const fixture = await mount(true);
  const { canvas } = fixture;
  canvas.mode = "read-only";
  canvas.graph = { nodes: namedSteps.filter(({ id }) => id === "publish"), connections: [] };
  canvas.layout = [{ nodeId: "publish", x: 20, y: 20 }];
  await document.fonts.ready;
  await settle(canvas);
  return fixture;
}

function fitWitness(canvas: OcelleWorkflowCanvas, id: string) {
  const button = action(canvas, id);
  const object = getNode(canvas, id)?.closest("foreignObject");
  const outline = object?.nextElementSibling;
  if (!(object instanceof SVGForeignObjectElement) || !(outline instanceof SVGRectElement)) {
    throw new Error("The measured workflow card and its native focus bounds are missing");
  }
  return { button, object, outline };
}

async function nativeFitState(fit: HTMLButtonElement) {
  const computed = (await commands.axStates("workflow-canvas-host", "subtree"))
    .find(({ role, name }) => role === "button" && name === "Fit");
  return { native: fit.disabled, accessibility: computed === undefined ? "absent" : computed.disabled ?? false };
}

describe("workflow canvas zoom and fit dock in process", () => {
  it.each(["ltr", "rtl"] as const)("pins a one-card dock to the lower inline-start in %s without relationships", async (direction) => {
    const { canvas, sheet } = await oneCardReadOnly();
    canvas.dir = direction;
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    expect(await axTreeNamedGroup("Zoom and fit")).toBe(true);
    expect(mapOf(canvas).querySelectorAll("foreignObject")).toHaveLength(1);
    expect(mapOf(canvas).querySelectorAll("path.edge")).toHaveLength(0);
    const group = measuredDockButton(canvas, "fit").closest('[role="group"]');
    expect(group?.getAttribute("aria-label")).toBe("Zoom and fit");
    if (group === null) throw new Error("The native Fit command needs its dock group");
    const dock = group.getBoundingClientRect();
    const frame = canvas.getBoundingClientRect();
    const map = mapOf(canvas).getBoundingClientRect();
    expect(getComputedStyle(group).direction).toBe(direction);
    expect(dock.top).toBeGreaterThanOrEqual(map.bottom);
    expect(dock.bottom).toBeLessThanOrEqual(frame.bottom);
    expect(dock.left).toBeGreaterThanOrEqual(frame.left);
    expect(dock.right).toBeLessThanOrEqual(frame.right);
    const leadingGap = direction === "ltr" ? dock.left - frame.left : frame.right - dock.right;
    expect(leadingGap, "the rendered group occupies the lower inline-start edge").toBeLessThan(frame.width / 4);
  });


  it("fits the full painted self-loop and native outline in a narrow map", async () => {
    await assertNarrowFitWithSelfLoop();
    expect(await axButtons()).toContain("Initial review");
  });

  it("disables Fit when only the enlarged native outline is too wide", async () => {
    const { canvas, pane, sheet, requests } = await oneCardReadOnly();
    const fit = measuredDockButton(canvas, "fit");
    const { button, object, outline } = fitWitness(canvas, "publish");
    const { graph, layout, viewport: supplied } = canvas;
    resizeCanvas(sheet, 220, 640);
    sheet.insertRule(`${tag} { --ocelle-focus-offset: 40px; }`, sheet.cssRules.length);
    await settle(canvas);
    const map = mapOf(canvas).getBoundingClientRect();
    const card = object.getBoundingClientRect();
    const indicator = outline.getBoundingClientRect();
    expect(card.left).toBeGreaterThan(map.left);
    expect(card.right).toBeLessThan(map.right);
    expect(indicator.width, "the native focus outline cannot fit the entire usable map width").toBeGreaterThan(map.width);
    expect(indicator.height).toBeLessThan(map.height);
    expect(getComputedStyle(button).getPropertyValue("--ocelle-focus-offset").trim()).toBe("40px");
    const fitPoint = point(fit);
    expect(canvas.shadowRoot?.elementFromPoint(fitPoint.x, fitPoint.y)).toBe(fit);
    const unavailable = await nativeFitState(fit);
    await click(fit);
    await settle(canvas);
    expect({ ...unavailable, requests }, "Fit stays natively and accessibly unavailable and emits no request")
      .toEqual({ native: true, accessibility: true, requests: [] });
    expect(canvas.viewport).toBe(supplied);

    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    expect(await nativeFitState(fit)).toEqual({ native: false, accessibility: false });
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(supplied);
    pane.addEventListener(viewport, (event) => {
      canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
    }, { once: true });
    await keyboardActivate(fit);
    await settle(canvas);
    const fitted = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
    expect(canvas.viewport).toEqual(fitted);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    const widened = mapOf(canvas).getBoundingClientRect();
    const bounds = outline.getBoundingClientRect();
    expect(bounds.left).toBeGreaterThan(widened.left);
    expect(bounds.right).toBeLessThan(widened.right);
    expect(bounds.top).toBeGreaterThan(widened.top);
    expect(bounds.bottom).toBeLessThan(widened.bottom);
    await commands.press("Tab");
    button.focus({ preventScroll: true });
    expect(active()).toBe(button);
    expect(button.matches(":focus-visible")).toBe(true);
    expect(getComputedStyle(button).outlineOffset).toBe("40px");
    expect(await axButtons()).toContain("Publish");
  });

  it("disables Fit with no panel-free destination and re-enables it when the panel closes", async () => {
    const { canvas, pane, sheet, requests } = await oneCardReadOnly();
    const fit = measuredDockButton(canvas, "fit");
    const { object, outline } = fitWitness(canvas, "publish");
    const { graph, layout, viewport: supplied } = canvas;
    const map = mapOf(canvas);
    const width = 260;
    resizeCanvas(sheet, width, 640);
    await settle(canvas);
    await openCommands(canvas);
    const details = canvas.shadowRoot?.querySelector("details");
    const panel = details?.querySelector(".command-panel");
    const summary = details?.querySelector("summary");
    if (panel == null || summary == null) throw new Error("The native command panel is missing");
    const tall = map.getBoundingClientRect();
    const intrusion = panel.getBoundingClientRect().bottom - tall.top;
    expect(intrusion).toBeGreaterThan(32);
    const reserved = canvas.getBoundingClientRect().height - tall.height;
    const cardHeight = Math.max(object.getBoundingClientRect().height, outline.getBoundingClientRect().height);
    await commands.press("Enter");
    await settle(canvas);
    resizeCanvas(sheet, width, Math.ceil(reserved + cardHeight + intrusion / 2));
    await settle(canvas);
    expect(details?.open).toBe(false);
    const closedMapHeight = map.getBoundingClientRect().height;
    expect(closedMapHeight, `the closed map holds its ${String(cardHeight)}px outline after reserving ${String(reserved)}px`)
      .toBeGreaterThan(cardHeight);
    expect(await nativeFitState(fit), `Fit should be enabled in the closed ${String(map.clientWidth)} × ${String(closedMapHeight)}px map with a ${String(object.getBoundingClientRect().height)}px face`)
      .toEqual({ native: false, accessibility: false });
    await openCommands(canvas);

    const showing = details?.querySelector(".command-panel")?.getBoundingClientRect();
    if (showing === undefined) throw new Error("The native command panel is closed");
    const bounds = map.getBoundingClientRect();
    const card = outline.getBoundingClientRect();
    expect(card.width).toBeLessThan(bounds.width);
    expect(card.height).toBeLessThan(bounds.height);
    // An outline must clear at least one side of the panel while the entire face stays inside the map.
    const sideRoom = Math.max(showing.left - bounds.left, bounds.right - showing.right);
    const depthFromOutlineTop = Math.max(card.bottom, object.getBoundingClientRect().bottom) - card.top;
    expect(sideRoom, "there is no outline-width lane beside the measured command panel").toBeLessThan(card.width);
    expect(showing.top - bounds.top, "the native outline cannot fit above the panel").toBeLessThan(card.height);
    expect(bounds.bottom - showing.bottom, "clearing the panel below would push part of the face beyond the map")
      .toBeLessThan(depthFromOutlineTop);
    const fitPoint = point(fit);
    expect(canvas.shadowRoot?.elementFromPoint(fitPoint.x, fitPoint.y)).toBe(fit);
    const unavailable = await nativeFitState(fit);
    await click(fit);
    await settle(canvas);
    expect({ ...unavailable, requests }, "the open command panel makes Fit unavailable and silent")
      .toEqual({ native: true, accessibility: true, requests: [] });

    summary.focus({ preventScroll: true });
    await commands.press("Enter");
    await settle(canvas);
    expect(details?.open).toBe(false);
    expect(await nativeFitState(fit)).toEqual({ native: false, accessibility: false });
    expect(canvas.viewport).toBe(supplied);
    pane.addEventListener(viewport, (event) => {
      canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
    }, { once: true });
    await keyboardActivate(fit);
    await settle(canvas);
    const fitted = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
    expect(canvas.viewport).toEqual(fitted);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(active()).toBe(fit);
    expect(await axButtons()).toContain("Publish");
  });

  it.each(unavailableFitCases)("reaches disabled native Fit with %s", async (reason) => {
    const { canvas } = await unavailableFitFixture(reason);
    expect(dockButton(canvas, "fit")?.disabled ?? "absent", "the rendered native Fit button is disabled").toBe(true);
  });

  it.each(unavailableFitCases)("reaches disabled computed Fit accessibility with %s", async (reason) => {
    await unavailableFitFixture(reason);
    const fit = (await commands.axStates("workflow-canvas-host", "subtree"))
      .find(({ role, name }) => role === "button" && /^Fit(?: graph)?$/.test(name));
    expect(fit === undefined ? "absent" : fit.disabled ?? false, "the computed named Fit node is disabled").toBe(true);
  });

  it.each(unavailableFitCases)("keeps unavailable Fit visible, silent and out of sequential Tab with %s", async (reason) => {
    const fixture = await unavailableFitFixture(reason);
    const { canvas, requests } = fixture;
    const fit = dockButton(canvas, "fit");
    const visible = fit?.checkVisibility() ?? "absent";
    const tabbable = (await reachableCanvasControls(fixture)).some((control) => control === fit);
    if (fit !== null) await click(fit);
    expect(requests, "a native pointer press on unavailable Fit emits no viewport request").toEqual([]);
    expect({ visible, tabbable }, "the unavailable native Fit is visible and outside sequential Tab")
      .toEqual({ visible: true, tabbable: false });
  });

  it.each(["author", "read-only"] as const)("keeps the named zoom controls together at narrow width in %s mode", async (mode) => {
    const fixture = await unavailableFitFixture("empty", mode);
    const { canvas } = fixture;
    const group = (await commands.axTree("workflow-canvas-host", "subtree"))
      .find(({ role, name }) => role === "group" && name === "Zoom and fit");
    expect(group, "the dock has one computed Zoom and fit group").toEqual({ role: "group", name: "Zoom and fit" });
    const groupSelector = "[role=group], fieldset";
    const nativeGroup = dockButton(canvas, "fit")?.closest(groupSelector);
    const outButton = measuredDockButton(canvas, "out");
    const fitButton = measuredDockButton(canvas, "fit");
    const inButton = measuredDockButton(canvas, "in");
    expect([outButton, fitButton, inButton].map((button) => button.closest(groupSelector)))
      .toEqual([nativeGroup, nativeGroup, nativeGroup]);
    const names = await axButtons();
    expect(names.filter((name) => ["Zoom out", "Fit", "Zoom in"].includes(name))).toEqual(["Zoom out", "Fit", "Zoom in"]);
    const frame = canvas.getBoundingClientRect();
    const map = mapOf(canvas).getBoundingClientRect();
    const out = outButton.getBoundingClientRect();
    const fit = fitButton.getBoundingClientRect();
    const zoom = inButton.getBoundingClientRect();
    for (const bounds of [out, fit, zoom]) {
      expect(bounds.left).toBeGreaterThanOrEqual(frame.left);
      expect(bounds.right).toBeLessThanOrEqual(frame.right);
      expect(bounds.top, "the dock reserves measured map space").toBeGreaterThanOrEqual(map.bottom);
      expect(bounds.bottom).toBeLessThanOrEqual(frame.bottom);
    }
    expect(out.left - frame.left).toBeLessThan(frame.width / 4);
    expect(out.right).toBeLessThanOrEqual(fit.left);
    expect(fit.right).toBeLessThanOrEqual(zoom.left);
  });

  it.each(["author", "read-only"] as const)("delivers exact dock zoom requests with full native targets in %s mode", async (mode) => {
    const { canvas, sheet, requests } = await arranging();
    canvas.mode = mode;
    sheet.insertRule(`${tag} { --ocelle-target-min: 48px; }`, sheet.cssRules.length);
    await settle(canvas);
    const map = mapOf(canvas);
    const supplied = canvas.viewport;
    const center = { x: map.clientWidth / 2, y: map.clientHeight / 2 };
    const out = measuredDockButton(canvas, "out");
    const zoom = measuredDockButton(canvas, "in");
    for (const button of [out, zoom]) {
      const area = button.getBoundingClientRect();
      expect(area.width).toBeGreaterThanOrEqual(48);
      expect(area.height).toBeGreaterThanOrEqual(48);
      expect(canvas.shadowRoot?.elementFromPoint(area.right - 2, area.bottom - 2)).toBe(button);
    }
    const outArea = out.getBoundingClientRect();
    await commands.pointerPath([{ x: outArea.right - 2, y: outArea.bottom - 2, down: true, up: true }]);
    await keyboardActivate(zoom);
    await settle(canvas);
    expect(requests).toEqual([0.8, 1.25].map((factor) => presentationRequest(viewport, {
      viewport: {
        x: center.x - (center.x - supplied.x) * factor,
        y: center.y - (center.y - supplied.y) * factor,
        scale: supplied.scale * factor,
      },
    })));
    expect(canvas.viewport).toBe(supplied);
    expect(active()).toBe(zoom);
    expect(zoom.matches(":focus-visible")).toBe(true);
    const focusStyle = getComputedStyle(zoom);
    expect(focusStyle.outlineStyle).not.toBe("none");
    expect(Number.parseFloat(focusStyle.outlineWidth)).toBeGreaterThan(0);
  });

  it.each(["author", "read-only"] as const)("enables one fitted proposal after a geometry-only resize in %s mode", async (mode) => {
    const { canvas, sheet, pane, requests } = await unavailableFitFixture("insufficient measured room", mode);
    canvas.layout = [
      { nodeId: "review", x: 25, y: 35 },
      { nodeId: "publish", x: 310, y: 160 },
      { nodeId: "revise", x: 540, y: 300 },
    ];
    await settle(canvas);
    const { graph, layout, viewport: supplied } = canvas;
    const before = dockButton(canvas, "fit")?.disabled ?? "absent";
    const map = mapOf(canvas);
    const measuredWidth = map.getBoundingClientRect().width;
    resizeCanvas(sheet, 730, 690);
    await settle(canvas);
    expect(map.getBoundingClientRect().width).toBeGreaterThan(measuredWidth);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(supplied);
    expect(requests).toEqual([]);
    const after = dockButton(canvas, "fit")?.disabled ?? "absent";
    expect({ before, after }, "a geometry-only resize changes Fit from disabled to enabled")
      .toEqual({ before: true, after: false });
    const fit = measuredDockButton(canvas, "fit");

    let accepted: WorkflowCanvasViewport | undefined;
    pane.addEventListener(viewport, (event) => {
      accepted = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
      canvas.viewport = accepted;
    }, { once: true });
    await keyboardActivate(fit);
    await settle(canvas);
    const fitted = lastViewport(requests);
    expect(canvas.viewport).toEqual(fitted);
    expect(active()).toBe(fit);
    expect(accepted).toEqual(fitted);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
    expect(Object.keys(fitted).sort()).toEqual(["scale", "x", "y"]);
    const bounds = map.getBoundingClientRect();
    const footprints = [...map.querySelectorAll("foreignObject, path.edge, .edge-arrow, .move-handle, .outcome-handle")];
    expect(footprints.filter((item) => item.matches("foreignObject"))).toHaveLength(3);
    expect(footprints.filter((item) => item.matches("path.edge, .edge-arrow"))).toHaveLength(4);
    expect(footprints.filter((item) => item.matches(".move-handle, .outcome-handle"))).toHaveLength(mode === "author" ? 6 : 0);
    for (const part of footprints) {
      const area = part.getBoundingClientRect();
      expect(area.left).toBeGreaterThan(bounds.left);
      expect(area.right).toBeLessThan(bounds.right);
      expect(area.top).toBeGreaterThan(bounds.top);
      expect(area.bottom).toBeLessThan(bounds.bottom);
    }
    expect(fit.disabled, "the accepted viewport keeps the resized Fit operable").toBe(false);
  });

  it.each(["accept", "decline"] as const)("retains focused Fit and its independent open disclosure after a host %s", async (response) => {
    const { canvas, pane, requests, sheet } = await arranging();
    resizeCanvas(sheet, 720, 690);
    await settle(canvas);
    await openCommands(canvas);
    const details = canvas.shadowRoot?.querySelector<HTMLDetailsElement>("details.commands");
    expect(details?.open).toBe(true);
    const fit = measuredDockButton(canvas, "fit");
    expect(fit.disabled, "the measured map has room for an initially operable Fit").toBe(false);
    const original = canvas.viewport;
    const before = action(canvas, "review").getBoundingClientRect();
    if (response === "accept") {
      pane.addEventListener(viewport, (event) => {
        canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
      }, { once: true });
    }
    await keyboardActivate(fit);
    await settle(canvas);
    const requested = lastViewport(requests);
    expect({ fit: active() === fit, open: details?.open }, "Fit owns focus and leaves the named command disclosure open")
      .toEqual({ fit: true, open: true });
    expect(requests).toEqual([presentationRequest(viewport, { viewport: requested })]);
    expect(canvas.viewport).toEqual(response === "accept" ? requested : original);
    const after = action(canvas, "review").getBoundingClientRect();
    expect(after.x === before.x && after.y === before.y).toBe(response === "decline");
    expect(fit.matches(":focus-visible")).toBe(true);
  });

  it("keeps a card covered by a later transparent effective hit area out of Tab, accessibility and pointer activation", async () => {
    const coveringPaint = await assertMoveHandleFocusInsetCoverage();
    expect(coveringPaint, "the real pointer-active occlusion uses a transparent hit surface").toBe(0);
  });

  it.each(["move", "wire"] as const)("delivers a trusted %s from the full quiet affordance's pointer hit area", async (kind) => {
    const fixture = await editingFixture();
    const { canvas, requests, sheet } = fixture;
    sheet.insertRule(`${tag} { --ocelle-target-min: 48px; }`, sheet.cssRules.length);
    await settle(canvas);
    const map = mapOf(canvas);
    const hit = kind === "move" ? moveHandle(canvas, "review") : connectionHandles(canvas);
    const region = hit.getBoundingClientRect();
    expect(region.width).toBeGreaterThanOrEqual(48);
    expect(region.height).toBeGreaterThanOrEqual(48);
    for (const x of [region.left + 1, region.right - 1]) {
      for (const y of [region.top + 1, region.bottom - 1]) {
        expect(canvas.shadowRoot?.elementFromPoint(x, y), "the entire measured hit region takes real pointer input").toBe(hit);
      }
    }
    const start = { x: region.right - 2, y: region.top + 2 };
    const end = kind === "move" ? { x: start.x + 30, y: start.y + 38 } : elementCenter(action(canvas, "publish"));
    let pointerId = -1;
    hit.addEventListener("pointerdown", (event) => {
      if (event.isTrusted) pointerId = event.pointerId;
    }, { once: true });
    await commands.pointerPath([{ ...start, down: true }, end]);
    await settle(canvas);
    expect(pointerId).toBeGreaterThanOrEqual(0);
    expect(map.hasPointerCapture(pointerId)).toBe(true);
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual(kind === "move"
      ? [presentationRequest(position, { nodeId: "review", position: { x: 55, y: 58 } })]
      : [connectionRequest("connect", "publish")]);
    expect(squarePaintAlpha(hit), "the effective hit region has no dominant painted square").toBe(0);
    const mark = hit.parentElement?.querySelector(kind === "move" ? ".move-mark" : ".outcome-mark");
    expect(mark).toBeInstanceOf(SVGGraphicsElement);
    if (!(mark instanceof SVGGraphicsElement)) throw new Error("The quiet affordance paint is missing");
    const box = mark.getBoundingClientRect();
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
    expect(box.width).toBeLessThan(region.width);
    expect(box.height).toBeLessThan(region.height);
    expect(getComputedStyle(mark).pointerEvents).toBe("none");
    expect(getComputedStyle(mark).visibility).toBe("visible");
    if (kind === "move") assertCenteredMoveMark(hit, mark);
  });

  it("keeps an open named connection editor while the dock remains independently addressable", async () => {
    const fixture = await editingFixture("publish");
    const { canvas, requests, sheet } = fixture;
    resizeCanvas(sheet, 720, 690);
    await settle(canvas);
    await startNamedEdit(fixture);
    const trigger = commandButton(canvas, "Edit connection");
    const selected = choice(canvas, "outcome", "approved");
    expect(selected.getAttribute("aria-pressed")).toBe("true");
    expect(await axTreeNamedGroup("Zoom and fit"), "the open named editor coexists with the accessible zoom and fit dock").toBe(true);
    const fit = measuredDockButton(canvas, "fit");
    expect(fit.disabled, "the measured map has room for an initially operable Fit").toBe(false);
    await keyboardActivate(fit);
    await settle(canvas);
    const requested = lastViewport(requests);
    expect(active()).toBe(fit);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(choice(canvas, "outcome", "approved")).toBe(selected);
    expect(selected.getAttribute("aria-pressed")).toBe("true");
    expect(requests).toEqual([presentationRequest(viewport, { viewport: requested })]);
    expect(await axTreeNamedGroup("Zoom and fit"), "the live named editor and measured dock have independent accessible groups").toBe(true);
  });

  it("keeps all three dock targets pointer-reachable below a tall connection editor on a short canvas", async () => {
    const { canvas, requests, sheet } = await mount(true);
    resizeCanvas(sheet, 320, 352);
    const sources = Array.from({ length: 10 }, (_, index) => ({
      id: `source-${String(index)}`,
      label: `Review the software delivery requirements and authorize the next step for workspace ${String(index + 1)}`,
      kind: "Approval",
      accountableRole: "Reviewer",
      outcomes: [{ id: "approved", label: "Approved" }],
    }));
    canvas.graph = { nodes: sources, connections: [] };
    canvas.layout = [{ nodeId: "source-0", x: 20, y: 20 }];
    const supplied = canvas.viewport;
    await document.fonts.ready;
    await settle(canvas);
    await openCommands(canvas);
    const trigger = commandButton(canvas, "Edit connection");
    await keyboardActivate(trigger);
    await settle(canvas);

    const editor = canvas.shadowRoot?.querySelector(".connection-editor");
    const panel = editor?.closest(".command-panel");
    if (!(panel instanceof HTMLElement)) throw new Error("The tall native connection editor needs an open command panel");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
    expect(choiceIds(canvas, "source")).toEqual(sources.map(({ id }) => id));
    const first = choice(canvas, "source", "source-0");
    await commands.press("Tab");
    expect(active()).toBe(first);
    expect(first.getAttribute("aria-pressed")).toBe("false");

    const map = mapOf(canvas);
    const factor = 0.8;
    const center = { x: map.clientWidth / 2, y: map.clientHeight / 2 };
    const proposal = { x: center.x - (center.x - supplied.x) * factor,
      y: center.y - (center.y - supplied.y) * factor, scale: supplied.scale * factor };
    const out = measuredDockButton(canvas, "out");
    const fit = measuredDockButton(canvas, "fit");
    const zoom = measuredDockButton(canvas, "in");
    for (const button of [out, fit, zoom]) {
      const area = button.getBoundingClientRect();
      expect(button.checkVisibility({ visibilityProperty: true })).toBe(true);
      expect(area.width).toBeGreaterThan(0);
      expect(area.height).toBeGreaterThan(0);
    }
    const hitTargets = [out, fit, zoom].map((button) => {
      const { x, y } = point(button);
      return canvas.shadowRoot?.elementFromPoint(x, y)?.closest("button") === button;
    });
    const trustedClicks: boolean[] = [];
    out.addEventListener("click", (event) => { trustedClicks.push(event.isTrusted); }, { once: true });
    await click(out);
    await settle(canvas);
    expect({ hitTargets, trustedClicks, requests }, "the open editor leaves all native dock centers exposed to pointer input")
      .toEqual({ hitTargets: [true, true, true], trustedClicks: [true],
        requests: [presentationRequest(viewport, { viewport: proposal })] });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(choice(canvas, "source", "source-0")).toBe(first);
    expect(first.getAttribute("aria-pressed")).toBe("false");
    expect(canvas.viewport).toBe(supplied);
  });

  it("bounds and resizes the open connection panel without inline styles", async () => {
    const fixture = await editingFixture();
    const { canvas, requests, sheet } = fixture;
    resizeCanvas(sheet, 320, 352);
    await document.fonts.ready;
    await settle(canvas);
    await startNamedEdit(fixture);
    const panel = canvas.shadowRoot?.querySelector("details[open] .command-panel");
    if (!(panel instanceof HTMLElement)) throw new Error("The tall native connection editor needs an open command panel");
    const trigger = commandButton(canvas, "Edit connection");
    const selected = choice(canvas, "outcome", "approved");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(selected.getAttribute("aria-pressed")).toBe("true");
    const measure = () => {
      const mapBounds = mapOf(canvas).getBoundingClientRect();
      const bounds = panel.getBoundingClientRect();
      expect(panel.checkVisibility({ visibilityProperty: true })).toBe(true);
      expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
      expect(bounds.height).toBeGreaterThan(0);
      expect(bounds.bottom, "the open command panel ends before the dock").toBeLessThanOrEqual(mapBounds.bottom + 1);
      return { panelHeight: bounds.height, mapHeight: mapBounds.height };
    };
    const before = measure();
    resizeCanvas(sheet, 320, 300);
    await settle(canvas);
    const after = measure();
    expect(after.mapHeight).toBeLessThan(before.mapHeight);
    expect(after.panelHeight, "the same open panel follows the live map on resize").toBeLessThan(before.panelHeight);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(choice(canvas, "outcome", "approved")).toBe(selected);
    expect(selected.getAttribute("aria-pressed")).toBe("true");
    expect(requests).toEqual([]);

    const inline = [...canvas.shadowRoot?.querySelectorAll("[style], style") ?? []];
    expect(inline, "the rendered canvas writes no inline styles").toEqual([]);
  });

  it("keeps the dock accessible while a narrow open command panel covers a formerly operable action", async () => {
    const fixture = await mount(true);
    const { canvas, pane, sheet, requests } = fixture;
    resizeCanvas(sheet, 430, 640);
    canvas.mode = "read-only";
    canvas.graph = { nodes: namedSteps.filter(({ id }) => id === "publish"), connections: [] };
    canvas.layout = [{ nodeId: "publish", x: 190, y: 16 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    publish.focus({ preventScroll: true });
    expect(active()).toBe(publish);
    const details = canvas.shadowRoot?.querySelector<HTMLDetailsElement>("details.commands");
    expect(details).toBeInstanceOf(HTMLDetailsElement);
    if (details === undefined || details === null) throw new Error("The native command disclosure is missing");
    details.open = true;
    await settle(canvas);
    const panel = details.querySelector(".command-panel");
    const { x, y } = elementCenter(publish);
    const hit = canvas.shadowRoot?.elementFromPoint(x, y);
    expect(panel?.contains(hit ?? null), "the panel actually covers the action's pointer activation point").toBe(true);
    expect(await axButtons()).not.toContain("Publish");
    const recovered = revealControls(canvas).picker;
    expect(active(), "the covered action hands focus to the visible named navigator before any new input").toBe(recovered);
    expect(await reachableCanvasControls(fixture)).not.toContain(publish);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual([0, 0]);
    expect(requests).toEqual([]);
    await click(publish);
    expect(requests).toEqual([]);
    expect(recovered.checkVisibility()).toBe(true);
    expect(await axTreeNamedGroup("Zoom and fit"), "the visible named dock remains exposed beside the command panel").toBe(true);
  });

  it("reveals a clipped read-only action through the independent navigator and a host viewport response", async () => {
    const fixture = await mount(true);
    const { canvas, sheet, requests } = fixture;
    resizeCanvas(sheet, 430, 640);
    canvas.mode = "read-only";
    canvas.layout = [{ nodeId: "revise", x: 98, y: 1110 }];
    await settle(canvas);
    await openCommands(canvas);
    const revise = action(canvas, "revise");
    expect(await axButtons()).not.toContain("Revise");
    await askReveal(canvas, "revise");
    await settle(canvas);
    const requested = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: requested })]);
    canvas.viewport = requested;
    await settle(canvas);
    expect(focusId(canvas)).toBe("revise");
    expect(await axButtons()).toContain("Revise");
    const clip = mapOf(canvas).getBoundingClientRect();
    const available = revise.getBoundingClientRect();
    expect(available.top).toBeGreaterThan(clip.top);
    expect(available.bottom).toBeLessThan(clip.bottom);
    await commands.press("Enter");
    expect(requests).toEqual([presentationRequest(viewport, { viewport: requested }), selectRequest("revise")]);
    expect(await axTreeNamedGroup("Zoom and fit"), "the reveal operates without losing the accessible dock").toBe(true);
  });

  it.each(["Zoom out", "Zoom in", "Step", "host"] as const)("handles a synchronous host resize and recovers to %s", async (response) => {
    const { canvas, pane, sheet, requests, after } = await arranging();
    resizeCanvas(sheet, 720, 690);
    await settle(canvas);
    await openCommands(canvas);
    const fit = measuredDockButton(canvas, "fit");
    expect(fit.disabled, "the measured map has room for an initially operable Fit").toBe(false);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const original = canvas.viewport;
    pane.addEventListener(viewport, () => {
      resizeCanvas(sheet, 185, 620);
      if (response === "Zoom in" || response === "Step") dockButton(canvas, "out")?.style.setProperty("transform", "translateX(-1200px)");
      if (response === "Step") dockButton(canvas, "in")?.style.setProperty("transform", "translateX(-1200px)");
      if (response === "host") after.focus({ preventScroll: true });
    }, { once: true });
    await keyboardActivate(fit);
    await settle(canvas);
    const requested = lastViewport(requests);
    const { picker } = revealControls(canvas);
    const fallback = response === "host" ? after : response === "Step" ? picker : dockButton(canvas, response === "Zoom in" ? "in" : "out");
    expect({ disabled: fit.disabled, focused: fallback !== null && active() === fallback },
      "the synchronous host resize recovers focus to the first live named control").toEqual({ disabled: true, focused: true });
    expect(fallback?.disabled).toBe(false);
    expect(fallback?.checkVisibility()).toBe(true);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: requested })]);
    expect(canvas.viewport).toBe(original);
  });

  it("disables Fit and focuses the visible zoom control before a resizing host click returns", async () => {
    const { canvas, pane, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const out = measuredDockButton(canvas, "out");
    const zoom = measuredDockButton(canvas, "in");
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("The measured canvas is missing its shadow root");
    const controls = new CSSStyleSheet();
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, controls];
    const supplied = canvas.viewport;
    const map = mapOf(canvas);
    const { object } = fitWitness(canvas, "publish");
    const cardHeight = object.getBoundingClientRect().height;
    expect(map.clientHeight).toBeGreaterThan(cardHeight);
    expect(fit.disabled).toBe(false);
    fit.focus({ preventScroll: true });
    expect(active()).toBe(fit);
    pane.addEventListener(viewport, () => {
      resizeCanvas(sheet, 430, 210);
      controls.replaceSync('button[value="out"] { visibility: hidden; }');
    }, { once: true });

    fit.click();
    expect(map.clientHeight).toBeLessThan(cardHeight);
    expect(fit.disabled, "a synchronous listener's resize takes effect before the Fit activation returns").toBe(true);
    expect(out.checkVisibility({ visibilityProperty: true })).toBe(false);
    expect(zoom.checkVisibility({ visibilityProperty: true })).toBe(true);
    expect(active(), "the hidden Zoom out is skipped before the native Fit activation returns").toBe(zoom);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: lastViewport(requests) })]);
    expect(canvas.viewport).toBe(supplied);
  });

  it("stays silent on native Fit activation while the supplied graph is awaiting render", async () => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const publish = getNode(canvas, "publish");
    const supplied = canvas.viewport;
    expect(publish).toBeInstanceOf(OcelleWorkflowNode);
    expect(fit.disabled).toBe(false);

    canvas.graph = { nodes: [], connections: [] };
    expect(getNode(canvas, "publish")).toBe(publish);
    expect(fit.disabled).toBe(false);
    fit.click();
    expect(requests, "the native control cannot publish a fitted viewport for the previously rendered graph").toEqual([]);
    expect(canvas.viewport).toBe(supplied);
    await settle(canvas);
    expect(getNode(canvas, "publish")).toBeUndefined();
    expect(fit.disabled).toBe(true);
    expect(requests).toEqual([]);
  });

  it("uses a newer supplied layout for native Fit before the card renders it", async () => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const { button } = fitWitness(canvas, "publish");
    const { graph, layout, viewport: supplied } = canvas;
    const [positioned] = layout;
    if (positioned === undefined) throw new Error("Fit requires one positioned card");
    expect(fit.disabled).toBe(false);
    fit.click();
    const baseline = lastViewport(requests);
    const baselineRequest = presentationRequest(viewport, { viewport: baseline });
    expect(requests).toEqual([baselineRequest]);
    expect(canvas.viewport).toBe(supplied);

    const before = button.getBoundingClientRect();
    const dx = 97;
    const dy = -63;
    const pending = [{ ...positioned, x: positioned.x + dx, y: positioned.y + dy }];
    canvas.layout = pending;
    const stillRendered = button.getBoundingClientRect();
    expect([stillRendered.x, stillRendered.y, stillRendered.width, stillRendered.height])
      .toEqual([before.x, before.y, before.width, before.height]);
    expect(fit.disabled).toBe(false);
    fit.click();
    const proposal = lastViewport(requests);
    const translatedRequest = presentationRequest(viewport, { viewport: {
      x: baseline.x - dx * baseline.scale, y: baseline.y - dy * baseline.scale, scale: baseline.scale,
    } });
    expect(requests, "the native Fit proposal accounts for the pending model before the card moves")
      .toEqual([baselineRequest, translatedRequest]);
    expect(canvas.viewport).toBe(supplied);
    await settle(canvas);
    expect(canvas.viewport).toBe(supplied);

    canvas.viewport = proposal;
    await settle(canvas);
    const [x, y] = displayedOrigin(canvas, "publish");
    expect(x).toBeCloseTo(baseline.x + positioned.x * baseline.scale);
    expect(y).toBeCloseTo(baseline.y + positioned.y * baseline.scale);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(pending);
    expect(requests).toEqual([baselineRequest, translatedRequest]);
  });

  it("preserves host focus assigned by Fit's native blur listener", async () => {
    const { canvas, pane, sheet, requests } = await oneCardReadOnly();
    const hostControl = control("Host viewport action");
    document.body.append(hostControl);
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const zoom = measuredDockButton(canvas, "out");
    expect(fit.disabled).toBe(false);
    expect(zoom.disabled).toBe(false);
    fit.focus({ preventScroll: true });
    expect(active()).toBe(fit);
    const blurStates: boolean[] = [];
    fit.addEventListener("blur", () => {
      blurStates.push(fit.disabled);
      hostControl.focus({ preventScroll: true });
    }, { once: true });
    pane.addEventListener(viewport, () => { resizeCanvas(sheet, 430, 210); }, { once: true });

    fit.click();
    expect(fit.disabled).toBe(true);
    expect(blurStates, "disabling Fit fires the native blur before the click returns").toEqual([true]);
    expect(document.activeElement, "the native blur listener's host focus takes precedence over dock fallback").toBe(hostControl);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: lastViewport(requests) })]);
    await settle(canvas);
    expect(document.activeElement).toBe(hostControl);
  });

  it("does not attempt dock focus after a geometry-only Fit blur claims host focus", async () => {
    const { canvas, pane, sheet, requests } = await oneCardReadOnly();
    const hostControl = control("Host geometry action");
    document.body.append(hostControl);
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const zoomOut = measuredDockButton(canvas, "out");
    const zoomIn = measuredDockButton(canvas, "in");
    const dock = zoomOut.parentElement;
    if (dock === null) throw new Error("Fit focus recovery needs the visible native dock");
    expect(fit.disabled).toBe(false);
    fit.focus({ preventScroll: true });
    expect(active()).toBe(fit);
    const blurFocus: (Element | null)[] = [];
    fit.addEventListener("blur", () => {
      hostControl.focus({ preventScroll: true });
      blurFocus.push(document.activeElement);
    }, { once: true });

    resizeCanvas(sheet, 430, 210);
    const available = pane.getBoundingClientRect();
    const dockBounds = dock.getBoundingClientRect();
    const outBounds = zoomOut.getBoundingClientRect();
    const { x, y } = point(zoomOut);
    expect(canvas.shadowRoot?.elementFromPoint(x, y), "the resized dock still has an exposed Zoom out fallback").toBe(zoomOut);
    expect(outBounds.top).toBeGreaterThanOrEqual(Math.max(available.top, dockBounds.top));
    expect(outBounds.bottom).toBeLessThanOrEqual(Math.min(available.bottom, dockBounds.bottom));
    expect(zoomOut.disabled).toBe(false);
    expect(fit.disabled).toBe(false);
    const ownersBeforeFallback: (Element | null)[] = [];
    const focusAttempts = [zoomOut, zoomIn].map((zoom) => {
      const nativeFocus = zoom.focus.bind(zoom);
      return vi.spyOn(zoom, "focus").mockImplementation((options) => {
        ownersBeforeFallback.push(active());
        nativeFocus(options);
      });
    });
    const focusTargets: (EventTarget | undefined)[] = [];
    const recordFocus = (event: FocusEvent): void => { focusTargets.push(event.composedPath()[0]); };
    document.addEventListener("focusin", recordFocus, true);
    try {
      window.dispatchEvent(new Event("resize"));
      expect(fit.disabled).toBe(true);
      expect(blurFocus, "the native blur listener successfully claimed the host focus").toEqual([hostControl]);
      expect(document.activeElement).toBe(hostControl);
      // The first fallback can cause native blur before the host's focus claim.
      expect(ownersBeforeFallback, "the dock never tries to take focus after the host claims it").not.toContain(hostControl);
      const hostFocus = focusTargets.indexOf(hostControl);
      expect(hostFocus).toBeGreaterThanOrEqual(0);
      expect(focusTargets.slice(hostFocus + 1), "native focus stays with the host after its claim").toEqual([]);
      expect(requests).toEqual([]);
    } finally {
      document.removeEventListener("focusin", recordFocus, true);
      for (const attempt of focusAttempts) attempt.mockRestore();
    }
  });

  it("applies the supplied mode to native Fit before its authoring handles render", async () => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const map = mapOf(canvas);
    const { graph, layout, viewport: supplied } = canvas;
    expect(fit.disabled).toBe(false);
    fit.click();
    const readOnly = lastViewport(requests);
    const readOnlyRequest = presentationRequest(viewport, { viewport: readOnly });

    canvas.mode = "author";
    expect(map.querySelector(".move-handle")).toBeNull();
    expect(fit.disabled).toBe(false);
    fit.click();
    expect(fit.disabled).toBe(true);
    expect(requests, "the current author mode needs a measurable authoring handle").toEqual([readOnlyRequest]);
    await settle(canvas);
    const handle = moveHandle(canvas, "publish");
    expect(handle.getBBox().width).toBeGreaterThan(0);
    expect(fit.disabled).toBe(false);
    fit.click();
    const authored = lastViewport(requests);
    expect(authored.x, "the fitted authoring footprint includes the move target beside the face").toBeLessThan(readOnly.x);
    expect(authored.scale).toBe(readOnly.scale);

    canvas.mode = "read-only";
    expect(map.querySelector(".move-handle")).toBe(handle);
    fit.click();
    expect(requests, "the immediately read-only fit excludes the still-rendered authoring handles")
      .toEqual([readOnlyRequest, presentationRequest(viewport, { viewport: authored }), readOnlyRequest]);
    await settle(canvas);
    expect(map.querySelector(".move-handle")).toBeNull();
    expect(fit.disabled).toBe(false);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(supplied);
  });

  it("waits for the first native face measurement when a pending layout positions another card", async () => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 720, 640);
    const graph = { nodes: namedSteps.filter(({ id }) => id === "publish" || id === "revise"), connections: [] };
    canvas.graph = graph;
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const { object } = fitWitness(canvas, "revise");
    const face = object.querySelector<HTMLElement>(".face");
    if (face === null) throw new Error("The unpositioned card must retain its native face");
    expect(object.hasAttribute("hidden")).toBe(true);
    expect([face.offsetWidth, face.offsetHeight]).toEqual([0, 0]);
    expect(fit.disabled).toBe(false);
    const supplied = canvas.viewport;
    const layout = [...canvas.layout, { nodeId: "revise", x: 310, y: 120 }];

    canvas.layout = layout;
    expect(object.hasAttribute("hidden")).toBe(true);
    fit.click();
    expect(fit.disabled, "the native fit awaits the newly positioned card's measured face").toBe(true);
    expect(requests, "the still-hidden face cannot supply a complete fitted viewport").toEqual([]);
    await settle(canvas);
    expect(object.hasAttribute("hidden")).toBe(false);
    expect(face.offsetWidth).toBeGreaterThan(0);
    expect(face.offsetHeight).toBeGreaterThan(0);
    expect(fit.disabled).toBe(false);

    fit.click();
    const fitted = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
    expect(canvas.viewport).toBe(supplied);
    canvas.viewport = fitted;
    await settle(canvas);
    const map = mapOf(canvas).getBoundingClientRect();
    const cards = [fitWitness(canvas, "publish").outline, fitWitness(canvas, "revise").outline];
    expect(cards.every((card) => {
      const bounds = card.getBoundingClientRect();
      return bounds.left > map.left && bounds.right < map.right && bounds.top > map.top && bounds.bottom < map.bottom;
    }), "both measured native outlines fit after the host accepts").toBe(true);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
  });

  it("waits for a newly rendered positioned step's first native action before Fit", async () => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 720, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const retained = action(canvas, "publish");
    const supplied = canvas.viewport;
    expect(fit.disabled).toBe(false);
    expect(getNode(canvas, "revise")).toBeUndefined();
    const graph = { nodes: namedSteps.filter(({ id }) => id === "publish" || id === "revise"), connections: [] };
    const layout = [...canvas.layout, { nodeId: "revise", x: 310, y: 120 }];
    const firstRender: { readonly disabled: boolean; readonly requests: readonly Request[] }[] = [];
    const host = {
      hostUpdated: () => {
        canvas.removeController(host);
        const created = getNode(canvas, "revise");
        const box = created?.closest("foreignObject");
        expect(box, "the native positioned face exists in the new canvas render").toBeInstanceOf(SVGForeignObjectElement);
        expect(created?.isConnected).toBe(true);
        expect(box?.hasAttribute("hidden")).toBe(false);
        expect(displayedOrigin(canvas, "revise")).toEqual([310, 120]);
        expect(created?.shadowRoot?.querySelector("button") ?? null, "the new Lit child has not yet rendered its native action").toBeNull();
        expect(action(canvas, "publish")).toBe(retained);
        expect(fit.disabled, "the existing native Fit is enabled before it rechecks the new graph").toBe(false);
        fit.click();
        firstRender.push({ disabled: fit.disabled, requests: [...requests] });
      },
    };
    canvas.addController(host);
    canvas.graph = graph;
    canvas.layout = layout;
    await settle(canvas);

    expect(firstRender, "Fit cannot publish a partial viewport while one positioned native action is missing")
      .toEqual([{ disabled: true, requests: [] }]);
    expect(action(canvas, "revise")).toBeInstanceOf(HTMLButtonElement);
    expect(fit.disabled).toBe(false);
    expect(requests).toEqual([]);
    fit.click();
    const fitted = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
    expect(canvas.viewport).toBe(supplied);
    canvas.viewport = fitted;
    await settle(canvas);
    const map = mapOf(canvas).getBoundingClientRect();
    const outlines = [fitWitness(canvas, "publish").outline, fitWitness(canvas, "revise").outline];
    expect(outlines.every((outline) => {
      const bounds = outline.getBoundingClientRect();
      return bounds.left > map.left && bounds.right < map.right && bounds.top > map.top && bounds.bottom < map.bottom;
    }), "the accepted viewport fits both complete native outlines").toBe(true);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
  });

  it.each([
    { axis: "inline", size: "inline-size", transform: "skewX(4deg)", collapsed: "width" },
    { axis: "block", size: "block-size", transform: "skewY(4deg)", collapsed: "height" },
  ] as const)("keeps Fit silent when a skewed host masks a zero $axis face axis", async ({ size, transform, collapsed }) => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 430, 640);
    sheet.insertRule(`#canvas-frame { transform: ${transform}; transform-origin: left top; }`, sheet.cssRules.length);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const { object } = fitWitness(canvas, "publish");
    const face = object.querySelector<HTMLElement>(".face");
    const root = canvas.shadowRoot;
    const matrix = mapOf(canvas).getScreenCTM();
    if (root === null || face === null || matrix === null) throw new Error("The skewed canvas must expose its real face and screen matrix");
    expect(fit.disabled).toBe(false);
    expect(face.offsetWidth).toBeGreaterThan(0);
    expect(face.offsetHeight).toBeGreaterThan(0);
    const geometry = new CSSStyleSheet();
    geometry.replaceSync(`:host([data-zero-test-face]) .face { ${size}: 0px; }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, geometry];
    canvas.setAttribute("data-zero-test-face", "");

    const box = { width: face.offsetWidth, height: face.offsetHeight };
    const other = collapsed === "width" ? "height" : "width";
    expect(box[collapsed]).toBe(0);
    expect(box[other]).toBeGreaterThan(0);
    const first = new DOMPoint(0, 0).matrixTransform(matrix);
    const last = new DOMPoint(box.width, box.height).matrixTransform(matrix);
    expect(Math.abs(last.x - first.x), "the degenerate edge still has a positive screen width").toBeGreaterThan(0);
    expect(Math.abs(last.y - first.y), "the degenerate edge still has a positive screen height").toBeGreaterThan(0);
    expect(fit.disabled).toBe(false);
    fit.click();
    expect(fit.disabled, "a nonempty screen bounding box cannot substitute for a measurable face").toBe(true);
    expect(requests).toEqual([]);

    canvas.removeAttribute("data-zero-test-face");
    await settle(canvas);
    expect(face.offsetWidth).toBeGreaterThan(0);
    expect(face.offsetHeight).toBeGreaterThan(0);
    expect(fit.disabled).toBe(false);
    fit.click();
    expect(requests).toEqual([presentationRequest(viewport, { viewport: lastViewport(requests) })]);
  });

  it.each(["width", "height"] as const)("keeps native Fit silent when the author move target has zero %s", async (axis) => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    canvas.mode = "author";
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const handle = moveHandle(canvas, "publish");
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("The measured canvas is missing its shadow root");
    const geometry = new CSSStyleSheet();
    geometry.replaceSync(`:host([data-zero-test-move-target]) .move-handle { ${axis}: 0px; }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, geometry];
    expect(fit.disabled).toBe(false);
    expect(handle.getBBox()[axis]).toBeGreaterThan(0);

    canvas.setAttribute("data-zero-test-move-target", "");
    expect(handle.getBBox()[axis], "the browser measures the collapsed authoring target").toBe(0);
    expect(Number.parseFloat(getComputedStyle(handle).strokeWidth)).toBeGreaterThan(0);
    fit.click();
    expect(fit.disabled).toBe(true);
    expect(requests, "stroke geometry alone cannot make the authoring target usable").toEqual([]);
    canvas.removeAttribute("data-zero-test-move-target");
    await settle(canvas);
    expect(handle.getBBox()[axis]).toBeGreaterThan(0);
    expect(fit.disabled).toBe(false);
    fit.click();
    expect(requests).toEqual([presentationRequest(viewport, { viewport: lastViewport(requests) })]);
  });

  it("fits through a visually hidden command panel while its disclosure remains open", async () => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 260, 640);
    await settle(canvas);
    await openCommands(canvas);
    const root = canvas.shadowRoot;
    const details = root?.querySelector("details");
    const panel = details?.querySelector(".command-panel");
    if (root === null || details == null || panel == null) throw new Error("The open command panel is missing");
    const fit = measuredDockButton(canvas, "fit");
    const map = mapOf(canvas);
    const { object, outline } = fitWitness(canvas, "publish");
    const mapBounds = map.getBoundingClientRect();
    const reserved = canvas.getBoundingClientRect().height - mapBounds.height;
    const intrusion = panel.getBoundingClientRect().bottom - mapBounds.top;
    const cardHeight = Math.max(object.getBoundingClientRect().height, outline.getBoundingClientRect().height);
    expect(intrusion).toBeGreaterThan(32);
    resizeCanvas(sheet, 260, Math.ceil(reserved + cardHeight + intrusion / 2));
    await settle(canvas);
    expect(map.clientHeight).toBeGreaterThan(cardHeight);
    expect(details.open).toBe(true);
    expect(fit.disabled).toBe(true);
    const panelBox = () => {
      const { x, y, width, height } = panel.getBoundingClientRect();
      return [x, y, width, height];
    };
    const visibleBounds = panelBox();

    const presentation = new CSSStyleSheet();
    presentation.replaceSync(":host([data-hide-test-commands]) .command-panel { visibility: hidden; }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, presentation];
    canvas.setAttribute("data-hide-test-commands", "");
    await settle(canvas);
    expect(getComputedStyle(panel).visibility).toBe("hidden");
    expect(details.open).toBe(true);
    expect(panelBox()).toEqual(visibleBounds);
    expect(fit.disabled, "the visually hidden panel no longer blocks native Fit").toBe(false);
    fit.click();
    const proposed = presentationRequest(viewport, { viewport: lastViewport(requests) });
    expect(requests).toEqual([proposed]);

    canvas.removeAttribute("data-hide-test-commands");
    await settle(canvas);
    expect(getComputedStyle(panel).visibility).toBe("visible");
    expect(details.open).toBe(true);
    expect(panelBox()).toEqual(visibleBounds);
    expect(fit.disabled).toBe(true);
    fit.click();
    expect(requests).toEqual([proposed]);
  });

  it.each([
    { axis: "width", remaining: "height", transform: "scaleX(0)" },
    { axis: "height", remaining: "width", transform: "scaleY(0)" },
  ] as const)("fits past an open command panel with a native zero-$axis box", async ({ axis, remaining, transform }) => {
    const { canvas, sheet, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 260, 640);
    await settle(canvas);
    await openCommands(canvas);
    const root = canvas.shadowRoot;
    const details = root?.querySelector("details");
    const initialPanel = details?.querySelector(".command-panel");
    if (root === null || details == null || initialPanel == null) throw new Error("The native command panel is missing");
    const fit = measuredDockButton(canvas, "fit");
    const map = mapOf(canvas).getBoundingClientRect();
    const { object, outline } = fitWitness(canvas, "publish");
    const reserved = canvas.getBoundingClientRect().height - map.height;
    const intrusion = initialPanel.getBoundingClientRect().bottom - map.top;
    const cardHeight = Math.max(object.getBoundingClientRect().height, outline.getBoundingClientRect().height);
    expect(intrusion).toBeGreaterThan(32);
    await commands.press("Enter");
    resizeCanvas(sheet, 260, Math.ceil(reserved + cardHeight + intrusion / 2));
    await settle(canvas);
    expect(details.open).toBe(false);
    expect(fit.disabled).toBe(false);
    fit.click();
    const fitted = lastViewport(requests);
    const expected = presentationRequest(viewport, { viewport: fitted });
    canvas.viewport = fitted;
    await settle(canvas);

    await openCommands(canvas);
    const panel = details.querySelector(".command-panel");
    if (panel === null) throw new Error("The reopened command panel is missing");
    expect(details.open).toBe(true);
    expect(fit.disabled).toBe(true);
    const visible = panel.getBoundingClientRect();
    const card = outline.getBoundingClientRect();
    const left = Math.max(visible.left, card.left);
    const top = Math.max(visible.top, card.top);
    const right = Math.min(visible.right, card.right);
    const bottom = Math.min(visible.bottom, card.bottom);
    expect(left).toBeLessThan(right);
    expect(top).toBeLessThan(bottom);
    const x = (left + right) / 2;
    const y = (top + bottom) / 2;
    const panelHit = () => panel.contains(root.elementFromPoint(x, y));
    expect(panelHit(), "the original painted panel covers the accepted native outline").toBe(true);

    const presentation = new CSSStyleSheet();
    presentation.replaceSync(`:host([data-collapse-test-commands]) .command-panel {
      transform: ${transform}; transform-origin: ${String(x - visible.left)}px ${String(y - visible.top)}px;
    }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, presentation];
    canvas.setAttribute("data-collapse-test-commands", "");
    await settle(canvas);
    const line = panel.getBoundingClientRect();
    expect(details.open).toBe(true);
    expect(panel.checkVisibility({ visibilityProperty: true })).toBe(true);
    expect(line[axis], "the generated native box collapses to a line").toBe(0);
    expect(line[remaining]).toBe(visible[remaining]);
    expect(axis === "width" ? line.left : line.top).toBeCloseTo(axis === "width" ? x : y);
    expect(panelHit(), "the line crosses the outline without covering native pixels").toBe(false);
    expect(fit.disabled, "a zero-area panel cannot block the viewport that fits its closed state").toBe(false);
    fit.click();
    expect(requests).toEqual([expected, expected]);

    canvas.removeAttribute("data-collapse-test-commands");
    await settle(canvas);
    expect(details.open).toBe(true);
    expect(panelHit()).toBe(true);
    expect(fit.disabled).toBe(true);
    fit.click();
    expect(requests).toEqual([expected, expected]);
  });

  it.each(["unclaimed", "host control"] as const)("keeps %s focus through a geometry-only Fit disable", async (owner) => {
    const { canvas, sheet, before, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 430, 640);
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    expect(fit.disabled).toBe(false);
    before.focus({ preventScroll: true });
    if (owner === "unclaimed") before.blur();
    const focused = active();
    expect(focused === before).toBe(owner === "host control");
    expect(focused?.matches(":focus") ?? false).toBe(owner === "host control");

    resizeCanvas(sheet, 430, 210);
    await settle(canvas);
    expect(fit.disabled).toBe(true);
    expect(active(), "a geometry-only change does not take unrelated focus").toBe(focused);
    expect(requests).toEqual([]);

    const writes = new MutationObserver(() => undefined);
    writes.observe(fit, { attributes: true, attributeFilter: ["disabled"] });
    try {
      resizeCanvas(sheet, 430, 205);
      window.dispatchEvent(new Event("resize"));
      expect(fit.disabled).toBe(true);
      expect(writes.takeRecords(), "already-disabled Fit does not rewrite its native disabled attribute").toEqual([]);
      expect(active()).toBe(focused);
      expect(requests).toEqual([]);
    } finally {
      writes.disconnect();
    }
  });
});

function assertCenteredMoveMark(hit: SVGRectElement, mark: SVGGraphicsElement): void {
  if (!(mark instanceof SVGPolylineElement)) throw new Error("The measured move mark needs its native SVG polyline");
  const { x, y, width, height } = hit.getBBox();
  const vertices = Array.from({ length: mark.points.numberOfItems }, (_, index) => {
    const point = mark.points.getItem(index);
    return { x: (point.x - x) / width - 0.5, y: (point.y - y) / height - 0.5 };
  });
  const tolerance = 0.0001;
  expect(vertices.every((point) => Math.abs(point.x) < tolerance || Math.abs(point.y) < tolerance),
    "the move mark's vertices lie on the two axes of the full target").toBe(true);
  expect(vertices.every((point, index) => {
    const previous = vertices[index - 1];
    return previous === undefined || Math.abs(point.x - previous.x) < tolerance
      || Math.abs(point.y - previous.y) < tolerance;
  }), "the move mark draws horizontal and vertical arms").toBe(true);
  const inline = vertices.map((point) => point.x);
  const block = vertices.map((point) => point.y);
  const right = Math.max(...inline);
  const arms = [-Math.min(...inline), right, -Math.min(...block), Math.max(...block)];
  expect(Math.min(...arms), "both arms extend past the target center in each direction").toBeGreaterThan(0);
  expect(Math.max(...arms), "each arm leaves room inside the full pointer target").toBeLessThan(0.5);
  for (const extent of arms) expect(extent, "the arms extend symmetrically around the target center").toBeCloseTo(right, 4);
}

describe("workflow canvas arranging in process", () => {
  it.each([
    { name: "selected and synchronously accepted", selected: "publish", accept: true, displayed: [328, 74] },
    { name: "unselected and withheld", selected: "review", accept: false, displayed: [288, 94] },
  ])("drags a $name step at a translated scale of two", async ({ selected, accept, displayed }) => {
    const fixture = await arranging();
    const { canvas, requests, pane } = fixture;
    canvas.selectedNodeId = selected;
    await settle(canvas);
    const originalGraph = canvas.graph;
    const originalLayout = canvas.layout;
    const originalNode = action(canvas, "publish");
    const expected = { nodeId: "publish", position: { x: 155, y: 25 } };
    pane.addEventListener(position, () => {
      if (accept) canvas.layout = originalLayout.map((node) => node.nodeId === expected.nodeId ? { ...node, ...expected.position } : node);
    });

    const map = mapOf(canvas);
    let pointerId = -1;
    map.addEventListener("pointerdown", (event) => { pointerId = event.pointerId; }, { once: true });
    const { end } = await previewMove(fixture);
    expect(pointerId).toBeGreaterThanOrEqual(0);
    const capturedAtDispatch: boolean[] = [];
    pane.addEventListener(position, () => { capturedAtDispatch.push(map.hasPointerCapture(pointerId)); });
    expect(canvas.layout).toBe(originalLayout);
    expect(requests).toEqual([]);
    const cancelFrame = vi.spyOn(window, "cancelAnimationFrame");
    await commands.pointerPath([{ ...end, up: true }]);
    const canceledFrames = cancelFrame.mock.calls;
    cancelFrame.mockRestore();
    expect(canceledFrames).toHaveLength(1);
    await settle(canvas);
    expect(requests).toEqual([presentationRequest(position, expected)]);
    expect(capturedAtDispatch).toEqual([false]);
    expect(displayedOrigin(canvas, "publish")).toEqual(displayed);
    alignedIncidents(canvas);
    expect(action(canvas, "publish")).toBe(originalNode);
    expect(canvas.graph).toBe(originalGraph);
    expect(canvas.selectedNodeId).toBe(selected);
    expect(canvas.viewport).toEqual({ x: 18, y: 24, scale: 2 });

    if (accept) {
      await assertNativeCaptureLoss();
      await assertLivePointerAdmission("clip");
      await assertSingleAxisDrag(40, 0, { x: 155, y: 35 });
      await assertSeparateHandleCoverage("pane clip");
      await assertMoveHandleFocusInsetCoverage();
    } else {
      await assertRepeatedPointerDown();
      await assertDisconnectEndsCapture();
      await assertLivePointerAdmission("graph");
      await assertSingleAxisDrag(0, -20, { x: 135, y: 25 });
      await assertSeparateHandleCoverage("later card");
      await assertMoveStrokeCoverage("horizontal");
      await assertMoveStrokeCoverage("vertical");
      await assertMoveStrokeCoverage("above");
      await assertMoveStrokeCoverage("corner");
    }
  });

  it.each(["scroll", "mode", "Escape", "layout"] as const)("clears a captured move before further pointer input after %s", async (cause) => {
    const fixture = await arranging();
    const { canvas, pane, sheet, requests } = fixture;
    sheet.insertRule("#canvas-pane { block-size: 330px; }", sheet.cssRules.length);
    await settle(canvas);
    const { end, map, pointerId } = await previewMove(fixture);
    if (cause === "scroll") pane.scrollTop = 28;
    if (cause === "mode") canvas.mode = "read-only";
    if (cause === "Escape") await commands.press("Escape");
    if (cause === "layout") canvas.layout = [...canvas.layout];
    const supplied = { graph: canvas.graph, layout: canvas.layout, viewport: canvas.viewport };
    if (cause === "mode" || cause === "layout") await assertReleasedBeforeFrame(canvas, map, pointerId);
    await expect.poll(() => displayedOrigin(canvas, "publish")).toEqual([288, 94]);
    expect(map.hasPointerCapture(pointerId)).toBe(false);
    alignedIncidents(canvas);
    expect(pane.scrollTop).toBe(cause === "scroll" ? 28 : 0);
    expect(requests).toEqual([]);
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([]);
    expect(canvas.graph).toBe(supplied.graph);
    expect(canvas.layout).toBe(supplied.layout);
    expect(canvas.viewport).toBe(supplied.viewport);

    if (cause === "scroll") {
      await assertStationaryCancellation("width");
      await assertStationaryCancellation("height");
      await assertStationaryCancellation("transform");
      await assertMeasuredCaptureFrame();
      await assertBubblingAfterFrameChange();
    }
    if (cause === "mode") await assertStaleModeAtPointerStart();
    if (cause === "Escape") await assertEscapeHandling();
    if (cause === "layout") {
      await assertStationaryCancellation("viewport");
      await assertStationaryCancellation("graph");
    }
  });

  it("checks read-only at the native release while the old handle is still painted", async () => {
    const fixture = await arranging();
    const { canvas, requests, pane } = fixture;
    const { end } = await previewMove(fixture);
    pane.addEventListener("pointerup", () => { canvas.mode = "read-only"; }, { capture: true, once: true });
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([]);
    expect(displayedOrigin(canvas, "publish")).toEqual([288, 94]);
    expect(mapOf(canvas).querySelectorAll(".move-handle")).toHaveLength(0);

    await assertStaleFrameAtPointerRelease("view");
    await assertStaleFrameAtPointerRelease("scroll");
  });

  it("pans the read-only map background and previews only presentation", async () => {
    const { canvas, requests } = await arranging();
    const graph = canvas.graph;
    const layout = canvas.layout;
    canvas.mode = "read-only";
    await settle(canvas);
    const map = mapOf(canvas);
    const { right, bottom } = map.getBoundingClientRect();
    const down = { x: right - 8, y: bottom - 55 };
    expect(canvas.shadowRoot?.elementFromPoint(down.x, down.y)).toBe(map);
    const end = { x: down.x - 32, y: down.y + 24 };
    await commands.pointerPath([{ ...down, down: true }, end]);
    await settle(canvas);
    expect(displayedOrigin(canvas, "publish"), "the pannable background paints its temporary viewport").toEqual([256, 118]);
    expect(requests).toEqual([]);
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: { x: -14, y: 48, scale: 2 } })]);
    expect(displayedOrigin(canvas, "publish")).toEqual([288, 94]);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);

    await assertNonPanningPointerInputs();
  });

  it("uses native keyboard pan, zoom and Fit commands with exact host-owned requests", async () => {
    const { canvas, requests, pane, sheet } = await arranging();
    resizeCanvas(sheet, 640, 760);
    canvas.layout = [
      { nodeId: "review", x: 25, y: 20 }, { nodeId: "publish", x: 435, y: 30 }, { nodeId: "revise", x: 260, y: 180 },
    ];
    canvas.viewport = { x: 18, y: 24, scale: 1 };
    const graph = canvas.graph;
    const layout = canvas.layout;
    pane.addEventListener(viewport, (event) => {
      canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
    });
    await settle(canvas);
    await openCommands(canvas);
    const map = mapOf(canvas);
    const anchor = { x: map.clientWidth / 2, y: map.clientHeight / 2 };
    const poses = [
      { name: "Pan left", view: { x: -46, y: 24, scale: 1 } },
      { name: "Pan right", view: { x: 18, y: 24, scale: 1 } },
      { name: "Pan up", view: { x: 18, y: -40, scale: 1 } },
      { name: "Pan down", view: { x: 18, y: 24, scale: 1 } },
      { name: "Zoom in", view: { x: anchor.x - (anchor.x - 18) * 1.25, y: anchor.y - (anchor.y - 24) * 1.25, scale: 1.25 } },
      { name: "Zoom out", view: { x: 18, y: 24, scale: 1 } },
    ];
    const baseline = action(canvas, "review").getBoundingClientRect();
    for (const [index, { name, view }] of poses.entries()) {
      const button = commandButton(canvas, name);
      button.focus({ preventScroll: true });
      await commands.press("Enter");
      await settle(canvas);
      const { width, height } = button.getBoundingClientRect();
      const minimum = Number.parseFloat(getComputedStyle(button).minBlockSize);
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(minimum);
      expect(active()).toBe(button);
      expect(requests).toEqual(poses.slice(0, index + 1).map(({ view }) => presentationRequest(viewport, { viewport: view })));
      expect(canvas.viewport).toEqual(view);
      expect(action(canvas, "review").getBoundingClientRect().height).toBe(baseline.height);
    }
    const fit = measuredDockButton(canvas, "fit");
    expect(fit.disabled, "the open panel leaves enough measured room for Fit").toBe(false);
    fit.focus({ preventScroll: true });
    await commands.press("Enter");
    await settle(canvas);
    const fitted = lastViewport(requests);
    expect(canvas.shadowRoot?.querySelector<HTMLDetailsElement>("details")?.open).toBe(true);
    expect(active()).toBe(fit);
    expect(requests).toEqual([...poses.map(({ view }) => presentationRequest(viewport, { viewport: view })),
      presentationRequest(viewport, { viewport: fitted })]);
    const clip = map.getBoundingClientRect();
    for (const id of ["review", "publish", "revise"]) {
      const painted = action(canvas, id).getBoundingClientRect();
      expect(painted.left).toBeGreaterThan(clip.left);
      expect(painted.top).toBeGreaterThan(clip.top);
      expect(painted.right).toBeLessThan(clip.right);
      expect(painted.bottom).toBeLessThan(clip.bottom);
      expect(painted.height).toBe(baseline.height);
    }
    const footprints = [...map.querySelectorAll("foreignObject, .move-handle")].map((part) => part.getBoundingClientRect());
    const left = Math.min(...footprints.map((part) => part.left));
    const right = Math.max(...footprints.map((part) => part.right));
    expect((left + right) / 2).toBeCloseTo((clip.left + clip.right) / 2, 1);
    const visibleFocus = active()?.getBoundingClientRect();
    expect(visibleFocus?.width).toBeGreaterThan(0);
    expect(visibleFocus?.height).toBeGreaterThan(0);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);

    await assertFitCentersEitherLimitingAxis();
    await assertExactAndImpossibleFit();
    await assertConstrainedFit("width");
    await assertConstrainedFit("height");
    await assertVerticallyLimitedFit();
    await assertOverflowingZoom();
  });

  it("moves the named step without dragging and preserves the supplied layout after rejection", async () => {
    const { canvas, requests, pane } = await arranging();
    const graph = canvas.graph;
    const { picker } = revealControls(canvas);
    picker.value = "publish";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    await openCommands(canvas);
    const submit = commandButton(canvas, "Move step");
    const x = canvas.shadowRoot?.querySelector('input[name="x"]');
    const y = canvas.shadowRoot?.querySelector('input[name="y"]');
    expect(x, "the named step exposes a native absolute X input").toBeInstanceOf(HTMLInputElement);
    expect(y, "the named step exposes a native absolute Y input").toBeInstanceOf(HTMLInputElement);
    if (!(x instanceof HTMLInputElement) || !(y instanceof HTMLInputElement)) throw new Error("Position fields missing");
    expect([x.value, y.value, x.disabled, y.disabled]).toEqual(["135", "35", false, false]);
    submit.focus({ preventScroll: true });
    await commands.press("Enter");
    expect(requests).toEqual([]);
    const first = { nodeId: "publish", position: { x: 150, y: 45 } };
    pane.addEventListener(position, () => {
      canvas.layout = canvas.layout.map((node) => node.nodeId === first.nodeId ? { ...node, ...first.position } : node);
    }, { once: true });
    x.value = "150";
    y.value = "45";
    submit.focus({ preventScroll: true });
    await commands.press("Enter");
    await settle(canvas);
    expect(displayedOrigin(canvas, "publish")).toEqual([318, 114]);
    const accepted = canvas.layout;
    x.value = "161";
    y.value = "50";
    await commands.press("Enter");
    await settle(canvas);
    expect(requests).toEqual([presentationRequest(position, first),
      presentationRequest(position, { nodeId: "publish", position: { x: 161, y: 50 } })]);
    expect(displayedOrigin(canvas, "publish")).toEqual([318, 114]);
    expect(canvas.layout).toBe(accepted);
    expect(canvas.graph).toBe(graph);
    expect([x.value, y.value]).toEqual(["150", "45"]);
    y.value = "55";
    await commands.press("Enter");
    await settle(canvas);
    x.value = "160";
    await commands.press("Enter");
    await settle(canvas);
    expect(requests).toEqual([presentationRequest(position, first),
      presentationRequest(position, { nodeId: "publish", position: { x: 161, y: 50 } }),
      presentationRequest(position, { nodeId: "publish", position: { x: 150, y: 55 } }),
      presentationRequest(position, { nodeId: "publish", position: { x: 160, y: 45 } })]);
    expect(canvas.layout).toBe(accepted);
    alignedIncidents(canvas);

    picker.value = "revise";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    expect(x.isConnected).toBe(false);
    expect(y.isConnected).toBe(false);
    expect([...canvas.shadowRoot?.querySelectorAll<HTMLInputElement>("form input") ?? []].map(({ value }) => value)).toEqual(["246", "35"]);
    await assertUnpositionedNumericMove();
    await assertStaleNamedPositionInput();
  });

  it.each([
    { name: "the surviving subject", nodeId: "publish", hidden: [], expected: "publish" },
    { name: "the preceding visible step", nodeId: "revise", hidden: ["revise"], expected: "publish" },
    { name: "the named fallback", nodeId: "publish", hidden: ["review", "publish", "revise"], expected: null },
  ])("recovers to $name when leaving authoring with a focused Move step control", async ({ nodeId, hidden, expected }) => {
    const fixture = await arranging();
    const { canvas, requests, pane } = fixture;
    canvas.layout = canvas.layout.map((node) => hidden.includes(node.nodeId) ? { ...node, x: 1100 } : node);
    await settle(canvas);
    const { picker } = revealControls(canvas);
    picker.value = nodeId;
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    await openCommands(canvas);
    const move = commandButton(canvas, "Move step");
    move.focus({ preventScroll: true });
    expect(active()).toBe(move);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    canvas.mode = "read-only";
    canvas.mode = "author";
    await settle(canvas);
    expect(active()).toBe(move);
    canvas.mode = "read-only";
    await settle(canvas);
    expect(active()).toBe(expected === null ? picker : action(canvas, expected));
    expect(mapOf(canvas).querySelectorAll(".move-handle")).toHaveLength(0);
    expect([...canvas.shadowRoot?.querySelectorAll("button") ?? []].some((button) => button.textContent.trim() === "Move step")).toBe(false);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([]);

    if (expected === "publish" && nodeId === expected) await assertStaleModeAtFormSubmit();
    if (expected === null) await assertPanelCoverageRecovery();
    if (nodeId === "revise") await assertSharedCommandSurvivesModeSwitch(fixture, scroll);
  });
});

describe("workflow canvas in-process selection and navigation", () => {
  it("starts with the documented host-owned inputs and an available named navigator", async () => {
    await driver.mount("");
    const canvas = document.createElement(tag) as OcelleWorkflowCanvas;
    expect(canvas.graph).toEqual({ nodes: [], connections: [] });
    expect(canvas.layout).toEqual([]);
    expect(canvas.viewport).toEqual(initialViewport);
    expect(canvas.selectedNodeId).toBeNull();
    expect(canvas.mode).toBe("read-only");
    document.body.append(canvas);
    await settle(canvas);

    const { picker, button } = revealControls(canvas);
    expect(picker.disabled).toBe(false);
    expect(picker.value).toBe("");
    expect([...picker.options]).toEqual([]);
    expect(button.disabled).toBe(true);
  });

  it("keeps host-owned canvas inputs as JavaScript properties when markup attributes change", async () => {
    await driver.mount("");
    const canvas = document.createElement(tag) as OcelleWorkflowCanvas;
    const graph = structuredClone(initialGraph);
    const layout = structuredClone(initialLayout);
    const viewport = { ...initialViewport };
    canvas.graph = graph;
    canvas.layout = layout;
    canvas.viewport = viewport;
    canvas.selectedNodeId = "publish";
    canvas.mode = "author";
    canvas.setAttribute("graph", '{"nodes":[],"connections":[]}');
    canvas.setAttribute("layout", "[]");
    canvas.setAttribute("viewport", '{"x":200,"y":20,"scale":2}');
    canvas.setAttribute("selectednodeid", "review");
    canvas.setAttribute("mode", "read-only");

    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(viewport);
    expect(canvas.selectedNodeId).toBe("publish");
    expect(canvas.mode).toBe("author");
    const requests: string[] = [];
    for (const type of requestTypes) canvas.addEventListener(type, (event) => { requests.push(event.type); });
    document.body.append(canvas);
    await settle(canvas);
    expect(action(canvas, "publish").getAttribute("aria-pressed")).toBe("true");
    expect(requests).toEqual([]);
  });

  it("keeps the name of an unpositioned node and reflects every supplied node state once positioned", async () => {
    const { canvas, requests } = await mount();
    const [review, publish] = namedSteps;
    if (review === undefined || publish === undefined) throw new Error("The fixture needs two steps");
    canvas.graph = {
      nodes: [{ ...review, waiting: true, invalid: true, status: "Waiting for an approval" }, { ...publish, invalid: false }],
      connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "publish" }],
    };
    canvas.layout = [{ nodeId: "publish", x: 321, y: 20 }];
    canvas.selectedNodeId = "review";
    await settle(canvas);

    const named = revealControls(canvas);
    expect(named.picker.selectedOptions[0]?.textContent.trim()).toBe("Initial review");
    expect(named.picker.value).toBe("review");
    expect(named.button.disabled).toBe(true);
    expect(await axButtons()).not.toContain("Initial review");
    expect(canvas.shadowRoot?.querySelectorAll("svg path")).toHaveLength(0);
    const face = getNode(canvas, "review")?.parentElement;
    expect(face?.parentElement?.hasAttribute("hidden")).toBe(true);
    if (face === undefined || face === null) throw new Error("The unpositioned node must keep its DOM identity");
    const readHiddenBounds = vi.spyOn(face, "getBoundingClientRect");
    const readHiddenWidth = vi.spyOn(face, "offsetWidth", "get");
    try {
      window.dispatchEvent(new Event("resize"));
      expect(readHiddenBounds).not.toHaveBeenCalled();
      expect(readHiddenWidth).not.toHaveBeenCalled();
    } finally {
      readHiddenBounds.mockRestore();
      readHiddenWidth.mockRestore();
    }

    named.picker.value = "publish";
    named.picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    expect(named.button.disabled).toBe(false);
    named.picker.value = "review";
    named.picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    expect(named.button.disabled).toBe(true);
    named.button.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
    expect(requests).toEqual([]);

    canvas.layout = [{ nodeId: "review", x: 30, y: 20 }, ...canvas.layout];
    await settle(canvas);

    const card = getNode(canvas, "review");
    expect(card).toMatchObject({ waiting: true, invalid: true, selected: true });
    expect(getNode(canvas, "publish")).toMatchObject({ waiting: false, invalid: false, selected: false });
    expect(card?.querySelector('[slot="status"]')?.textContent).toBe("Waiting for an approval");
    expect(await axButtons()).toContain("Initial review");
    expect(named.button.disabled).toBe(false);
    expect(canvas.shadowRoot?.querySelectorAll("svg path")).toHaveLength(1);
    expect(action(canvas, "review").getAttribute("aria-pressed")).toBe("true");
    expect(requests).toEqual([]);
  });

  it("anchors the rendered connection at both measured cards after a translated viewport update", async () => {
    const { canvas, requests } = await mount();
    canvas.graph = { ...initialGraph, connections: [
      { sourceId: "review", outcomeId: "approved", destinationId: "publish" },
    ] };
    const layout = [{ nodeId: "review", x: 30, y: 40 }, { nodeId: "publish", x: 275, y: 90 }];
    canvas.layout = layout;
    canvas.viewport = { x: 83, y: -22, scale: 1.25 };
    await settle(canvas);

    const map = canvas.shadowRoot?.querySelector("svg");
    const edge = map?.querySelector("path");
    const review = getNode(canvas, "review")?.getBoundingClientRect();
    const publish = getNode(canvas, "publish")?.getBoundingClientRect();
    const transform = map?.getScreenCTM();
    if (edge === undefined || edge === null || review === undefined || publish === undefined || transform === undefined || transform === null) {
      throw new Error("The real SVG connection and its two measured cards must be present");
    }
    const sourcePoint = edge.getPointAtLength(0);
    const destinationPoint = edge.getPointAtLength(edge.getTotalLength());
    const start = sourcePoint.matrixTransform(transform);
    const end = destinationPoint.matrixTransform(transform);
    expect(start.x).toBeCloseTo(review.right, 0);
    expect(start.y).toBeCloseTo((review.top + review.bottom) / 2, 0);
    expect(end.x).toBeCloseTo(publish.left, 0);
    expect(end.y).toBeCloseTo((publish.top + publish.bottom) / 2, 0);
    const route = edge.getBBox();
    expect(route.x).toBeCloseTo(Math.min(sourcePoint.x, destinationPoint.x), 0);
    expect(route.x + route.width).toBeCloseTo(Math.max(sourcePoint.x, destinationPoint.x), 0);
    expect(canvas.layout).toEqual(layout);
    expect(canvas.viewport).toEqual({ x: 83, y: -22, scale: 1.25 });
    expect(requests).toEqual([]);
  });

  it("reuses the projected graph on viewport-only updates and reads it for a new layout", async () => {
    const { canvas, requests } = await mount();
    let connectionReads = 0;
    canvas.graph = {
      nodes: initialGraph.nodes,
      get connections() {
        connectionReads += 1;
        return initialGraph.connections;
      },
    };
    await settle(canvas);
    const fromGraph = connectionReads;
    expect(fromGraph).toBeGreaterThan(0);

    canvas.viewport = { x: -40, y: 37, scale: 1.2 };
    await settle(canvas);
    expect(connectionReads).toBe(fromGraph);
    expect(canvas.shadowRoot?.querySelectorAll("svg path")).toHaveLength(2);

    canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "revise");
    await settle(canvas);
    expect(connectionReads).toBeGreaterThan(fromGraph);
    expect(canvas.shadowRoot?.querySelectorAll("svg path")).toHaveLength(1);
    expect(requests).toEqual([]);
  });

  it("does not reuse an old measured SVG size when a removed step returns", async () => {
    const { canvas, requests } = await mount();
    const measuredSize = (nodeId: string) => {
      const box = getNode(canvas, nodeId)?.closest("foreignObject");
      return [box?.getAttribute("width"), box?.getAttribute("height")];
    };
    const old = measuredSize("review");
    const retainedSize = measuredSize("publish");
    expect(Number(old[0])).toBeGreaterThan(1);
    expect(Number(old[1])).toBeGreaterThan(1);
    canvas.graph = { nodes: initialGraph.nodes.filter(({ id }) => id !== "review"), connections: [] };
    await settle(canvas);
    expect(getNode(canvas, "review")).toBeUndefined();

    const firstRender: ReturnType<typeof measuredSize>[][] = [];
    const host = {
      hostUpdated: () => {
        firstRender.push([measuredSize("review"), measuredSize("publish")]);
        canvas.removeController(host);
      },
    };
    canvas.addController(host);
    canvas.graph = initialGraph;
    await settle(canvas);
    expect(firstRender).toHaveLength(1);
    expect(firstRender[0]?.[0]).not.toEqual(old);
    expect(firstRender[0]?.[1]).toEqual(retainedSize);
    expect(measuredSize("review")).toEqual(old);
    expect(requests).toEqual([]);
  });

  it("handles only unmodified navigation keys from a native node action", async () => {
    const { canvas, requests } = await mount();
    const review = action(canvas, "review");
    const publish = action(canvas, "publish");
    const keydown = (target: HTMLElement, key: string, modifiers: KeyboardEventInit = {}) => target.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true, ...modifiers }),
    );
    review.focus();
    for (const modifiers of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
      expect(keydown(review, "ArrowRight", modifiers)).toBe(true);
      expect(active()).toBe(review);
    }
    expect(keydown(review, "PageDown")).toBe(true);
    expect(active()).toBe(review);
    expect(keydown(review, "ArrowRight")).toBe(false);
    expect(active()).toBe(publish);

    const { picker } = revealControls(canvas);
    picker.focus();
    expect(keydown(picker, "Home")).toBe(true);
    expect(active()).toBe(picker);
    const metadata = getNode(canvas, "review")?.shadowRoot?.querySelector<HTMLElement>("dd");
    if (metadata === undefined || metadata === null) throw new Error("The node needs its noninteractive metadata");
    expect(keydown(metadata, "ArrowRight")).toBe(true);
    expect(active()).toBe(picker);
    expect(requests).toEqual([]);
  });

  it("forgets a pending reveal when the host removes only the destination position", async () => {
    const { canvas, requests } = await mount();
    const initiator = await askReveal(canvas, "revise");
    const proposed = lastViewport(requests);
    expect(active()).toBe(initiator);

    const { picker } = revealControls(canvas);
    picker.value = "publish";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    canvas.layout = initialLayout.filter(({ nodeId }) => nodeId !== "revise");
    await settle(canvas);
    expect(picker.value).toBe("publish");
    expect(active()).toBe(initiator);
    expect(initiator.disabled).toBe(false);

    canvas.layout = [...canvas.layout, { nodeId: "revise", x: 530, y: 20 }];
    await settle(canvas);
    expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(false);
    expect(active()).toBe(initiator);
    expect(canvas.viewport).toEqual(initialViewport);
    expect(requests).toEqual([{ type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false }]);
  });

  it.each(["removed position", "accepted viewport"] as const)("keeps external focus after a pending Step reveal and %s when the host intercepted blur", async (change) => {
    const { canvas, pane, after, requests } = await mount(true);
    const reveal = await askReveal(canvas, "revise");
    const proposed = lastViewport(requests);
    expect(active()).toBe(reveal);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    let intercepted = false;
    const intercept = (event: FocusEvent) => {
      if (event.composedPath()[0] !== reveal) return;
      intercepted = event.isTrusted;
      event.stopPropagation();
    };
    canvas.addEventListener("blur", intercept, { capture: true });
    after.focus({ preventScroll: true });
    canvas.removeEventListener("blur", intercept, { capture: true });
    expect(intercepted).toBe(true);
    expect(active()).toBe(after);

    if (change === "removed position") canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "revise");
    else canvas.viewport = proposed;
    await settle(canvas);
    expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(change === "removed position");
    expect(active(), "a pending Step reveal cannot recover or hand off focus that belongs to the host").toBe(after);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposed })]);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it("keeps the pending reveal through a layout update that preserves its destination", async () => {
    const { canvas, requests } = await mount();
    const initiator = await askReveal(canvas, "revise");
    const proposed = lastViewport(requests);
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === "review" ? { ...entry, x: entry.x + 1 } : entry);
    await settle(canvas);
    expect(active()).toBe(initiator);

    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(action(canvas, "revise"));
    expect(requests).toEqual([{ type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false }]);
  });

  it("focuses a programmatic reveal and keeps the supplied paint order until acceptance", async () => {
    const { canvas, frame, before, requests } = await mount(true);
    canvas.viewport = { x: -250, y: 0, scale: 1 };
    const { picker, button } = revealControls(canvas);
    picker.value = "review";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    before.focus();
    button.click();
    window.dispatchEvent(new Event("resize"));
    await settle(canvas);
    const proposed = lastViewport(requests);
    expect(active()).toBe(button);
    expect([...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].map(({ nodeId }) => nodeId))
      .toEqual(["review", "publish", "revise"]);

    frame.classList.add("move-away");
    await expect.poll(active).not.toBe(button);
    frame.classList.remove("move-away");
    canvas.viewport = proposed;
    await settle(canvas);
    expect(focusId(canvas)).toBeNull();
    expect(requests).toEqual([{ type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false }]);
  });

  it("does not scroll the host pane when a programmatic reveal focuses a clipped control", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.replaceSync(fixtureStyles(260));
    await settle(canvas);
    pane.scrollLeft = pane.scrollWidth - pane.clientWidth;
    pane.dispatchEvent(new Event("scroll"));
    const position = pane.scrollLeft;
    const { button } = revealControls(canvas);
    expect(position).toBeGreaterThan(0);
    expect(button.getBoundingClientRect().right).toBeLessThan(pane.getBoundingClientRect().left);

    button.click();

    expect(pane.scrollLeft).toBe(position);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.type).toBe(viewport);
    expect(canvas.viewport).toEqual(initialViewport);
  });

  it("keeps external focus when the named reveal could never acquire initiating focus", async () => {
    const { canvas, before, requests } = await mount();
    const { picker, button } = revealControls(canvas);
    picker.value = "revise";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    before.focus();

    canvas.inert = true;
    button.click();
    const proposed = lastViewport(requests);
    expect(active()).toBe(before);

    canvas.inert = false;
    canvas.viewport = proposed;
    await settle(canvas);
    expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(false);
    expect(active()).toBe(before);
    expect(requests).toEqual([{ type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false }]);
  });

  it("keeps a scripted Step request while same-shadow focus stays on its picker, without arming a handoff", async () => {
    const { canvas, pane, requests } = await mount(true);
    const { picker, button } = revealControls(canvas);
    picker.value = "revise";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    picker.focus({ preventScroll: true });
    const scroll = [pane.scrollLeft, pane.scrollTop];

    button.inert = true;
    button.click();
    expect(active()).toBe(picker);
    expect(requests, "the scripted Step still proposes a viewport when focus remains on its picker").toHaveLength(1);
    const proposed = lastViewport(requests);

    button.inert = false;
    button.focus({ preventScroll: true });
    expect(active()).toBe(button);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(false);
    expect(active(), "later focus on the initiator cannot arm the previous scripted request").toBe(button);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposed })]);
  });

  it("schedules one paint update when a covered named action is revealed", async () => {
    const { canvas, requests } = await mount();
    canvas.layout = [{ nodeId: "review", x: 40, y: 20 }, { nodeId: "publish", x: 40, y: 20 }];
    await settle(canvas);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    const { picker, button } = revealControls(canvas);
    expect(picker.value).toBe("review");

    const update = vi.spyOn(canvas, "requestUpdate");
    try {
      button.click();
      expect(active()).toBe(button);
      expect(update).toHaveBeenCalledTimes(1);
      window.dispatchEvent(new Event("resize"));
      window.dispatchEvent(new Event("resize"));
      expect(update).toHaveBeenCalledTimes(1);

      await settle(canvas);
      expect(active()).toBe(action(canvas, "review"));
      expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
      expect(requests).toEqual([]);
    } finally {
      update.mockRestore();
    }
  });

  it.each([
    ["a hidden map", "display: none"],
    ["a singular map transform", "transform: scaleX(0)"],
  ])("does not transfer focus after an unavailable reveal through %s", async (_description, style) => {
    const { canvas, frame, requests } = await mount();
    const { picker, button } = revealControls(canvas);
    picker.value = "revise";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    const map = mapOf(canvas);
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("Expected the Reveal button in the canvas shadow root");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`.map.temporarily-unavailable { ${style}; }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    const atClick: { width: number; painted: boolean; trusted: boolean }[] = [];
    frame.addEventListener("click", (event) => {
      map.classList.add("temporarily-unavailable");
      const { x, y } = elementCenter(button);
      atClick.push({ width: map.getBoundingClientRect().width, painted: button.contains(root.elementFromPoint(x, y)), trusted: event.isTrusted });
    }, { capture: true, once: true });
    frame.addEventListener("click", () => { map.classList.remove("temporarily-unavailable"); }, { once: true });
    button.focus({ preventScroll: true });
    await commands.press("Enter");
    expect(atClick).toEqual([{ width: 0, painted: true, trusted: true }]);
    expect(active()).toBe(button);
    expect(requests).toEqual([]);

    canvas.viewport = { x: -540, y: 0, scale: 1 };
    await settle(canvas);
    expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(false);
    expect(active(), "an unrelated host viewport change cannot complete an unavailable reveal").toBe(button);
    expect(requests).toEqual([]);
  });

  it("restores supplied paint order and resets the picker when a raised node is removed", async () => {
    const { canvas, requests } = await mount();
    canvas.layout = [{ nodeId: "review", x: 40, y: 20 }, { nodeId: "publish", x: 40, y: 20 }];
    await settle(canvas);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    await askReveal(canvas, "review");
    await settle(canvas);
    expect(active()).toBe(action(canvas, "review"));
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect([...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].map(({ nodeId }) => nodeId))
      .toEqual(["publish", "revise", "review"]);

    const raisedAction = action(canvas, "review");
    canvas.graph = {
      ...canvas.graph,
      nodes: canvas.graph.nodes.map((node) => node.id === "review" ? { ...node, label: "Updated review" } : node),
    };
    await settle(canvas);
    expect(active()).toBe(raisedAction);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);

    canvas.graph = { nodes: namedSteps.filter(({ id }) => id !== "review"), connections: [] };
    await settle(canvas);
    expect(revealControls(canvas).picker.value).toBe("publish");
    expect(active()).toBe(action(canvas, "publish"));

    canvas.graph = initialGraph;
    await settle(canvas);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    expect(active()).toBe(action(canvas, "publish"));
    expect(revealControls(canvas).picker.value).toBe("publish");
    expect(requests).toEqual([]);
  });

  it("keeps host focus that is claimed during the render that removes the focused node", async () => {
    const { canvas, after, requests } = await mount();
    const review = action(canvas, "review");
    review.focus();
    expect(active()).toBe(review);
    const host = {
      hostUpdated: () => {
        after.focus();
        canvas.removeController(host);
      },
    };
    canvas.addController(host);
    canvas.graph = { nodes: namedSteps.filter(({ id }) => id !== "review"), connections: [] };
    await settle(canvas);

    expect(getNode(canvas, "review")).toBeUndefined();
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(false);
    expect(active()).toBe(after);
    expect(requests).toEqual([]);
  });

  it.each(["body", "documentElement"] as const)(
    "respects focus explicitly claimed by the document %s during a graph update",
    async (target) => {
      const { canvas, requests } = await mount();
      const review = action(canvas, "review");
      const hostTarget = document[target];
      const originalTabIndex = hostTarget.getAttribute("tabindex");
      try {
        hostTarget.tabIndex = -1;
        review.focus();
        expect(active()).toBe(review);
        const host = {
          hostUpdated: () => {
            hostTarget.focus({ preventScroll: true });
            expect(hostTarget.matches(":focus")).toBe(true);
            canvas.removeController(host);
          },
        };
        canvas.addController(host);
        canvas.graph = { nodes: namedSteps.filter(({ id }) => id !== "review"), connections: [] };
        await settle(canvas);

        expect(getNode(canvas, "review")).toBeUndefined();
        expect(active() === hostTarget, "explicit host focus remains outside the canvas").toBe(true);
        expect(hostTarget.matches(":focus")).toBe(true);
        expect(requests).toEqual([]);
      } finally {
        if (originalTabIndex === null) hostTarget.removeAttribute("tabindex");
        else hostTarget.setAttribute("tabindex", originalTabIndex);
      }
    },
  );

  it("rechecks map eligibility when the same canvas reconnects into a moved host", async () => {
    const { canvas, frame, after, requests } = await mount(true);
    const lifecycle: string[] = [];
    canvas.addController({
      hostConnected: () => { lifecycle.push("connected"); },
      hostDisconnected: () => { lifecycle.push("disconnected"); },
    });
    const review = action(canvas, "review");
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(false);

    canvas.remove();
    frame.classList.add("move-away");
    after.focus();
    frame.append(canvas);
    await settle(canvas);
    expect(lifecycle).toEqual(["connected", "disconnected", "connected"]);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    expect(getNode(canvas, "review")?.parentElement?.getAttribute("aria-hidden")).toBe("true");
    expect(active()).toBe(after);

    frame.classList.remove("move-away");
    await expect.poll(() => getNode(canvas, "review")?.parentElement?.inert).toBe(false);
    expect(getNode(canvas, "review")?.parentElement?.getAttribute("aria-hidden")).toBeNull();
    expect(action(canvas, "review")).toBe(review);
    expect(active()).toBe(after);
    expect(requests).toEqual([]);
    await click(review);
    expect(requests).toEqual([selectRequest("review")]);
  });

  it("repairs idle eligibility when the host stylesheet partially clips only the focus outline", async () => {
    const { canvas, frame, pane, sheet, requests } = await mount(true);
    const review = action(canvas, "review");
    const publish = action(canvas, "publish");
    const face = getNode(canvas, "review")?.parentElement;
    const outline = face?.parentElement?.nextElementSibling;
    if (face == null || !(outline instanceof SVGRectElement)) throw new Error("The review action is missing its focus outline");

    const ratio = (target: Element) => new Promise<number | undefined>((resolve) => {
      const observer = new IntersectionObserver(([entry]) => {
        observer.disconnect();
        resolve(entry?.intersectionRatio);
      });
      observer.observe(target);
    });
    const hostState = () => ({
      width: frame.offsetWidth, height: frame.offsetHeight, paneWidth: pane.clientWidth,
      scroll: [pane.scrollLeft, pane.scrollTop], viewport: canvas.viewport,
    });
    const actionState = () => ({ focused: focusId(canvas), inert: face.inert, hidden: face.getAttribute("aria-hidden") });
    review.focus({ preventScroll: true });
    await settle(canvas);
    expect(actionState()).toEqual({ focused: "review", inert: false, hidden: null });
    expect(await ratio(outline)).toBe(1);

    const before = hostState();
    const left = review.getBoundingClientRect().left;
    const focusOutset = left - outline.getBoundingClientRect().left;
    const shift = pane.getBoundingClientRect().left - left + focusOutset / 2;
    expect(focusOutset).toBeGreaterThan(0);
    // Editing the adopted sheet changes position without changing a host DOM attribute.
    sheet.replaceSync(`${fixtureStyles(760)} #canvas-frame { transform: translateX(${String(shift)}px); }`);
    const partial = await ratio(outline) ?? 0;
    expect(partial).toBeGreaterThan(0);
    expect(partial).toBeLessThan(1);
    expect(await ratio(review), "the native button remains fully in view while its focus outline clips").toBe(1);
    await expect.poll(actionState, { message: "idle clipping moves native focus to the visible survivor" })
      .toEqual({ focused: "publish", inert: true, hidden: "true" });
    expect(active()).toBe(publish);
    expect(hostState()).toEqual(before);
    expect(requests).toEqual([]);

    await settle(canvas);
    sheet.replaceSync(fixtureStyles(760));
    expect(await ratio(outline)).toBe(1);
    await expect.poll(actionState, { message: "the idle outline becomes eligible again without stealing focus" })
      .toEqual({ focused: "publish", inert: false, hidden: null });
    expect(action(canvas, "review")).toBe(review);
    expect(hostState()).toEqual(before);
    expect(requests).toEqual([]);
  });

  it("releases real canvas observers and listener signals after node and canvas removal", async () => {
    const listenOnWindow = vi.spyOn(window, "addEventListener");
    const listen = vi.spyOn(EventTarget.prototype, "addEventListener");
    const observeSize = vi.spyOn(ResizeObserver.prototype, "observe");
    const releaseSize = vi.spyOn(ResizeObserver.prototype, "unobserve");
    const disconnectSize = vi.spyOn(ResizeObserver.prototype, "disconnect");
    const observeClip = vi.spyOn(IntersectionObserver.prototype, "observe");
    const releaseClip = vi.spyOn(IntersectionObserver.prototype, "unobserve");
    const disconnectClip = vi.spyOn(IntersectionObserver.prototype, "disconnect");
    const watchAttributes = vi.spyOn(MutationObserver.prototype, "observe");
    const disconnectAttributes = vi.spyOn(MutationObserver.prototype, "disconnect");
    try {
      const { canvas, frame, pane, requests } = await mount(true);
      const map = canvas.shadowRoot?.querySelector("svg");
      const removedAction = action(canvas, "revise");
      const face = getNode(canvas, "revise")?.parentElement;
      const marker = face?.parentElement?.nextElementSibling;
      const { picker, button } = revealControls(canvas);
      const resizeObserver = observeSize.mock.contexts[observeSize.mock.calls.findIndex(([target]) => target === map)];
      const intersectionObserver = observeClip.mock.contexts[observeClip.mock.calls.findIndex(([target]) => target === map)];
      expect(resizeObserver).toBeInstanceOf(ResizeObserver);
      expect(intersectionObserver).toBeInstanceOf(IntersectionObserver);
      const resizeTargets = observeSize.mock.calls.filter((_, index) => observeSize.mock.contexts[index] === resizeObserver).map(([target]) => target);
      const intersectionTargets = observeClip.mock.calls.filter((_, index) => observeClip.mock.contexts[index] === intersectionObserver).map(([target]) => target);
      expect(resizeTargets).toEqual(expect.arrayContaining([map, frame, pane, picker, button, face, removedAction, marker]));
      expect(intersectionTargets).toEqual(expect.arrayContaining([map, frame, pane, picker, button, face, removedAction, marker]));

      const registered = (target: EventTarget, name: string) => listen.mock.calls.find(
        ([type], index) => type === name && listen.mock.contexts[index] === target,
      )?.[2];
      const clickOptions = registered(canvas, "click");
      const signal = typeof clickOptions === "object" ? clickOptions.signal : undefined;
      expect(signal).toBeInstanceOf(AbortSignal);
      if (signal === undefined) throw new Error("The canvas must own an abortable native click listener");
      expect(clickOptions).toMatchObject({ capture: true, signal });
      expect(registered(canvas, "focusin")).toMatchObject({ capture: true, signal });
      expect(registered(canvas, "focusout")).toMatchObject({ signal });
      expect(registered(canvas.renderRoot, "focusin")).toMatchObject({ capture: true, signal });
      expect(registered(canvas.renderRoot, "focusout")).toMatchObject({ signal });
      expect(registered(canvas, "keydown")).toMatchObject({ signal });
      const windowSignals = listenOnWindow.mock.calls.map(([type, , options]) => [type, typeof options === "object" ? options.signal : undefined]);
      expect(windowSignals).toEqual(expect.arrayContaining([["resize", signal], ["scroll", signal]]));
      expect(registered(pane, "scroll")).toMatchObject({ signal });
      expect(signal.aborted).toBe(false);

      const unchangedSizeCalls = observeSize.mock.calls.length;
      const unchangedClipCalls = observeClip.mock.calls.length;
      window.dispatchEvent(new Event("resize"));
      expect(observeSize.mock.calls).toHaveLength(unchangedSizeCalls);
      expect(observeClip.mock.calls).toHaveLength(unchangedClipCalls);

      canvas.graph = { nodes: namedSteps.filter(({ id }) => id !== "revise"), connections: [] };
      await settle(canvas);
      expect(getNode(canvas, "revise")).toBeUndefined();
      expect(releaseSize.mock.calls.map(([target]) => target)).toEqual(expect.arrayContaining([face, removedAction, marker]));
      expect(releaseClip.mock.calls.map(([target]) => target)).toEqual(expect.arrayContaining([face, removedAction, marker]));
      expect(requests).toEqual([]);

      const attributesObserver = watchAttributes.mock.contexts[watchAttributes.mock.calls.findIndex(([target]) => target === pane)];
      expect(attributesObserver).toBeInstanceOf(MutationObserver);
      canvas.remove();
      expect(disconnectAttributes.mock.contexts).toContain(attributesObserver);
      expect(signal.aborted).toBe(true);
      expect(disconnectSize.mock.contexts).toContain(resizeObserver);
      expect(disconnectClip.mock.contexts).toContain(intersectionObserver);

      const previousSizeCalls = observeSize.mock.calls.length;
      const previousClipCalls = observeClip.mock.calls.length;
      const previousListenerCalls = listen.mock.calls.length;
      frame.append(canvas);
      await settle(canvas);
      expect(observeSize.mock.calls.slice(previousSizeCalls).map(([target]) => target)).toContain(map);
      expect(observeClip.mock.calls.slice(previousClipCalls).map(([target]) => target)).toContain(map);
      const newPaneOptions = listen.mock.calls.find(([type], index) =>
        index >= previousListenerCalls && type === "scroll" && listen.mock.contexts[index] === pane)?.[2];
      const newSignal = typeof newPaneOptions === "object" ? newPaneOptions.signal : undefined;
      expect(newSignal).toBeInstanceOf(AbortSignal);
      expect(newSignal).not.toBe(signal);
      expect(newSignal?.aborted).toBe(false);
      expect(requests).toEqual([]);
    } finally {
      for (const spy of [listen, observeSize, releaseSize, disconnectSize, observeClip, releaseClip, disconnectClip, watchAttributes, disconnectAttributes, listenOnWindow]) spy.mockRestore();
    }
  });

  it("recovers clipped focus synchronously on an enclosing pane's own scroll event", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.replaceSync(fixtureStyles(400));
    await settle(canvas);
    const review = action(canvas, "review");
    review.focus();
    expect(active()).toBe(review);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(false);

    pane.scrollLeft = 260;
    pane.dispatchEvent(new Event("scroll"));
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    expect(active()).toBe(action(canvas, "publish"));
    expect(pane.scrollLeft).toBe(260);
    expect(canvas.viewport).toEqual(initialViewport);
    expect(requests).toEqual([]);
  });

  it("switches scroll subscriptions when the host assigns the canvas to a different slotted pane", async () => {
    const { canvas } = await mount();
    const host = document.createElement("section");
    const requests: string[] = [];
    for (const type of requestTypes) host.addEventListener(type, (event) => { requests.push(event.type); });
    const shadow = host.attachShadow({ mode: "open" });
    const first = document.createElement("div");
    const second = document.createElement("div");
    const firstSlot = document.createElement("slot");
    const secondSlot = document.createElement("slot");
    firstSlot.name = "first";
    secondSlot.name = "second";
    second.id = "narrow";
    first.append(firstSlot);
    second.append(secondSlot);
    const layout = new CSSStyleSheet();
    layout.replaceSync("div { overflow: auto; inline-size: 760px; block-size: 440px; } #narrow { inline-size: 400px; }");
    shadow.adoptedStyleSheets = [layout];
    shadow.append(first, second);
    document.body.replaceChildren(host);

    const listenFirst = vi.spyOn(first, "addEventListener");
    const stopFirst = vi.spyOn(first, "removeEventListener");
    const listenSecond = vi.spyOn(second, "addEventListener");
    try {
      canvas.slot = "first";
      host.append(canvas);
      await settle(canvas);
      expect(canvas.assignedSlot).toBe(firstSlot);
      expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(false);
      const scrollHandler = listenFirst.mock.calls.find(([type]) => type === "scroll")?.[1];
      expect(scrollHandler).toBeInstanceOf(Function);
      window.dispatchEvent(new Event("resize"));
      expect(listenFirst.mock.calls.filter(([type]) => type === "scroll")).toHaveLength(1);

      canvas.slot = "second";
      await expect.poll(() => getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
      expect(canvas.assignedSlot).toBe(secondSlot);
      expect(stopFirst.mock.calls.find(([type]) => type === "scroll")?.[1]).toBe(scrollHandler);
      expect(listenSecond.mock.calls.find(([type]) => type === "scroll")?.[1]).toBe(scrollHandler);
      await settle(canvas);
      const map = canvas.shadowRoot?.querySelector("svg");
      if (map === null || map === undefined) throw new Error("The slotted canvas is missing its map");
      const measure = vi.spyOn(map, "getBoundingClientRect");
      try {
        first.setAttribute("data-previous-pane", "");
        await Promise.resolve();
        expect(measure, "attributes on the abandoned pane cannot refresh the canvas").not.toHaveBeenCalled();
      } finally {
        measure.mockRestore();
      }
      expect(requests).toEqual([]);
    } finally {
      listenFirst.mockRestore();
      stopFirst.mockRestore();
      listenSecond.mockRestore();
    }
  });

  it("remeasures edge anchors when the host enlarges fully visible node controls", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const card = getNode(canvas, "review");
    const map = canvas.shadowRoot?.querySelector("svg");
    const edge = map?.querySelector("path");
    if (card === undefined || map === undefined || map === null || edge === undefined || edge === null) {
      throw new Error("The size change fixture needs its displayed node and edge");
    }
    const start = () => edge.getPointAtLength(0).x;
    const initialStart = start();
    const initialWidth = card.getBoundingClientRect().width;
    expect(card.parentElement?.inert).toBe(false);

    sheet.replaceSync(`${fixtureStyles(760)}\n${tag} { --ocelle-target-min: 56px; }`);
    await expect.poll(start).toBeGreaterThan(initialStart + 20);
    const rect = card.getBoundingClientRect();
    expect(rect.width).toBeGreaterThan(initialWidth + 20);
    expect(start()).toBeCloseTo(rect.right - map.getBoundingClientRect().left, 0);
    const foreign = card.closest("foreignObject");
    expect(foreign?.getAttribute("width")).toBe(String(card.parentElement?.offsetWidth));
    expect(foreign?.getAttribute("height")).toBe(String(card.parentElement?.offsetHeight));
    expect(card.parentElement?.inert).toBe(false);
    expect(canvas.layout).toEqual(initialLayout);
    expect(canvas.viewport).toEqual(initialViewport);
    expect(requests).toEqual([]);
  });

  it("updates SVG and edge geometry for a height change at a fixed step width", async () => {
    const { canvas, requests } = await mount();
    const card = getNode(canvas, "review");
    const foreign = card?.closest("foreignObject");
    const edge = canvas.shadowRoot?.querySelector<SVGPathElement>("svg path");
    expect(foreign).toBeInstanceOf(SVGForeignObjectElement);
    expect(edge).toBeInstanceOf(SVGPathElement);
    if (foreign === null || foreign === undefined || edge === null || edge === undefined) {
      throw new Error("The height-change fixture needs a positioned step and edge");
    }
    const previousWidth = Number(foreign.getAttribute("width"));
    const previousHeight = Number(foreign.getAttribute("height"));
    const previousAnchor = edge.getPointAtLength(0);

    canvas.graph = {
      ...canvas.graph,
      nodes: canvas.graph.nodes.map((node) => node.id === "review"
        ? { ...node, label: "Initial review of the complete authoring proposal with feedback from its accountable reviewer" }
        : node),
    };
    await settle(canvas);
    const measuredHeight = card?.parentElement?.offsetHeight;
    expect(measuredHeight).toBeGreaterThan(previousHeight);
    expect(foreign.getAttribute("height")).toBe(String(measuredHeight));
    expect(Number(foreign.getAttribute("width"))).toBe(previousWidth);
    const movedAnchor = edge.getPointAtLength(0);
    expect(movedAnchor.x).toBe(previousAnchor.x);
    expect(movedAnchor.y).toBeGreaterThan(previousAnchor.y);
    expect(requests).toEqual([]);
  });

  it("observes the full native focus outline without writing unchanged geometry", async () => {
    const { canvas, requests } = await mount();
    const button = action(canvas, "review");
    const marker = getNode(canvas, "review")?.parentElement?.parentElement?.nextElementSibling;
    if (!(marker instanceof SVGRectElement)) throw new Error("The focus outline needs its SVG observation box");
    const style = getComputedStyle(button);
    const inset = Number.parseFloat(style.getPropertyValue("--ocelle-focus-width"))
      + Number.parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
    expect(inset).toBeGreaterThan(0);

    canvas.viewport = { x: 47, y: 38, scale: 1 };
    await settle(canvas);
    const buttonRect = button.getBoundingClientRect();
    const markerRect = marker.getBoundingClientRect();
    expect(markerRect.left).toBeCloseTo(buttonRect.left - inset, 0);
    expect(markerRect.right).toBeCloseTo(buttonRect.right + inset, 0);
    expect(markerRect.top).toBeCloseTo(buttonRect.top - inset, 0);
    expect(markerRect.bottom).toBeCloseTo(buttonRect.bottom + inset, 0);
    expect(getComputedStyle(marker).visibility).toBe("hidden");
    expect(marker.getAttribute("aria-hidden")).toBe("true");

    const mutations = new MutationObserver(() => undefined);
    mutations.observe(marker, { attributes: true });
    try {
      window.dispatchEvent(new Event("resize"));
      expect(mutations.takeRecords()).toEqual([]);
    } finally {
      mutations.disconnect();
    }
    expect(requests).toEqual([]);
  });

  it("keeps finite native focus bounds when a host token overflows", async () => {
    const { canvas, sheet, requests } = await mount();
    const button = action(canvas, "review");
    const face = getNode(canvas, "review")?.parentElement;
    const marker = face?.parentElement?.nextElementSibling;
    expect(marker).toBeInstanceOf(SVGRectElement);
    if (!(marker instanceof SVGRectElement)) throw new Error("The focus outline needs its SVG observation box");
    const size = () => ["x", "y", "width", "height"].map((name) => marker.getAttribute(name));
    const laidOut = size();
    expect(laidOut.every((value) => value !== null && Number.isFinite(Number(value)))).toBe(true);

    sheet.replaceSync(`${fixtureStyles(760)}\n${tag} { --ocelle-focus-width: 1e309px; }`);
    expect(Number.parseFloat(getComputedStyle(button).getPropertyValue("--ocelle-focus-width"))).toBe(Infinity);
    window.dispatchEvent(new Event("resize"));
    expect(size()).toEqual(laidOut);
    expect(face?.inert).toBe(true);

    sheet.replaceSync(fixtureStyles(760));
    window.dispatchEvent(new Event("resize"));
    expect(face?.inert).toBe(false);
    expect(size()).toEqual(laidOut);
    expect(requests).toEqual([]);
  });

  it("leaves stable visible and clipped accessibility states untouched on resize", async () => {
    const { canvas, requests } = await mount();
    const visible = getNode(canvas, "review")?.parentElement;
    const clipped = getNode(canvas, "revise")?.parentElement;
    expect(visible).toBeInstanceOf(HTMLElement);
    expect(clipped).toBeInstanceOf(HTMLElement);
    if (visible === null || visible === undefined || clipped === null || clipped === undefined) {
      throw new Error("The fixture needs visible and clipped steps");
    }
    expect(visible.getAttribute("aria-hidden")).toBeNull();
    expect(clipped.getAttribute("aria-hidden")).toBe("true");
    const mutations = new MutationObserver(() => undefined);
    for (const face of [visible, clipped]) mutations.observe(face, { attributeFilter: ["aria-hidden"] });
    try {
      window.dispatchEvent(new Event("resize"));
      expect(mutations.takeRecords()).toEqual([]);
    } finally {
      mutations.disconnect();
    }
    expect(requests).toEqual([]);
  });

  it("moves the native tab stop with node focus and restores host entry after blur", async () => {
    const { canvas, before, requests } = await mount();
    const review = action(canvas, "review");
    const publish = action(canvas, "publish");
    expect([review.tabIndex, publish.tabIndex]).toEqual([-1, 0]);

    review.focus({ preventScroll: true });
    expect(active()).toBe(review);
    expect([review.tabIndex, publish.tabIndex]).toEqual([0, -1]);
    const step = getNode(canvas, "review");
    if (step === undefined) throw new Error("The focused step must still exist");
    const refocus = vi.spyOn(step, "focus");
    try {
      window.dispatchEvent(new Event("resize"));
      expect(refocus).not.toHaveBeenCalled();
    } finally {
      refocus.mockRestore();
    }

    before.focus();
    await Promise.resolve();
    expect(active()).toBe(before);
    expect([review.tabIndex, publish.tabIndex]).toEqual([-1, 0]);
    expect(requests).toEqual([]);
  });

  it("moves the tab stop before a local focus handler runs and restores it on a local blur", async () => {
    const { canvas, requests } = await mount(true);
    const { picker } = revealControls(canvas);
    const review = action(canvas, "review");
    const publish = action(canvas, "publish");
    const stops = () => [review.tabIndex, publish.tabIndex];
    const duringFocus: number[][] = [];
    review.addEventListener("focusin", () => { duringFocus.push(stops()); }, { once: true });
    picker.focus();
    expect(active()).toBe(picker);
    expect(stops()).toEqual([-1, 0]);

    review.focus({ preventScroll: true });
    expect(active()).toBe(review);
    expect(duringFocus).toEqual([[0, -1]]);
    expect(stops()).toEqual([0, -1]);
    picker.focus();
    await Promise.resolve();
    expect(active()).toBe(picker);
    expect(stops()).toEqual([-1, 0]);
    expect(requests).toEqual([]);
  });

  it("refreshes the visible native actions after Lit renders and before observers deliver", async () => {
    const { canvas, requests } = await mount();
    const review = getNode(canvas, "review");
    const publish = getNode(canvas, "publish");
    expect(review?.parentElement?.inert).toBe(false);
    expect(publish?.parentElement?.inert).toBe(false);
    if (review === undefined) throw new Error("The geometry update needs a rendered workflow node");

    const pending = Promise.withResolvers<boolean>();
    const nodeUpdate = vi.spyOn(review, "updateComplete", "get").mockReturnValue(pending.promise);
    try {
      canvas.viewport = { ...initialViewport, x: -240 };
      await canvas.updateComplete;
      await Promise.all([publish?.updateComplete]);
      await Promise.resolve();
      expect(review.parentElement?.inert, "geometry waits for the child render").toBe(false);

      pending.resolve(true);
      await Promise.all([review.updateComplete, publish?.updateComplete]);
      await Promise.resolve();
      expect(review.parentElement?.inert).toBe(true);
      expect(review.parentElement?.getAttribute("aria-hidden")).toBe("true");
      expect(publish?.parentElement?.inert).toBe(false);
      expect(action(canvas, "publish").tabIndex).toBe(0);
      expect(requests).toEqual([]);
    } finally {
      pending.resolve(true);
      nodeUpdate.mockRestore();
    }
  });

  it("skips map measurement for named focus and a node blur queued before disconnect", async () => {
    const { canvas, before, requests } = await mount();
    const map = canvas.shadowRoot?.querySelector("svg");
    expect(map).toBeInstanceOf(SVGSVGElement);
    if (map === null || map === undefined) throw new Error("The canvas needs a native SVG map");
    const measure = vi.spyOn(map, "getScreenCTM");
    try {
      const { picker } = revealControls(canvas);
      picker.focus();
      expect(active()).toBe(picker);
      expect(measure).not.toHaveBeenCalled();

      before.focus();
      await Promise.resolve();
      expect(active()).toBe(before);
      expect(measure).not.toHaveBeenCalled();

      action(canvas, "review").focus({ preventScroll: true });
      expect(measure).toHaveBeenCalled();
      before.focus();
      canvas.remove();
      measure.mockClear();
      await Promise.resolve();
      expect(measure).not.toHaveBeenCalled();
      expect(active()).toBe(before);
      expect(requests).toEqual([]);
    } finally {
      measure.mockRestore();
    }
  });

  it("cancels a stale native activation before the geometry observers deliver", async () => {
    const { canvas, frame, before, requests } = await mount(true);
    const publish = action(canvas, "publish");
    before.focus();
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(false);

    frame.classList.add("move-away");
    const activation = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(publish.dispatchEvent(activation)).toBe(false);
    expect(activation.defaultPrevented).toBe(true);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(active()).toBe(before);
    expect(requests).toEqual([]);

    frame.classList.remove("move-away");
    await settle(canvas);
    expect(getNode(canvas, "publish")?.parentElement?.inert, "the same-task host restore makes the stale action available again").toBe(false);
    await click(publish);
    expect(requests).toEqual([selectRequest("publish")]);
  });

  it("checks rounded clip corners before a click and reveals the same node after the host reopens the contour", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; }", sheet.cssRules.length);
    sheet.insertRule("#canvas-pane.corner { clip-path: inset(0 255px 72px 0 round 100px); }", sheet.cssRules.length);
    sheet.insertRule("#canvas-pane.open { clip-path: inset(0 round 4px); }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 24, y: 14 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    const { left, right, top, bottom } = publish.getBoundingClientRect();
    const root = publish.getRootNode() as ShadowRoot;
    const hit = (x: number, y: number) => root.elementFromPoint(x, y) === publish;
    publish.focus({ preventScroll: true });
    expect(active()).toBe(publish);
    expect(hit(right - 4, bottom - 4)).toBe(true);
    pane.classList.add("corner");
    expect(hit((left + right) / 2, (top + bottom) / 2), "the visible center alone cannot prove eligibility").toBe(true);
    expect(hit(right - 4, bottom - 4), "Chromium clips the action corner inside the inset bounding box").toBe(false);
    const clickWhileClipped = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(publish.dispatchEvent(clickWhileClipped), "the stale action cannot request selection").toBe(false);
    expect(requests).toEqual([]);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);

    const { picker, button } = revealControls(canvas);
    picker.value = "publish";
    picker.dispatchEvent(new Event("change"));
    await canvas.updateComplete;
    button.focus();
    pane.classList.add("open");
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(hit((left + right) / 2, (top + bottom) / 2), "the original action itself is still inert").toBe(false);
    button.click();
    expect(active()).toBe(publish);
    expect(requests).toEqual([]);
    expect(hit((left + right) / 2, (top + bottom) / 2), "the browser probe leaves the actual native action hittable").toBe(true);
    await click(publish);
    expect(requests).toEqual([selectRequest("publish")]);

    await settle(canvas);
    pane.classList.remove("open");
    await expect.poll(() => focusId(canvas), { message: "an idle host class change recomputes a corner-only clip" }).toBe("review");
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(requests).toEqual([selectRequest("publish")]);
  });

  it("probes only host insets and remains keyboard-accessible when a host disables pointer input", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("The canvas is missing its shadow root");
    const pointQuery = vi.spyOn(root, "elementFromPoint");
    try {
      const review = action(canvas, "review");
      review.focus({ preventScroll: true });
      expect(active()).toBe(review);
      expect(pointQuery, "a plain host does not need contour hit tests").not.toHaveBeenCalled();
      sheet.insertRule("#canvas-pane.pointer-off { clip-path: inset(0 round 4px); pointer-events: none; }");
      pane.classList.add("pointer-off");
      await settle(canvas);
      expect(active()).toBe(review);
      expect(getNode(canvas, "review")?.parentElement?.inert).toBe(false);
      expect(pointQuery).toHaveBeenCalled();
      expect(requests).toEqual([]);
    } finally {
      pointQuery.mockRestore();
    }
  });

  it("keeps the fully visible node eligible where only its neighbor intersects a polygon boundary", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; }", sheet.cssRules.length);
    sheet.insertRule("#canvas-pane.notched { clip-path: polygon(0 0, 100% 0, 100% 318px, 394px 318px, 394px 328px, 100% 328px, 100% 100%, 0 100%); }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 24, y: 14 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    const review = action(canvas, "review");
    publish.focus({ preventScroll: true });
    pane.classList.add("notched");
    const { left, right, top, bottom } = publish.getBoundingClientRect();
    const root = publish.getRootNode() as ShadowRoot;
    const center = (left + right) / 2;
    expect(publish.contains(root.elementFromPoint(center, (top + bottom) / 2))).toBe(true);
    expect(publish.contains(root.elementFromPoint(center, top + 10))).toBe(false);

    const nativeClick = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(publish.dispatchEvent(nativeClick), "the contour crossing makes Publish unavailable in the same input turn").toBe(false);
    expect(active()).toBe(review);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(requests).toEqual([]);
    await click(review);
    expect(requests).toEqual([selectRequest("review")]);
  });

  it("requires browser visibility when an action lies wholly in a polygon cutout", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; }", sheet.cssRules.length);
    sheet.insertRule("#canvas-pane.cutout { clip-path: polygon(0 0, 100% 0, 100% 282px, 240px 282px, 240px 386px, 100% 386px, 100% 100%, 0 100%); }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 24, y: 14 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    publish.focus({ preventScroll: true });
    expect(active()).toBe(publish);

    const { left, right, top, bottom } = publish.getBoundingClientRect();
    const root = publish.getRootNode() as ShadowRoot;
    const hit = () => publish.contains(root.elementFromPoint((left + right) / 2, (top + bottom) / 2));
    expect(hit()).toBe(true);
    pane.classList.add("cutout");
    expect(hit()).toBe(false);
    const nativeClick = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(publish.dispatchEvent(nativeClick)).toBe(false);
    expect(active()).toBe(action(canvas, "review"));
    expect(requests).toEqual([]);
  });

  it.each([
    { name: "a translated polygon", style: "transform: translateX(1px);", curve: null },
    { name: "an ellipse", style: "", curve: { x: 300, y: 115, radiusX: 440, radiusY: 150 } },
    { name: "a circle", style: "", curve: { x: 228, y: 5, radiusX: 268, radiusY: 268 } },
  ])("guards live native focus and accepts an exact named reveal through $name", async ({ style, curve }) => {
    const { canvas, pane, sheet, requests } = await mount(true);
    reserveFixtureMapHeight(canvas, sheet);
    sheet.insertRule(`#canvas-pane { block-size: 445px; overflow: visible; ${style} }`, sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 24, y: 14 }, { nodeId: "publish", x: 330, y: 236 }];
    await document.fonts.ready;
    await settle(canvas);
    const publish = action(canvas, "publish");
    const paneBox = pane.getBoundingClientRect();
    const notchTop = publish.getBoundingClientRect().top - paneBox.top + 5;
    const notchBottom = notchTop + 10;
    let path = `polygon(0 0, 100% 0, 100% ${String(notchTop)}px, 394px ${String(notchTop)}px,
      394px ${String(notchBottom)}px, 100% ${String(notchBottom)}px, 100% 100%, 0 100%)`;
    let clip = paneBox;
    if (curve !== null) {
      const { x, y, radiusX, radiusY } = curve;
      path = radiusX === radiusY ? `circle(${String(radiusX)}px at ${String(x)}px ${String(y)}px)`
        : `ellipse(${String(radiusX)}px ${String(radiusY)}px at ${String(x)}px ${String(y)}px)`;
      clip = new DOMRect(paneBox.left + x - radiusX, paneBox.top + y - radiusY, 2 * radiusX, 2 * radiusY);
    }
    sheet.insertRule(`#canvas-pane.round-five-clip { clip-path: ${path}; }`, sheet.cssRules.length);
    const proposed = measuredRevealViewport(canvas, publish, fixtureMapCenter(canvas, clip));
    publish.focus({ preventScroll: true });
    expect(active()).toBe(publish);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    pane.classList.add("round-five-clip");
    const nativeClick = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(publish.dispatchEvent(nativeClick), "live clipping blocks this action before a geometry callback").toBe(false);
    expect(active()).toBe(action(canvas, "review"));
    expect(requests).toEqual([]);

    const reveal = await askReveal(canvas, "publish");
    const proposal = { type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false };
    expect(requests).toEqual([proposal]);
    expect(active()).toBe(reveal);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(publish);
    expect(action(canvas, "publish")).toBe(publish);
    expectPaintedOutline(pane, publish);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([proposal]);
  });

  it("skips the polygon-clipped Step control and focuses the painted Reveal fallback", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const { picker, button } = revealControls(canvas);
    const publish = action(canvas, "publish");
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("The canvas is missing its shadow root");
    const paneBounds = pane.getBoundingClientRect();
    const step = picker.getBoundingClientRect();
    const reveal = button.getBoundingClientRect();
    const left = step.left - paneBounds.left - 2;
    const right = step.right - paneBounds.left + 2;
    const cut = step.bottom - paneBounds.top + 2;
    const bottom = Math.max(step.bottom, reveal.bottom) - paneBounds.top + 8;
    sheet.insertRule(`#canvas-pane.fallback-notch { clip-path: polygon(0 0, ${String(left)}px 0, ${String(left)}px ${String(cut)}px, ${String(right)}px ${String(cut)}px, ${String(right)}px 0, 100% 0, 100% ${String(bottom)}px, 0 ${String(bottom)}px); }`);
    await settle(canvas);
    publish.focus({ preventScroll: true });
    expect(active()).toBe(publish);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    pane.classList.add("fallback-notch");
    const hit = (element: HTMLElement) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return element.contains(root.elementFromPoint((left + right) / 2, (top + bottom) / 2));
    };
    expect([hit(picker), hit(button)]).toEqual([false, true]);
    expect(picker.disabled).toBe(false);
    expect(button.disabled).toBe(false);
    const nativeClick = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(publish.dispatchEvent(nativeClick)).toBe(false);
    expect(active(), "only the painted named control can receive fallback focus").toBe(button);
    expect(requests).toEqual([]);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it.each([
    { name: "an ellipse", path: "ellipse(320px 195px at 280px 195px)" },
    { name: "a circle", path: "circle(260px at 268px 185px)" },
  ])("uses the browser clip for $name whose corner lies inside the measured bounding box", async ({ path }) => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; }", sheet.cssRules.length);
    sheet.insertRule(`#canvas-pane.ellipse-corner { clip-path: ${path}; }`, sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 24, y: 14 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    publish.focus({ preventScroll: true });
    expect(active()).toBe(publish);
    const { left, right, top, bottom } = publish.getBoundingClientRect();
    const root = publish.getRootNode() as ShadowRoot;
    const hit = (x: number, y: number) => publish.contains(root.elementFromPoint(x, y));
    expect(hit(right - 4, bottom - 4)).toBe(true);
    pane.classList.add("ellipse-corner");
    expect(hit((left + right) / 2, (top + bottom) / 2)).toBe(true);
    expect(hit(right - 4, bottom - 4)).toBe(false);
    const nativeClick = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(publish.dispatchEvent(nativeClick)).toBe(false);
    expect(active()).toBe(action(canvas, "review"));
    expect(requests).toEqual([]);
  });

  it("uses a visible action placement when the center of the proposal bounds crosses a polygon notch", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; clip-path: polygon(0 0, 100% 0, 100% 200px, 240px 200px, 240px 385px, 100% 385px, 100% 100%, 0 100%); }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 24, y: 14 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    const reveal = await askReveal(canvas, "publish");
    const proposed = { x: -306, y: -222, scale: 1 };
    const proposal = { type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false };
    expect(requests).toEqual([proposal]);
    expect(active()).toBe(reveal);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(publish);
    expect(requests).toEqual([proposal]);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it("proposes the empty C-shaped pane's lower arm and focuses the original action on acceptance", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    reserveFixtureMapHeight(canvas, sheet);
    const lowerArmTop = 360;
    sheet.insertRule(`#canvas-pane { block-size: 445px; overflow: visible; transform: translateX(1px);
      clip-path: polygon(0 0, 100% 0, 100% 65px, 180px 65px, 180px ${String(lowerArmTop)}px, 100% ${String(lowerArmTop)}px, 100% 100%, 0 100%); }`, sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 330, y: 160 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    const initial = canvas.viewport;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    const paneBox = pane.getBoundingClientRect();
    const arm = new DOMRect(paneBox.left, paneBox.top + lowerArmTop, paneBox.width, paneBox.height - lowerArmTop);
    const expected = measuredRevealViewport(canvas, publish, fixtureMapCenter(canvas, arm));
    const reveal = await askReveal(canvas, "publish");
    const proposal = { type: viewport, detail: { viewport: expected }, bubbles: true, composed: true, cancelable: false };
    expect(requests, "one request places the whole focus outline in the exposed arm").toEqual([proposal]);
    expect(active()).toBe(reveal);
    expect(canvas.viewport).toEqual(initial);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    canvas.viewport = lastViewport(requests);
    await settle(canvas);
    expect(active()).toBe(publish);
    expect(action(canvas, "publish")).toBe(publish);
    expectPaintedOutline(pane, publish);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([proposal]);
    await commands.press("Enter");
    expect(requests).toEqual([proposal, selectRequest("publish")]);
  });

  it.each([
    { name: "ellipse", depth: 60 },
    { name: "circle", depth: 389 },
  ])("proposes a usable $name cap when every map action starts clipped", async ({ name, depth }) => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; transform: translateX(1px); }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 330, y: 160 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    const curveX = 200;
    const curveY = mapTopIn(canvas, pane) - depth;
    const path = name === "ellipse" ? `ellipse(450px 117px at ${String(curveX)}px ${String(curveY)}px)`
      : `circle(450px at ${String(curveX)}px ${String(curveY)}px)`;
    sheet.insertRule(`#canvas-pane { clip-path: ${path}; }`, sheet.cssRules.length);
    await settle(canvas);
    const initial = canvas.viewport;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    const expected = measuredRevealViewport(canvas, publish, {
      x: pane.getBoundingClientRect().left + curveX,
      y: mapOf(canvas).getBoundingClientRect().top + publish.getBoundingClientRect().height / 2 + focusTokens(publish).outset,
    });
    const reveal = await askReveal(canvas, "publish");
    const proposal = { type: viewport, detail: { viewport: expected }, bubbles: true, composed: true, cancelable: false };
    expect(requests, "the rounded clip cap contains the complete proposed focus outline").toEqual([proposal]);
    expect(active()).toBe(reveal);
    expect(canvas.viewport).toEqual(initial);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    canvas.viewport = lastViewport(requests);
    await settle(canvas);
    expect(active()).toBe(publish);
    expect(action(canvas, "publish")).toBe(publish);
    expectPaintedOutline(pane, publish);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([proposal]);
    await commands.press("Enter");
    expect(requests).toEqual([proposal, selectRequest("publish")]);
  });

  it("places the original action in the narrow overlap of two curved host clips", async () => {
    const { canvas, pane, frame, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; transform: translateX(1px); }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 330, y: 160 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    sheet.insertRule(`#canvas-pane { clip-path: ellipse(450px 117px at 200px ${String(mapTopIn(canvas, pane) - 60)}px); }`, sheet.cssRules.length);
    sheet.insertRule(`#canvas-frame { clip-path: ellipse(450px 117px at 250px ${String(mapTopIn(canvas, frame) - 60)}px); }`, sheet.cssRules.length);
    await settle(canvas);
    const publish = action(canvas, "publish");
    const scroll = [pane.scrollLeft, pane.scrollTop];
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    const reveal = await askReveal(canvas, "publish");
    const proposed = lastViewport(requests);
    expect(proposed.x, "the outline center is in both curved clips").toBeGreaterThan(-194);
    expect(proposed.x).toBeLessThan(-192);
    expect(requests).toHaveLength(1);
    expect(active()).toBe(reveal);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(publish);
    expectPaintedOutline(pane, publish);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toHaveLength(1);
    await commands.press("Enter");
    expect(requests.slice(1)).toEqual([selectRequest("publish")]);
  });

  it("rejects the curve center when a straight host clip cuts through the proposed outline", async () => {
    const { canvas, pane, frame, sheet, requests } = await mount(true);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; transform: translateX(1px); }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 330, y: 160 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const cutTop = mapTopIn(canvas, frame);
    sheet.insertRule(`#canvas-pane { clip-path: ellipse(450px 117px at 200px ${String(mapTopIn(canvas, pane) - 60)}px); }`, sheet.cssRules.length);
    sheet.insertRule(`#canvas-frame { clip-path: polygon(0 0, 100% 0, 100% 100%, 132px 100%, 132px ${String(cutTop)}px, 0 ${String(cutTop)}px); }`, sheet.cssRules.length);
    await settle(canvas);
    const publish = action(canvas, "publish");
    const scroll = [pane.scrollLeft, pane.scrollTop];
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    const reveal = await askReveal(canvas, "publish");
    const proposed = lastViewport(requests);
    expect(proposed.x, "the complete outline is to the right of the polygon edge").toBeGreaterThanOrEqual(-210);
    expect(requests).toHaveLength(1);
    expect(active()).toBe(reveal);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(publish);
    expectPaintedOutline(pane, publish);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toHaveLength(1);
    await commands.press("Enter");
    expect(requests.slice(1)).toEqual([selectRequest("publish")]);
  });

  it.each([
    { name: "an off-center vertical strip", path: "polygon(0 0, 100% 0, 100% 100%, 500px 100%, 500px 65px, 0 65px)" },
    { name: "a diagonal pane edge", path: "polygon(0 0, 100% 0, 100% 100%, 300px 100%, 600px 65px, 0 65px)" },
  ])("finds a usable proposal beyond the initial map center with $name", async ({ path }) => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule(`#canvas-pane { block-size: 445px; overflow: visible; clip-path: ${path}; }`, sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 330, y: 160 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    const scroll = [pane.scrollLeft, pane.scrollTop];
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(getNode(canvas, "review")?.parentElement?.inert).toBe(true);
    const reveal = await askReveal(canvas, "publish");
    const proposed = lastViewport(requests);
    expect(proposed.x).toBeGreaterThan(-58);
    expect(proposed.scale).toBe(1);
    expect(requests).toHaveLength(1);
    expect(active()).toBe(reveal);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(publish);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toHaveLength(1);
  });

  it("places the focus outline in a polygon arm that fits its height exactly", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    sheet.insertRule(`#canvas-frame, ${tag} { block-size: 434px; }`, sheet.cssRules.length);
    sheet.insertRule("#canvas-pane { block-size: 445px; overflow: visible; }", sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 330, y: 160 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const publish = action(canvas, "publish");
    const initialBounds = publish.getBoundingClientRect();
    const { outset } = focusTokens(publish);
    const armTop = initialBounds.top - pane.getBoundingClientRect().top - outset + 2;
    const armBottom = armTop + initialBounds.height + 2 * outset;
    sheet.insertRule(`#canvas-pane { clip-path: polygon(0 0, 100% 0, 100% 65px, 110px 65px,
      110px ${String(armTop)}px, 640px ${String(armTop)}px, 640px ${String(armBottom)}px,
      110px ${String(armBottom)}px, 110px 100%, 0 100%); }`, sheet.cssRules.length);
    await settle(canvas);
    const expected = measuredRevealViewport(canvas, publish, { x: fixtureMapCenter(canvas).x, y: initialBounds.top + initialBounds.height / 2 + 2 });
    const reveal = await askReveal(canvas, "publish");
    const proposed = lastViewport(requests);
    expect(proposed).toEqual(expected);
    expect(active()).toBe(reveal);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(publish);
    expect(publish.getBoundingClientRect().top - initialBounds.top).toBe(2);
    expect(paintedActionSamples(pane, publish.getBoundingClientRect())).toEqual(fullyPaintedAction);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual([0, 0]);
    expect(requests).toHaveLength(1);
  });

  it("keeps the reveal pending when every exposed arm is too narrow for the focus outline", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    reserveFixtureMapHeight(canvas, sheet);
    const upperArmBottom = 65;
    const lowerArmTop = 412;
    const spineWidth = 100;
    sheet.insertRule(`#canvas-pane { block-size: 445px; overflow: visible;
      clip-path: polygon(0 0, 100% 0, 100% ${String(upperArmBottom)}px, ${String(spineWidth)}px ${String(upperArmBottom)}px,
        ${String(spineWidth)}px ${String(lowerArmTop)}px, 100% ${String(lowerArmTop)}px, 100% 100%, 0 100%); }`, sheet.cssRules.length);
    canvas.layout = [{ nodeId: "review", x: 330, y: 160 }, { nodeId: "publish", x: 330, y: 236 }];
    await settle(canvas);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const publish = action(canvas, "publish");
    const bounds = publish.getBoundingClientRect();
    const { outset } = focusTokens(publish);
    const map = mapOf(canvas).getBoundingClientRect();
    const paneBox = pane.getBoundingClientRect();
    const upperArmHeight = paneBox.top + upperArmBottom - map.top;
    const lowerArmHeight = Math.min(map.bottom, paneBox.bottom) - paneBox.top - lowerArmTop;
    expect(Math.max(upperArmHeight, lowerArmHeight)).toBeLessThan(bounds.height + 2 * outset);
    expect(spineWidth).toBeLessThan(bounds.width + 2 * outset);
    const expected = measuredRevealViewport(canvas, publish);
    const reveal = await askReveal(canvas, "publish");
    const proposed = lastViewport(requests);
    expect(proposed).toEqual(expected);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(reveal);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toHaveLength(1);
  });

  it("keeps focus on the painted Step control after a polygon clips the pending Reveal", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const { picker, button } = revealControls(canvas);
    const reveal = await askReveal(canvas, "revise");
    expect(reveal).toBe(button);
    expect(active()).toBe(reveal);
    const proposed = lastViewport(requests);
    const before = structuredClone(requests);
    const paneBounds = pane.getBoundingClientRect();
    const revealBounds = button.getBoundingClientRect();
    const left = revealBounds.left - paneBounds.left - 2;
    const right = revealBounds.right - paneBounds.left + 2;
    const bottom = revealBounds.bottom - paneBounds.top + 8;
    sheet.insertRule(`#canvas-pane.reveal-notch { clip-path: polygon(0 0, ${String(left)}px 0, ${String(left)}px ${String(bottom - 4)}px, ${String(right)}px ${String(bottom - 4)}px, ${String(right)}px 0, 100% 0, 100% ${String(bottom)}px, 0 ${String(bottom)}px); }`);
    pane.classList.add("reveal-notch");
    await settle(canvas);
    expect(active()).toBe(picker);
    expect(requests).toEqual(before);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(picker);
    expect(requests).toEqual(before);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual([0, 0]);
  });

  it.each([
    { key: "ArrowLeft", capture: "keydown" },
    { key: "Enter", capture: "click" },
  ] as const)("uses the first native $key after the host reveals an inert action", async ({ key, capture }) => {
    const { canvas, frame, pane, sheet, requests } = await mount(true);
    const review = action(canvas, "review");
    const face = getNode(canvas, "review")?.parentElement;
    const initiator = key === "ArrowLeft" ? action(canvas, "publish") : revealControls(canvas).button;
    sheet.insertRule("#canvas-frame.shifted { transform: translateX(-80px); }");
    frame.classList.add("shifted");
    await expect.poll(() => face?.inert).toBe(true);
    initiator.focus({ preventScroll: true });
    expect(active()).toBe(initiator);
    const inputs: { trusted: boolean; exposed: boolean; inert: boolean | undefined }[] = [];
    canvas.addEventListener(capture, (event) => {
      frame.classList.remove("shifted");
      inputs.push({ trusted: event.isTrusted, exposed: review.getBoundingClientRect().left > pane.getBoundingClientRect().left, inert: face?.inert });
    }, { capture: true, once: true });

    await commands.press(key);
    expect(inputs).toEqual([{ trusted: true, exposed: true, inert: true }]);
    expect(requests).toEqual([]);
    expect(active(), `the native ${key} reaches the newly exposed Review action without a second input`).toBe(review);
  });

  it("leaves native key handling on an unmanaged light-DOM workflow node alone", async () => {
    const { canvas, requests } = await mount();
    const review = action(canvas, "review");
    const foreign = document.createElement("ocelle-workflow-node");
    foreign.nodeId = "review";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const wrapper = document.createElementNS("http://www.w3.org/2000/svg", "foreignObject");
    const face = document.createElement("div");
    face.append(foreign);
    wrapper.append(face);
    svg.append(wrapper, document.createElementNS("http://www.w3.org/2000/svg", "rect"));
    canvas.append(svg);
    await foreign.updateComplete;
    const foreignButton = foreign.shadowRoot?.querySelector("button");
    if (foreignButton == null) throw new Error("The external workflow node action is missing");
    review.focus();

    const key = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, composed: true, cancelable: true });
    expect(foreignButton.dispatchEvent(key), "the canvas does not consume input from a foreign action using the same stable ID").toBe(true);
    expect(active()).toBe(review);
    expect(requests).toEqual([]);
  });

  it("leaves a non-node control in the map to handle its own key input", async () => {
    const { canvas, requests } = await mount();
    const map = canvas.shadowRoot?.querySelector("svg");
    expect(map).toBeInstanceOf(SVGSVGElement);
    if (map == null) throw new Error("The map is missing");

    const wrapper = document.createElementNS("http://www.w3.org/2000/svg", "foreignObject");
    const face = document.createElement("div");
    const controlHost = document.createElement("div");
    const independent = control("Independent control");
    controlHost.attachShadow({ mode: "open" }).append(independent);
    face.append(controlHost);
    wrapper.append(face);
    map.append(wrapper, document.createElementNS("http://www.w3.org/2000/svg", "rect"));

    const review = action(canvas, "review");
    review.focus();
    const key = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, composed: true, cancelable: true });
    expect(independent.dispatchEvent(key), "the canvas leaves key input to a native control outside its workflow nodes").toBe(true);
    expect(active()).toBe(review);
    expect(requests).toEqual([]);
  });

  it("restores eligibility after a same-task attempt to focus a clipped node", async () => {
    const { canvas, frame, before, requests } = await mount(true);
    const publish = action(canvas, "publish");
    before.focus();
    frame.classList.add("move-away");
    publish.focus({ preventScroll: true });
    expect(active()).not.toBe(publish);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);

    frame.classList.remove("move-away");
    await settle(canvas);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(false);
    expect(active()).not.toBe(publish);
    expect(requests).toEqual([]);
  });


  it("draws the supplied branching graph, carrying the labels and source outcomes into the existing node controls", async () => {
    const { canvas, requests } = await mount();
    const rendered = [...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []];
    expect(rendered.map((step) => ({ id: step.nodeId, label: step.label, kind: step.kind, outcomes: step.outcomes }))).toEqual([
      { id: "review", label: "Initial review", kind: "Approval", outcomes: ["Approved", "Rejected"] },
      { id: "publish", label: "Publish", kind: "Publication", outcomes: ["Published"] },
      { id: "revise", label: "Revise", kind: "Planning", outcomes: [] },
    ]);
    const edges = [...canvas.shadowRoot?.querySelectorAll<SVGPathElement>("svg g[aria-hidden='true'] path") ?? []];
    expect(edges).toHaveLength(2);
    expect(edges.map((edge) => edge.getTotalLength()).every((length) => length > 0)).toBe(true);
    expect(requests).toEqual([]);
  });

  it("draws the supplied self connection outside the step card and inside the visible map", async () => {
    const { canvas, requests } = await mount();
    const connection = { sourceId: "review", outcomeId: "approved", destinationId: "review" };
    canvas.graph = { nodes: namedSteps.filter(({ id }) => id === "review"), connections: [connection] };
    canvas.layout = [{ nodeId: "review", x: 230, y: 40 }];
    await settle(canvas);
    const card = getNode(canvas, "review");
    const map = canvas.shadowRoot?.querySelector("svg");
    const edges = [...map?.querySelectorAll<SVGPathElement>("g[aria-hidden='true'] path") ?? []];
    expect(edges).toHaveLength(1);
    const [edge] = edges;
    if (edge === undefined || card === undefined || map === undefined || map === null) throw new Error("Self edge fixture missing");
    const edgeBounds = edge.getBoundingClientRect();
    const cardBounds = card.getBoundingClientRect();
    const mapBounds = map.getBoundingClientRect();
    expect(edgeBounds.right, "the loop exposes a visible arc outside the opaque step card").toBeGreaterThan(cardBounds.right + 5);
    expect(edgeBounds.height).toBeGreaterThan(5);
    expect(edgeBounds.right).toBeLessThan(cardBounds.right + cardBounds.height);
    expect(edgeBounds.right).toBeLessThan(mapBounds.right);
    expect(edgeBounds.top).toBeGreaterThan(mapBounds.top);
    expect(edgeBounds.bottom).toBeLessThan(mapBounds.bottom);
    expect(canvas.graph.connections).toEqual([connection]);
    expect(requests).toEqual([]);
  });

  it("emits exactly one composed native selection on pointer, Enter and Space without changing supplied snapshots", async () => {
    const { canvas, requests, activity } = await mount();
    const review = action(canvas, "review");
    const originalGraph = structuredClone(canvas.graph);
    const originalLayout = structuredClone(canvas.layout);
    await click(review);
    await commands.press("Enter");
    await commands.press("Space");
    const one = selectRequest("review");
    expect(requests).toEqual([one, one, one]);
    expect(activity).toEqual([selection, "native click", selection, "native click", selection, "native click"]);
    expect(canvas.graph).toEqual(originalGraph);
    expect(canvas.layout).toEqual(originalLayout);
    expect(canvas.selectedNodeId).toBe("publish");
    expect(action(canvas, "publish").getAttribute("aria-pressed")).toBe("true");
    expect(review.getAttribute("aria-pressed")).toBe("false");

    canvas.graph = {
      ...canvas.graph,
      nodes: canvas.graph.nodes.map((step) => step.id === "review" ? { ...step, label: "Final review" } : step),
    };
    await settle(canvas);
    expect(action(canvas, "review")).toBe(review);
    expect(active()).toBe(review);
    expect(review.textContent.trim()).toBe("Final review");
    expect(requests).toEqual([one, one, one]);
    await commands.press("Enter");
    expect(requests).toEqual([one, one, one, one]);
  });

  it("distinguishes repeated step titles through the native accessible names and named destinations", async () => {
    const { canvas, requests } = await mount();
    const publish = action(canvas, "publish");
    canvas.graph = {
      ...canvas.graph,
      nodes: canvas.graph.nodes.map((step) => step.id === "publish" ? { ...step, label: "Initial review" } : step),
    };
    await settle(canvas);
    expect(action(canvas, "publish")).toBe(publish);
    const names = (await axButtons()).filter((name) => name.startsWith("Initial review"));
    expect(names).toHaveLength(2);
    expect(new Set(names).size).toBe(2);
    const { picker } = revealControls(canvas);
    const named = [...picker.options].filter((option) => option.value === "review" || option.value === "publish");
    expect(named.map((option) => option.value)).toEqual(["review", "publish"]);
    expect(new Set(named.map((option) => option.textContent)).size).toBe(2);
    expect(requests).toEqual([]);
  });

  it("drops an interrupted press across a keyed replacement and selects only on a fresh activation", async () => {
    const { canvas, requests } = await mount();
    const review = action(canvas, "review");
    const pressed = point(review);
    await commands.pointerPath([{ ...pressed, down: true }]);
    canvas.graph = {
      nodes: canvas.graph.nodes.map((step) => step.id === "review" ? { ...step, id: "new-review" } : step),
      connections: canvas.graph.connections.filter((connection) => connection.sourceId !== "review"),
    };
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === "review" ? { ...entry, nodeId: "new-review" } : entry);
    await settle(canvas);
    const replacement = action(canvas, "new-review");
    expect(replacement).not.toBe(review);
    await commands.pointerPath([{ ...pressed, up: true }]);
    expect(requests).toEqual([]);
    await click(replacement);
    expect(requests).toEqual([selectRequest("new-review")]);
  });

  it("has one entry in each Tab direction and keeps arrows and endpoints bounded to visible actions", async () => {
    const fixture = await mount();
    const { canvas, requests } = fixture;
    const publish = action(canvas, "publish");
    expect(await tabGroup(fixture)).toEqual(["publish"]);
    expect(await tabGroup(fixture, true)).toEqual(["publish"]);

    publish.focus({ preventScroll: true });
    await commands.press("ArrowRight");
    expect(focusId(canvas)).toBe("publish");
    await commands.press("ArrowUp");
    expect(focusId(canvas)).toBe("review");
    await commands.press("ArrowLeft");
    expect(focusId(canvas)).toBe("review");
    await commands.press("End");
    expect(focusId(canvas)).toBe("publish");
    await commands.press("Home");
    expect(focusId(canvas)).toBe("review");
    await commands.press("ArrowDown");
    expect(focusId(canvas)).toBe("publish");
    expect(requests).toEqual([]);
  });

  it("uses the eligible survivor and then a named fallback without pulling external focus into the canvas", async () => {
    const { canvas, before, requests } = await mount();
    const review = action(canvas, "review");
    review.focus({ preventScroll: true });
    expect(focusId(canvas)).toBe("review");
    canvas.viewport = { ...initialViewport, x: -240 };
    await settle(canvas);
    expect(focusId(canvas)).toBe("publish");
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter((step) => step.id !== "publish") };
    await settle(canvas);
    const { picker, button } = revealControls(canvas);
    expect([picker, button]).toContain(active());
    before.focus();
    canvas.graph = { nodes: [], connections: [] };
    await settle(canvas);
    expect(active()).toBe(before);
    expect(requests).toEqual([]);
  });

  it("retains a native named tab stop when the last focused step is removed", async () => {
    const fixture = await mount();
    const { canvas, requests } = fixture;
    canvas.graph = { nodes: namedSteps.filter(({ id }) => id === "review"), connections: [] };
    await settle(canvas);
    action(canvas, "review").focus({ preventScroll: true });
    expect(focusId(canvas)).toBe("review");

    canvas.graph = { nodes: [], connections: [] };
    await settle(canvas);
    const { picker, button } = revealControls(canvas);
    expect(active(), "the empty canvas keeps focus on its visible named picker").toBe(picker);
    expect(picker.disabled).toBe(false);
    expect(picker.options).toHaveLength(0);
    expect(button.disabled).toBe(true);
    fixture.before.focus();
    await commands.press("Tab");
    expect(active()).toBe(picker);
    const forward = await reachableCanvasControls(fixture);
    const reverse = await reachableCanvasControls(fixture, true);
    expect(forward.filter((element) => element !== picker)).toEqual([
      measuredDockButton(canvas, "out"), measuredDockButton(canvas, "in"),
    ]);
    expect(reverse).toEqual(forward.toReversed());
    expect(forward).not.toContain(button);
    expect(requests).toEqual([]);
  });

  it("keeps an eligible focused action through a host reorder of keyed nodes without emitting requests", async () => {
    const { canvas, requests } = await mount();
    const publish = action(canvas, "publish");
    publish.focus({ preventScroll: true });
    canvas.graph = {
      ...canvas.graph,
      nodes: [...canvas.graph.nodes].reverse(),
    };
    await settle(canvas);
    expect(action(canvas, "publish")).toBe(publish);
    expect(active()).toBe(publish);
    expect(requests).toEqual([]);
  });

  it("keeps focus on the named reveal control while the host withholds the view and hands off when accepted", async () => {
    const { canvas, requests } = await mount();
    const revise = action(canvas, "revise");
    const reveal = await askReveal(canvas, "revise");
    const view = lastViewport(requests);
    expect(requests).toHaveLength(1);
    await settle(canvas);
    expect(active()).toBe(reveal);
    expect(canvas.viewport).toEqual(initialViewport);
    revise.focus({ preventScroll: true });
    expect(active()).toBe(reveal);
    const hiddenNames = await axButtons();
    expect(hiddenNames.some((name) => name.startsWith("Revise"))).toBe(false);

    canvas.viewport = view;
    await expect.poll(() => active()).toBe(revise);
    expect(action(canvas, "revise")).toBe(revise);
    expect(requests).toHaveLength(1);
    const restoredNames = await axButtons();
    expect(restoredNames.some((name) => name.startsWith("Revise"))).toBe(true);
  });

  it.each(["no change", "removed step", "removed position", "redirected focus", "partial viewport", "revealing viewport"] as const)(
    "revalidates a trusted Step reveal when its native focus listener supplies %s",
    async (response) => {
      const { canvas, pane, before, after, requests } = await mount(true);
      const reveal = await askReveal(canvas, "revise");
      const { picker } = revealControls(canvas);
      const proposed = lastViewport(requests);
      const proposal = presentationRequest(viewport, { viewport: proposed });
      expect(requests).toEqual([proposal]);
      expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(true);

      const original = { graph: canvas.graph, layout: canvas.layout, viewport: canvas.viewport, selection: canvas.selectedNodeId };
      const suppliedGraph = response === "removed step" ? { ...original.graph, nodes: original.graph.nodes.filter(({ id }) => id !== "revise") } : original.graph;
      const suppliedLayout = response === "removed position" ? original.layout.filter(({ nodeId }) => nodeId !== "revise") : original.layout;
      const suppliedViewport = response === "revealing viewport" ? proposed : response === "partial viewport"
        ? { ...proposed, x: Math.trunc(proposed.x / 2), y: Math.trunc(proposed.y / 2) } : original.viewport;
      const needsRequest = response === "no change" || response === "partial viewport";
      const scroll = [pane.scrollLeft, pane.scrollTop];
      const native: { event: string; trusted: boolean }[] = [];
      before.focus({ preventScroll: true });
      expect(active()).toBe(before);
      pane.addEventListener("mousedown", (event) => {
        if (event.composedPath()[0] === reveal) event.preventDefault();
      }, { capture: true, once: true });
      pane.addEventListener("click", (event) => {
        if (event.composedPath()[0] === reveal) native.push({ event: "click", trusted: event.isTrusted });
      }, { capture: true, once: true });
      reveal.addEventListener("focus", (event) => {
        native.push({ event: "focus", trusted: event.isTrusted });
        canvas.graph = suppliedGraph;
        canvas.layout = suppliedLayout;
        canvas.viewport = suppliedViewport;
        if (response === "redirected focus") after.focus({ preventScroll: true });
      }, { once: true });
      await click(reveal);
      await settle(canvas);

      expect(native).toEqual([{ event: "click", trusted: true }, { event: "focus", trusted: true }]);
      const expected = needsRequest ? [proposal, proposal] : [proposal];
      expect(requests, "the native Step activation uses the live host decision before requesting a viewport").toEqual(expected);
      expect(canvas.graph).toBe(suppliedGraph);
      expect(canvas.layout).toBe(suppliedLayout);
      expect(canvas.viewport).toBe(suppliedViewport);
      expect(canvas.selectedNodeId).toBe(original.selection);
      const retained = response === "redirected focus" ? after : response === "removed step" || response === "removed position" ? picker : reveal;
      expect(active()).toBe(response === "revealing viewport" ? action(canvas, "revise") : retained);
      expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);

      canvas.graph = original.graph;
      canvas.layout = original.layout;
      canvas.viewport = proposed;
      await settle(canvas);
      expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(false);
      const expectedFocus = needsRequest || response === "revealing viewport" ? action(canvas, "revise") : retained;
      expect(active(), "a later host viewport can only complete a current Step reveal").toBe(expectedFocus);
      expect(requests).toEqual(expected);
      expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    },
  );

  it.each([
    { name: "clipped enabled", offset: -1000, disabled: false, inView: false },
    { name: "visible disabled", offset: 0, disabled: true, inView: true },
  ])("skips a $name first control during native focus recovery", async ({ offset, disabled, inView }) => {
    const { canvas, pane, requests } = await mount(true);
    const { picker, button: reveal } = revealControls(canvas);
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("The canvas is missing its shadow root");
    const appearance = new CSSStyleSheet();
    appearance.replaceSync(`.navigator select { transform: translateX(${String(offset)}px); }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, appearance];
    picker.disabled = disabled;
    await settle(canvas);

    const clip = pane.getBoundingClientRect();
    const visibleInPane = (control: HTMLElement) => {
      const box = control.getBoundingClientRect();
      return clip.left <= box.left && box.right <= clip.right && clip.top <= box.top && box.bottom <= clip.bottom;
    };
    expect({ disabled: picker.matches(":disabled"), visible: visibleInPane(picker) }).toEqual({ disabled, visible: inView });
    expect({ disabled: reveal.matches(":disabled"), visible: visibleInPane(reveal) }).toEqual({ disabled: false, visible: true });
    const publish = action(canvas, "publish");
    publish.focus({ preventScroll: true });
    expect(active()).toBe(publish);

    const scroll = [pane.scrollLeft, pane.scrollTop];
    canvas.viewport = { x: -2000, y: 0, scale: 1 };
    await settle(canvas);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(active(), "the eligible native Reveal control receives focus").toBe(reveal);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([]);
  });

  it("recovers an idle clipped reveal initiator to the visible named picker without scrolling", async () => {
    const { canvas, pane, frame, sheet, requests } = await mount(true);
    canvas.graph = { nodes: namedSteps.filter(({ id }) => id === "revise"), connections: [] };
    canvas.layout = [{ nodeId: "revise", x: 2000, y: 20 }];
    sheet.replaceSync(`${fixtureStyles(440)} #canvas-pane { overflow: hidden; }`);
    await document.fonts.ready;
    await settle(canvas);
    const hidden = action(canvas, "revise");
    const { picker, button } = revealControls(canvas);
    const clip = pane.getBoundingClientRect();
    expect(hidden.getBoundingClientRect().left).toBeGreaterThan(clip.right);
    expect(button.getBoundingClientRect().right).toBeLessThan(clip.right);
    const shift = clip.right - button.getBoundingClientRect().right + 15;
    sheet.insertRule(`#canvas-frame.reveal-clipped { transform: translateX(${String(shift)}px); }`);
    const reveal = await askReveal(canvas, "revise");
    const proposed = lastViewport(requests);
    expect(active()).toBe(reveal);
    const before = { width: frame.offsetWidth, height: frame.offsetHeight, scroll: pane.scrollLeft, viewport: structuredClone(canvas.viewport) };
    frame.classList.add("reveal-clipped");
    expect(button.getBoundingClientRect().right).toBeGreaterThan(clip.right);
    expect(picker.getBoundingClientRect().left).toBeGreaterThanOrEqual(clip.left);
    expect(picker.getBoundingClientRect().right).toBeLessThan(clip.right);
    expect(hidden.getBoundingClientRect().left).toBeGreaterThan(clip.right);

    await expect.poll(() => active(), { message: "the visible picker receives focus when idle host translation clips the pending reveal button" }).toBe(picker);
    expect({ width: frame.offsetWidth, height: frame.offsetHeight, scroll: pane.scrollLeft, viewport: canvas.viewport }).toEqual(before);
    expect(requests).toEqual([{ type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false }]);
  });

  it("focuses the native picker when removing the only pending reveal destination disables its button", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    canvas.graph = { nodes: namedSteps.filter(({ id }) => id === "revise"), connections: [] };
    sheet.insertRule("#canvas-pane { block-size: 390px; }", sheet.cssRules.length);
    pane.scrollTop = 3;
    await document.fonts.ready;
    await settle(canvas);
    const reveal = await askReveal(canvas, "revise");
    const { picker } = revealControls(canvas);
    expectPaintedOutline(pane, picker);
    const proposed = lastViewport(requests);
    expect(active()).toBe(reveal);
    expect(pane.scrollTop).toBe(3);

    canvas.graph = { nodes: [], connections: [] };
    await settle(canvas);
    expect(reveal.disabled).toBe(true);
    expect(pane.scrollTop).toBe(3);
    expect(canvas.viewport).toEqual(initialViewport);
    expect(requests).toEqual([{ type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false }]);
    expect(active(), "the named picker receives focus after the last pending destination is removed").toBe(picker);
  });

  it("preserves external focus when removing a destination whose reveal never acquired focus", async () => {
    const { canvas, before, requests } = await mount();
    canvas.graph = { nodes: namedSteps.filter(({ id }) => id === "revise"), connections: [] };
    await settle(canvas);
    const { picker, button } = revealControls(canvas);
    before.focus();

    canvas.inert = true;
    button.click();
    const proposed = lastViewport(requests);
    expect(active()).toBe(before);

    canvas.inert = false;
    canvas.graph = { nodes: [], connections: [] };
    await settle(canvas);
    expect(button.disabled).toBe(true);
    expect(picker.disabled).toBe(false);
    expect(active(), "focus stays with the host when the reveal initiator never owned it").toBe(before);
    expect(canvas.viewport).toEqual(initialViewport);
    expect(requests).toEqual([{ type: viewport, detail: { viewport: proposed }, bubbles: true, composed: true, cancelable: false }]);
  });

  it("ignores an older reveal when only its target appears and fulfills the latest reveal from the same control", async () => {
    const { canvas, requests } = await mount();
    action(canvas, "revise");
    canvas.graph = {
      ...canvas.graph,
      nodes: [...canvas.graph.nodes, { id: "archive", label: "Archive", kind: "Retention", accountableRole: "Author", outcomes: [] }],
    };
    canvas.layout = [...canvas.layout, { nodeId: "archive", x: 2140, y: 20 }];
    await settle(canvas);
    const archive = action(canvas, "archive");
    await askReveal(canvas, "revise");
    const older = lastViewport(requests);
    const reveal = await askReveal(canvas, "archive");
    const newer = lastViewport(requests);
    expect(newer).not.toEqual(older);
    canvas.viewport = older;
    await settle(canvas);
    expect(active()).toBe(reveal);
    canvas.viewport = newer;
    await expect.poll(() => active()).toBe(archive);
    expect(requests.map((request) => request.type)).toEqual([viewport, viewport]);
  });

  it("cancels a pending focus handoff when focus leaves the initiating control, even after it returns there", async () => {
    const { canvas, before, requests } = await mount();
    const revise = action(canvas, "revise");
    const reveal = await askReveal(canvas, "revise");
    const view = lastViewport(requests);
    before.focus();
    reveal.focus({ preventScroll: true });
    canvas.viewport = view;
    await settle(canvas);
    expect(active()).toBe(reveal);
    expect(active()).not.toBe(revise);
    expect(requests).toHaveLength(1);
  });

  it.each(["coincident", "zoom-converged"] as const)("raises a covered %s named action locally without changing the supplied view", async (overlap) => {
    const fixture = await mount();
    const { canvas, requests } = fixture;
    action(canvas, "review");
    canvas.layout = canvas.layout.map((entry) => {
      if (entry.nodeId === "revise") return { ...entry, x: 10_000 };
      if (entry.nodeId === "publish" && overlap === "coincident") return { ...entry, x: 30 };
      return entry;
    });
    canvas.viewport = { ...initialViewport, scale: overlap === "coincident" ? 1 : 0.1 };
    await settle(canvas);
    const review = action(canvas, "review");
    expect(await tabGroup(fixture)).toEqual(["publish"]);
    const beforeLayout = structuredClone(canvas.layout);
    const beforeViewport = structuredClone(canvas.viewport);
    await askReveal(canvas, "review");
    await expect.poll(() => active()).toBe(review);
    expect(action(canvas, "review")).toBe(review);
    expect(canvas.layout).toEqual(beforeLayout);
    expect(canvas.viewport).toEqual(beforeViewport);
    expect(requests).toEqual([]);
    await click(review);
    expect(requests).toEqual([selectRequest("review")]);
  });

  it("waits for host-pane scrolling before handing focus to a node clipped beyond the map's own bounds", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const publish = action(canvas, "publish");
    const width = publish.getBoundingClientRect().right - pane.getBoundingClientRect().left - 4;
    sheet.replaceSync(fixtureStyles(width));
    await settle(canvas);
    expect(publish.getBoundingClientRect().right).toBeGreaterThan(pane.getBoundingClientRect().right);
    const reveal = await askReveal(canvas, "publish");
    lastViewport(requests);
    canvas.viewport = { x: -1, y: 0, scale: 1 };
    await settle(canvas);
    expect(active()).toBe(reveal);
    expect(pane.scrollLeft).toBe(0);
    expect(canvas.viewport).toEqual({ x: -1, y: 0, scale: 1 });
    expect(requests).toHaveLength(1);

    pane.scrollLeft = 25;
    await expect.poll(() => active()).toBe(publish);
    expect(pane.scrollLeft).toBe(25);
    expect(requests).toHaveLength(1);

    pane.scrollLeft = 0;
    await expect.poll(() => focusId(canvas)).toBe("review");
    expect(pane.scrollLeft).toBe(0);
    expect(requests).toHaveLength(1);
  });

  it("blocks pre-observer focus and activation when an enclosing host repositions, then restores the same action", async () => {
    const fixture = await mount(true);
    const { canvas, frame, pane, before, requests } = fixture;
    const publish = action(canvas, "publish");
    const initial = { width: frame.offsetWidth, height: frame.offsetHeight, scroll: pane.scrollLeft, viewport: structuredClone(canvas.viewport) };
    expect((await axButtons()).some((name) => name.startsWith("Publish"))).toBe(true);
    before.focus();
    frame.classList.add("move-away");
    publish.focus({ preventScroll: true });
    publish.click();
    expect(active()).not.toBe(publish);
    expect(requests).toEqual([]);
    await expect.poll(async () => (await axButtons()).some((name) => name.startsWith("Publish"))).toBe(false);
    expect(await tabGroup(fixture)).toEqual([]);

    frame.classList.remove("move-away");
    await expect.poll(async () => (await axButtons()).some((name) => name.startsWith("Publish"))).toBe(true);
    expect(action(canvas, "publish")).toBe(publish);
    expect(await tabGroup(fixture)).toEqual(["publish"]);
    expect({ width: frame.offsetWidth, height: frame.offsetHeight, scroll: pane.scrollLeft, viewport: canvas.viewport }).toEqual(initial);
    expect(requests).toEqual([]);
    await click(publish);
    expect(requests).toEqual([selectRequest("publish")]);
  });

  it.each(["light", "dark", "forced"] as const)("keeps the actual native target and focus indicator at a reduced scale in %s", async (mode) => {
    const { canvas, requests } = await mount();
    action(canvas, "review");
    document.documentElement.dataset.theme = mode === "dark" ? "dark" : "light";
    await commands.emulateForcedColors(mode === "forced" ? "active" : "none");
    canvas.viewport = { ...initialViewport, scale: 0.6 };
    await settle(canvas);
    const publish = action(canvas, "publish");
    await commands.press("Tab");
    publish.focus({ preventScroll: true });
    const { width, height } = publish.getBoundingClientRect();
    const style = getComputedStyle(publish);
    const min = Math.max(Number.parseFloat(style.minInlineSize), Number.parseFloat(style.minBlockSize));
    expect(active()).toBe(publish);
    expect(min).toBeGreaterThan(0);
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(min);
    expect(style.outlineStyle).toBe("solid");
    expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
    expect(requests).toEqual([]);
  });
});

afterEach(async () => {
  delete document.documentElement.dataset.theme;
  await commands.emulateForcedColors("none");
});

const connection = "ocelle-workflow-canvas-connection-request";

function followAction(name: RegExp | string): HTMLButtonElement {
  const actions = page.getByRole("button", { name, exact: typeof name === "string" }).elements();
  expect(actions, `the named relationship exposes one native action matching ${String(name)}`).toHaveLength(1);
  const action = actions[0];
  expect(action).toBeInstanceOf(HTMLButtonElement);
  if (!(action instanceof HTMLButtonElement)) throw new Error("Native relationship action missing");
  return action;
}

function visibleRelationship(canvas: OcelleWorkflowCanvas, labels: readonly string[], follow?: HTMLButtonElement): HTMLElement | undefined {
  return [...canvas.shadowRoot?.querySelectorAll("*") ?? []].reverse().find((element): element is HTMLElement => (
    element instanceof HTMLElement && element.closest("svg, select, [hidden], [aria-hidden=true]") === null
    && element.querySelector("svg, select") === null && element.getClientRects().length > 0
    && getComputedStyle(element).visibility === "visible" && (follow === undefined || element.contains(follow))
    && labels.every((label) => element.innerText.includes(label))
  ));
}

describe("workflow canvas named run inspection in process", () => {
  it("recovers visible focus when an independently scrolled relationship list hides the withheld Follow", async () => {
    const { canvas, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    const source = canvas.graph.nodes[0];
    if (source === undefined) throw new Error("The scroll fixture requires its Review source");
    const more = Array.from({ length: 18 }, (_, index) => ({ ...source, id: `review-${String(index)}`, label: `Review step ${String(index)}` }));
    canvas.graph = {
      nodes: [...canvas.graph.nodes, ...more],
      connections: [source, ...more].map(({ id }) => ({ sourceId: id, outcomeId: "approved", destinationId: "publish" })),
    };
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === "publish" ? { ...entry, x: 1080 } : entry);
    await settle(canvas);
    const follow = followAction(/^Follow Publish from Initial review via Approved$/i);
    const list = follow.closest("ul");
    expect(list).toBeInstanceOf(HTMLElement);
    if (list === null) throw new Error("Scrollable relationship list missing");
    const { picker } = revealControls(canvas);
    const before = canvas.viewport;
    const outerScroll = [pane.scrollLeft, pane.scrollTop];
    await keyboardActivate(follow);
    const proposed = lastViewport(requests);
    const expected = [presentationRequest(viewport, { viewport: proposed })];
    expect(active()).toBe(follow);
    expect(follow.getBoundingClientRect().top).toBeGreaterThanOrEqual(list.getBoundingClientRect().top);
    list.scrollTop = list.scrollHeight;
    await settle(canvas);
    expect(list.scrollTop).toBeGreaterThan(0);
    expect(follow.getBoundingClientRect().bottom).toBeLessThan(list.getBoundingClientRect().top);
    expect(canvas.viewport).toBe(before);
    expect(active() === picker, "a withheld Follow moves focus to the visible Step before any viewport acceptance").toBe(true);
    const internalScroll = list.scrollTop;
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(picker);
    expect(list.scrollTop).toBe(internalScroll);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(outerScroll);
    expect(requests).toEqual(expected);
  });

  it.each(["graph swap", "layout removal", "focus taken"] as const)("checks live %s after a Follow control receives focus and before publishing", async (change) => {
    const { canvas, before, after, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const follow = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    const viewportBefore = canvas.viewport;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    let didFocus = false;
    before.focus({ preventScroll: true });
    follow.addEventListener("focus", () => {
      didFocus = true;
      if (change === "graph swap") {
        canvas.graph = { ...canvas.graph, connections: canvas.graph.connections.map((edge) => edge.destinationId === "revise" ? { ...edge, destinationId: "publish" } : edge) };
      } else if (change === "layout removal") {
        canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "revise");
      } else {
        after.focus({ preventScroll: true });
      }
    }, { once: true });
    follow.click();
    expect(didFocus).toBe(true);
    expect(requests, "the focus listener invalidates Follow before it emits a viewport request").toEqual([]);
    await settle(canvas);
    const expectedFocus = change === "focus taken" ? after : change === "layout removal" ? revealControls(canvas).picker : follow;
    expect(active()).toBe(expectedFocus);
    expect(canvas.viewport).toBe(viewportBefore);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([]);
  });

  it.each([true, false])("uses the rendered host viewport supplied during Follow focus when it already reveals the target (%s)", async (alreadyReveals) => {
    const { canvas, after, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const follow = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    const initial = canvas.viewport;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    await keyboardActivate(follow);
    const suitable = lastViewport(requests);
    const proposal = presentationRequest(viewport, { viewport: suitable });
    expect(canvas.viewport).toBe(initial);
    expect(requests).toEqual([proposal]);

    after.focus({ preventScroll: true });
    const accepted = alreadyReveals ? suitable : { ...suitable, x: Math.trunc(suitable.x / 10), y: Math.trunc(suitable.y / 10) };
    follow.addEventListener("focus", () => { canvas.viewport = accepted; }, { once: true });
    follow.click();
    expect(canvas.viewport).toBe(accepted);
    expect(requests, "Follow sends no proposal from geometry rendered before the host viewport update").toEqual([proposal]);
    await settle(canvas);

    const destination = action(canvas, "revise");
    expect(active()).toBe(alreadyReveals ? destination : follow);
    expect(requests).toEqual(alreadyReveals ? [proposal] : [proposal, proposal]);
    expect(canvas.viewport).toBe(accepted);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    canvas.viewport = suitable;
    await settle(canvas);
    expect(active()).toBe(destination);
    expect(requests).toEqual(alreadyReveals ? [proposal] : [proposal, proposal]);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it("discards a canceled Follow when its relation is restored before render and an unrelated viewport arrives", async () => {
    const { canvas, after, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const follow = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    await keyboardActivate(follow);
    const view = lastViewport(requests);
    const expected = [presentationRequest(viewport, { viewport: view })];
    expect(requests).toEqual(expected);
    const suppliedGraph = canvas.graph;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    after.focus({ preventScroll: true });
    follow.addEventListener("focus", () => {
      canvas.graph = { ...canvas.graph, connections: canvas.graph.connections.map((edge) => edge.destinationId === "revise" ? { ...edge, destinationId: "publish" } : edge) };
    }, { once: true });
    follow.click();
    canvas.graph = suppliedGraph;
    await settle(canvas);
    expect(requests).toEqual(expected);
    expect(active()).toBe(follow);

    canvas.viewport = view;
    await settle(canvas);
    expect(await axButtons()).toContain("Revise");
    expect(active() === follow, "an unrelated host view cannot transfer focus for an already canceled Follow").toBe(true);
    expect(requests).toEqual(expected);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);

    await keyboardActivate(follow);
    expect(focusId(canvas)).toBe("revise");
    expect(requests).toEqual(expected);
  });

  it("keeps a newer Follow when both activations wait on the same host render", async () => {
    const { canvas, before, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.layout = [
      { nodeId: "review", x: 24, y: 20 }, { nodeId: "publish", x: 960, y: 20 }, { nodeId: "revise", x: 1740, y: 20 },
    ];
    await settle(canvas);
    const publish = followAction(/\b(?:follow|reveal)\b.*\bPublish\b/i);
    const revise = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    const accepted = { x: -42, y: 18, scale: 1 };
    const scroll = [pane.scrollLeft, pane.scrollTop];
    before.focus({ preventScroll: true });
    publish.addEventListener("focus", () => { canvas.viewport = accepted; }, { once: true });
    publish.click();
    revise.click();
    expect(requests).toEqual([]);
    await settle(canvas);
    const proposal = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
    expect(active()).toBe(revise);
    expect(canvas.viewport).toBe(accepted);
    canvas.viewport = proposal;
    await settle(canvas);
    expect(focusId(canvas)).toBe("revise");
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it.each([true, false])("preserves a focused Follow across a graph update only if its destination stayed current (%s)", async (preserve) => {
    const { canvas, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === "publish" ? { ...entry, x: 1880 } : entry);
    await settle(canvas);
    const original = canvas.graph;
    const follow = followAction("Follow Publish from Initial review via Approved");
    const scroll = [pane.scrollLeft, pane.scrollTop];
    await keyboardActivate(follow);
    const proposal = lastViewport(requests);
    expect(active()).toBe(follow);

    if (preserve) {
      canvas.graph = { ...original, nodes: original.nodes.map((node) => node.id === "review" ? { ...node, label: "Updated review" } : node) };
    } else {
      canvas.graph = { ...original, connections: original.connections.map((entry) => entry.outcomeId === "approved"
        ? { ...entry, destinationId: "revise" } : entry) };
    }
    await settle(canvas);
    const updated = preserve ? "Follow Publish from Updated review via Approved" : "Follow Revise from Initial review via Approved";
    expect(followAction(updated)).toBe(follow);
    expect(active()).toBe(follow);
    canvas.graph = original;
    await settle(canvas);
    expect(followAction("Follow Publish from Initial review via Approved")).toBe(follow);
    expect(active()).toBe(follow);

    canvas.viewport = proposal;
    await settle(canvas);
    const publish = action(canvas, "publish");
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(false);
    expect(active(), "only an uninterrupted relationship can hand focus to its destination").toBe(preserve ? publish : follow);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
  });

  it("preserves a newer Follow activated synchronously from the first control's native focus listener", async () => {
    const { canvas, before, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === "publish" ? { ...entry, x: 1880 } : entry);
    await settle(canvas);
    const publish = followAction("Follow Publish from Initial review via Approved");
    const revise = followAction("Follow Revise from Initial review via Rejected");
    before.focus({ preventScroll: true });
    publish.addEventListener("focus", () => { revise.click(); }, { once: true });
    publish.click();
    const proposal = lastViewport(requests);
    expect(active()).toBe(revise);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
    canvas.viewport = proposal;
    await settle(canvas);
    expect(focusId(canvas), "the first focus listener cannot discard the newer viewport handoff").toBe("revise");
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
  });

  it("checks that deferred Follow still owns focus when a host intercepts the blur event", async () => {
    const { canvas, before, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === "publish" ? { ...entry, x: 1080 } : entry);
    await settle(canvas);
    const follow = followAction("Follow Publish from Initial review via Approved");
    const supplied = { x: -42, y: 18, scale: 1 };
    before.focus({ preventScroll: true });
    follow.addEventListener("focus", () => { canvas.viewport = supplied; }, { once: true });
    let intercepted = false;
    const preventBlurPropagation = (event: FocusEvent) => {
      if (event.composedPath()[0] !== follow) return;
      intercepted = true;
      event.stopPropagation();
    };
    canvas.addEventListener("blur", preventBlurPropagation, { capture: true });
    follow.click();
    expect(active()).toBe(follow);
    expect(requests).toEqual([]);
    before.focus({ preventScroll: true });
    canvas.removeEventListener("blur", preventBlurPropagation, { capture: true });
    expect(intercepted, "the host intercepted the native blur before the relationship control handled it").toBe(true);
    await settle(canvas);
    expect(active()).toBe(before);
    expect(canvas.viewport).toBe(supplied);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    expect(requests, "the deferred action cannot publish once the host has taken focus").toEqual([]);
  });

  it.each(["horizontal position", "vertical position", "another step at the old position"] as const)("refuses a stale Follow before taking focus after a same-task change to %s", async (change) => {
    const { canvas, before, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const follow = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    const original = canvas.layout.find(({ nodeId }) => nodeId === "revise");
    if (original === undefined) throw new Error("The positioning fixture needs Revise in the rendered layout");
    const updated = change === "horizontal position" ? { ...original, x: original.x + 40 }
      : change === "vertical position" ? { ...original, y: original.y + 40 } : { ...original, nodeId: "review" };
    before.focus({ preventScroll: true });
    canvas.layout = canvas.layout.map((entry) => entry === original ? updated : entry);
    follow.click();
    expect(active(), "an outdated rendered destination must not take focus").toBe(before);
    expect(requests).toEqual([]);
    await settle(canvas);
    expect(active()).toBe(before);
    expect(requests).toEqual([]);
  });

  it.each(["relationship", "layout", "viewport"] as const)("checks the live %s before a scroll-driven Follow handoff in the same task", async (change) => {
    const { canvas, pane, sheet, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const target = action(canvas, "publish");
    const targetBounds = target.getBoundingClientRect();
    const paneBounds = pane.getBoundingClientRect();
    const left = targetBounds.left - paneBounds.left - 10;
    const top = targetBounds.top - paneBounds.top - 8;
    const bottom = targetBounds.bottom - paneBounds.top + 8;
    sheet.insertRule(`#canvas-pane.hide-follow-destination { clip-path: polygon(0 0, 100% 0, 100% ${String(top)}px,
      ${String(left)}px ${String(top)}px, ${String(left)}px ${String(bottom)}px, 100% ${String(bottom)}px, 100% 100%, 0 100%); }`, sheet.cssRules.length);
    pane.classList.add("hide-follow-destination");
    await settle(canvas);
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(true);
    const follow = followAction(/\b(?:follow|reveal)\b.*\bPublish\b/i);
    await keyboardActivate(follow);
    const expected = [presentationRequest(viewport, { viewport: lastViewport(requests) })];
    expect(active()).toBe(follow);
    const scroll = [pane.scrollLeft, pane.scrollTop];

    if (change === "relationship") {
      canvas.graph = { ...canvas.graph, connections: canvas.graph.connections.map((edge) => edge.destinationId === "publish" ? { ...edge, destinationId: "revise" } : edge) };
    } else if (change === "layout") {
      canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "publish");
    } else {
      canvas.viewport = { ...canvas.viewport, x: 720 };
    }
    pane.classList.remove("hide-follow-destination");
    pane.dispatchEvent(new Event("scroll"));
    expect(getNode(canvas, "publish")?.parentElement?.inert).toBe(false);
    expect(active(), "the old painted target does not receive focus during the host update").toBe(follow);
    expect(requests).toEqual(expected);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it.each(["relationship", "layout"] as const)("recovers Step when an unactivated Follow loses its %s", async (removed) => {
    const { canvas, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
    await settle(canvas);
    const follow = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    const { picker } = revealControls(canvas);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    action(canvas, "publish").focus({ preventScroll: true });
    await commands.press("Tab");
    expect(active()).toBe(follow);
    expect(requests).toEqual([]);
    if (removed === "relationship") canvas.graph = { ...canvas.graph, connections: [] };
    else canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "revise");
    await settle(canvas);
    expect(active() === picker, "a focused unavailable Follow recovers to the visible Step without activation").toBe(true);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([]);
  });

  it("follows the swapped clipped destination by keyboard while the host owns viewport and selection", async () => {
    const { canvas, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const visible = visibleRelationship(canvas, ["Initial review", "Approved", "Publish"]);
    expect(visible, "the read-only navigator presents the supplied source, outcome and destination together").toBeInstanceOf(HTMLElement);
    await keyboardActivate(followAction(/\b(?:follow|reveal)\b.*\bPublish\b/i));
    await settle(canvas);
    expect(focusId(canvas), "following a visible destination focuses its existing node action").toBe("publish");
    expect(requests).toEqual([]);

    canvas.graph = { ...canvas.graph, connections: [
      { sourceId: "review", outcomeId: "approved", destinationId: "revise" },
      { sourceId: "review", outcomeId: "rejected", destinationId: "publish" },
    ] };
    await settle(canvas);
    const graph = canvas.graph;
    const layout = canvas.layout;
    const supplied = canvas.viewport;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const follow = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    const otherFollow = followAction(/\b(?:follow|reveal)\b.*\bPublish\b/i);
    const swapped = visibleRelationship(canvas, ["Initial review", "Approved", "Revise"], follow);
    const other = visibleRelationship(canvas, ["Initial review", "Rejected", "Publish"], otherFollow);
    expect(swapped, "the same outcome now names and follows Revise").toBeInstanceOf(HTMLElement);
    expect(other, "the alternate outcome now names and follows Publish").toBeInstanceOf(HTMLElement);
    expect(swapped?.contains(otherFollow)).toBe(false);
    expect(other?.contains(follow)).toBe(false);
    expect(await axButtons()).not.toContain("Revise");
    await keyboardActivate(follow);
    await settle(canvas);
    const proposed = lastViewport(requests);
    const reveal = presentationRequest(viewport, { viewport: proposed });
    expect(requests).toEqual([reveal]);
    expect(canvas.viewport).toBe(supplied);
    expect(active()).toBe(follow);

    canvas.viewport = proposed;
    await settle(canvas);
    expect(focusId(canvas)).toBe("revise");
    expect(getComputedStyle(action(canvas, "revise")).outlineStyle).toBe("solid");
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(canvas.selectedNodeId).toBe("publish");
    expect(requests).toEqual([reveal]);
    await commands.press("Enter");
    expect(requests).toEqual([reveal, selectRequest("revise")]);
    expect(canvas.selectedNodeId).toBe("publish");
    canvas.selectedNodeId = "revise";
    await settle(canvas);
    expect(action(canvas, "revise").getAttribute("aria-pressed")).toBe("true");
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(requests).toEqual([reveal, selectRequest("revise")]);
  });

  it("keeps the latest follow focused while an accepted earlier viewport exposes the former target", async () => {
    const { canvas, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "publish" }] };
    canvas.layout = [
      { nodeId: "review", x: 30, y: 20 }, { nodeId: "publish", x: 960, y: 20 }, { nodeId: "revise", x: 1740, y: 20 },
    ];
    await settle(canvas);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const initial = canvas.viewport;
    const former = followAction(/\b(?:follow|reveal)\b.*\bPublish\b/i);
    await keyboardActivate(former);
    const first = lastViewport(requests);
    expect(active()).toBe(former);
    expect(canvas.viewport).toBe(initial);

    canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
    await settle(canvas);
    const latest = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    await keyboardActivate(latest);
    const second = lastViewport(requests);
    expect(second.x).toBeLessThan(first.x);
    const expected = [first, second].map((view) => presentationRequest(viewport, { viewport: view }));
    expect(requests).toEqual(expected);
    canvas.viewport = first;
    await settle(canvas);
    expect(await axButtons()).toContain("Publish");
    expect(await axButtons()).not.toContain("Revise");
    expect(active()).toBe(latest);
    canvas.viewport = second;
    await settle(canvas);
    expect(focusId(canvas)).toBe("revise");
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual(expected);
  });

  it.each(["relationship", "layout"] as const)("ignores a stale follow and recovers focus when the host removes its %s", async (removed) => {
    const { canvas, pane, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const follow = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    await keyboardActivate(follow);
    const proposed = lastViewport(requests);
    const expected = [presentationRequest(viewport, { viewport: proposed })];
    expect(active()).toBe(follow);
    expect(requests).toEqual(expected);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const { picker } = revealControls(canvas);

    if (removed === "relationship") {
      canvas.graph = { ...canvas.graph, connections: canvas.graph.connections.filter(({ destinationId }) => destinationId !== "revise") };
    } else {
      canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "revise");
    }
    expect(follow.isConnected).toBe(true);
    follow.click();
    expect(requests, "an outdated rendered Follow control cannot publish before Lit updates").toEqual(expected);
    canvas.viewport = proposed;
    await settle(canvas);
    expect(active()).toBe(picker);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual(expected);
  });

  it("names a valid relation whose unpositioned destination cannot be revealed until layout arrives", async () => {
    const { canvas, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "publish" }] };
    canvas.layout = [{ nodeId: "review", x: 30, y: 20 }];
    await settle(canvas);
    expect(visibleRelationship(canvas, ["Initial review", "Approved", "Publish"]), "a valid destination stays named without a layout entry").toBeInstanceOf(HTMLElement);
    expect(mapOf(canvas).querySelectorAll("path.edge")).toHaveLength(0);
    const followName = /\b(?:follow|reveal)\b.*\bPublish\b/i;
    const actions = page.getByRole("button", { name: followName }).elements();
    expect(actions.filter((entry) => entry instanceof HTMLButtonElement && !entry.disabled)).toEqual([]);
    const unavailable = actions[0];
    if (unavailable instanceof HTMLButtonElement) unavailable.click();
    expect(requests).toEqual([]);

    canvas.mode = "author";
    await settle(canvas);
    expect(visibleRelationship(canvas, ["Initial review", "Approved", "Publish"]), "the persistent relation is also visible in author mode").toBeInstanceOf(HTMLElement);
    canvas.mode = "read-only";

    const suppliedGraph = canvas.graph;
    canvas.layout = [...canvas.layout, { nodeId: "publish", x: 1020, y: 20 }];
    await settle(canvas);
    expect(mapOf(canvas).querySelectorAll("path.edge")).toHaveLength(1);
    expect(requests).toEqual([]);
    const available = followAction(followName);
    await keyboardActivate(available);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: lastViewport(requests) })]);
    expect(active()).toBe(available);
    expect(canvas.graph).toBe(suppliedGraph);
  });

  it("preserves each outcome row across reorder and names repeated and unique endpoints precisely", async () => {
    const { canvas, requests } = await mount(true);
    canvas.mode = "read-only";
    canvas.graph = {
      nodes: [
        { id: "review", label: "Decision", accountableRole: "Reviewer", kind: "Approval", outcomes: [
          { id: "approved", label: "Ready" }, { id: "rejected", label: "Ready" }, { id: "archived", label: "Store" },
        ] },
        { id: "backup", label: "Decision", accountableRole: "Supervisor", kind: "Escalation", outcomes: [{ id: "approved", label: "Ready" }] },
        { id: "publish", label: "Delivery", accountableRole: "Author", kind: "Publication", outcomes: [] },
        { id: "revise", label: "Delivery", accountableRole: "Editor", kind: "Planning", outcomes: [] },
        { id: "archive", label: "Archive", accountableRole: "Records", kind: "Storage", outcomes: [] },
      ],
      connections: [
        { sourceId: "review", outcomeId: "approved", destinationId: "publish" },
        { sourceId: "review", outcomeId: "rejected", destinationId: "revise" },
        { sourceId: "review", outcomeId: "archived", destinationId: "archive" },
        { sourceId: "backup", outcomeId: "approved", destinationId: "publish" },
      ],
    };
    canvas.layout = [...canvas.layout, { nodeId: "archive", x: 400, y: 140 }];
    await settle(canvas);
    const rows = [
      { source: "Decision (Reviewer, Approval, review)", outcome: "Ready (approved)", destination: "Delivery (Author, Publication, publish)" },
      { source: "Decision (Reviewer, Approval, review)", outcome: "Ready (rejected)", destination: "Delivery (Editor, Planning, revise)" },
      { source: "Decision (Reviewer, Approval, review)", outcome: "Store", destination: "Archive" },
      { source: "Decision (Supervisor, Escalation, backup)", outcome: "Ready", destination: "Delivery (Author, Publication, publish)" },
    ];
    const names = rows.map(({ source, outcome, destination }) => `Follow ${destination} from ${source} via ${outcome}`);
    const nativeNames = async () => (await axButtons()).filter((name) => name.startsWith("Follow "));
    expect(await nativeNames()).toEqual(names);
    const controls = names.map(followAction);
    expect(controls.map((button) => button.getAttribute("aria-label"))).toEqual(names);
    expect([...revealControls(canvas).picker.options].map((option) => option.label)).toEqual([
      rows[0]?.source, rows[3]?.source, rows[0]?.destination, rows[1]?.destination, rows[2]?.destination,
    ]);
    expect(controls.map((button) => button.closest("li")?.textContent.replace(/\s+/g, " ").trim())).toEqual(
      rows.map(({ source, outcome, destination }) => `${source} · ${outcome} → ${destination} Follow`),
    );

    canvas.graph = { ...canvas.graph, connections: [...canvas.graph.connections].reverse() };
    await settle(canvas);
    expect(await nativeNames()).toEqual([...names].reverse());
    for (const [index, name] of names.entries()) expect(followAction(name)).toBe(controls[index]);

    canvas.graph = { ...canvas.graph, connections: [] };
    await settle(canvas);
    expect(page.getByRole("list", { name: "Outcome connections" }).elements()).toEqual([]);
    expect(requests).toEqual([]);
  });

  it("names an empty run and gives entry and removal a predictable visible focus destination", async () => {
    const { canvas, before, requests } = await mount(true);
    canvas.id = "workflow-canvas-empty-inspection";
    canvas.mode = "read-only";
    await settle(canvas);
    const stepDescription = async () => (await commands.axTree(canvas.id, "details"))
      .find(({ role, name }) => role === "combobox" && name === "Step")?.description;
    const { picker } = revealControls(canvas);
    expect(picker.getAttribute("aria-describedby"), "a non-empty Step has no dangling description reference").toBeNull();
    expect(await stepDescription()).toBe("");
    action(canvas, "review").focus({ preventScroll: true });
    canvas.graph = { nodes: [], connections: [] };
    canvas.layout = [];
    await settle(canvas);
    const names = (await commands.axTree("workflow-canvas-host", "subtree")).map(({ name }) => name);
    expect(names.some((name) => /\b(?:empty (?:workflow|run|canvas)|no (?:workflow )?(?:steps|nodes))\b/i.test(name)),
      "the empty graph presents a named state in Chromium's accessibility tree").toBe(true);
    expect(picker.ariaDescribedByElements?.map((element) => element.textContent)).toEqual(["No workflow steps"]);
    expect(await stepDescription()).toBe("No workflow steps");
    const recovered = active();
    expect(recovered?.getRootNode()).toBe(canvas.shadowRoot);
    expect(recovered?.getBoundingClientRect().height).toBeGreaterThan(0);
    before.focus({ preventScroll: true });
    await commands.press("Tab");
    const entry = active();
    expect(entry?.getRootNode()).toBe(canvas.shadowRoot);
    expect(entry?.matches(":focus-visible")).toBe(true);
    before.focus({ preventScroll: true });
    await commands.press("Tab");
    expect(active()).toBe(entry);
    expect(mapOf(canvas).querySelectorAll("path.edge, rect.move-handle, rect.outcome-handle")).toHaveLength(0);
    expect(revealControls(canvas).button.disabled).toBe(true);
    await commands.press("Enter");
    expect(requests).toEqual([]);
  });
});

function connectionRequest(operation: "connect" | "reassign" | "disconnect", destinationId: string): Request {
  return presentationRequest(connection, { operation, sourceId: "review", outcomeId: "approved", destinationId });
}

async function editingFixture(destinationId?: string, onMap = true): Promise<Fixture> {
  const fixture = await mount(true);
  const { canvas } = fixture;
  const [review, publish, revise] = namedSteps;
  if (review === undefined || publish === undefined || revise === undefined) throw new Error("The editing fixture requires three named steps");
  canvas.graph = {
    nodes: [
      { ...review, label: "Decision", outcomes: [{ id: "approved", label: "Approved" }, { id: "alternate", label: "Approved" }] },
      { ...publish, label: "Destination", outcomes: [] },
      { ...revise, label: "Destination" },
      { ...review, id: "backup", label: "Decision" },
    ],
    connections: destinationId === undefined ? [] : [{ sourceId: "review", outcomeId: "approved", destinationId }],
  };
  canvas.layout = [
    { nodeId: "review", x: 25, y: 20 }, { nodeId: "publish", x: 310, y: 20 },
    { nodeId: "revise", x: onMap ? 520 : 1080, y: onMap ? 132 : 20 },
  ];
  await settle(canvas);
  return fixture;
}

function choice(canvas: OcelleWorkflowCanvas, field: "source" | "outcome" | "destination", id: string): HTMLButtonElement {
  const button = canvas.shadowRoot?.querySelector(`button[data-${field}-id="${id}"]`);
  expect(button, `the named ${field} ${id} is a native edit choice`).toBeInstanceOf(HTMLButtonElement);
  if (!(button instanceof HTMLButtonElement)) throw new Error("Named edit choice missing");
  return button;
}

function choiceIds(canvas: OcelleWorkflowCanvas, field: "source" | "outcome" | "destination"): (string | null)[] {
  const attribute = `data-${field}-id`;
  return [...canvas.shadowRoot?.querySelectorAll(`button[${attribute}]`) ?? []].map((button) => button.getAttribute(attribute));
}

async function keyboardActivate(button: HTMLButtonElement): Promise<void> {
  button.focus({ preventScroll: true });
  await commands.press("Enter");
}

async function startNamedEdit(fixture: Fixture, activate = keyboardActivate): Promise<HTMLButtonElement> {
  const { canvas } = fixture;
  await openCommands(canvas);
  await activate(commandButton(canvas, "Edit connection"));
  await settle(canvas);
  const source = choice(canvas, "source", "review");
  await activate(source);
  await settle(canvas);
  await activate(choice(canvas, "outcome", "approved"));
  await settle(canvas);
  return source;
}

async function chooseDestination(fixture: Fixture, id: string, activate = keyboardActivate): Promise<void> {
  await activate(choice(fixture.canvas, "destination", id));
  await settle(fixture.canvas);
}

function acceptConnection(request: Request, canvas: OcelleWorkflowCanvas): void {
  const { operation, sourceId, outcomeId, destinationId } = request.detail as { operation: string; sourceId: string; outcomeId: string; destinationId: string };
  const other = canvas.graph.connections.filter((edge) => edge.sourceId !== sourceId || edge.outcomeId !== outcomeId);
  canvas.graph = { ...canvas.graph, connections: operation === "disconnect" ? other : [...other, { sourceId, outcomeId, destinationId }] };
}

function displayedConnection(canvas: OcelleWorkflowCanvas, id?: string): void {
  const edges = [...mapOf(canvas).querySelectorAll<SVGPathElement>("path.edge")];
  expect(edges).toHaveLength(id === undefined ? 0 : 1);
  const edge = edges[0];
  if (id !== undefined && edge !== undefined) checkConnectionEndpoint(edge, displayedOrigin(canvas, id)[0]);
}

function checkConnectionEndpoint(edge: SVGPathElement, x: number): void {
  expect(edge.getPointAtLength(edge.getTotalLength()).x).toBeCloseTo(x);
}

interface GridFrame {
  readonly x: number;
  readonly y: number;
  readonly column: number;
  readonly row: number;
}

function paintedGrid(canvas: OcelleWorkflowCanvas): GridFrame | null {
  const map = mapOf(canvas);
  const pattern = map.querySelector("pattern");
  if (!(pattern instanceof SVGPatternElement) || pattern.getAttribute("patternUnits") !== "userSpaceOnUse") return null;
  const rectangle = [...map.querySelectorAll("rect")].find((rect) => getComputedStyle(rect).fill.includes(`#${pattern.id}`));
  const dot = pattern.querySelector<SVGGraphicsElement>("circle, ellipse");
  if (rectangle === undefined || dot === null) return null;
  const paint = getComputedStyle(rectangle);
  const surface = rectangle.getBoundingClientRect();
  const dotBounds = dot.getBBox();
  if (paint.display === "none" || paint.visibility !== "visible" || paint.pointerEvents !== "none"
    || surface.width <= 0 || surface.height <= 0 || dotBounds.width <= 0 || dotBounds.height <= 0) return null;

  const transforms = pattern.patternTransform.baseVal;
  let matrix = new DOMMatrix();
  for (let index = 0; index < transforms.numberOfItems; index += 1) matrix = matrix.multiply(transforms.getItem(index).matrix);
  const { x, y } = new DOMPoint(pattern.x.baseVal.value + dotBounds.x + dotBounds.width / 2,
    pattern.y.baseVal.value + dotBounds.y + dotBounds.height / 2).matrixTransform(matrix);
  const column = matrix.a * pattern.width.baseVal.value;
  const row = matrix.d * pattern.height.baseVal.value;
  return column > 0 && row > 0 ? { x, y, column, row } : null;
}

function phaseError(actual: number, expected: number, period: number): number {
  return Math.abs(actual - expected - Math.round((actual - expected) / period) * period);
}

function gridTracksViewport(before: GridFrame | null, after: GridFrame | null, oldView: WorkflowCanvasViewport, newView: WorkflowCanvasViewport): boolean {
  if (before === null || after === null) return false;
  const ratio = newView.scale / oldView.scale;
  const x = (before.x - oldView.x) * ratio + newView.x;
  const y = (before.y - oldView.y) * ratio + newView.y;
  return Math.abs(after.column - before.column * ratio) < 0.02 && Math.abs(after.row - before.row * ratio) < 0.02
    && phaseError(after.x, x, after.column) < 0.02 && phaseError(after.y, y, after.row) < 0.02;
}

function paintedEdges(canvas: OcelleWorkflowCanvas): SVGPathElement[] {
  return [...mapOf(canvas).querySelectorAll<SVGPathElement>("path.edge")];
}

function paintedArrows(canvas: OcelleWorkflowCanvas): SVGGeometryElement[] {
  return [...mapOf(canvas).querySelectorAll(".edge-arrow")].filter((part) => part instanceof SVGGeometryElement);
}

function edgeEnd(edge: SVGPathElement): DOMPoint {
  return edge.getPointAtLength(edge.getTotalLength());
}

function pointDistance(first: DOMPointReadOnly, second: DOMPointReadOnly): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function faceBox(canvas: OcelleWorkflowCanvas, id: string): DOMRectReadOnly {
  const node = getNode(canvas, id);
  const face = node?.parentElement;
  if (face === null || face === undefined) throw new Error(`Missing measured canvas face for ${id}`);
  const [x, y] = displayedOrigin(canvas, id);
  return new DOMRect(x, y, face.offsetWidth, face.offsetHeight);
}

function insideFace(point: DOMPointReadOnly, face: DOMRectReadOnly): boolean {
  return point.x > face.left + 0.6 && point.x < face.right - 0.6 && point.y > face.top + 0.6 && point.y < face.bottom - 0.6;
}

function routeAnchor(box: DOMRectReadOnly, side: "top" | "right" | "bottom" | "left"): DOMPoint {
  if (side === "top" || side === "bottom") return new DOMPoint(box.x + box.width / 2, box[side]);
  return new DOMPoint(box[side], box.y + box.height / 2);
}

function directionWitness(edge: SVGPathElement, arrow: SVGGeometryElement, source: DOMRectReadOnly, destination: DOMRectReadOnly): object {
  const length = edge.getTotalLength();
  const end = edgeEnd(edge);
  const approach = edge.getPointAtLength(length - Math.min(5, length / 4));
  const tip = arrow.getPointAtLength(0);
  const box = arrow.getBoundingClientRect();
  const style = getComputedStyle(arrow);
  const arrowLength = arrow.getTotalLength();
  const samples = [1, 2, 3, 4, 5].map((step) => arrow.getPointAtLength(step * arrowLength / 6));
  const dx = end.x - approach.x;
  const dy = end.y - approach.y;
  const sides = samples.map((sample) => (sample.x - tip.x) * dy - (sample.y - tip.y) * dx);
  const behind = samples.every((sample) => (sample.x - tip.x) * dx + (sample.y - tip.y) * dy < 0.15);
  const onDestinationBoundary = end.x >= destination.left - 1 && end.x <= destination.right + 1
    && end.y >= destination.top - 1 && end.y <= destination.bottom + 1
    && Math.min(Math.abs(end.x - destination.left), Math.abs(end.x - destination.right),
      Math.abs(end.y - destination.top), Math.abs(end.y - destination.bottom)) < 1;

  return {
    meetsDestination: onDestinationBoundary && pointDistance(tip, end) < 1.1,
    appearsOnMap: box.width > 1 && box.height > 1 && style.display !== "none" && style.visibility === "visible"
      && (style.fill !== "none" || style.stroke !== "none"),
    facesAlongRoute: pointDistance(end, approach) > 1 && behind && Math.min(...sides) < -0.5 && Math.max(...sides) > 0.5,
    clearsFaces: [approach, ...samples].every((sample) => !insideFace(sample, source) && !insideFace(sample, destination)),
    decorationOnly: style.pointerEvents === "none" && arrow.closest("[aria-hidden='true']") !== null,
  };
}

const visibleDirection = { meetsDestination: true, appearsOnMap: true, facesAlongRoute: true, clearsFaces: true, decorationOnly: true };

type MeasuredSide = Parameters<typeof routeAnchor>[1];

function measuredDirectionalRoute(canvas: OcelleWorkflowCanvas): { edge: SVGPathElement; arrow: SVGGeometryElement; size: number } {
  const edges = paintedEdges(canvas);
  const arrows = paintedArrows(canvas);
  expect(edges).toHaveLength(1);
  expect(arrows).toHaveLength(1);
  const [edge] = edges;
  const [arrow] = arrows;
  const units = mapOf(canvas).querySelector(".paint-units");
  if (edge === undefined || arrow === undefined || units === null) throw new Error("The fixture needs one measured directional route");
  const size = Number.parseFloat(getComputedStyle(units).height);
  expect(size).toBeGreaterThan(2);
  return { edge, arrow, size };
}

function routeSamples(edge: SVGPathElement): DOMPoint[] {
  const length = edge.getTotalLength();
  return Array.from({ length: 129 }, (_, index) => edge.getPointAtLength(index * length / 128));
}

function expectMeasuredArrow(arrow: SVGGeometryElement, length: number): void {
  const bounds = arrow.getBBox();
  expect(bounds.width, "the rendered cue spans the usable arrow width").toBeCloseTo(length, 1);
  expect(bounds.height, "the rendered cue spans the usable arrow height").toBeCloseTo(length, 1);
}

async function prepareDirectionalRoute(canvas: OcelleWorkflowCanvas, sheet: CSSStyleSheet, source: WorkflowCanvasLayoutEntry, destination: WorkflowCanvasLayoutEntry): Promise<void> {
  sheet.insertRule(`#canvas-pane, #canvas-frame, ${tag} { block-size: 650px; }`, sheet.cssRules.length);
  canvas.mode = "read-only";
  canvas.graph = { nodes: namedSteps, connections: [{ sourceId: source.nodeId, outcomeId: "approved", destinationId: destination.nodeId }] };
  canvas.layout = source.nodeId === destination.nodeId ? [source] : [source, destination];
  canvas.viewport = { x: 0, y: 0, scale: 1 };
  await settle(canvas);
}

function relativeEdge(canvas: OcelleWorkflowCanvas, index: number, edge: "start" | "end"): readonly [number, number] {
  const path = paintedEdges(canvas)[index];
  if (path === undefined) throw new Error(`Missing rendered route ${String(index)}`);
  const point = edge === "start" ? path.getPointAtLength(0) : edgeEnd(path);
  return [point.x, point.y];
}

function visibleArrowCount(canvas: OcelleWorkflowCanvas, index: number): number {
  const map = mapOf(canvas);
  const clip = map.getBoundingClientRect();
  const path = paintedEdges(canvas)[index];
  if (path === undefined) throw new Error(`Missing rendered branch ${String(index)}`);
  const transform = path.getScreenCTM();
  if (transform === null) throw new Error("The branch needs a visible map coordinate frame");
  const end = edgeEnd(path).matrixTransform(transform);
  return paintedArrows(canvas).filter((arrow) => {
    const matrix = arrow.getScreenCTM();
    if (matrix === null) return false;
    const tip = arrow.getPointAtLength(0).matrixTransform(matrix);
    const paint = getComputedStyle(arrow);
    return tip.x > clip.left && tip.x < clip.right && tip.y > clip.top && tip.y < clip.bottom
      && paint.visibility === "visible" && paint.display !== "none" && pointDistance(tip, end) < 1.1;
  }).length;
}

function renderedRouteFrame(canvas: OcelleWorkflowCanvas): number[] {
  const edge = paintedEdges(canvas)[0];
  const node = getNode(canvas, "publish");
  const matrix = edge?.getScreenCTM();
  if (edge === undefined || node === undefined || matrix === undefined || matrix === null) throw new Error("The viewport fixture needs a rendered route and destination");
  const first = edge.getPointAtLength(0).matrixTransform(matrix);
  const last = edgeEnd(edge).matrixTransform(matrix);
  const box = node.getBoundingClientRect();
  return [first.x, first.y, last.x, last.y, box.x, box.y];
}

async function observeRouteUpdate(canvas: OcelleWorkflowCanvas, update: () => void | Promise<void>) {
  const map = mapOf(canvas);
  const before = renderedRouteFrame(canvas);
  const sampled: number[][] = [];
  const animations: string[] = [];
  const listeners = new AbortController();
  const note = (event: Event): void => { animations.push(event.type); };
  map.addEventListener("animationstart", note, { capture: true, signal: listeners.signal });
  map.addEventListener("transitionrun", note, { capture: true, signal: listeners.signal });
  let animationFrame = requestAnimationFrame(sample);
  function sample(): void {
    sampled.push(renderedRouteFrame(canvas));
    if (map.getAnimations({ subtree: true }).length > 0) animations.push("animation frame");
    animationFrame = requestAnimationFrame(sample);
  }
  try {
    await update();
    await settle(canvas);
    const after = renderedRouteFrame(canvas);
    const beforeKey = JSON.stringify(before);
    const afterKey = JSON.stringify(after);
    return { before, after, sampled: sampled.length, interpolated: sampled.filter((item) => {
      const key = JSON.stringify(item);
      return key !== beforeKey && key !== afterKey;
    }), animations };
  } finally {
    listeners.abort();
    cancelAnimationFrame(animationFrame);
  }
}

describe("workflow canvas directional presentation in process", () => {
  it("keeps visible detailed card text auditable over the directional map", async () => {
    const { canvas, sheet, requests } = await mount();
    await prepareDirectionalRoute(canvas, sheet, { nodeId: "review", x: 220, y: 15 }, { nodeId: "publish", x: 260, y: 270 });
    const node = getNode(canvas, "review");
    const details = node?.shadowRoot?.querySelector(".details");
    if (node === undefined || details === undefined || details === null) throw new Error("The audit needs the rendered detailed card");
    const clip = mapOf(canvas).getBoundingClientRect();
    const text = [...details.querySelectorAll("dt, dd, li")];
    const terms = text.map((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const bounds = range.getBoundingClientRect();
      return { text: element.textContent.trim(), visible: element.checkVisibility({ visibilityProperty: true })
        && bounds.width > 0 && bounds.height > 0 && bounds.left >= clip.left && bounds.right <= clip.right
        && bounds.top >= clip.top && bounds.bottom <= clip.bottom };
    });
    expect(node.parentElement?.inert).toBe(false);
    expect(terms).toEqual(["Kind", "Approval", "Role", "Reviewer", "Approved", "Rejected"].map((text) => ({ text, visible: true })));
    const ground = getComputedStyle(node).backgroundColor;
    expect(Math.min(...workflowContrast(text.map((element) => [getComputedStyle(element).color, ground])))).toBeGreaterThanOrEqual(4.5);
    expect(paintedGrid(canvas), "the two grid pitches are positive on the audited map").not.toBeNull();
    expect(paintedEdges(canvas)).toHaveLength(1);
    expect(paintedArrows(canvas)).toHaveLength(1);
    const audit = await commands.axe("workflow-canvas-host");
    const contrast = audit.filter(({ id }) => id === "color-contrast").flatMap(({ kind, targets }) =>
      targets.filter((target) => target.includes("ocelle-workflow-node")).map((target) => `${kind}: ${target}`));
    expect(requests).toEqual([]);
    expect(contrast, "Axe resolves contrast for painted workflow card text, including incomplete results").toEqual([]);
  });

  it.each(["accept", "decline", "cancel"] as const)("keeps dots and routes on the held pan frame and restores or settles them on %s", async (decision) => {
    const { canvas, pane, requests } = await arranging();
    const { graph, layout, viewport: initial } = canvas;
    canvas.mode = "read-only";
    await settle(canvas);
    const initialDots = paintedGrid(canvas);
    const initialEdge = relativeEdge(canvas, 0, "start");
    const map = mapOf(canvas);
    const { right, bottom } = map.getBoundingClientRect();
    const down = { x: right - 8, y: bottom - 55 };
    const end = { x: down.x - 32, y: down.y + 24 };
    const intended = { x: initial.x - 32, y: initial.y + 24, scale: initial.scale };
    let pointerId = -1;
    const delivered: boolean[] = [];
    map.addEventListener("pointerdown", (event) => {
      pointerId = event.pointerId;
      delivered.push(event.isTrusted && event.composedPath()[0] === map);
    }, { once: true });
    if (decision === "accept") pane.addEventListener(viewport, (event) => {
      canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
    }, { once: true });

    await commands.pointerPath([{ ...down, down: true }, end]);
    await settle(canvas);
    const heldDots = paintedGrid(canvas);
    expect(delivered, "the real press is delivered to the map rather than the decorative dots").toEqual([true]);
    expect(map.hasPointerCapture(pointerId)).toBe(true);
    expect(displayedOrigin(canvas, "publish")).toEqual([256, 118]);
    expect(relativeEdge(canvas, 0, "start")).toEqual([initialEdge[0] - 32, initialEdge[1] + 24]);
    expect(requests).toEqual([]);
    expect(canvas.viewport).toBe(initial);

    if (decision === "cancel") await commands.press("Escape");
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    const final = decision === "accept" ? intended : initial;
    expect(canvas.viewport).toEqual(final);
    expect(requests).toEqual(decision === "cancel" ? [] : [presentationRequest(viewport, { viewport: intended })]);
    expect(map.hasPointerCapture(pointerId)).toBe(false);
    expect(relativeEdge(canvas, 0, "start")).toEqual([initialEdge[0] + final.x - initial.x, initialEdge[1] + final.y - initial.y]);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect({ held: gridTracksViewport(initialDots, heldDots, initial, intended), final: gridTracksViewport(initialDots, paintedGrid(canvas), initial, final) },
      "the rendered dot lattice follows the held graph and its eventual accepted or restored frame").toEqual({ held: true, final: true });
  });

  it.each([
    { direction: "down", x: 220, y: 15, toX: 260, toY: 235, from: "bottom", to: "top" },
    { direction: "up", x: 235, y: 310, toX: 205, toY: 25, from: "top", to: "bottom" },
    { direction: "right", x: 36, y: 45, toX: 390, toY: 70, from: "right", to: "left" },
    { direction: "left", x: 420, y: 65, toX: 44, toY: 40, from: "left", to: "right" },
  ] as const)("draws an exterior arrow into the measured $direction destination", async ({ x, y, toX, toY, from, to }) => {
    const { canvas, sheet, requests } = await mount(true);
    await prepareDirectionalRoute(canvas, sheet, { nodeId: "review", x, y }, { nodeId: "publish", x: toX, y: toY });
    const [edge] = paintedEdges(canvas);
    if (edge === undefined) throw new Error("The supplied graph needs one real painted route");
    const source = faceBox(canvas, "review");
    const destination = faceBox(canvas, "publish");
    expect(requests).toEqual([]);
    expect({ start: pointDistance(edge.getPointAtLength(0), routeAnchor(source, from)) < 0.6,
      end: pointDistance(edgeEnd(edge), routeAnchor(destination, to)) < 0.6 },
    "route centers follow the measured separation and order of both faces").toEqual({ start: true, end: true });
    const arrows = paintedArrows(canvas);
    expect(arrows, "one real directional arrow is painted for the visible route").toHaveLength(1);
    const [arrow] = arrows;
    if (arrow === undefined) throw new Error("The supplied route needs a displayed direction cue");
    expect(directionWitness(edge, arrow, source, destination)).toEqual(visibleDirection);
  });

  it.each(["horizontal", "vertical"] as const)("keeps the measured %s route in a sufficient gap and detours below the arrow threshold", async (axis) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 180, y: 58 };
    const destination = { nodeId: "publish", x: 440, y: 295 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const from = faceBox(canvas, source.nodeId);
    const { size } = measuredDirectionalRoute(canvas);
    const half = size / 2;
    const horizontal = axis === "horizontal";
    const place = async (gap: number): Promise<DOMRectReadOnly> => {
      canvas.layout = [source, horizontal ? { ...destination, x: from.right + gap, y: source.y + 38 }
        : { ...destination, x: source.x + 38, y: from.bottom + gap }];
      await settle(canvas);
      const to = faceBox(canvas, destination.nodeId);
      const measured = horizontal ? to.left - from.right : to.top - from.bottom;
      expect(measured).toBeCloseTo(gap, 4);
      return to;
    };
    for (const gap of [0, half - 0.125]) {
      const to = await place(gap);
      const { edge, arrow } = measuredDirectionalRoute(canvas);
      expect(edge.getBBox().y, `${axis} gap ${String(gap)} needs readable clearance above both faces`).toBeLessThan(from.top - size);
      expectMeasuredArrow(arrow, size);
      expect(directionWitness(edge, arrow, from, to)).toEqual(visibleDirection);
    }
    for (const gap of [half, half + 0.125, size * 4]) {
      const to = await place(gap);
      const { edge, arrow } = measuredDirectionalRoute(canvas);
      const start = routeAnchor(from, horizontal ? "right" : "bottom");
      const end = routeAnchor(to, horizontal ? "left" : "top");
      expect(pointDistance(edge.getPointAtLength(0), start)).toBeLessThan(0.1);
      expect(pointDistance(edgeEnd(edge), end)).toBeLessThan(0.1);
      const samples = routeSamples(edge).map((point) => horizontal ? point.x : point.y);
      const lower = horizontal ? from.right : from.bottom;
      const upper = horizontal ? to.left : to.top;
      expect(samples.every((value, index) => value >= lower - 0.05 && value <= upper + 0.05
        && value >= (samples[index - 1] ?? lower) - 0.05), `${axis} gap ${String(gap)} contains a forward route without doubling back`).toBe(true);
      expectMeasuredArrow(arrow, Math.min(gap, size));
      const back = edge.getPointAtLength(edge.getTotalLength() - Math.min(gap / 4, size / 2));
      expect(horizontal ? back.y : back.x, "the final approach stays perpendicular to the destination face")
        .toBeCloseTo(horizontal ? end.y : end.x, 1);
    }
    expect(requests).toEqual([]);
  });

  it.each([
    { horizontal: 18, vertical: 31, from: "bottom", to: "top" },
    { horizontal: 31, vertical: 18, from: "right", to: "left" },
    { horizontal: 24, vertical: 24, from: "right", to: "left" },
  ] as const)("chooses a stable exposed side with competing $horizontal and $vertical pixel clearances", async ({ horizontal, vertical, from, to }) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 180, y: 58 };
    const destination = { nodeId: "publish", x: 425, y: 270 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const origin = faceBox(canvas, source.nodeId);
    canvas.layout = [source, { ...destination, x: origin.right + horizontal, y: origin.bottom + vertical }];
    await settle(canvas);
    const end = faceBox(canvas, destination.nodeId);
    expect([end.left - origin.right, end.top - origin.bottom]).toEqual([horizontal, vertical]);
    const { edge, arrow, size } = measuredDirectionalRoute(canvas);
    expect(pointDistance(edge.getPointAtLength(0), routeAnchor(origin, from))).toBeLessThan(0.1);
    expect(pointDistance(edgeEnd(edge), routeAnchor(end, to))).toBeLessThan(0.1);
    expectMeasuredArrow(arrow, size);
    expect(directionWitness(edge, arrow, origin, end)).toEqual(visibleDirection);
    expect(requests).toEqual([]);
  });

  it.each([
    { from: "top", to: "top", sides: ["top"], dx: 54, dy: 0 },
    { from: "top", to: "right", sides: ["top", "right"], dx: 54, dy: 23 },
    { from: "top", to: "left", sides: ["top", "left"], dx: -54, dy: "inside-bottom" },
    { from: "top", to: "bottom", sides: ["top", "right", "bottom"], dx: -54, dy: "past-bottom" },
    { from: "right", to: "top", sides: ["right", "top"], dx: -54, dy: -23 },
    { from: "right", to: "right", sides: ["right"], dx: 0, dy: -23 },
    { from: "bottom", to: "top", sides: ["bottom", "left", "top"], dx: 54, dy: -23 },
    { from: "bottom", to: "bottom", sides: ["bottom"], dx: 54, dy: "shared-bottom" },
    { from: "left", to: "top", sides: ["left", "top"], dx: 54, dy: "past-top-and-bottom" },
  ] as const)("keeps an overlapping route from $from to $to outside the shared face footprint", async ({ from, to, sides, dx, dy }) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 230, y: 145 };
    const destination = { nodeId: "publish", x: 490, y: 145 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const taller = dy === "past-top-and-bottom" || dy === "shared-bottom" ? destination.nodeId : source.nodeId;
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => node.id === taller
      ? { ...node, waiting: true, status: "Waiting for the review to finish before publishing" } : node) };
    await settle(canvas);
    const start = faceBox(canvas, source.nodeId);
    const difference = start.height - faceBox(canvas, destination.nodeId).height;
    const offset = dy === "inside-bottom" ? difference / 2 : dy === "past-bottom" ? difference + 23
      : dy === "shared-bottom" ? difference : dy === "past-top-and-bottom" ? difference / 2 : dy;
    canvas.layout = [source, { ...destination, x: source.x + dx, y: source.y + offset }];
    await settle(canvas);
    const end = faceBox(canvas, destination.nodeId);
    expect(Math.max(start.left, end.left)).toBeLessThan(Math.min(start.right, end.right));
    expect(Math.max(start.top, end.top)).toBeLessThan(Math.min(start.bottom, end.bottom));
    const union = new DOMRect(Math.min(start.left, end.left), Math.min(start.top, end.top),
      Math.max(start.right, end.right) - Math.min(start.left, end.left), Math.max(start.bottom, end.bottom) - Math.min(start.top, end.top));
    const { edge, arrow, size } = measuredDirectionalRoute(canvas);
    expect(pointDistance(edge.getPointAtLength(0), routeAnchor(start, from)), "the route starts on the exposed source face center").toBeLessThan(0.1);
    expect(pointDistance(edgeEnd(edge), routeAnchor(end, to)), "the route ends on the exposed destination face center").toBeLessThan(0.1);
    expect(routeSamples(edge).some((point) => insideFace(point, union)), "the entire detour runs outside the footprint of both cards").toBe(false);
    const bounds = edge.getBBox();
    const clearance: Record<MeasuredSide, number> = { top: union.top - bounds.y, right: bounds.x + bounds.width - union.right,
      bottom: bounds.y + bounds.height - union.bottom, left: union.left - bounds.x };
    const visited = (Object.keys(clearance) as MeasuredSide[]).filter((side) => clearance[side] > 1);
    expect(visited.sort(), "the detour walks only the necessary perimeter sides").toEqual([...sides].sort());
    for (const side of sides) expect(clearance[side], "the perimeter keeps an arrow clear of either face").toBeGreaterThan(size);
    expectMeasuredArrow(arrow, size);
    expect(directionWitness(edge, arrow, start, end)).toEqual(visibleDirection);
    expect(requests).toEqual([]);
  });

  it("keeps distinct anchors on a coincident boundary when the destination is painted above the source", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 180, y: 100 };
    const destination = { ...source, nodeId: "publish" };
    canvas.selectedNodeId = source.nodeId;
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => node.id === source.nodeId
      ? { ...node, waiting: true, status: "Waiting for the review to finish before publishing" } : node) };
    await settle(canvas);
    const start = faceBox(canvas, source.nodeId);
    const end = faceBox(canvas, destination.nodeId);
    expect([start.left, start.right, start.top]).toEqual([end.left, end.right, end.top]);
    expect(end.bottom, "the later destination stays exposed even though its measured face fits within the source").toBeLessThan(start.bottom);
    expect([...mapOf(canvas).querySelectorAll<HTMLElementTagNameMap["ocelle-workflow-node"]>("foreignObject:not([hidden]) ocelle-workflow-node")].map((node) => node.nodeId))
      .toEqual([source.nodeId, destination.nodeId]);
    expect(await axButtons()).toContain("Publish");
    const { edge, arrow, size } = measuredDirectionalRoute(canvas);
    const first = edge.getPointAtLength(0);
    const last = edgeEnd(edge);
    expect([first.y, last.y]).toEqual([start.top, end.top]);
    expect(first.x).toBeGreaterThan(start.left);
    expect(last.x).toBeLessThan(end.right);
    expect(last.x - first.x, "the two exposed anchors make room for a visible direction cue").toBeGreaterThan(size);
    expect(routeSamples(edge).every((point) => point.y <= start.top + 0.05)).toBe(true);
    expectMeasuredArrow(arrow, size);
    expect(directionWitness(edge, arrow, start, end)).toEqual(visibleDirection);
    expect(requests).toEqual([]);
  });

  it("keeps the self-route clearance fixed when a host translates the same card", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 180, y: 58 };
    await prepareDirectionalRoute(canvas, sheet, source, source);
    const measure = (): number => {
      const face = faceBox(canvas, source.nodeId);
      const { edge, arrow, size } = measuredDirectionalRoute(canvas);
      const bounds = edge.getBBox();
      expect(edge.getPointAtLength(0).x).toBeCloseTo(face.right, 1);
      expect(edgeEnd(edge).x).toBeCloseTo(face.right, 1);
      expect(routeSamples(edge).every((point) => point.x >= face.right - 0.05)).toBe(true);
      expectMeasuredArrow(arrow, size);
      expect(directionWitness(edge, arrow, face, face)).toEqual(visibleDirection);
      return bounds.x + bounds.width - face.right;
    };
    const before = measure();
    expect(before).toBeGreaterThan(2);
    canvas.layout = [{ ...source, x: source.x + 19, y: source.y + 142 }];
    await settle(canvas);
    expect(measure()).toBeCloseTo(before, 1);
    expect(requests).toEqual([]);
  });

  it.each(["touching", "partly overlapping", "self"] as const)("keeps a visible nonzero exterior approach after a host moves a %s route", async (arrangement) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 180, y: 58 };
    const destination = arrangement === "self" ? source : { nodeId: "publish", x: 450, y: 62 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const before = relativeEdge(canvas, 0, "end");
    const face = faceBox(canvas, "review");
    const moved = arrangement === "touching" ? { ...destination, x: face.right, y: face.top }
      : arrangement === "partly overlapping" ? { ...destination, x: face.left + face.width / 2, y: face.top + face.height / 2 }
        : { ...source, x: source.x + 45, y: source.y + 25 };
    const graph = canvas.graph;
    canvas.layout = arrangement === "self" ? [moved] : [source, moved];
    await settle(canvas);
    const [edge] = paintedEdges(canvas);
    if (edge === undefined) throw new Error("The updated position needs a route painted on the real map");
    expect(relativeEdge(canvas, 0, "end")).not.toEqual(before);
    expect(displayedOrigin(canvas, moved.nodeId)).toEqual([moved.x, moved.y]);
    expect(canvas.graph).toBe(graph);
    expect(requests).toEqual([]);
    const arrows = paintedArrows(canvas);
    expect(arrows, "the measured route keeps a directional arrow after the host moves a step").toHaveLength(1);
    const [arrow] = arrows;
    if (arrow === undefined) throw new Error("The moved route needs a displayed direction cue");
    expect(directionWitness(edge, arrow, faceBox(canvas, "review"), faceBox(canvas, moved.nodeId))).toEqual(visibleDirection);
  });

  it.each(["top", "right"] as const)("keeps the perimeter route and arrow visible when touching faces reach the %s of the map", async (boundary) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 80, y: 58 };
    const destination = { nodeId: "publish", x: 340, y: source.y };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    canvas.layout = boundary === "top"
      ? [source, { ...destination, x: faceBox(canvas, source.nodeId).right }]
      : [{ ...source, y: faceBox(canvas, destination.nodeId).bottom }, { ...destination, x: source.x }];
    await settle(canvas);
    expect(visibleArrowCount(canvas, 0), "the touching cards initially have a visible arrow away from the clip").toBe(1);

    const map = mapOf(canvas);
    const clip = map.getBoundingClientRect();
    canvas.viewport = boundary === "top"
      ? { ...canvas.viewport, y: -source.y }
      : { ...canvas.viewport, x: clip.width - faceBox(canvas, source.nodeId).right };
    await settle(canvas);
    const from = faceBox(canvas, source.nodeId);
    const to = faceBox(canvas, destination.nodeId);
    const clearances = boundary === "top"
      ? [from.top, to.top, to.left - from.right]
      : [clip.width - from.right, clip.width - to.right, from.top - to.bottom];
    expect(clearances, "both measured faces touch each other along the map boundary").toEqual([0, 0, 0]);
    const buttons = [action(canvas, source.nodeId), action(canvas, destination.nodeId)];
    expect(buttons.every((button) => {
      const bounds = button.getBoundingClientRect();
      return bounds.width > 1 && bounds.height > 1 && bounds.top > clip.top && bounds.bottom < clip.bottom
        && bounds.left > clip.left && bounds.right < clip.right;
    }), "both native actions fit inside the measured clip").toBe(true);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Initial review", "Publish"]));

    const follow = followAction("Follow Publish from Initial review via Approved");
    expect(visibleRelationship(canvas, ["Initial review", "Approved", "Publish"], follow)).toBeInstanceOf(HTMLElement);
    await keyboardActivate(follow);
    await settle(canvas);
    expect(active()).toBe(buttons[1]);
    expect(requests, "following the visible destination requests no pan or edit").toEqual([]);

    const { edge, arrow } = measuredDirectionalRoute(canvas);
    expect(directionWitness(edge, arrow, from, to)).toEqual(visibleDirection);
    const matrix = edge.getScreenCTM();
    if (matrix === null) throw new Error("The route needs a displayed coordinate frame");
    const painted = arrow.getBoundingClientRect();
    expect({
      arrowReachesVisibleDestination: visibleArrowCount(canvas, 0) === 1,
      arrowHasVisibleArea: Math.min(painted.right, clip.right) - Math.max(painted.left, clip.left) > 1
        && Math.min(painted.bottom, clip.bottom) - Math.max(painted.top, clip.top) > 1,
      routeHasVisibleExteriorSegment: routeSamples(edge).some((point) => {
        const screen = point.matrixTransform(matrix);
        return !insideFace(point, from) && !insideFace(point, to) && screen.x > clip.left + 1 && screen.x < clip.right - 1
          && screen.y > clip.top + 1 && screen.y < clip.bottom - 1;
      }),
    }, "the paint stays inside the clip when both native endpoints are visible")
      .toEqual({ arrowReachesVisibleDestination: true, arrowHasVisibleArea: true, routeHasVisibleExteriorSegment: true });
  });

  it.each(["top", "right"] as const)("keeps the visible arrow connected to its source near the %s clip", async (boundary) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 340, y: 58 };
    const destination = { nodeId: "publish", x: 80, y: source.y };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const from = faceBox(canvas, source.nodeId);
    const to = faceBox(canvas, destination.nodeId);
    canvas.layout = boundary === "top"
      ? [{ ...source, x: to.right }, destination]
      : [{ ...source, x: destination.x, y: to.bottom }, destination];
    await settle(canvas);

    const clip = mapOf(canvas).getBoundingClientRect();
    const { size } = measuredDirectionalRoute(canvas);
    const inset = 1.25 * size;
    canvas.viewport = boundary === "top"
      ? { ...canvas.viewport, y: inset - from.top }
      : { ...canvas.viewport, x: clip.width - inset - to.right };
    await settle(canvas);
    const start = faceBox(canvas, source.nodeId);
    const end = faceBox(canvas, destination.nodeId);
    const clearances = boundary === "top"
      ? [start.top, end.top, start.left - end.right]
      : [clip.width - start.right, clip.width - end.right, start.top - end.bottom];
    expect(clearances, "the measured faces touch just inside the map clip").toEqual([inset, inset, 0]);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Initial review", "Publish"]));
    const follow = followAction("Follow Publish from Initial review via Approved");
    expect(visibleRelationship(canvas, ["Initial review", "Approved", "Publish"], follow)).toBeInstanceOf(HTMLElement);
    await keyboardActivate(follow);
    await settle(canvas);
    expect(active()).toBe(action(canvas, destination.nodeId));
    expect(requests, "following the available named destination needs no pan or edit").toEqual([]);

    const { edge, arrow } = measuredDirectionalRoute(canvas);
    expect(directionWitness(edge, arrow, start, end)).toEqual(visibleDirection);
    const cue = arrow.getBoundingClientRect();
    expect(cue.left > clip.left && cue.right < clip.right && cue.top > clip.top && cue.bottom < clip.bottom,
      "the full arrow is already visible at the destination").toBe(true);
    const matrix = edge.getScreenCTM();
    if (matrix === null) throw new Error("The route needs a displayed coordinate frame");
    const samples = routeSamples(edge).map((point) => point.matrixTransform(matrix));
    const displayed = samples.filter(({ x, y }) => x >= clip.left && x <= clip.right && y >= clip.top && y <= clip.bottom);
    expect(displayed.length, "the whole path connecting the visible faces and arrow stays in the map").toBe(samples.length);
  });

  it.each(["source", "destination"] as const)("keeps the alternate route outside both faces when the right approach crosses the %s", async (blocked) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 80, y: 0 };
    const destination = { nodeId: "publish", x: 420, y: 0 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const left = blocked === "source" ? destination : source;
    const right = blocked === "source" ? source : destination;
    canvas.layout = [{ ...left, x: source.x }, { ...right, x: source.x + faceBox(canvas, left.nodeId).width }];
    await settle(canvas);

    const from = faceBox(canvas, source.nodeId);
    const to = faceBox(canvas, destination.nodeId);
    expect(faceBox(canvas, right.nodeId).left).toBe(faceBox(canvas, left.nodeId).right);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Initial review", "Publish"]));
    const { edge, arrow } = measuredDirectionalRoute(canvas);
    const points = routeSamples(edge);
    const map = mapOf(canvas);
    expect(points.every(({ x, y }) => x >= 0 && x <= map.clientWidth && y >= 0 && y <= map.clientHeight),
      "the entire alternate route is visible").toBe(true);
    expect(points.some((sample) => insideFace(sample, from) || insideFace(sample, to)),
      "the alternate route does not run under either face").toBe(false);
    expect(directionWitness(edge, arrow, from, to)).toEqual(visibleDirection);
    expect(requests).toEqual([]);
  });

  it.each(["top", "right"] as const)("keeps a visible perimeter route when its bend meets the %s edge exactly", async (boundary) => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 80, y: 58 };
    const destination = { nodeId: "publish", x: 420, y: source.y };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const map = mapOf(canvas);
    const { size } = measuredDirectionalRoute(canvas);
    const room = size * 2;
    canvas.layout = boundary === "top"
      ? [{ ...source, y: room }, { ...destination, x: faceBox(canvas, source.nodeId).right, y: room }]
      : [{ ...source, x: map.clientWidth - faceBox(canvas, source.nodeId).width - room, y: 250 },
        { ...destination, x: map.clientWidth - faceBox(canvas, destination.nodeId).width - room,
          y: 250 - faceBox(canvas, destination.nodeId).height }];
    await settle(canvas);

    const from = faceBox(canvas, source.nodeId);
    const to = faceBox(canvas, destination.nodeId);
    const { edge, arrow } = measuredDirectionalRoute(canvas);
    const bounds = edge.getBBox();
    expect(pointDistance(edge.getPointAtLength(0), routeAnchor(from, boundary))).toBeLessThan(0.1);
    expect(pointDistance(edgeEnd(edge), routeAnchor(to, boundary))).toBeLessThan(0.1);
    expect(boundary === "top" ? bounds.y : bounds.x + bounds.width).toBe(boundary === "top" ? 0 : map.clientWidth);
    expect(directionWitness(edge, arrow, from, to)).toEqual(visibleDirection);
    expect(requests).toEqual([]);
  });

  it("keeps the only visible perimeter route when its approach just clears the neighboring face", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 0, y: 0 };
    const destination = { nodeId: "publish", x: 340, y: 0 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const from = faceBox(canvas, source.nodeId);
    const initialDestination = faceBox(canvas, destination.nodeId);
    const { size } = measuredDirectionalRoute(canvas);
    const destinationY = Math.ceil(from.height / 2 + size / 2);
    const width = from.width + initialDestination.width + size * 6;
    sheet.insertRule(`#canvas-pane, #canvas-frame, ${tag} { inline-size: ${String(width)}px; }`, sheet.cssRules.length);
    canvas.layout = [source, { ...destination, x: from.right, y: destinationY }];
    await settle(canvas);

    const map = mapOf(canvas);
    const to = faceBox(canvas, destination.nodeId);
    const bottom = Math.max(from.bottom, to.bottom);
    const height = canvas.clientHeight - map.clientHeight + bottom + size - 1;
    sheet.insertRule(`#canvas-pane, #canvas-frame, ${tag} { block-size: ${String(height)}px; }`, sheet.cssRules.length);
    await settle(canvas);
    const approachClearance = to.top - routeAnchor(from, "right").y;
    expect(approachClearance).toBeGreaterThanOrEqual(size / 2);
    expect(approachClearance).toBeLessThan(size);
    expect([from.top, from.left, from.right, map.clientHeight - bottom]).toEqual([0, 0, to.left, size - 1]);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Initial review", "Publish"]));

    const { edge, arrow } = measuredDirectionalRoute(canvas);
    const points = routeSamples(edge);
    expect(points.every(({ x, y }) => x >= 0 && x <= map.clientWidth && y >= 0 && y <= map.clientHeight),
      "the full route fits through the only available corridor").toBe(true);
    expect(points.some((sample) => insideFace(sample, from) || insideFace(sample, to))).toBe(false);
    expect(directionWitness(edge, arrow, from, to)).toEqual(visibleDirection);
    expect(requests).toEqual([]);
  });

  it("routes the arrow around a neighboring corner that clears the centerline but covers its wing", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 340, y: 0 };
    const destination = { nodeId: "publish", x: 0, y: 100 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const initialSource = faceBox(canvas, source.nodeId);
    const initialDestination = faceBox(canvas, destination.nodeId);
    const { size } = measuredDirectionalRoute(canvas);
    const alignedSource = { ...source, x: initialDestination.right };
    const approachY = initialSource.bottom - initialDestination.height / 2;

    canvas.layout = [alignedSource, { ...destination, y: approachY + size }];
    await settle(canvas);
    const clear = measuredDirectionalRoute(canvas);
    expect(pointDistance(edgeEnd(clear.edge), routeAnchor(faceBox(canvas, destination.nodeId), "right")),
      "the right corridor is usable when the whole arrow clears the source").toBeLessThan(0.1);

    canvas.layout = [alignedSource, { ...destination, y: approachY + size / 4 }];
    await settle(canvas);
    const from = faceBox(canvas, source.nodeId);
    const to = faceBox(canvas, destination.nodeId);
    expect([from.top, to.left, from.left - to.right]).toEqual([0, 0, 0]);
    expect(routeAnchor(to, "right").y - from.bottom,
      "the right approach centerline still clears the neighboring card").toBeCloseTo(size / 4, 1);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Initial review", "Publish"]));

    const { edge, arrow } = measuredDirectionalRoute(canvas);
    const corner = new DOMPoint(to.right + size * 0.875, from.bottom - size / 8);
    expect(insideFace(corner, from), "the probe lies inside the measured card corner").toBe(true);
    expect(arrow.isPointInFill(corner), "the rendered arrow does not occupy the neighboring card corner").toBe(false);
    expect(pointDistance(edgeEnd(edge), routeAnchor(to, "bottom")),
      "the route uses the open bottom corridor").toBeLessThan(0.1);
    expect(directionWitness(edge, arrow, from, to)).toEqual(visibleDirection);
    expect(requests).toEqual([]);
  });

  it("keeps the named branch usable when none of the perimeter corridors fit", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 0, y: 0 };
    const destination = { nodeId: "publish", x: 340, y: 0 };
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const sourceWidth = faceBox(canvas, source.nodeId).width;
    const width = sourceWidth + faceBox(canvas, destination.nodeId).width;
    sheet.insertRule(`#canvas-pane, #canvas-frame, ${tag} { inline-size: ${String(width)}px; }`, sheet.cssRules.length);
    canvas.layout = [source, { ...destination, x: sourceWidth }];
    await settle(canvas);

    const map = mapOf(canvas);
    const { size } = measuredDirectionalRoute(canvas);
    const bottom = Math.max(faceBox(canvas, source.nodeId).bottom, faceBox(canvas, destination.nodeId).bottom);
    const height = canvas.clientHeight - map.clientHeight + bottom + size;
    sheet.insertRule(`#canvas-pane, #canvas-frame, ${tag} { block-size: ${String(height)}px; }`, sheet.cssRules.length);
    await settle(canvas);
    expect([faceBox(canvas, source.nodeId).left, faceBox(canvas, destination.nodeId).right]).toEqual([0, map.clientWidth]);
    expect(map.clientHeight - bottom).toBe(size);
    expect(visibleArrowCount(canvas, 0), "the viewport has no room for a visible perimeter detour").toBe(0);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Initial review", "Publish"]));

    const follow = followAction("Follow Publish from Initial review via Approved");
    await keyboardActivate(follow);
    await settle(canvas);
    expect(active()).toBe(action(canvas, destination.nodeId));
    expect(requests).toEqual([]);
  });

  it("keeps a visible exterior arrow between measured faces with a subpixel gap", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 180, y: 58 };
    const destination = { nodeId: "publish", x: 450, y: 58 };
    canvas.selectedNodeId = source.nodeId;
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    const gap = 0.125;
    canvas.layout = [source, { ...destination, x: faceBox(canvas, source.nodeId).right + gap }];
    await settle(canvas);
    const { graph, layout, viewport: supplied } = canvas;
    const from = faceBox(canvas, source.nodeId);
    const to = faceBox(canvas, destination.nodeId);
    expect(to.left - from.right, "the actual measured faces are separated by a positive subpixel gap").toBeCloseTo(gap, 4);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Initial review", "Publish"]));

    const follow = followAction("Follow Publish from Initial review via Approved");
    expect(visibleRelationship(canvas, ["Initial review", "Approved", "Publish"], follow)).toBeInstanceOf(HTMLElement);
    await keyboardActivate(follow);
    await settle(canvas);
    expect(active()).toBe(action(canvas, destination.nodeId));
    expect(requests, "revealing the already visible destination requests no viewport or edit").toEqual([]);
    await commands.press("Enter");
    await settle(canvas);
    expect(requests).toEqual([selectRequest(destination.nodeId)]);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(supplied);
    expect(canvas.selectedNodeId).toBe(source.nodeId);

    const edges = paintedEdges(canvas);
    const arrows = paintedArrows(canvas);
    expect(edges).toHaveLength(1);
    expect(arrows).toHaveLength(1);
    const [edge] = edges;
    const [arrow] = arrows;
    if (edge === undefined || arrow === undefined) throw new Error("The near-touch branch needs a painted route and arrow");
    const { width, height } = arrow.getBoundingClientRect();
    expect(Math.min(width, height), "the painted arrow stays visibly sized despite the subpixel clearance").toBeGreaterThan(1);
    expect(directionWitness(edge, arrow, from, to)).toEqual(visibleDirection);
  });

  it("keeps the named relationship without a misleading route to a fully covered destination", async () => {
    const { canvas, sheet, requests } = await mount(true);
    const source = { nodeId: "review", x: 180, y: 58 };
    const destination = { ...source, nodeId: "publish" };
    canvas.selectedNodeId = source.nodeId;
    await prepareDirectionalRoute(canvas, sheet, source, destination);
    // Both cards start at the same origin. The shorter destination is painted first.
    canvas.graph = { ...canvas.graph, nodes: [...canvas.graph.nodes].reverse().map((node) => node.id === source.nodeId
      ? { ...node, waiting: true, status: "Waiting for the review to finish before publishing" } : node) };
    await settle(canvas);
    const { graph, layout, viewport: supplied } = canvas;
    const from = faceBox(canvas, source.nodeId);
    const to = faceBox(canvas, destination.nodeId);
    expect([to.left, to.right, to.top], "the measured destination shares the taller face's top and side boundaries")
      .toEqual([from.left, from.right, from.top]);
    expect(to.bottom).toBeLessThan(from.bottom);
    expect([...mapOf(canvas).querySelectorAll<HTMLElementTagNameMap["ocelle-workflow-node"]>("foreignObject ocelle-workflow-node")].map((node) => node.nodeId).slice(-2))
      .toEqual([destination.nodeId, source.nodeId]);
    expect(getNode(canvas, destination.nodeId)?.parentElement?.inert).toBe(true);
    expect(await axButtons()).not.toContain("Publish");
    const before = { routes: paintedEdges(canvas).length, arrows: paintedArrows(canvas).length };

    const follow = followAction("Follow Publish from Initial review via Approved");
    expect(visibleRelationship(canvas, ["Initial review", "Approved", "Publish"], follow)).toBeInstanceOf(HTMLElement);
    await keyboardActivate(follow);
    const target = action(canvas, destination.nodeId);
    await expect.poll(active).toBe(target);
    expect(await axButtons()).toContain("Publish");
    expect(requests, "the named reveal raises the contained target without requesting a new viewport").toEqual([]);
    await commands.press("Enter");
    expect(requests).toEqual([selectRequest(destination.nodeId)]);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(supplied);
    expect(canvas.selectedNodeId).toBe(source.nodeId);
    expect(before, "a fully obscured destination supplies a named relationship without painting an apparent self-route").toEqual({ routes: 0, arrows: 0 });
  });

  it("keeps the graph-space grid fixed through a delivered move and its accepted request", async () => {
    const { canvas, pane, requests } = await arranging();
    const { graph, layout, viewport: supplied, selectedNodeId } = canvas;
    const startGrid = paintedGrid(canvas);
    const startRoute = relativeEdge(canvas, 0, "end");
    const map = mapOf(canvas);
    const handle = moveHandle(canvas, "publish");
    const down = elementCenter(handle);
    const end = { x: down.x + 40, y: down.y - 20 };
    const delivered: boolean[] = [];
    let pointerId = -1;
    handle.addEventListener("pointerdown", (event) => {
      pointerId = event.pointerId;
      delivered.push(event.isTrusted && event.composedPath()[0] === handle);
    }, { once: true });
    const expected = { nodeId: "publish", position: { x: 155, y: 25 } };
    pane.addEventListener(position, (event) => {
      const detail = (event as CustomEvent<typeof expected>).detail;
      canvas.layout = layout.map((entry) => entry.nodeId === detail.nodeId ? { ...entry, ...detail.position } : entry);
    }, { once: true });

    await commands.pointerPath([{ ...down, down: true }, end]);
    await settle(canvas);
    const heldGrid = paintedGrid(canvas);
    expect(delivered).toEqual([true]);
    expect(map.hasPointerCapture(pointerId)).toBe(true);
    expect(displayedOrigin(canvas, "publish")).toEqual([328, 74]);
    expect(relativeEdge(canvas, 0, "end")).not.toEqual(startRoute);
    expect(requests).toEqual([]);
    expect(canvas.layout).toBe(layout);

    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([presentationRequest(position, expected)]);
    expect(displayedOrigin(canvas, "publish")).toEqual([328, 74]);
    expect(canvas.graph).toBe(graph);
    expect(canvas.viewport).toBe(supplied);
    expect(canvas.selectedNodeId).toBe(selectedNodeId);
    expect({ held: gridTracksViewport(startGrid, heldGrid, supplied, supplied), committed: gridTracksViewport(startGrid, paintedGrid(canvas), supplied, supplied) },
      "a move updates the card and its route without moving the rendered dot lattice").toEqual({ held: true, committed: true });
  });

  it("shows one arrow at an eligible branch and the revealed branch without editing the graph", async () => {
    const { canvas, requests } = await mount(true);
    canvas.mode = "read-only";
    await settle(canvas);
    const { graph, layout, viewport: supplied, selectedNodeId } = canvas;
    const publish = followAction(/\b(?:follow|reveal)\b.*\bPublish\b/i);
    const revise = followAction(/\b(?:follow|reveal)\b.*\bRevise\b/i);
    expect(visibleRelationship(canvas, ["Initial review", "Approved", "Publish"], publish)).toBeInstanceOf(HTMLElement);
    expect(visibleRelationship(canvas, ["Initial review", "Rejected", "Revise"], revise)).toBeInstanceOf(HTMLElement);
    expect(await axButtons()).not.toContain("Revise");
    const before = [visibleArrowCount(canvas, 0), visibleArrowCount(canvas, 1)];

    await keyboardActivate(revise);
    await settle(canvas);
    const requested = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: requested })]);
    expect(canvas.viewport).toBe(supplied);
    expect(active()).toBe(revise);
    canvas.viewport = requested;
    await settle(canvas);

    expect(focusId(canvas)).toBe("revise");
    expect(await axButtons()).toContain("Revise");
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.selectedNodeId).toBe(selectedNodeId);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: requested })]);
    expect({ before, revealed: visibleArrowCount(canvas, 1) }, "each eligible destination has exactly one visible direction cue on its own branch").toEqual({ before: [1, 0], revealed: 1 });
  });

  it.each(["no-preference", "reduce"] as const)("projects the same committed grid through native zoom and Fit with %s motion", async (motion) => {
    const { canvas, pane, sheet, requests } = await arranging();
    await commands.emulateReducedMotion(motion);
    try {
      resizeCanvas(sheet, 640, 760);
      canvas.layout = [{ nodeId: "review", x: 25, y: 20 }, { nodeId: "publish", x: 435, y: 30 }, { nodeId: "revise", x: 260, y: 180 }];
      canvas.viewport = { x: 18, y: 24, scale: 1 };
      const { viewport: supplied, graph, layout } = canvas;
      pane.addEventListener(viewport, (event) => {
        canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
      });
      await settle(canvas);
      await openCommands(canvas);
      const before = paintedGrid(canvas);
      const map = mapOf(canvas);
      const x = map.clientWidth / 2;
      const y = map.clientHeight / 2;
      const expected = { x: x - (x - supplied.x) * 1.25, y: y - (y - supplied.y) * 1.25, scale: 1.25 };
      const zoom = commandButton(canvas, "Zoom in");
      const zoomMotion = await observeRouteUpdate(canvas, () => keyboardActivate(zoom));
      const zoomDots = paintedGrid(canvas);
      expect(canvas.viewport).toEqual(expected);
      expect(requests).toEqual([presentationRequest(viewport, { viewport: expected })]);
      expect(active()).toBe(zoom);

      const routeMotion = await observeRouteUpdate(canvas, () => {
        canvas.layout = layout.map((entry) => entry.nodeId === "publish" ? { ...entry, x: entry.x + 25 } : entry);
      });
      const movedDots = paintedGrid(canvas);
      expect(zoomMotion.sampled).toBeGreaterThan(0);
      expect(routeMotion.sampled).toBeGreaterThan(0);
      expect(zoomMotion.after).not.toEqual(zoomMotion.before);
      expect(routeMotion.after).not.toEqual(routeMotion.before);
      const observedMotion = [zoomMotion, routeMotion].flatMap(({ interpolated, animations }) => [...interpolated, ...animations]);
      expect(motion === "no-preference" || observedMotion.length === 0,
        "reduced motion avoids intermediate geometry and animation during the viewport and route updates").toBe(true);
      expect(matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(motion === "reduce");
      expect(active()).toBe(zoom);

      const fit = measuredDockButton(canvas, "fit");
      expect(fit.disabled, "the open panel leaves enough measured room for Fit").toBe(false);
      await keyboardActivate(fit);
      await settle(canvas);
      const fitted = lastViewport(requests);
      expect(fitted.scale).toBeLessThan(expected.scale);
      expect(requests).toEqual([presentationRequest(viewport, { viewport: expected }), presentationRequest(viewport, { viewport: fitted })]);
      expect(canvas.viewport).toEqual(fitted);
      expect(canvas.graph).toBe(graph);
      expect({ zoom: gridTracksViewport(before, zoomDots, supplied, expected), move: gridTracksViewport(zoomDots, movedDots, expected, expected),
        fit: gridTracksViewport(movedDots, paintedGrid(canvas), expected, fitted) },
      "dot spacing and graph-space alignment follow each accepted viewport projection").toEqual({ zoom: true, move: true, fit: true });
    } finally {
      await commands.emulateReducedMotion("no-preference");
    }
  });
});

function connectionHandles(canvas: OcelleWorkflowCanvas, outcomeId = "approved"): SVGRectElement {
  const handle = mapOf(canvas).querySelector(`rect.outcome-handle[data-node-id="review"][data-outcome-id="${outcomeId}"]`);
  expect(handle, "the named outcome has a pointer-only handle").toBeInstanceOf(SVGRectElement);
  if (!(handle instanceof SVGRectElement)) throw new Error("Outcome handle missing");
  return handle;
}

async function beginConnectionDrag(fixture: Fixture, id: string, outcomeId = "approved") {
  const { canvas } = fixture;
  const handle = connectionHandles(canvas, outcomeId);
  const down = elementCenter(handle);
  const end = elementCenter(action(canvas, id));
  const map = mapOf(canvas);
  let pointerId = -1;
  handle.addEventListener("pointerdown", (event) => { pointerId = event.pointerId; }, { once: true });
  action(canvas, "review").focus({ preventScroll: true });
  await commands.pointerPath([{ ...down, down: true }, end]);
  await settle(canvas);
  expect(map.hasPointerCapture(pointerId)).toBe(true);
  const preview = map.querySelector("path.connection-preview");
  const screenTransform = map.getScreenCTM();
  expect(preview).toBeInstanceOf(SVGPathElement);
  if (!(preview instanceof SVGPathElement) || screenTransform === null) throw new Error("Connection preview is not displayed");
  const start = preview.getPointAtLength(0).matrixTransform(screenTransform);
  const destination = preview.getPointAtLength(preview.getTotalLength()).matrixTransform(screenTransform);
  expect(Math.hypot(start.x - down.x, start.y - down.y)).toBeLessThan(1);
  expect(Math.hypot(destination.x - end.x, destination.y - end.y)).toBeLessThan(2);
  expect(fixture.requests).toEqual([]);
  return { end, map, pointerId };
}

function assertNames(fixture: Fixture): void {
  const { canvas } = fixture;
  const names = [...canvas.shadowRoot?.querySelectorAll<HTMLButtonElement>("button[data-destination-id]") ?? []]
    .filter(({ dataset }) => dataset.destinationId === "publish" || dataset.destinationId === "revise")
    .map((button) => button.textContent.trim().replace(/\s+/g, " "));
  expect(names).toEqual(["Destination (Author, Publication, publish)", "Destination (Author, Planning, revise)"]);
}

describe("workflow canvas named outcome editing in process", () => {
  it("uses native keyboard controls for connect, rejected reassign, accepted reassign and disconnect for stable off-map names", async () => {
    const fixture = await editingFixture(undefined, false);
    const { canvas, pane, requests } = fixture;
    const original = { graph: canvas.graph, layout: canvas.layout, viewport: canvas.viewport, selection: canvas.selectedNodeId };
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const originalAction = action(canvas, "review");

    await openCommands(canvas);
    const collapsed = canvas.shadowRoot?.querySelector("button.connection-trigger")?.getAttribute("aria-expanded");
    await keyboardActivate(commandButton(canvas, "Edit connection"));
    const trigger = commandButton(canvas, "Edit connection");
    expect(collapsed).toBe("false");
    await settle(canvas);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const source = choice(canvas, "source", "review");
    expect(source.getAttribute("aria-pressed")).toBe("false");
    expect(choice(canvas, "source", "backup").textContent).toContain("backup");
    const sourceNames = await axButtons();
    const availableSources = choiceIds(canvas, "source");
    const pendingOutcomes = canvas.shadowRoot?.querySelector('[aria-label="Named outcome"]');
    await commands.press("Tab");
    expect(active()).toBe(source);
    await commands.press("Enter");
    await settle(canvas);
    expect(source.getAttribute("aria-pressed")).toBe("true");
    const approved = choice(canvas, "outcome", "approved");
    expect(approved.textContent).toContain("approved");
    expect(approved.getAttribute("aria-pressed")).toBe("false");
    expect(choice(canvas, "outcome", "alternate").textContent).toContain("alternate");
    const availableOutcomes = choiceIds(canvas, "outcome");
    await keyboardActivate(approved);
    await settle(canvas);
    expect(approved.getAttribute("aria-pressed")).toBe("true");
    assertNames(fixture);
    expect(await axButtons()).toEqual(expect.arrayContaining([
      "Decision (Reviewer, Approval, review)", "Approved (approved)",
      "Destination (Author, Publication, publish)", "Destination (Author, Planning, revise)",
    ]));
    expect(sourceNames).toContain("Decision (Reviewer, Approval, backup)");
    expect(pendingOutcomes).toBeNull();
    expect(availableSources).toEqual(["review", "backup"]);
    expect(availableOutcomes).toEqual(["approved", "alternate"]);
    expect(choiceIds(canvas, "source")).toEqual(["review"]);
    expect(choiceIds(canvas, "outcome")).toEqual(["approved"]);
    expect(choiceIds(canvas, "destination")).toEqual(["review", "publish", "revise", "backup"]);
    expect(getNode(canvas, "revise")?.parentElement?.inert).toBe(true);
    expect(canvas.shadowRoot?.querySelector(".connection-current")?.textContent).toBe("No connection");
    expect(await axButtons()).not.toContain("Disconnect connection");
    expect(commandButton(canvas, "Apply connection").disabled).toBe(true);
    const destination = choice(canvas, "destination", "publish");
    expect(destination.getAttribute("aria-pressed")).toBe("false");
    await chooseDestination(fixture, "publish");
    expect(destination.getAttribute("aria-pressed")).toBe("true");
    expect(choiceIds(canvas, "destination")).toEqual(["publish"]);
    await chooseDestination(fixture, "publish");
    expect(destination.getAttribute("aria-pressed")).toBe("false");
    expect(choiceIds(canvas, "destination")).toEqual(["review", "publish", "revise", "backup"]);
    expect(commandButton(canvas, "Apply connection").disabled).toBe(true);
    await chooseDestination(fixture, "publish");
    expect(requests).toEqual([]);
    const connected = connectionRequest("connect", "publish");
    canvas.addEventListener(connection, () => { acceptConnection(connected, canvas); }, { once: true });
    await keyboardActivate(commandButton(canvas, "Apply connection"));
    await settle(canvas);
    expect(requests).toEqual([connected]);
    expect(active()).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    displayedConnection(canvas, "publish");

    const assigned = connectionRequest("reassign", "revise");
    for (const accept of [false, true]) {
      await keyboardActivate(commandButton(canvas, "Edit connection"));
      await settle(canvas);
      await keyboardActivate(choice(canvas, "source", "review"));
      await settle(canvas);
      await keyboardActivate(choice(canvas, "outcome", "approved"));
      await settle(canvas);
      expect(canvas.shadowRoot?.querySelector(".connection-current")?.textContent).toBe("Connected to Destination (Author, Publication, publish)");
      await chooseDestination(fixture, "revise");
      if (accept) canvas.addEventListener(connection, () => { acceptConnection(assigned, canvas); }, { once: true });
      await keyboardActivate(commandButton(canvas, "Apply connection"));
      await settle(canvas);
      expect(requests).toEqual(accept ? [connected, assigned, assigned] : [connected, assigned]);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(choiceIds(canvas, "destination")).toEqual([]);
      displayedConnection(canvas, accept ? "revise" : "publish");
    }
    await keyboardActivate(commandButton(canvas, "Edit connection"));
    await settle(canvas);
    await keyboardActivate(choice(canvas, "source", "review"));
    await settle(canvas);
    await keyboardActivate(choice(canvas, "outcome", "approved"));
    await settle(canvas);
    await chooseDestination(fixture, "revise");
    expect(commandButton(canvas, "Apply connection").disabled).toBe(true);
    await keyboardActivate(commandButton(canvas, "Apply connection"));
    expect(requests).toEqual([connected, assigned, assigned]);
    const disconnected = connectionRequest("disconnect", "revise");
    canvas.addEventListener(connection, () => { acceptConnection(disconnected, canvas); }, { once: true });
    await keyboardActivate(commandButton(canvas, "Disconnect connection"));
    await settle(canvas);
    expect(requests).toEqual([connected, assigned, assigned, disconnected]);
    displayedConnection(canvas);
    expect(original.graph.connections).toEqual([]);
    expect(canvas.layout).toBe(original.layout);
    expect(canvas.viewport).toBe(original.viewport);
    expect(canvas.selectedNodeId).toBe(original.selection);
    expect(action(canvas, "review")).toBe(originalAction);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it("keeps named source, outcome and destination choices usable without positioned steps", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    canvas.layout = [];
    await settle(canvas);
    const source = await startNamedEdit(fixture);
    const approved = choice(canvas, "outcome", "approved");
    await keyboardActivate(approved);
    await settle(canvas);
    expect(approved.getAttribute("aria-pressed")).toBe("false");
    expect(canvas.shadowRoot?.querySelector("button[data-destination-id]")).toBeNull();
    await keyboardActivate(source);
    await settle(canvas);
    expect(source.getAttribute("aria-pressed")).toBe("false");
    expect(canvas.shadowRoot?.querySelector("button[data-outcome-id]")).toBeNull();
    const backup = choice(canvas, "source", "backup");
    await keyboardActivate(backup);
    await settle(canvas);
    expect(await axButtons()).toEqual(expect.arrayContaining(["Approved", "Rejected"]));
    await keyboardActivate(backup);
    await settle(canvas);
    await keyboardActivate(choice(canvas, "source", "review"));
    await settle(canvas);
    await keyboardActivate(choice(canvas, "outcome", "approved"));
    await settle(canvas);
    await chooseDestination(fixture, "revise");
    await keyboardActivate(commandButton(canvas, "Apply connection"));
    await settle(canvas);
    expect(requests).toEqual([connectionRequest("connect", "revise")]);
    displayedConnection(canvas);
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => ({ ...node, outcomes: [] })) };
    await settle(canvas);
    expect(canvas.shadowRoot?.querySelector("summary")).toBeNull();
  });

  it("keeps viewport controls available when the host cannot edit outcomes", async () => {
    const { canvas, requests } = await editingFixture("publish");
    await openCommands(canvas);
    expect(commandButton(canvas, "Edit connection")).toBeInstanceOf(HTMLButtonElement);
    canvas.mode = "read-only";
    await settle(canvas);
    expect(canvas.shadowRoot?.querySelector("button.connection-trigger")).toBeNull();
    expect(mapOf(canvas).querySelectorAll("rect.outcome-handle")).toHaveLength(0);
    expect(commandButton(canvas, "Pan left")).toBeInstanceOf(HTMLButtonElement);

    canvas.mode = "author";
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => ({ ...node, outcomes: [] })) };
    await settle(canvas);
    expect(canvas.shadowRoot?.querySelector("button.connection-trigger")).toBeNull();
    expect(commandButton(canvas, "Pan left")).toBeInstanceOf(HTMLButtonElement);
    expect(requests).toEqual([]);
  });

  it.each(["current destination", "new relation", "removed outcome", "removed target", "removed current destination", "removed source", "no visible survivor", "Escape", "clipped initiator", "read-only at dispatch"] as const)(
    "cancels a pending named edit with zero requests after %s",
    async (reason) => {
      const fixture = await editingFixture(reason === "new relation" ? undefined : "publish", reason !== "no visible survivor");
      const { canvas, pane, requests } = fixture;
      if (reason === "no visible survivor") {
        canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId === "review");
        await settle(canvas);
      }
      const scroll = [pane.scrollLeft, pane.scrollTop];
      const source = await startNamedEdit(fixture);
      await chooseDestination(fixture, "revise");
      const apply = commandButton(canvas, "Apply connection");
      apply.focus({ preventScroll: true });
      let expectedFocus: Element | null = source;
      switch (reason) {
        case "current destination":
        case "new relation":
          canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
          break;
        case "removed outcome":
          canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => node.id === "review"
            ? { ...node, outcomes: node.outcomes.filter(({ id }) => id !== "approved") } : node) };
          break;
        case "removed target":
          canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== "revise") };
          break;
        case "removed current destination":
          canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== "publish") };
          break;
        case "removed source":
        case "no visible survivor":
          expectedFocus = reason === "removed source" ? action(canvas, "publish") : revealControls(canvas).picker;
          canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== "review") };
          break;
        case "Escape":
          await commands.press("Escape");
          break;
        case "clipped initiator": {
          const root = canvas.shadowRoot;
          if (root === null) throw new Error("Workflow canvas shadow root missing");
          const sheet = new CSSStyleSheet();
          sheet.replaceSync('button[data-source-id="review"] { transform: translateX(900px); }');
          root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
          expectedFocus = action(canvas, "review");
          await commands.press("Escape");
          break;
        }
        case "read-only at dispatch":
          expectedFocus = action(canvas, "review");
          pane.addEventListener("click", () => { canvas.mode = "read-only"; }, { capture: true, once: true });
          await commands.press("Enter");
          break;
      }
      await settle(canvas);
      expect(requests).toEqual([]);
      expect(active()).toBe(expectedFocus);
      expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    },
  );

  it("retains the named edit across display-only renames and honors same-task relation changes at disconnect", async () => {
    const fixture = await editingFixture("publish");
    const { canvas, pane, requests } = fixture;
    const source = await startNamedEdit(fixture);
    await chooseDestination(fixture, "revise");
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => ({
      ...node, label: `New ${node.label}`, outcomes: node.outcomes.map((outcome) => ({ ...outcome, label: `New ${outcome.label}` })),
    })) };
    await settle(canvas);
    expect(choice(canvas, "source", "review")).toBe(source);
    expect(choice(canvas, "destination", "revise").textContent).toContain("New Destination");
    pane.addEventListener("click", () => {
      canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
    }, { capture: true, once: true });
    await keyboardActivate(commandButton(canvas, "Disconnect connection"));
    await settle(canvas);
    expect(requests).toEqual([]);
    displayedConnection(canvas, "revise");
    expect(active()).toBe(source);
  });

  it("consumes an attempted named edit whose supplied relation was stale during activation", async () => {
    const fixture = await editingFixture("publish");
    const { canvas, pane, requests } = fixture;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const source = await startNamedEdit(fixture);
    await chooseDestination(fixture, "revise");
    const apply = commandButton(canvas, "Apply connection");
    apply.focus({ preventScroll: true });
    const supplied = canvas.graph;
    canvas.graph = { ...supplied, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
    apply.click();
    canvas.graph = supplied;
    await settle(canvas);
    expect(requests).toEqual([]);
    expect(canvas.shadowRoot?.querySelector("button[data-destination-id]")).toBeNull();
    expect(active()).toBe(source);
    expect(canvas.graph).toBe(supplied);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
  });

  it("retains a draft while Canvas controls stay open and discards it on a completed native close", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    await startNamedEdit(fixture);
    await chooseDestination(fixture, "revise");
    const details = canvas.shadowRoot?.querySelector("details.commands");
    const summary = details?.querySelector("summary");
    if (!(details instanceof HTMLDetailsElement) || !(summary instanceof HTMLElement)) throw new Error("Canvas controls disclosure missing");
    const toggles: boolean[] = [];
    details.addEventListener("toggle", () => { toggles.push(details.open); });
    summary.click();
    summary.click();
    await settle(canvas);
    expect(toggles).toEqual([true]);
    expect(choice(canvas, "destination", "revise").getAttribute("aria-pressed")).toBe("true");
    expect(commandButton(canvas, "Apply connection").disabled).toBe(false);

    summary.click();
    await settle(canvas);
    expect(toggles).toEqual([true, false]);
    await openCommands(canvas);
    const trigger = commandButton(canvas, "Edit connection");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await keyboardActivate(trigger);
    await settle(canvas);
    expect(choice(canvas, "source", "review").getAttribute("aria-pressed")).toBe("false");
    expect(canvas.shadowRoot?.querySelector("button[data-destination-id]")).toBeNull();
    expect(requests).toEqual([]);
  });

  it("ignores an edit trigger that still has its authoring label during a same-task mode change", async () => {
    const { canvas, requests } = await editingFixture();
    await openCommands(canvas);
    const trigger = commandButton(canvas, "Edit connection");
    canvas.mode = "read-only";
    trigger.click();
    canvas.mode = "author";
    await settle(canvas);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(choiceIds(canvas, "source")).toEqual([]);
    expect(requests).toEqual([]);
  });

  it.each(["synchronous acceptance", "external activation focus", "focus taken before stale recovery", "step picker focus before invalidation"] as const)(
    "preserves the host's visible focus during %s",
    async (reason) => {
      const fixture = await editingFixture("publish");
      const { canvas, after, pane, requests } = fixture;
      const scroll = [pane.scrollLeft, pane.scrollTop];
      await startNamedEdit(fixture);
      await chooseDestination(fixture, "revise");
      const apply = commandButton(canvas, "Apply connection");
      const accepted = connectionRequest("reassign", "revise");
      const accepting = reason === "synchronous acceptance" || reason === "external activation focus";
      const hostFocus = reason === "step picker focus before invalidation" ? revealControls(canvas).picker : after;

      if (reason === "focus taken before stale recovery") {
        apply.focus({ preventScroll: true });
        const supplied = canvas.graph;
        canvas.graph = { ...supplied, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
        apply.click();
        canvas.graph = supplied;
        after.focus({ preventScroll: true });
      } else if (reason === "step picker focus before invalidation") {
        hostFocus.focus({ preventScroll: true });
        canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
      } else {
        canvas.addEventListener(connection, () => {
          acceptConnection(accepted, canvas);
          if (reason === "synchronous acceptance") after.focus({ preventScroll: true });
        }, { once: true });
        if (reason === "synchronous acceptance") await keyboardActivate(apply);
        else {
          after.focus({ preventScroll: true });
          apply.click();
        }
      }

      await settle(canvas);
      expect(active()).toBe(hostFocus);
      expect(requests).toEqual(accepting ? [accepted] : []);
      expect(choiceIds(canvas, "destination")).toEqual([]);
      expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    },
  );

  it("rejects a stale destination that was removed before its displayed choice is activated", async () => {
    const fixture = await editingFixture("publish");
    const { canvas, requests } = fixture;
    await startNamedEdit(fixture);
    const destination = choice(canvas, "destination", "revise");
    const supplied = canvas.graph;
    canvas.graph = { ...supplied, nodes: supplied.nodes.filter(({ id }) => id !== "revise") };
    destination.click();
    canvas.graph = supplied;
    await settle(canvas);
    expect(destination.getAttribute("aria-pressed")).toBe("false");
    expect(choiceIds(canvas, "destination")).toEqual(["review", "publish", "revise", "backup"]);
    expect(commandButton(canvas, "Apply connection").disabled).toBe(true);
    expect(requests).toEqual([]);
  });

  it("recovers the initiating source when a focused persistent editor control survives cancellation", async () => {
    const fixture = await editingFixture("publish");
    const { canvas, pane, requests } = fixture;
    const source = await startNamedEdit(fixture);
    await chooseDestination(fixture, "revise");
    const trigger = commandButton(canvas, "Edit connection");
    const scroll = [pane.scrollLeft, pane.scrollTop];
    trigger.focus({ preventScroll: true });
    canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
    await settle(canvas);
    expect(trigger.isConnected).toBe(true);
    expect(active()).toBe(source);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([]);
  });

  it("rejects stale source and outcome choices and resets the draft when its source is cleared", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    await openCommands(canvas);
    const trigger = commandButton(canvas, "Edit connection");
    await keyboardActivate(trigger);
    await settle(canvas);
    const supplied = canvas.graph;
    const backup = choice(canvas, "source", "backup");
    canvas.graph = { ...supplied, nodes: supplied.nodes.map((node) => node.id === "backup" ? { ...node, outcomes: [] } : node) };
    backup.click();
    canvas.graph = supplied;
    await settle(canvas);
    expect(backup.getAttribute("aria-pressed")).toBe("false");
    expect(choiceIds(canvas, "outcome")).toEqual([]);

    const review = choice(canvas, "source", "review");
    await keyboardActivate(review);
    await settle(canvas);
    const approved = choice(canvas, "outcome", "approved");
    canvas.graph = { ...supplied, nodes: supplied.nodes.map((node) => node.id === "review"
      ? { ...node, outcomes: node.outcomes.filter(({ id }) => id !== "approved") } : node) };
    approved.click();
    canvas.graph = supplied;
    await settle(canvas);
    expect(approved.getAttribute("aria-pressed")).toBe("false");
    expect(choiceIds(canvas, "destination")).toEqual([]);

    await keyboardActivate(approved);
    await settle(canvas);
    await chooseDestination(fixture, "publish");
    await keyboardActivate(review);
    await settle(canvas);
    expect(choiceIds(canvas, "source")).toEqual(["review", "backup"]);
    expect(choiceIds(canvas, "destination")).toEqual([]);
    await commands.press("Escape");
    await settle(canvas);
    expect(active()).toBe(trigger);
    expect(requests).toEqual([]);
  });

  it("keeps named outcome choices keyed across reorder and cancels when the selected source loses its outcomes", async () => {
    const { canvas, requests } = await editingFixture();
    await openCommands(canvas);
    await keyboardActivate(commandButton(canvas, "Edit connection"));
    await settle(canvas);
    await keyboardActivate(choice(canvas, "source", "review"));
    await settle(canvas);
    const approved = choice(canvas, "outcome", "approved");
    const alternate = choice(canvas, "outcome", "alternate");
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => node.id === "review"
      ? { ...node, outcomes: [...node.outcomes].reverse() } : node) };
    await settle(canvas);
    expect(choiceIds(canvas, "outcome")).toEqual(["alternate", "approved"]);
    expect(choice(canvas, "outcome", "approved")).toBe(approved);
    expect(choice(canvas, "outcome", "alternate")).toBe(alternate);

    approved.focus({ preventScroll: true });
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => node.id === "review" ? { ...node, outcomes: [] } : node) };
    await settle(canvas);
    expect(choiceIds(canvas, "source")).toEqual(["backup"]);
    expect(canvas.shadowRoot?.querySelector('[aria-label="Named outcome"]')).toBeNull();
    expect(active()).toBe(action(canvas, "review"));
    expect(requests).toEqual([]);
  });

  it("resolves the supplied relation using both source and outcome identity", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    const other = [
      { sourceId: "backup", outcomeId: "approved", destinationId: "revise" },
      { sourceId: "review", outcomeId: "alternate", destinationId: "backup" },
    ];
    canvas.graph = {
      nodes: canvas.graph.nodes.map((node) => node.id === "publish" ? { ...node, label: "Publish" } : node),
      connections: [...other, { sourceId: "review", outcomeId: "approved", destinationId: "publish" }],
    };
    await settle(canvas);
    await startNamedEdit(fixture);
    expect(canvas.shadowRoot?.querySelector(".connection-current")?.textContent).toBe("Connected to Publish");
    const removed = connectionRequest("disconnect", "publish");
    canvas.addEventListener(connection, () => { acceptConnection(removed, canvas); }, { once: true });
    await keyboardActivate(commandButton(canvas, "Disconnect connection"));
    await settle(canvas);
    expect(requests).toEqual([removed]);
    expect(canvas.graph.connections).toEqual(other);

    await keyboardActivate(commandButton(canvas, "Edit connection"));
    await settle(canvas);
    await keyboardActivate(choice(canvas, "source", "backup"));
    await settle(canvas);
    await keyboardActivate(choice(canvas, "outcome", "rejected"));
    await settle(canvas);
    await chooseDestination(fixture, "review");
    await keyboardActivate(commandButton(canvas, "Apply connection"));
    await settle(canvas);
    expect(requests).toEqual([removed, presentationRequest(connection, { operation: "connect", sourceId: "backup", outcomeId: "rejected", destinationId: "review" })]);
    expect(canvas.graph.connections).toEqual(other);
  });

  it("leaves Escape outside the editor alone and cancels only a capture when focus is back on the map", async () => {
    const fixture = await editingFixture();
    const { canvas, after, requests } = fixture;
    await startNamedEdit(fixture);
    await chooseDestination(fixture, "revise");
    after.focus({ preventScroll: true });
    const escapes: boolean[] = [];
    document.addEventListener("keydown", (event) => { escapes.push(event.defaultPrevented); }, { once: true });
    await commands.press("Escape");
    await settle(canvas);
    expect(active()).toBe(after);
    expect(escapes).toEqual([false]);
    expect(choiceIds(canvas, "destination")).toEqual(["revise"]);

    const captured = await beginConnectionDrag(fixture, "publish");
    await commands.press("Escape");
    await settle(canvas);
    expect(captured.map.hasPointerCapture(captured.pointerId)).toBe(false);
    expect(captured.map.querySelector("path.connection-preview")).toBeNull();
    expect(choiceIds(canvas, "destination")).toEqual(["revise"]);
    await commands.pointerPath([{ ...captured.end, up: true }]);
    expect(requests).toEqual([]);
  });

  it("discards a native draft and captured outcome when the host detaches and reuses the canvas", async () => {
    const fixture = await editingFixture();
    const { canvas, frame, requests } = fixture;
    await startNamedEdit(fixture);
    await chooseDestination(fixture, "revise");
    const { map, pointerId, end } = await beginConnectionDrag(fixture, "review");
    canvas.remove();
    const detachedCapture = map.hasPointerCapture(pointerId);
    frame.append(canvas);
    map.dispatchEvent(new PointerEvent("pointerup", { pointerId, clientX: end.x, clientY: end.y }));
    await settle(canvas);
    expect(detachedCapture).toBe(false);
    expect(map.querySelector("path.connection-preview")).toBeNull();
    expect(commandButton(canvas, "Edit connection").getAttribute("aria-expanded")).toBe("false");
    expect(choiceIds(canvas, "destination")).toEqual([]);
    await commands.pointerPath([{ ...end, up: true }]);
    expect(requests).toEqual([]);
  });

  it.each(["current relation", "new relation", "source removed", "target removed", "outcome removed", "Escape", "read-only at release", "empty drop", "layout change", "viewport change", "map frame change", "lost capture"] as const)(
    "clears a captured outcome preview with no request after %s",
    async (reason) => {
      const fixture = await editingFixture(reason === "new relation" ? undefined : "publish");
      const { canvas, pane, requests, sheet } = fixture;
      const scroll = [pane.scrollLeft, pane.scrollTop];
      const captured = await beginConnectionDrag(fixture, "revise");
      const source = action(canvas, "review");
      const expectedFocus = reason === "source removed" ? action(canvas, "publish") : source;
      const unrelatedLoss: boolean[] = [];
      const captureAfterRender: boolean[] = [];
      let released = false;
      switch (reason) {
        case "current relation":
        case "new relation":
          canvas.graph = { ...canvas.graph, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
          break;
        case "source removed":
        case "target removed":
          canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== (reason === "source removed" ? "review" : "revise")) };
          break;
        case "outcome removed":
          canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => node.id === "review" ? { ...node, outcomes: [] } : node) };
          break;
        case "Escape":
          await commands.press("Escape");
          break;
        case "read-only at release":
          pane.addEventListener("pointerup", () => { canvas.mode = "read-only"; }, { capture: true, once: true });
          await commands.pointerPath([{ ...captured.end, up: true }]);
          released = true;
          break;
        case "empty drop": {
          const rect = captured.map.getBoundingClientRect();
          await commands.pointerPath([{ x: rect.left + 8, y: rect.bottom - 8, up: true }]);
          released = true;
          break;
        }
        case "layout change":
          canvas.layout = canvas.layout.map((entry) => entry.nodeId === "publish" ? { ...entry, y: entry.y + 3 } : entry);
          await canvas.updateComplete;
          captureAfterRender.push(captured.map.hasPointerCapture(captured.pointerId));
          break;
        case "viewport change":
          canvas.viewport = { ...canvas.viewport, x: canvas.viewport.x + 5 };
          await canvas.updateComplete;
          captureAfterRender.push(captured.map.hasPointerCapture(captured.pointerId));
          break;
        case "map frame change":
          sheet.insertRule("#canvas-frame { transform: translateX(8px); }", sheet.cssRules.length);
          break;
        case "lost capture":
          captured.map.dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: captured.pointerId + 1 }));
          unrelatedLoss.push(captured.map.hasPointerCapture(captured.pointerId));
          captured.map.releasePointerCapture(captured.pointerId);
          await commands.pointerPath([{ ...captured.end, x: captured.end.x + 1 }]);
          break;
      }
      await settle(canvas);
      expect(unrelatedLoss).toEqual(reason === "lost capture" ? [true] : []);
      expect(captureAfterRender).toEqual(reason === "layout change" || reason === "viewport change" ? [false] : []);
      expect(captured.map.hasPointerCapture(captured.pointerId)).toBe(false);
      expect(captured.map.querySelector("path.connection-preview")).toBeNull();
      if (!released) await commands.pointerPath([{ ...captured.end, up: true }]);
      expect(requests).toEqual([]);
      expect(active()).toBe(expectedFocus);
      expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    },
  );

  it("retains a real drag on renamed IDs and suppresses a repeated drop on that supplied destination", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    const captured = await beginConnectionDrag(fixture, "publish");
    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.map((node) => ({ ...node, label: `Renamed ${node.label}` })) };
    await settle(canvas);
    expect(captured.map.hasPointerCapture(captured.pointerId)).toBe(true);
    const connected = connectionRequest("connect", "publish");
    const capturedAtDispatch: boolean[] = [];
    const nativeOrder: string[] = [];
    captured.map.addEventListener("lostpointercapture", () => { nativeOrder.push("lost capture"); }, { once: true });
    canvas.addEventListener(connection, () => {
      nativeOrder.push("connection request");
      capturedAtDispatch.push(captured.map.hasPointerCapture(captured.pointerId));
      acceptConnection(connected, canvas);
    }, { once: true });
    await commands.pointerPath([{ ...captured.end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([connected]);
    expect(capturedAtDispatch).toEqual([false]);
    expect(nativeOrder).toEqual(["connection request", "lost capture"]);
    displayedConnection(canvas, "publish");
    expect(captured.map.querySelector("path.connection-preview")).toBeNull();
    const handle = connectionHandles(canvas);
    const target = elementCenter(action(canvas, "publish"));
    await commands.pointerPath([{ ...elementCenter(handle), down: true }, { ...target, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([connected]);
    expect(captured.map.querySelector("path.connection-preview")).toBeNull();
  });

  it("drags the second of two identically labelled outcomes through its own visible pointer target", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    const approved = connectionHandles(canvas);
    const alternate = connectionHandles(canvas, "alternate");
    const first = approved.getBoundingClientRect();
    const second = alternate.getBoundingClientRect();
    expect(first.right).toBeLessThan(second.left);
    expect(alternate.querySelector("title")?.textContent).toBe("Connect Approved (alternate)");
    const { end } = await beginConnectionDrag(fixture, "publish", "alternate");
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([presentationRequest(connection, { operation: "connect", sourceId: "review", outcomeId: "alternate", destinationId: "publish" })]);
    displayedConnection(canvas);
  });

  it("retains the stable captured outcome handle when the host reorders repeated outcome labels", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    const original = connectionHandles(canvas);
    const captured = await beginConnectionDrag(fixture, "publish");
    canvas.graph = {
      ...canvas.graph,
      nodes: canvas.graph.nodes.map((node) => node.id === "review" ? { ...node, outcomes: [...node.outcomes].reverse() } : node),
    };
    await settle(canvas);
    expect(connectionHandles(canvas)).toBe(original);
    expect(captured.map.hasPointerCapture(captured.pointerId)).toBe(true);
    await commands.pointerPath([{ ...captured.end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([connectionRequest("connect", "publish")]);
  });

  it("shows the captured outcome preview before the pointer moves and publishes nothing on the handle", async () => {
    const { canvas, requests } = await editingFixture();
    const handle = connectionHandles(canvas);
    const map = mapOf(canvas);
    const start = elementCenter(handle);
    await commands.pointerPath([{ ...start, down: true }]);
    await settle(canvas);
    const preview = map.querySelector("path.connection-preview");
    expect(preview).toBeInstanceOf(SVGPathElement);
    if (!(preview instanceof SVGPathElement)) throw new Error("Stationary outcome preview missing");
    expect(preview.getTotalLength()).toBeLessThan(2);
    await commands.pointerPath([{ ...start, up: true }]);
    await settle(canvas);
    expect(map.querySelector("path.connection-preview")).toBeNull();
    expect(requests).toEqual([]);
  });

  it("keeps an existing outcome capture as the sole gesture when another press is delivered to the map", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    const suppliedView = canvas.viewport;
    const { map, pointerId, end } = await beginConnectionDrag(fixture, "publish");
    const mapBounds = map.getBoundingClientRect();
    map.dispatchEvent(new PointerEvent("pointerdown", {
      pointerId, isPrimary: true, button: 0, clientX: mapBounds.left + 10, clientY: mapBounds.bottom - 10,
    }));
    const release = { pointerId, clientX: end.x, clientY: end.y };
    map.dispatchEvent(new PointerEvent("pointerup", release));
    map.dispatchEvent(new PointerEvent("pointerup", release));
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([connectionRequest("connect", "publish")]);
    expect(canvas.viewport).toBe(suppliedView);
    expect(map.querySelector("path.connection-preview")).toBeNull();
  });

  it("rows fixed-size outcome hit targets and centers the arrow within each target", async () => {
    const { canvas, requests } = await editingFixture();
    canvas.graph = {
      ...canvas.graph,
      nodes: canvas.graph.nodes.map((node) => node.id === "review" ? {
        ...node, outcomes: [...node.outcomes, { id: "third", label: "Third" }, { id: "fourth", label: "Fourth" }],
      } : node),
    };
    await settle(canvas);
    const card = getNode(canvas, "review")?.closest("foreignObject");
    if (!(card instanceof SVGForeignObjectElement)) throw new Error("Review step is missing its visible card");
    const first = connectionHandles(canvas).getBBox();
    const gap = first.width / 8;
    const row = card.y.baseVal.value + card.height.baseVal.value + gap;
    const column = card.x.baseVal.value;
    const pitch = first.width + gap;
    const targetIds = ["approved", "alternate", "third", "fourth"] as const;
    const expectedPositions = [[column, row], [column + pitch, row], [column + 2 * pitch, row], [column, row + pitch]];
    const expectedArrow: readonly (readonly [number, number])[] = [[1 / 4, 1 / 2], [3 / 4, 1 / 2], [7 / 12, 1 / 3], [3 / 4, 1 / 2], [7 / 12, 2 / 3]];
    for (const [index, id] of targetIds.entries()) {
      const handle = connectionHandles(canvas, id);
      const bounds = handle.getBBox();
      const marker = handle.nextElementSibling;
      expect([bounds.x, bounds.y]).toEqual(expectedPositions[index]);
      expect([bounds.width, bounds.height]).toEqual([first.width, first.height]);
      expect(marker).toBeInstanceOf(SVGPolylineElement);
      if (!(marker instanceof SVGPolylineElement)) throw new Error("Outcome handle is missing its arrow marker");
      expect(marker.points.length).toBe(expectedArrow.length);
      for (const [pointIndex, [x, y]] of expectedArrow.entries()) {
        const point = marker.points.getItem(pointIndex);
        expect((point.x - bounds.x) / bounds.width).toBeCloseTo(x, 4);
        expect((point.y - bounds.y) / bounds.height).toBeCloseTo(y, 4);
      }
    }
    expect(requests).toEqual([]);
  });

  it("allows the last painted outcome handle when the earlier handle's fill overlaps its stroke", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("Workflow canvas shadow root missing");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("rect.outcome-handle { stroke-width: 18px; }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    canvas.requestUpdate();
    await settle(canvas);
    const approved = connectionHandles(canvas);
    const alternate = connectionHandles(canvas, "alternate");
    const gap = alternate.getBoundingClientRect().left - approved.getBoundingClientRect().right;
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeLessThan(Number.parseFloat(getComputedStyle(alternate).strokeWidth) / 2);
    expect(approved.hasAttribute("data-ready")).toBe(false);
    expect(alternate.hasAttribute("data-ready")).toBe(true);
    const { end } = await beginConnectionDrag(fixture, "publish", "alternate");
    await commands.pointerPath([{ ...end, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([presentationRequest(connection, { operation: "connect", sourceId: "review", outcomeId: "alternate", destinationId: "publish" })]);
  });

  it.each(["supplied relation", "live map frame"] as const)("drops an invalidated outcome capture on the next pointer sample after a same-task %s change", async (reason) => {
    const fixture = await editingFixture("publish");
    const { canvas, requests, sheet } = fixture;
    const captured = await beginConnectionDrag(fixture, "revise");
    const supplied = canvas.graph;
    const ruleIndex = sheet.cssRules.length;
    if (reason === "supplied relation") {
      canvas.graph = { ...supplied, connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }] };
    } else {
      sheet.insertRule("#canvas-frame { transform: translateX(8px); }", ruleIndex);
    }
    captured.map.dispatchEvent(new PointerEvent("pointermove", {
      pointerId: captured.pointerId, clientX: captured.end.x, clientY: captured.end.y,
    }));
    const stillCaptured = captured.map.hasPointerCapture(captured.pointerId);
    if (reason === "supplied relation") canvas.graph = supplied;
    else sheet.deleteRule(ruleIndex);
    await settle(canvas);
    expect(stillCaptured).toBe(false);
    expect(captured.map.querySelector("path.connection-preview")).toBeNull();
    await commands.pointerPath([{ ...captured.end, up: true }]);
    expect(requests).toEqual([]);
  });

  it.each(["mode", "map frame", "target clipping"] as const)("checks live %s immediately before a captured drop can publish", async (reason) => {
    const fixture = await editingFixture();
    const { canvas, requests, sheet } = fixture;
    const { map, pointerId, end } = await beginConnectionDrag(fixture, "publish");
    const ruleIndex = sheet.cssRules.length;
    switch (reason) {
      case "mode":
        canvas.mode = "read-only";
        break;
      case "map frame":
        sheet.insertRule("#canvas-frame { transform: translateX(8px); }", ruleIndex);
        break;
      case "target clipping":
        sheet.insertRule("#canvas-pane { clip-path: inset(0 45% 0 0); }", ruleIndex);
        break;
    }
    map.dispatchEvent(new PointerEvent("pointerup", { pointerId, clientX: end.x, clientY: end.y }));
    if (reason === "mode") canvas.mode = "author";
    else sheet.deleteRule(ruleIndex);
    await settle(canvas);
    expect(map.hasPointerCapture(pointerId)).toBe(false);
    expect(map.querySelector("path.connection-preview")).toBeNull();
    await commands.pointerPath([{ ...end, up: true }]);
    expect(requests).toEqual([]);
  });

  it("rejects a destination removed before its first hit at a captured release", async () => {
    const { canvas, requests } = await editingFixture();
    const map = mapOf(canvas);
    const handle = connectionHandles(canvas);
    const start = elementCenter(handle);
    const end = elementCenter(action(canvas, "publish"));
    const destination = getNode(canvas, "publish");
    const presses: PointerEvent[] = [];
    handle.addEventListener("pointerdown", (event) => { presses.push(event); }, { once: true });
    await commands.pointerPath([{ ...start, down: true }]);
    const press = presses[0];
    expect(press?.isTrusted).toBe(true);
    const pointerId = press?.pointerId ?? -1;
    expect(map.hasPointerCapture(pointerId)).toBe(true);

    canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== "publish") };
    const hit = canvas.shadowRoot?.elementFromPoint(end.x, end.y);
    expect(hit?.closest("ocelle-workflow-node")).toBe(destination);
    map.dispatchEvent(new PointerEvent("pointerup", { pointerId, clientX: end.x, clientY: end.y }));
    const stillCaptured = map.hasPointerCapture(pointerId);
    await commands.pointerPath([{ ...start, up: true }]);
    await settle(canvas);

    expect(stillCaptured).toBe(false);
    expect(map.querySelector("path.connection-preview")).toBeNull();
    expect(requests, "a captured release may only publish a live destination").toEqual([]);
  });

  it("identifies a visible destination when the native drop lands on the card's padding", async () => {
    const fixture = await editingFixture();
    const { canvas, requests } = fixture;
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("Workflow canvas shadow root missing");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(".face { padding: 8px; box-sizing: border-box; }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    canvas.requestUpdate();
    await settle(canvas);
    const card = getNode(canvas, "publish")?.closest("foreignObject");
    if (!(card instanceof SVGForeignObjectElement)) throw new Error("Publish step is missing its visible card");
    const box = card.getBoundingClientRect();
    const padding = { x: box.left + 4, y: box.top + 4 };
    const hit = root.elementFromPoint(padding.x, padding.y);
    expect(hit?.closest("foreignObject")).toBe(card);
    expect(hit?.closest("ocelle-workflow-node")).toBeNull();
    const handle = connectionHandles(canvas);
    await commands.pointerPath([{ ...elementCenter(handle), down: true }, padding, { ...padding, up: true }]);
    await settle(canvas);
    expect(requests).toEqual([connectionRequest("connect", "publish")]);
  });

  it.each(["read-only", "clip", "dangling connection"] as const)("refuses the original outcome target when host capture changes its %s admission", async (reason) => {
    const { canvas, pane, requests, sheet } = await editingFixture("publish");
    const map = mapOf(canvas);
    const handle = connectionHandles(canvas);
    const start = elementCenter(handle);
    const end = elementCenter(action(canvas, "revise"));
    const nativeHits: boolean[] = [];
    const setCapture = vi.spyOn(map, "setPointerCapture");
    pane.addEventListener("pointerdown", (event) => {
      nativeHits.push(event.isTrusted && event.composedPath().includes(handle));
      if (reason === "read-only") canvas.mode = "read-only";
      else if (reason === "clip") sheet.insertRule("#canvas-pane { clip-path: inset(0 0 65% 0); }", sheet.cssRules.length);
      else canvas.graph = { ...canvas.graph, nodes: canvas.graph.nodes.filter(({ id }) => id !== "publish") };
    }, { capture: true, once: true });
    await commands.pointerPath([{ ...start, down: true }, end, { ...end, up: true }]);
    const captures = setCapture.mock.calls;
    setCapture.mockRestore();
    await settle(canvas);
    expect(nativeHits).toEqual([true]);
    expect(captures).toEqual([]);
    expect(requests).toEqual([]);
    expect(map.querySelector("path.connection-preview")).toBeNull();
  });
});

const compactReview: NonNullable<WorkflowCanvasNode["compact"]> = {
  typeLabel: "Release governance",
  icon: "inbox",
  iconTint: "warning",
};

function compactReviewGraph(compact?: WorkflowCanvasNode["compact"]): WorkflowCanvasGraph {
  return {
    nodes: namedSteps.filter(({ id }) => id !== "revise").map((node) => node.id === "review"
      ? { ...node, waiting: true, invalid: true, status: "Signoff recorded", ...(compact === undefined ? {} : { compact }) }
      : node),
    connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "publish" }],
  };
}

function reviewPresentation(canvas: OcelleWorkflowCanvas) {
  const node = getNode(canvas, "review");
  const root = node?.shadowRoot;
  return {
    presentation: node?.getAttribute("presentation") ?? null,
    typeLabel: node?.typeLabel ?? null,
    icon: node?.icon ?? null,
    iconTint: node?.iconTint ?? null,
    shownType: root?.querySelector(".compact-type")?.textContent.trim() ?? null,
    shownTint: root?.querySelector(".compact-icon")?.getAttribute("data-tint") ?? null,
    hasArtwork: root?.querySelector(".compact-icon svg") instanceof SVGSVGElement,
    showsDetails: root?.querySelector<HTMLElement>("#details")?.hidden === false,
  };
}

function compactFootprintFits(part: Element, map: DOMRectReadOnly): boolean {
  const bounds = part.getBoundingClientRect();
  return bounds.left > map.left && bounds.right < map.right && bounds.top > map.top && bounds.bottom < map.bottom;
}

describe("workflow canvas compact card projection in process", () => {
  it("projects compact data and clears obsolete metadata on the same keyed native card", async () => {
    const { canvas, requests } = await mount(true);
    canvas.graph = compactReviewGraph();
    await settle(canvas);
    const node = getNode(canvas, "review");
    const button = action(canvas, "review");
    button.focus({ preventScroll: true });
    const detailed = reviewPresentation(canvas);

    canvas.graph = compactReviewGraph(compactReview);
    await settle(canvas);
    const supplied = reviewPresentation(canvas);
    const untouchedNeighbor = getNode(canvas, "publish")?.getAttribute("presentation");
    canvas.graph = compactReviewGraph({});
    await settle(canvas);
    const empty = reviewPresentation(canvas);
    canvas.graph = compactReviewGraph();
    await settle(canvas);
    const cleared = reviewPresentation(canvas);

    expect(getNode(canvas, "review")).toBe(node);
    expect(action(canvas, "review")).toBe(button);
    expect(active()).toBe(button);
    expect(untouchedNeighbor).toBeNull();
    expect(requests, "host presentation updates do not dispatch intents").toEqual([]);
    const defaults = {
      presentation: null, typeLabel: null, icon: null, iconTint: null,
      shownType: null, shownTint: null, hasArtwork: false, showsDetails: true,
    };
    expect({ detailed, supplied, empty, cleared }, "compact props reach the landed card and an empty opt-in clears metadata before returning to detailed")
      .toEqual({
        detailed: defaults,
        supplied: { ...compactReview, presentation: "compact", shownType: "Release governance", shownTint: "warning", hasArtwork: true, showsDetails: false },
        empty: { ...defaults, presentation: "compact", shownType: "Approval", showsDetails: false },
        cleared: defaults,
      });
  });

  it("keeps one accessible native action with compact context and the exact selection request", async () => {
    const { canvas, requests, activity } = await mount(true);
    canvas.graph = compactReviewGraph(compactReview);
    canvas.mode = "read-only";
    canvas.selectedNodeId = "review";
    await settle(canvas);
    const button = action(canvas, "review");
    await keyboardActivate(button);
    await settle(canvas);
    const named = (await commands.axTree("workflow-canvas-host", "details"))
      .filter(({ role, name }) => role === "button" && name === "Initial review");
    const pressed = (await commands.axStates("workflow-canvas-host", "subtree"))
      .find(({ role, name }) => role === "button" && name === "Initial review")?.pressed;
    expect(getNode(canvas, "review")?.shadowRoot?.querySelectorAll("button")).toHaveLength(1);
    expect(active()).toBe(button);
    expect(pressed).toBe(true);
    expect(requests).toEqual([selectRequest("review")]);
    expect(activity).toEqual([selection, "native click"]);
    expect(named.map(({ name, description }) => ({ name, description })), "the computed compact action retains ordered kind, role, outcomes, states and status")
      .toEqual([{
        name: "Initial review",
        description: "Kind Approval Release governance Role Reviewer Outcomes Approved Rejected Selected Waiting Invalid Signoff recorded",
      }]);
  });

  it("reroutes to smaller measured compact faces and fits the usable authoring targets", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    resizeCanvas(sheet, 730, 690);
    canvas.layout = [{ nodeId: "review", x: 235, y: 40 }, { nodeId: "publish", x: 235, y: 360 }];
    canvas.graph = compactReviewGraph();
    await document.fonts.ready;
    await settle(canvas);
    const detailedSource = faceBox(canvas, "review");
    const detailedDestination = faceBox(canvas, "publish");
    const detailedRoute = relativeEdge(canvas, 0, "start");
    const targetSize = Number.parseFloat(getComputedStyle(connectionHandles(canvas)).width);
    expect(targetSize).toBeGreaterThan(0);
    const { layout, viewport: initial } = canvas;
    const compactGraph = compactReviewGraph(compactReview);
    const graph = { ...compactGraph, nodes: compactGraph.nodes.map((node) => node.id === "publish" ? { ...node, compact: {} } : node) };
    canvas.graph = graph;
    await settle(canvas);
    const compactSource = faceBox(canvas, "review");
    const compactDestination = faceBox(canvas, "publish");
    const compactRoute = relativeEdge(canvas, 0, "start");
    const fit = measuredDockButton(canvas, "fit");
    pane.addEventListener(viewport, (event) => {
      canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
    }, { once: true });
    expect(requests).toEqual([]);
    await keyboardActivate(fit);
    await settle(canvas);
    const fitted = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: fitted })]);
    expect(canvas.viewport).toEqual(fitted);
    expect(canvas.viewport).not.toEqual(initial);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(active()).toBe(fit);
    const { edge, arrow, size } = measuredDirectionalRoute(canvas);
    const source = faceBox(canvas, "review");
    const destination = faceBox(canvas, "publish");
    expect(pointDistance(edge.getPointAtLength(0), routeAnchor(source, "bottom"))).toBeLessThan(1.1);
    expect(pointDistance(edgeEnd(edge), routeAnchor(destination, "top"))).toBeLessThan(1.1);
    expect(directionWitness(edge, arrow, source, destination)).toEqual(visibleDirection);
    expectMeasuredArrow(arrow, size);
    const move = moveHandle(canvas, "review");
    const outcome = connectionHandles(canvas);
    const map = mapOf(canvas).getBoundingClientRect();
    for (const handle of [move, outcome]) {
      const area = handle.getBoundingClientRect();
      expect(area.width).toBeGreaterThanOrEqual(targetSize);
      expect(area.height).toBeGreaterThanOrEqual(targetSize);
      const { x, y } = elementCenter(handle);
      expect(canvas.shadowRoot?.elementFromPoint(x, y), "the center of the fitted authoring target receives native hits").toBe(handle);
    }
    const footprint = [fitWitness(canvas, "review").object, fitWitness(canvas, "publish").object, edge, arrow, move, outcome];
    expect(footprint.every((part) => compactFootprintFits(part, map)), "the accepted Fit encloses measured cards, route paint and usable targets").toBe(true);
    expect({
      facesShrink: compactSource.height < detailedSource.height && compactDestination.height < detailedDestination.height,
      routeMovesWithFace: (detailedRoute[1] - compactRoute[1]) > 1
        && Math.abs((detailedRoute[1] - compactRoute[1]) - (detailedSource.height - compactSource.height)) < 1.1,
      fittedFaceHeights: [source.height, destination.height],
    }, "the rendered route and Fit use the actual smaller compact faces in the accepted viewport")
      .toEqual({ facesShrink: true, routeMovesWithFace: true, fittedFaceHeights: [compactSource.height, compactDestination.height] });
  });
});

const clipNamespace = "http://www.w3.org/2000/svg";

function panePaintsAt(pane: HTMLElement, x: number, y: number): boolean {
  const root = pane.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot)) throw new Error("Expected a connected clipping pane");
  return pane.contains(root.elementFromPoint(x, y));
}

function localRectangle(left: number, top: number, right: number, bottom: number): string {
  return `M${String(left)} ${String(top)} H${String(right)} V${String(bottom)} H${String(left)} Z`;
}

function panePaths(pane: HTMLElement, target: Element) {
  const bounds = pane.getBoundingClientRect();
  const center = elementCenter(target);
  const x = center.x - bounds.left;
  const y = center.y - bounds.top;
  const full = localRectangle(0, 0, pane.offsetWidth, pane.offsetHeight);
  const hole = localRectangle(x - 8, y - 8, x + 8, y + 8);
  return { full, hole, center };
}

function clipDefinition(root: Document | ShadowRoot, id: string, data: string) {
  const svg = document.createElementNS(clipNamespace, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  const defs = document.createElementNS(clipNamespace, "defs");
  const definition = document.createElementNS(clipNamespace, "clipPath");
  definition.id = id;
  const path = document.createElementNS(clipNamespace, "path");
  path.setAttribute("d", data);
  definition.append(path);
  defs.append(definition);
  svg.append(defs);
  (root instanceof Document ? root.body : root).append(svg);
  return { defs, definition, path };
}

function nativeFace(canvas: OcelleWorkflowCanvas, id: string): HTMLElement {
  const face = getNode(canvas, id)?.parentElement;
  if (face === null || face === undefined) throw new Error(`Native face missing for ${id}`);
  return face;
}

function paintedActionSamples(pane: HTMLElement, box: DOMRect): boolean[] {
  const points = [
    [box.left + 6, box.top + 6], [box.right - 6, box.top + 6],
    [box.left + 6, box.bottom - 6], [box.right - 6, box.bottom - 6],
    [box.x + box.width / 2, box.y + box.height / 2],
  ] as const;
  return points.map(([x, y]) => panePaintsAt(pane, x, y));
}

const fullyPaintedAction = [true, true, true, true, true];
const holedPaintedAction = [true, true, true, true, false];

async function svgClippingFixture() {
  const fixture = await mount(true);
  const { canvas, pane, sheet } = fixture;
  const button = action(canvas, "review");
  const root = pane.getRootNode();
  if (!(root instanceof ShadowRoot)) throw new Error("Expected an enclosing shadow tree");
  const paths = panePaths(pane, button);
  const primary = clipDefinition(root, "review-clip", paths.full);
  sheet.insertRule('#canvas-pane { clip-path: url("#review-clip"); }');
  await settle(canvas);
  return { ...fixture, ...paths, ...primary, root, button };
}

function focusTokens(button: HTMLElement): { readonly outset: number; readonly ringSample: number } {
  const style = getComputedStyle(button);
  const offset = Number.parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
  const width = Number.parseFloat(style.getPropertyValue("--ocelle-focus-width"));
  return { outset: width + offset, ringSample: offset + width / 2 };
}

function expectPaintedOutline(pane: HTMLElement, button: HTMLElement): void {
  const box = button.getBoundingClientRect();
  const { outset } = focusTokens(button);
  const x = outset * box.width / button.offsetWidth;
  const y = outset * box.height / button.offsetHeight;
  const corners = [
    panePaintsAt(pane, box.left - x, box.top - y), panePaintsAt(pane, box.right + x, box.top - y),
    panePaintsAt(pane, box.left - x, box.bottom + y), panePaintsAt(pane, box.right + x, box.bottom + y),
  ];
  expect(corners, "the fallback's entire prospective margin is inside the fixture clip").toEqual([true, true, true, true]);
}

describe("workflow canvas custom clipping retained evidence", () => {
  it.each(["shadow", "slotted"] as const)("resolves a %s pane against its actual tree, ignoring a homonym", async (scope) => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const shadow = pane.getRootNode();
    if (!(shadow instanceof ShadowRoot)) throw new Error("Expected a shadow-hosted pane");
    if (scope === "slotted") {
      pane.replaceWith(document.createElement("slot"));
      shadow.host.append(pane);
      const layoutSheet = new CSSStyleSheet();
      layoutSheet.replaceSync(fixtureStyles(760));
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, layoutSheet];
      await settle(canvas);
    }
    const review = action(canvas, "review");
    const face = nativeFace(canvas, "review");
    const box = review.getBoundingClientRect();
    const { full, hole } = panePaths(pane, review);
    const local = scope === "shadow" ? shadow : document;
    const homonym = scope === "shadow" ? document : shadow;
    clipDefinition(homonym, "scope-clip", full);
    const applied = clipDefinition(local, "scope-clip", full + hole);
    applied.path.setAttribute("clip-rule", "evenodd");
    const selector = scope === "shadow" ? "#canvas-pane.scope-probe" : "::slotted(#canvas-pane.scope-probe)";
    sheet.insertRule(`${selector} { clip-path: url("#scope-clip"); }`);
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    pane.classList.add("scope-probe");
    expect(paintedActionSamples(pane, box), "the actual local definition cuts only the interior").toEqual(holedPaintedAction);
    await settle(canvas);
    expect(face.inert, "an internal hole excludes the real action even though its corners are painted").toBe(true);
    expect(revealControls(canvas).picker.querySelector('option[value="review"]')?.textContent).toContain("Initial review");
    applied.definition.remove();
    expect(paintedActionSamples(pane, box), "the missing local target is unapplied despite the homonym").toEqual(fullyPaintedAction);
    await settle(canvas);
    expect(face.inert).toBe(false);
    expect(action(canvas, "review")).toBe(review);
    expect(requests).toEqual([]);
    await click(review);
    expect(requests).toEqual([selectRequest("review")]);
  });

  it.each(["computed d", "inherited rule", "replacement"] as const)("refreshes idle eligibility after only %s changes", async (change) => {
    const { canvas, pane, sheet, requests, full, hole, definition, path, defs, button } = await svgClippingFixture();
    const box = button.getBoundingClientRect();
    const face = nativeFace(canvas, "review");
    const replacement = definition.cloneNode(false) as SVGClipPathElement;
    const replacementPath = path.cloneNode(false) as SVGPathElement;
    replacementPath.setAttribute("d", full + hole);
    replacementPath.setAttribute("clip-rule", "evenodd");
    replacement.append(replacementPath);
    sheet.insertRule(`path.computed-hole { d: path("${full + hole}"); clip-rule: evenodd; }`);
    sheet.insertRule("defs.inherited-hole { clip-rule: evenodd; }");
    if (change === "inherited rule") path.setAttribute("d", full + hole);
    await settle(canvas);
    const outer = getComputedStyle(pane).clipPath;
    const authored = path.getAttribute("d");
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expect(face.inert).toBe(false);
    if (change === "computed d") path.classList.add("computed-hole");
    else if (change === "inherited rule") defs.classList.add("inherited-hole");
    else definition.replaceWith(replacement);
    expect(paintedActionSamples(pane, box)).toEqual(holedPaintedAction);
    expect(getComputedStyle(pane).clipPath).toBe(outer);
    expect(path.getAttribute("d")).toBe(authored);
    await settle(canvas);
    expect(face.inert, "idle mutation hides the same action before another input").toBe(true);
    if (change === "computed d") path.classList.remove("computed-hole");
    else if (change === "inherited rule") defs.classList.remove("inherited-hole");
    else replacement.replaceWith(definition);
    await settle(canvas);
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expect(face.inert).toBe(false);
    expect(action(canvas, "review")).toBe(button);
    expect(requests).toEqual([]);
  });

  it("rebinds the owned clip after replacement and reconnection without taking host focus", async () => {
    const { canvas, pane, frame, defs, definition, path, full, hole, button: review, after, requests } = await svgClippingFixture();
    const publish = action(canvas, "publish");
    const reviewFace = nativeFace(canvas, "review");
    const publishFace = nativeFace(canvas, "publish");
    const box = review.getBoundingClientRect();
    const clipUrl = getComputedStyle(pane).clipPath;
    const { graph, layout, viewport: initial } = canvas;
    const focus: HTMLButtonElement[] = [];
    for (const control of [review, publish, after]) control.addEventListener("focus", () => { focus.push(control); });

    expect([reviewFace.inert, publishFace.inert]).toEqual([false, false]);
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expectPaintedOutline(pane, publish);
    review.focus({ preventScroll: true });
    expect(active()).toBe(review);
    await commands.press("Enter");
    expect(requests).toEqual([selectRequest("review")]);

    const replacement = definition.cloneNode(false) as SVGClipPathElement;
    const outline = document.createElementNS(clipNamespace, "path");
    outline.setAttribute("clip-rule", "evenodd");
    outline.setAttribute("d", full + hole);
    replacement.append(outline);
    definition.replaceWith(replacement);
    expect(getComputedStyle(pane).clipPath).toBe(clipUrl);
    expect(review.getBoundingClientRect().toJSON() as unknown).toEqual(box.toJSON() as unknown);
    expect(paintedActionSamples(pane, box)).toEqual(holedPaintedAction);
    await settle(canvas);
    expect([reviewFace.inert, publishFace.inert], "the idle definition replacement removes only the clipped action").toEqual([true, false]);
    expect(active()).toBe(publish);
    expect(focus).toEqual([review, publish]);
    expect(requests).toEqual([selectRequest("review")]);

    const unrelated = document.createElementNS(clipNamespace, "title");
    unrelated.textContent = "Fixture metadata";
    defs.append(unrelated);
    path.setAttribute("d", full + hole);
    await settle(canvas);
    expect(reviewFace.inert).toBe(true);
    expect(active()).toBe(publish);
    expect(focus).toEqual([review, publish]);

    outline.setAttribute("d", full);
    await settle(canvas);
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expect(reviewFace.inert, "the current definition's path alone restores eligibility").toBe(false);
    expect([review.tabIndex, publish.tabIndex]).toEqual([-1, 0]);
    expect(active()).toBe(publish);
    await commands.press("Enter");
    expect(requests).toEqual([selectRequest("review"), selectRequest("publish")]);

    after.focus({ preventScroll: true });
    canvas.remove();
    outline.setAttribute("d", full + hole);
    frame.append(canvas);
    await settle(canvas);
    expect(action(canvas, "review")).toBe(review);
    expect(reviewFace.inert).toBe(true);
    expect(active()).toBe(after);
    expect(focus).toEqual([review, publish, after]);

    outline.setAttribute("d", full);
    await settle(canvas);
    expect(reviewFace.inert, "a path-only edit restores the reconnected action").toBe(false);
    expect(active()).toBe(after);
    expect(focus).toEqual([review, publish, after]);
    expect(requests).toEqual([selectRequest("review"), selectRequest("publish")]);
    await click(review);
    expect(requests).toEqual([selectRequest("review"), selectRequest("publish"), selectRequest("review")]);
    expect(active()).toBe(review);
    expect(focus).toEqual([review, publish, after, review]);
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(initial);
    expect(canvas.selectedNodeId).toBe("publish");
  });

  it.each([
    { site: "definition", change: "class" }, { site: "path", change: "class" },
    { site: "definition", change: "target" }, { site: "path", change: "target" },
  ] as const)("updates an idle $site secondary clip after $change alone changes", async ({ site, change }) => {
    const { canvas, pane, sheet, root, full, hole, definition, path, button, requests } = await svgClippingFixture();
    const target = clipDefinition(root, "secondary-clip", full + hole);
    target.path.setAttribute("clip-rule", "evenodd");
    const attachment = site === "definition" ? definition : path;
    sheet.insertRule('.secondary-hole { clip-path: url("#secondary-clip"); }');
    if (change === "target") {
      target.definition.remove();
      attachment.classList.add("secondary-hole");
    }
    await settle(canvas);
    const face = nativeFace(canvas, "review");
    const box = button.getBoundingClientRect();
    const outer = getComputedStyle(pane).clipPath;
    const url = getComputedStyle(attachment).clipPath;
    const primaryData = getComputedStyle(path).getPropertyValue("d");
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expect(face.inert, "an initially dangling reference contributes no mask").toBe(false);
    if (change === "target") target.defs.append(target.definition);
    else attachment.classList.add("secondary-hole");
    expect(getComputedStyle(pane).clipPath).toBe(outer);
    expect(getComputedStyle(path).getPropertyValue("d")).toBe(primaryData);
    expect(getComputedStyle(attachment).clipPath).toBe(change === "target" ? url : 'url("#secondary-clip")');
    expect(paintedActionSamples(pane, box)).toEqual(holedPaintedAction);
    await settle(canvas);
    expect(face.inert, "an unverified applied secondary mask must remove native eligibility at rest").toBe(true);
    if (change === "target") target.definition.remove();
    else attachment.classList.remove("secondary-hole");
    await settle(canvas);
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expect(face.inert).toBe(false);
    expect(action(canvas, "review")).toBe(button);
    expect(requests).toEqual([]);
  });

  it("tracks a renamed secondary clip even after switching between two missing fragment IDs", async () => {
    const { canvas, pane, path, root, sheet, full, hole, button, after, requests } = await svgClippingFixture();
    const dormant = clipDefinition(root, "unused-clip", full + hole);
    dormant.path.setAttribute("clip-rule", "evenodd");
    sheet.insertRule('.first-url { clip-path: url("#first-mask"); }');
    sheet.insertRule('.next-url { clip-path: url("#next-mask"); }');
    path.classList.add("first-url");
    await settle(canvas);
    const box = button.getBoundingClientRect();
    const face = nativeFace(canvas, "review");
    after.focus({ preventScroll: true });
    expect(face.inert).toBe(false);

    // The observed path and number of references stay the same. Only the watched ID changes.
    path.classList.replace("first-url", "next-url");
    await settle(canvas);
    expect(getComputedStyle(path).clipPath).toBe('url("#next-mask")');
    dormant.definition.id = "first-mask";
    await settle(canvas);
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expect(face.inert).toBe(false);

    dormant.definition.id = "next-mask";
    expect(paintedActionSamples(pane, box)).toEqual(holedPaintedAction);
    await settle(canvas);
    expect(face.inert, "renaming the secondary definition alone must remove eligibility").toBe(true);
    expect(face.getAttribute("aria-hidden")).toBe("true");
    button.focus({ preventScroll: true });
    expect(active()).toBe(after);
    dormant.definition.id = "unused-clip";
    await settle(canvas);
    expect(paintedActionSamples(pane, box)).toEqual(fullyPaintedAction);
    expect(face.inert).toBe(false);
    expect(face.getAttribute("aria-hidden")).toBeNull();
    expect(active()).toBe(after);
    expect(requests).toEqual([]);
    await click(button);
    expect(requests).toEqual([selectRequest("review")]);
  });

  it("coalesces clip edits without rebuilding unchanged observers or measuring unrelated metadata", async () => {
    const { canvas, path, pane, root, full, hole, button, after, requests } = await svgClippingFixture();
    const box = button.getBoundingClientRect();
    const face = nativeFace(canvas, "review");
    after.focus({ preventScroll: true });
    await settle(canvas);
    const measure = vi.spyOn(face, "getBoundingClientRect");
    const watch = vi.spyOn(MutationObserver.prototype, "observe");
    try {
      // Deliver the two attribute records together, then allow their one idle refresh to run.
      path.setAttribute("d", full + hole);
      path.setAttribute("clip-rule", "evenodd");
      await Promise.resolve();
      await Promise.resolve();
      expect(measure).toHaveBeenCalledTimes(1);
      expect(paintedActionSamples(pane, box)).toEqual(holedPaintedAction);
      expect(face.inert).toBe(true);
      expect(watch.mock.calls.map(([target]) => target)).not.toContain(path);

      measure.mockClear();
      const metadata = document.createElement("span");
      metadata.hidden = true;
      metadata.textContent = "Host metadata";
      root.append(metadata);
      expect(metadata.isConnected).toBe(true);
      await Promise.resolve();
      await Promise.resolve();
      expect(measure).not.toHaveBeenCalled();
      expect(face.inert).toBe(true);
      expect(active()).toBe(after);
      expect(requests).toEqual([]);
    } finally {
      measure.mockRestore();
      watch.mockRestore();
    }
  });

  it("abandons a queued clip measurement when the host reconnects before delivery", async () => {
    const { canvas, frame, full, hole, path, after, requests } = await svgClippingFixture();
    const face = nativeFace(canvas, "review");
    after.focus({ preventScroll: true });
    await settle(canvas);
    expect(face.inert).toBe(false);
    const measure = vi.spyOn(face, "getBoundingClientRect");
    try {
      path.setAttribute("clip-rule", "evenodd");
      path.setAttribute("d", full + hole);
      // The observer has received the edit. Its deferred measurement belongs to the old connection.
      await Promise.resolve();
      expect(measure).not.toHaveBeenCalled();
      canvas.remove();
      frame.append(canvas);
      await Promise.resolve();
      expect(measure).not.toHaveBeenCalled();
      expect(face.inert, "the old subscription cannot change action eligibility after reconnect").toBe(false);
      await settle(canvas);
      expect(measure).toHaveBeenCalled();
      expect(face.inert).toBe(true);
      expect(active()).toBe(after);
      expect(requests).toEqual([]);
    } finally {
      measure.mockRestore();
    }
  });

  it("ignores comment and text mutations inside a live clip definition", async () => {
    const { canvas, path, definition, after, full, hole, requests } = await svgClippingFixture();
    after.focus({ preventScroll: true });
    await settle(canvas);
    const face = nativeFace(canvas, "review");
    expect(face.inert).toBe(false);
    const errors: string[] = [];
    const observeError = (event: ErrorEvent) => { errors.push(event.message); };
    window.addEventListener("error", observeError);
    try {
      definition.append(document.createComment("unrelated"), document.createTextNode(" "));
      await settle(canvas);
      expect(errors).toEqual([]);
      expect(face.inert).toBe(false);
      path.setAttribute("clip-rule", "evenodd");
      path.setAttribute("d", full + hole);
      await settle(canvas);
      expect(face.inert).toBe(true);
      expect(active()).toBe(after);
      expect(requests).toEqual([]);
    } finally {
      window.removeEventListener("error", observeError);
    }
  });

  it("retires the previous clip subscription on replacement and on disconnect", async () => {
    const watch = vi.spyOn(MutationObserver.prototype, "observe");
    const release = vi.spyOn(MutationObserver.prototype, "disconnect");
    try {
      const { canvas, path, definition, root, frame, full, hole, after, requests } = await svgClippingFixture();
      const face = nativeFace(canvas, "review");
      const observer = watch.mock.contexts[watch.mock.calls.findIndex(([target]) => target === path)];
      expect(observer).toBeInstanceOf(MutationObserver);
      const options = (node: Node) => watch.mock.calls.findLast(([target], index) =>
        target === node && watch.mock.contexts[index] === observer)?.[1];
      expect(options(root)).toEqual({ subtree: true, childList: true, attributes: true, attributeFilter: ["id"] });
      expect(options(document)).toEqual({ subtree: true, childList: true });
      expect(options(definition)).toMatchObject({ attributes: true, childList: true });
      after.focus({ preventScroll: true });
      const replacement = path.cloneNode(false) as SVGPathElement;
      replacement.setAttribute("clip-rule", "evenodd");
      replacement.setAttribute("d", full + hole);
      release.mockClear();
      path.replaceWith(replacement);
      await settle(canvas);
      expect(face.inert).toBe(true);
      expect(release.mock.contexts).toContain(observer);
      expect(options(replacement)).toMatchObject({ attributes: true });
      release.mockClear();
      canvas.remove();
      expect(release.mock.contexts).toContain(observer);
      replacement.setAttribute("d", full);
      frame.append(canvas);
      await settle(canvas);
      expect(face.inert).toBe(false);
      expect(active()).toBe(after);
      expect(requests).toEqual([]);
    } finally {
      watch.mockRestore();
      release.mockRestore();
    }
  });

  it("keeps native routes closed under an applied unsupported SVG silhouette", async () => {
    const { canvas, pane, definition, full, button, before, requests } = await svgClippingFixture();
    const second = document.createElementNS(clipNamespace, "path");
    second.setAttribute("d", full);
    definition.append(second);
    expect(paintedActionSamples(pane, button.getBoundingClientRect())).toEqual(fullyPaintedAction);
    await settle(canvas);
    expect(nativeFace(canvas, "review").inert, "a painted action with unproved containment remains non-native").toBe(true);
    expect(revealControls(canvas).picker.querySelector('option[value="review"]')?.textContent).toContain("Initial review");
    before.focus({ preventScroll: true });
    button.focus({ preventScroll: true });
    expect(active()).toBe(before);
    const attempted = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    expect(button.dispatchEvent(attempted)).toBe(false);
    expect(requests).toEqual([]);
  });

  it("rejects a trusted action when capture installs an interior path hole", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const review = action(canvas, "review");
    const { full, hole, center } = panePaths(pane, review);
    const box = review.getBoundingClientRect().toJSON() as unknown;
    sheet.insertRule(`#canvas-pane.now-clipped { clip-path: path(evenodd, "${full + hole}"); }`);
    await click(review);
    expect(requests).toEqual([selectRequest("review")]);
    const observed: unknown[] = [];
    pane.addEventListener("click", (event) => {
      const before = panePaintsAt(pane, center.x, center.y);
      pane.classList.add("now-clipped");
      observed.push({ trusted: event.isTrusted, target: event.composedPath().includes(review), before,
        after: panePaintsAt(pane, center.x, center.y), bounds: review.getBoundingClientRect().toJSON() as unknown });
    }, { capture: true, once: true });
    await click(review);
    expect(observed).toEqual([{ trusted: true, target: true, before: true, after: false, bounds: box }]);
    expect(requests, "the unchanged target must be rejected by its live containment check").toEqual([selectRequest("review")]);
    await settle(canvas);
    expect(nativeFace(canvas, "review").inert).toBe(true);
  });

  it("clears a trusted captured move when the stationary source falls into a new path hole", async () => {
    const fixture = await arranging();
    const { canvas, pane, sheet, requests } = fixture;
    const handle = moveHandle(canvas, "publish");
    const { full, hole, center } = panePaths(pane, handle);
    const { graph, layout, viewport: suppliedViewport } = canvas;
    const hits: boolean[] = [];
    handle.addEventListener("pointerdown", (event) => {
      hits.push(event.isTrusted && event.composedPath()[0] === handle);
    }, { once: true });
    sheet.insertRule(`#canvas-pane.move-hole { clip-path: path(evenodd, "${full + hole}"); }`);
    const { end, map, pointerId } = await previewMove(fixture);
    const screen = map.getScreenCTM()?.toString();
    const bounds = map.getBoundingClientRect().toJSON() as unknown;
    try {
      expect(hits).toEqual([true]);
      expect(panePaintsAt(pane, center.x, center.y)).toBe(true);
      pane.classList.add("move-hole");
      expect(panePaintsAt(pane, center.x, center.y)).toBe(false);
      await settle(canvas);
      expect(map.getScreenCTM()?.toString()).toBe(screen);
      expect(map.getBoundingClientRect().toJSON() as unknown).toEqual(bounds);
      expect(canvas.graph).toBe(graph);
      expect(canvas.layout).toBe(layout);
      expect(canvas.viewport).toBe(suppliedViewport);
      expect(displayedOrigin(canvas, "publish"), "a clip-only invalidation restores the unmoved source before release").toEqual([288, 94]);
      expect(map.hasPointerCapture(pointerId)).toBe(false);
    } finally {
      await commands.pointerPath([{ ...end, up: true }]);
    }
    expect(requests).toEqual([]);
  });

  it.each(["shared scale", "different map scale", "host blur"] as const)("skips the zoom control with a clipped mapped ring after Fit disables (%s)", async (variant) => {
    const { canvas, pane, sheet, after, requests } = await oneCardReadOnly();
    resizeCanvas(sheet, 430, 640);
    sheet.insertRule("#canvas-pane { block-size: 660px; transform: scale(2,1); transform-origin: top left; }", sheet.cssRules.length);
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("Expected a rendered canvas");
    const localLayout = new CSSStyleSheet();
    const mapTransform = variant === "different map scale" ? "svg.map { transform: scaleX(.75); transform-origin: top left; }" : "";
    localLayout.replaceSync(`.zoom-dock { padding-block: 10px; } ${mapTransform}`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, localLayout];
    await settle(canvas);
    const fit = measuredDockButton(canvas, "fit");
    const first = measuredDockButton(canvas, "out");
    const fallback = measuredDockButton(canvas, "in");
    const box = first.getBoundingClientRect();
    const bounds = pane.getBoundingClientRect();
    const { outset } = focusTokens(first);
    const scale = box.width / first.offsetWidth;
    const mapScale = mapOf(canvas).getScreenCTM()?.a ?? 0;
    const clipX = box.left - outset * (variant === "different map scale" ? 1.7 : 1.4);
    expect(scale).toBeCloseTo(2);
    expect(mapScale).toBeCloseTo(variant === "different map scale" ? 1.5 : 2);
    expect(clipX).toBeLessThan(box.left - outset);
    expect(clipX).toBeGreaterThan(box.left - outset * scale);
    expect(clipX < box.left - outset * mapScale).toBe(variant === "different map scale");
    sheet.insertRule(`#canvas-pane.dock-only { clip-path: inset(${String(box.top - bounds.top - 10)}px 0 0 ${String((clipX - bounds.left) / scale)}px); }`);
    expect(fit.disabled).toBe(false);
    fit.focus({ preventScroll: true });
    await commands.press("Shift");
    expect(active()).toBe(fit);
    const acquired: Element[] = [];
    first.addEventListener("focus", () => acquired.push(first));
    after.addEventListener("focus", () => acquired.push(after));
    if (variant === "host blur") fit.addEventListener("blur", () => { after.focus({ preventScroll: true }); }, { once: true });
    const scroll = [pane.scrollLeft, pane.scrollTop];
    pane.classList.add("dock-only");
    expect(panePaintsAt(pane, box.left - outset, box.y + box.height / 2)).toBe(true);
    expect(panePaintsAt(pane, box.left - outset * scale, box.y + box.height / 2)).toBe(false);
    await settle(canvas);
    expect(fit.disabled).toBe(true);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([]);
    const claimed = variant === "host blur";
    const expected = claimed ? after : fallback;
    expectPaintedOutline(pane, fallback);
    expect(acquired.slice(claimed ? acquired.indexOf(after) : 0), "no clipped dock focus occurs during recovery or after a host claim")
      .toEqual(claimed ? [after] : []);
    expect(active()).toBe(expected);
    expect(expected.matches(":focus-visible")).toBe(true);
  });

  it.each(["cancel visible", "cancel clipped", "complete visible", "complete clipped", "complete host"] as const)(
    "restores only verified editor focus on %s",
    async (route) => {
      const completing = route.startsWith("complete");
      const fixture = await editingFixture();
      const { canvas, pane, sheet, requests, after } = fixture;
      if (completing) {
        canvas.layout = [];
        await settle(canvas);
      }
      const source = await startNamedEdit(fixture);
      await chooseDestination(fixture, "publish");
      const trigger = commandButton(canvas, "Edit connection");
      const apply = commandButton(canvas, "Apply connection");
      const candidate = completing ? trigger : source;
      const fallback = completing ? revealControls(canvas).picker : action(canvas, "review");
      const scroll = [pane.scrollLeft, pane.scrollTop];
      const acquired: Element[] = [];
      candidate.addEventListener("focus", () => acquired.push(candidate));
      const box = candidate.getBoundingClientRect();
      const paneBox = pane.getBoundingClientRect();
      const ringX = box.left - focusTokens(candidate).ringSample;
      const ringY = box.y + box.height / 2;
      const full = localRectangle(0, 0, pane.offsetWidth, pane.offsetHeight);
      const x = ringX - paneBox.left;
      const y = ringY - paneBox.top;
      const hole = localRectangle(x - 1, y - 4, x + 1, y + 4);
      sheet.insertRule(`#canvas-pane.editor-ring-hole { clip-path: path(evenodd, "${full + hole}"); }`);
      apply.focus({ preventScroll: true });
      expect(active()).toBe(apply);
      const clipped = route.endsWith("clipped");
      if (clipped) pane.classList.add("editor-ring-hole");
      expect(panePaintsAt(pane, box.left + 1, ringY)).toBe(true);
      expect(panePaintsAt(pane, ringX, ringY)).toBe(!clipped);
      if (route === "complete host") canvas.addEventListener(connection, () => { after.focus({ preventScroll: true }); }, { once: true });
      await commands.press(completing ? "Enter" : "Escape");
      await settle(canvas);
      expect(requests).toEqual(completing ? [connectionRequest("connect", "publish")] : []);
      expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
      const claimed = route === "complete host";
      const expected = claimed ? after : clipped ? fallback : candidate;
      expectPaintedOutline(pane, clipped ? fallback : candidate);
      expect(acquired, "a clipped or superseded candidate never acquired even transient focus").toEqual(clipped || claimed ? [] : [candidate]);
      expect(active()).toBe(expected);
      expect(expected.matches(":focus-visible")).toBe(true);
    },
  );
});

type NamedHandoffRoute = "Reveal" | "Follow";

async function namedHandoffFixture(route: NamedHandoffRoute, eligible = false) {
  const fixture = await mount(true);
  const { canvas, pane, sheet } = fixture;
  resizeCanvas(sheet, 720, 650);
  const scrollRoom = document.createElement("div");
  scrollRoom.style.cssText = "inline-size: 740px; block-size: 20px;";
  pane.append(scrollRoom);
  canvas.mode = "read-only";
  canvas.layout = [{ nodeId: "revise", x: eligible ? 105 : 1900, y: 30 }];
  await settle(canvas);
  pane.scrollLeft = 3;
  pane.scrollTop = 3;
  expect([pane.scrollLeft, pane.scrollTop], "the host actually scrolls on both axes before the handoff").toEqual([3, 3]);
  const boundary = localRectangle(0, 0, pane.offsetWidth - 1, pane.offsetHeight - 1);
  pane.style.clipPath = `path("${boundary}")`;
  await settle(canvas);
  const controls = revealControls(canvas);
  const initiator = route === "Reveal" ? controls.button : followAction("Follow Revise from Initial review via Rejected");
  const activate = () => route === "Reveal" ? askReveal(canvas, "revise") : keyboardActivate(initiator);
  return { ...fixture, ...controls, boundary, initiator, activate, target: action(canvas, "revise"), map: mapOf(canvas) };
}

function moveNamedButtonBeyondParent(canvas: OcelleWorkflowCanvas, button: HTMLButtonElement, route: NamedHandoffRoute): void {
  const parent = button.parentElement;
  if (parent === null) throw new Error("The named button needs its rendered container");
  parent.style.zIndex = "1";
  if (route === "Follow") parent.closest("ul")?.style.setProperty("overflow", "visible");
  const region = parent.getBoundingClientRect();
  const box = button.getBoundingClientRect();
  const shift = route === "Reveal" ? region.bottom - box.bottom + 2 : region.top - box.top - 2;
  button.style.transform = `translateY(${String(shift)}px)`;
  const moved = button.getBoundingClientRect();
  expect(route === "Reveal" ? moved.bottom > region.bottom : moved.top < region.top,
    "the named action is independently painted beyond its non-clipping parent's rectangle").toBe(true);
  const { x, y } = point(button);
  expect(canvas.shadowRoot?.elementFromPoint(x, y)).toBe(button);
}

describe("workflow canvas phase 2 named handoff retained evidence", () => {
  it.each(["Reveal", "Follow"] as const)("keeps verified %s focus through unverified map geometry and transfers it once", async (route) => {
    const { canvas, pane, initiator, activate, target, map, requests } = await namedHandoffFixture(route);
    const { canvasClipping, canvasActionBounds, canvasControlOutline } = await import("../src/shared/workflow-canvas-viewport.ts");
    const scroll = [pane.scrollLeft, pane.scrollTop];
    const supplied = { graph: canvas.graph, layout: canvas.layout, viewport: canvas.viewport, selection: canvas.selectedNodeId };
    let transfers = 0;
    target.addEventListener("focus", () => { transfers += 1; });
    expect(nativeFace(canvas, "revise").inert).toBe(true);
    expectPaintedOutline(pane, initiator);
    await activate();
    const proposed = lastViewport(requests);
    const expected = [presentationRequest(viewport, { viewport: proposed })];
    expect(active()).toBe(initiator);
    expect(canvas.viewport).toBe(supplied.viewport);
    expect(requests).toEqual(expected);

    moveNamedButtonBeyondParent(canvas, initiator, route);
    // This real clip on the SVG map trims paint, but its map-local path cannot be normalized by the retained proof.
    const box = map.getBoundingClientRect();
    const cut = Math.min(map.clientWidth, pane.clientWidth) - 20;
    const trimmedPixel = () => map.contains(canvas.shadowRoot?.elementFromPoint(box.left + cut + 7, box.top + box.height / 2) ?? null);
    expect(trimmedPixel(), "the map paints the witness before the unsupported clip is applied").toBe(true);
    map.style.clipPath = `path("${localRectangle(0, 0, cut, map.clientHeight)}")`;
    await settle(canvas);
    expect(trimmedPixel(), "the unsupported map-local clip is applied by the browser").toBe(false);
    const withheld = active() === initiator;
    const outline = canvasControlOutline(initiator);
    if (outline === undefined) throw new Error("The named action needs a measured focus outline");
    const namedClip = canvasClipping(initiator, { includeSurfaceBounds: false });
    expect(namedClip.hasCustomClip).toBe(true);
    expect(namedClip.containsCustomOutline(outline), "the same clipped pane proves the complete named outline").toBe(true);
    expectPaintedOutline(pane, initiator);
    expect(canvas.viewport).toBe(supplied.viewport);
    expect(nativeFace(canvas, "revise").inert).toBe(true);

    canvas.viewport = { ...supplied.viewport, x: -20 };
    await settle(canvas);
    const refused = active() === initiator;
    expect(nativeFace(canvas, "revise").inert).toBe(true);
    canvas.viewport = proposed;
    await settle(canvas);
    const awaitingProof = active() === initiator;
    const mapOutline = canvasActionBounds(target, map.getScreenCTM());
    const mapClip = canvasClipping(map);
    expect(getComputedStyle(map).clipPath).toMatch(/^path\(/);
    expect(mapClip.hasCustomClip).toBe(true);
    expect(canvasClipping(pane).containsCustomOutline(mapOutline), "the shared pane can prove the target independently of the map-only clip").toBe(true);
    expect(mapClip.containsCustomOutline(mapOutline), "the proposed map outline remains unverified during the map-only clip").toBe(false);
    expect(nativeFace(canvas, "revise").inert).toBe(true);
    expect(transfers).toBe(0);
    expect(requests).toEqual(expected);

    map.style.removeProperty("clip-path");
    await settle(canvas);
    expect(canvasClipping(map).containsCustomOutline(canvasActionBounds(target, map.getScreenCTM())),
      "the later host paint change proves the original target under the unchanged pane clip").toBe(true);
    expect(nativeFace(canvas, "revise").inert).toBe(false);
    expect(action(canvas, "revise")).toBe(target);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect([canvas.graph, canvas.layout, canvas.selectedNodeId]).toEqual([supplied.graph, supplied.layout, supplied.selection]);
    expect(requests).toEqual(expected);
    expect({ withheld, refused, awaitingProof, focused: active() === target, transfers },
      "verified named focus survives the idle interval and transfers exactly once to the original action")
      .toEqual({ withheld: true, refused: true, awaitingProof: true, focused: true, transfers: 1 });
  });

  it.each(["Reveal", "Follow"] as const)("recovers when %s still paints its box but loses its focus ring", async (route) => {
    const { canvas, pane, boundary, initiator, activate, target, picker, requests } = await namedHandoffFixture(route);
    const before = canvas.viewport;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    await activate();
    const proposal = lastViewport(requests);
    expect(active()).toBe(initiator);
    const box = initiator.getBoundingClientRect();
    const bounds = pane.getBoundingClientRect();
    const x = (box.left + box.right) / 2;
    const y = box.top - focusTokens(initiator).ringSample;
    expect(panePaintsAt(pane, x, y)).toBe(true);
    const ringGap = localRectangle(x - bounds.left - 3, y - bounds.top - 1, x - bounds.left + 3, y - bounds.top + 1);
    pane.style.clipPath = `path(evenodd, "${boundary} ${ringGap}")`;
    await settle(canvas);

    expect(paintedActionSamples(pane, box), "the named button still paints its box").toEqual(fullyPaintedAction);
    expect(panePaintsAt(pane, x, y), "an interior point of the prospective focus outline is clipped").toBe(false);
    expectPaintedOutline(pane, picker);
    expect(action(canvas, "revise")).toBe(target);
    expect(nativeFace(canvas, "revise").inert).toBe(true);
    expect(canvas.viewport).toBe(before);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
    expect(active() === picker, "the independently verified Step picker receives focus after the idle outline loss").toBe(true);
  });

  it.each(["Reveal", "Follow"] as const)("uses zero requests for an already exposed %s destination", async (route) => {
    const { canvas, pane, initiator, activate, target, requests } = await namedHandoffFixture(route, true);
    const view = canvas.viewport;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    expect(nativeFace(canvas, "revise").inert).toBe(false);
    expectPaintedOutline(pane, initiator);
    await activate();
    expect(action(canvas, "revise")).toBe(target);
    expect(active()).toBe(target);
    expect(canvas.viewport).toBe(view);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([]);
  });

  it.each(["focus epoch", "invalid relationship"] as const)("prevents a late Follow handoff after %s", async (cancellation) => {
    const { canvas, before, pane, initiator, activate, target, requests } = await namedHandoffFixture("Follow");
    canvas.layout = [...canvas.layout, { nodeId: "publish", x: 2800, y: 30 }];
    await settle(canvas);
    const graph = canvas.graph;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    await activate();
    const proposed = lastViewport(requests);
    const expected = [presentationRequest(viewport, { viewport: proposed })];
    expect(active()).toBe(initiator);
    if (cancellation === "focus epoch") {
      before.focus({ preventScroll: true });
      initiator.focus({ preventScroll: true });
    } else {
      canvas.graph = { ...graph, connections: graph.connections.map((edge) => edge.outcomeId === "rejected" ? { ...edge, destinationId: "publish" } : edge) };
      await settle(canvas);
    }
    const namedDestination = cancellation === "invalid relationship" ? "Publish" : "Revise";
    expect(followAction(`Follow ${namedDestination} from Initial review via Rejected`)).toBe(initiator);
    expect(active()).toBe(initiator);
    canvas.graph = graph;
    canvas.viewport = proposed;
    await settle(canvas);
    expect(nativeFace(canvas, "revise").inert).toBe(false);
    expect(action(canvas, "revise")).toBe(target);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual(expected);
    expect(active() === initiator, "verified exposure cannot revive a cancelled Follow").toBe(true);
  });

  it("recovers named focus after removing the destination and prevents a late Reveal handoff", async () => {
    const { canvas, pane, initiator, activate, target, picker, requests } = await namedHandoffFixture("Reveal");
    const { graph, layout } = canvas;
    const scroll = [pane.scrollLeft, pane.scrollTop];
    await activate();
    const proposed = lastViewport(requests);
    expect(active()).toBe(initiator);
    canvas.graph = { nodes: graph.nodes.filter(({ id }) => id !== "revise"), connections: [] };
    canvas.layout = [];
    await settle(canvas);
    expect(target.isConnected).toBe(false);
    expect(initiator.disabled).toBe(true);
    expectPaintedOutline(pane, picker);
    const retained = active() === picker;

    canvas.graph = graph;
    canvas.layout = layout;
    canvas.viewport = proposed;
    await settle(canvas);
    expect(nativeFace(canvas, "revise").inert).toBe(false);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposed })]);
    expect({ retained, afterExposure: active() === picker }, "only the verified recovery owner retains focus when exposure arrives after removal")
      .toEqual({ retained: true, afterExposure: true });
  });
});

describe("workflow canvas live input and focus ownership", () => {
  it.each(["publish", "handle", "review"] as const)("checks the captured source when release cuts only %s", async (cut) => {
    const { canvas, pane, sheet, requests } = await arranging();
    const handle = moveHandle(canvas, "publish");
    const down = elementCenter(handle);
    const end = { x: down.x + 40, y: down.y - 20 };
    const { full, hole, center } = panePaths(pane, cut === "handle" ? handle : action(canvas, cut));
    const captured: boolean[] = [];
    pane.addEventListener("pointerup", (event) => {
      captured.push(event.isTrusted && mapOf(canvas).hasPointerCapture(event.pointerId));
      sheet.insertRule(`#canvas-pane { clip-path: path(evenodd, "${full + hole}"); }`, sheet.cssRules.length);
    }, { capture: true, once: true });
    await commands.pointerPath([{ ...down, down: true }, end, { ...end, up: true }]);
    expect(captured).toEqual([true]);
    expect(panePaintsAt(pane, center.x, center.y)).toBe(false);
    expect(requests).toEqual(cut === "review"
      ? [presentationRequest(position, { nodeId: "publish", position: { x: 155, y: 25 } })] : []);
  });

  it.each(["visibility", "opacity"] as const)("leaves an unpainted Follow under %s without a viewport or stolen focus", async (property) => {
    const { canvas, before, requests } = await mount(true);
    const follow = followAction("Follow Revise from Initial review via Rejected");
    const { picker } = revealControls(canvas);
    before.focus();
    follow.style.setProperty(property, property === "opacity" ? "0" : "hidden");
    const visibility = vi.spyOn(follow, "checkVisibility");
    try {
      follow.click();
      expect(visibility).toHaveBeenCalledWith({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true });
    } finally {
      visibility.mockRestore();
    }
    expect(active()).toBe(before);
    follow.style.removeProperty(property);
    follow.focus({ preventScroll: true });
    expect(active()).toBe(follow);
    follow.style.setProperty(property, property === "opacity" ? "0" : "hidden");
    follow.click();
    expect(active()).toBe(picker);
    expect(requests).toEqual([]);
  });

  it("keeps the newer Follow activated during a scripted Reveal focus", async () => {
    const { canvas, before, requests } = await mount(true);
    const { picker, button } = revealControls(canvas);
    picker.value = "revise";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    const follow = followAction("Follow Revise from Initial review via Rejected");
    before.focus();
    button.addEventListener("focus", () => { follow.click(); }, { once: true });
    button.click();
    expect(active()).toBe(follow);
    const proposal = lastViewport(requests);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
    canvas.viewport = proposal;
    await settle(canvas);
    expect(active()).toBe(action(canvas, "revise"));
  });

  it.each(["during focus", "after request"] as const)("retires the original Reveal when a node replaces its native control %s", async (when) => {
    const { canvas, initiator, target, requests } = await namedHandoffFixture("Reveal");
    const { picker } = revealControls(canvas);
    picker.value = "revise";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    const replacement = target.cloneNode(true) as HTMLButtonElement;
    const replace = () => { target.replaceWith(replacement); };
    if (when === "during focus") initiator.addEventListener("focus", replace, { once: true });
    initiator.click();
    expect(active()).toBe(initiator);
    const proposal = when === "during focus" ? null : lastViewport(requests);
    if (proposal !== null) {
      replace();
      canvas.viewport = proposal;
      await settle(canvas);
    }
    expect(requests).toEqual(proposal === null ? [] : [presentationRequest(viewport, { viewport: proposal })]);
    expect(nativeFace(canvas, "revise").inert).toBe(proposal === null);
    expect(action(canvas, "revise")).toBe(replacement);
    expect(active()).toBe(initiator);
  });

  it("cancels pending focus when the original control temporarily represents a different step", async () => {
    const { canvas, pane, initiator, activate, target, requests } = await namedHandoffFixture("Reveal");
    await activate();
    const proposal = lastViewport(requests);
    const node = getNode(canvas, "revise");
    if (node === undefined) throw new Error("Expected the pending node");
    node.nodeId = "temporary";
    pane.dispatchEvent(new Event("scroll"));
    expect(action(canvas, "temporary")).toBe(target);
    node.nodeId = "revise";
    canvas.viewport = proposal;
    await settle(canvas);
    expect(action(canvas, "revise")).toBe(target);
    expect(nativeFace(canvas, "revise").inert).toBe(false);
    expect(active()).toBe(initiator);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: proposal })]);
  });

  it("measures an entering action once and defers local blur until the picker has focus", async () => {
    const { canvas, before, requests } = await mount(true);
    const review = action(canvas, "review");
    const { picker } = revealControls(canvas);
    before.focus();
    await settle(canvas);
    const measure = vi.spyOn(nativeFace(canvas, "review"), "getBoundingClientRect");
    try {
      review.focus();
      expect(active()).toBe(review);
      expect(measure).toHaveBeenCalledTimes(1);
      measure.mockClear();
      picker.focus();
      expect(active()).toBe(picker);
      expect(measure).not.toHaveBeenCalled();
      await Promise.resolve();
      expect(measure).toHaveBeenCalledTimes(1);
      expect(review.tabIndex).toBe(-1);
      expect(requests).toEqual([]);
    } finally {
      measure.mockRestore();
    }
  });
});

describe("workflow canvas live handle reservation", () => {
  it("reserves a clear Move area only for an exposed action cut by a custom path alone", async () => {
    const { canvas, pane, frame, requests } = await mount(true);
    canvas.layout = [{ nodeId: "review", x: 330, y: 100 }, { nodeId: "publish", x: 80, y: 100 }];
    await settle(canvas);
    const review = nativeFace(canvas, "review");
    const publish = nativeFace(canvas, "publish");
    const handle = moveHandle(canvas, "publish");
    const x = 80 + action(canvas, "review").getBoundingClientRect().left - 1 - handle.getBoundingClientRect().right;
    const layout = [{ nodeId: "review", x: 330, y: 100 }, { nodeId: "publish", x, y: 100 }];
    canvas.layout = layout;
    await settle(canvas);
    expect(handle.hasAttribute("data-ready")).toBe(true);
    expect(review.inert).toBe(true);
    expect(publish.getBoundingClientRect().right).toBeLessThan(review.getBoundingClientRect().left);
    const { full, hole, center } = panePaths(pane, action(canvas, "publish"));
    // A circular clip cuts the leading corner inside its bounding square.
    pane.style.clipPath = "circle(236px at 370px 290px)";
    await settle(canvas);
    const leading = action(canvas, "publish").getBoundingClientRect();
    expect(leading.left - pane.getBoundingClientRect().left).toBeGreaterThan(134);
    expect(panePaintsAt(pane, leading.left, leading.top)).toBe(false);
    expect(publish.inert).toBe(true);
    expect(review.inert).toBe(false);

    const handleCut = panePaths(pane, handle);
    pane.style.clipPath = `path(evenodd, "${full + handleCut.hole}")`;
    await settle(canvas);
    expect(publish.inert).toBe(false);
    expect(handle.hasAttribute("data-ready")).toBe(false);
    expect(review.inert).toBe(false);

    pane.style.clipPath = `path(evenodd, "${full + hole}")`;
    await settle(canvas);
    expect(panePaintsAt(pane, center.x, center.y)).toBe(false);
    expect(handle.hasAttribute("data-ready")).toBe(false);
    expect(publish.inert).toBe(true);
    expect(review.inert).toBe(true);

    // A straight clip crossing the same card releases the area even with a custom path.
    const cut = String(center.x - frame.getBoundingClientRect().left) + "px";
    frame.style.clipPath = `polygon(0 0, 100% 0, 100% 100%, ${cut} 100%, ${cut} 1px, 0 1px)`;
    canvas.style.clipPath = "polygon(0 0, 100% 0, 100% 100%, 0 100%)";
    await settle(canvas);
    expect(review.inert).toBe(false);
    frame.style.clipPath = `inset(0 0 0 ${cut})`;
    await settle(canvas);
    expect(review.inert).toBe(false);

    // A later card covers Publish's leading edge but leaves its trailing handle clear.
    frame.style.clipPath = "none";
    canvas.style.clipPath = "none";
    canvas.layout = [...layout, { nodeId: "revise", x: x - publish.offsetWidth + 35, y: 100 }];
    await settle(canvas);
    expect(nativeFace(canvas, "revise").getBoundingClientRect().right).toBeGreaterThan(publish.getBoundingClientRect().left);
    expect(review.inert).toBe(false);
    pane.style.clipPath = "none";
    await settle(canvas);
    expect(review.inert).toBe(false);
    expect(publish.inert).toBe(true);
    expect(requests).toEqual([]);
  });
});

describe("workflow canvas live clip subscriptions", () => {
  it("detects a first definition added with unrelated siblings after a CSSOM edit", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const root = pane.getRootNode();
    if (!(root instanceof ShadowRoot)) throw new Error("Expected a shadow pane");
    const button = action(canvas, "review");
    const face = nativeFace(canvas, "review");
    const { full, hole } = panePaths(pane, button);
    const { definition, path } = clipDefinition(root, "late-clip", full + hole);
    const svg = definition.ownerSVGElement;
    if (svg === null) throw new Error("Expected an SVG definition");
    svg.remove();
    path.setAttribute("clip-rule", "evenodd");
    await settle(canvas);
    expect(face.inert).toBe(false);
    sheet.insertRule("#canvas-pane { clip-path: url(#late-clip); }");
    root.append(document.createElement("span"), svg);
    await Promise.resolve();
    await Promise.resolve();
    expect(face.inert).toBe(true);
    expect(paintedActionSamples(pane, button.getBoundingClientRect())).toEqual(holedPaintedAction);
    path.setAttribute("d", full);
    await settle(canvas);
    expect(face.inert).toBe(false);
    expect(requests).toEqual([]);
  });

  it("takes the initial fragment snapshot before the first unrelated DOM addition", async () => {
    const { canvas, pane, sheet, requests } = await mount(true);
    const root = pane.getRootNode();
    if (!(root instanceof ShadowRoot)) throw new Error("Expected a shadow pane");
    const { full } = panePaths(pane, action(canvas, "review"));
    clipDefinition(root, "already-present", full);
    await settle(canvas);
    sheet.insertRule("#canvas-pane { clip-path: url(#already-present); }");
    pane.dispatchEvent(new Event("scroll"));
    const face = nativeFace(canvas, "review");
    const measure = vi.spyOn(face, "getBoundingClientRect");
    try {
      root.append(document.createElement("span"));
      await Promise.resolve();
      await Promise.resolve();
      expect(measure).not.toHaveBeenCalled();
      expect(face.inert).toBe(false);
      expect(requests).toEqual([]);
    } finally {
      measure.mockRestore();
    }
  });

  it("notices one changed match among duplicate fragment IDs and retires the ambiguous path", async () => {
    const { canvas, root, path, full, hole, requests } = await svgClippingFixture();
    const face = nativeFace(canvas, "review");
    const duplicate = document.createElement("span");
    duplicate.hidden = true;
    duplicate.id = "review-clip";
    root.append(duplicate);
    await settle(canvas);
    expect(face.inert).toBe(true);
    const measure = vi.spyOn(face, "getBoundingClientRect");
    try {
      path.setAttribute("clip-rule", "evenodd");
      path.setAttribute("d", full + hole);
      await Promise.resolve();
      await Promise.resolve();
      expect(measure).not.toHaveBeenCalled();
      const replacement = duplicate.cloneNode(false);
      duplicate.replaceWith(replacement);
      await Promise.resolve();
      await Promise.resolve();
      expect(measure).toHaveBeenCalledTimes(1);
      root.removeChild(replacement);
      await settle(canvas);
      expect(face.inert).toBe(true);
      path.setAttribute("d", full);
      await settle(canvas);
      expect(face.inert).toBe(false);
      expect(requests).toEqual([]);
    } finally {
      measure.mockRestore();
    }
  });

  it("ignores text edits and temporary paint probes when tracking a local fragment", async () => {
    const { canvas, pane, requests } = await mount(true);
    const root = canvas.shadowRoot;
    const surface = root?.querySelector<HTMLElement>(".canvas");
    if (root == null || surface == null) throw new Error("Expected the rendered canvas");
    const { full } = panePaths(pane, action(canvas, "review"));
    const { definition } = clipDefinition(root, "map-fragment", full);
    surface.style.clipPath = "url(#map-fragment)";
    await settle(canvas);
    const map = mapOf(canvas);
    const query = vi.spyOn(root, "querySelectorAll");
    const records = new MutationObserver(() => undefined);
    records.observe(map, { childList: true });
    try {
      pane.dispatchEvent(new Event("scroll"));
      const added = records.takeRecords().flatMap((record) => [...record.addedNodes]);
      expect(added.length).toBeGreaterThan(0);
      expect(added.every((node) => node instanceof SVGRectElement && !node.isConnected)).toBe(true);
      query.mockClear();
      definition.append(document.createTextNode(" "));
      await Promise.resolve();
      await Promise.resolve();
      expect(query.mock.calls.map(([selector]) => selector)).not.toContain("#map-fragment");
      expect(nativeFace(canvas, "review").inert).toBe(false);
      expect(nativeFace(canvas, "publish").inert).toBe(false);
      expect(requests).toEqual([]);
    } finally {
      records.disconnect();
      query.mockRestore();
    }
  });
});

describe("workflow canvas live geometry changes", () => {
  it("binds a newly slotted fragment at key admission and drops the retired tree", async () => {
    const { canvas, frame, pane, requests } = await mount(true);
    const review = action(canvas, "review");
    const outer = frame.attachShadow({ mode: "open" });
    const host = document.createElement("div");
    const inner = host.attachShadow({ mode: "open" });
    const wrapper = document.createElement("div");
    const slot = document.createElement("slot");
    wrapper.append(slot);
    inner.append(wrapper);
    host.append(document.createElement("slot"));
    const direct = document.createElement("slot");
    direct.name = "direct";
    const { full } = panePaths(pane, review);
    clipDefinition(inner, "slotted-clip", full);
    wrapper.style.clipPath = "url(#slotted-clip)";
    const watch = vi.spyOn(MutationObserver.prototype, "observe");
    try {
      outer.append(host, direct);
      // Navigation can measure before the next geometry observer has seen the new ancestors.
      review.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, composed: true }));
      const first = watch.mock.calls.find(([target]) => target === inner);
      expect(first?.[1]).toEqual({ subtree: true, childList: true, attributes: true, attributeFilter: ["id"] });
      expect(active()).toBe(review);
      wrapper.style.clipPath = "none";
      await settle(canvas);
      watch.mockClear();
      canvas.slot = "direct";
      pane.dispatchEvent(new Event("scroll"));
      expect(canvas.assignedSlot).toBe(direct);
      expect(watch.mock.calls.filter(([node]) => node === outer)).toHaveLength(1);
      await settle(canvas);
      watch.mockClear();
      pane.dispatchEvent(new Event("scroll"));
      expect(watch.mock.calls.filter(([node]) => node === outer)).toHaveLength(0);
      expect(active()).toBe(review);
      expect(requests).toEqual([]);
    } finally {
      watch.mockRestore();
    }
  });

  it("resets the map attribute observer on connection and preserves it across ordinary scroll", async () => {
    const watch = vi.spyOn(MutationObserver.prototype, "observe");
    const release = vi.spyOn(MutationObserver.prototype, "disconnect");
    try {
      const { canvas, pane, requests } = await mount(true);
      const map = mapOf(canvas);
      const index = watch.mock.calls.findIndex(([target]) => target === map);
      const observer = watch.mock.contexts[index];
      expect(observer).toBeInstanceOf(MutationObserver);
      expect(release.mock.contexts).toContain(observer);
      release.mockClear();
      pane.dispatchEvent(new Event("scroll"));
      expect(release.mock.contexts).not.toContain(observer);
      expect(nativeFace(canvas, "review").inert).toBe(false);
      expect(requests).toEqual([]);
    } finally {
      watch.mockRestore();
      release.mockRestore();
    }
  });

  it("refuses a Follow when its paint witness has a singular screen transform", async () => {
    const { canvas, before, initiator, requests } = await namedHandoffFixture("Follow");
    const root = canvas.shadowRoot;
    if (root === null) throw new Error("Expected the rendered canvas");
    const style = new CSSStyleSheet();
    style.replaceSync(".relationship > svg { transform: scale(0); }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, style];
    before.focus();
    initiator.click();
    expect(active()).toBe(before);
    expect(requests).toEqual([]);
    style.replaceSync("");
    initiator.click();
    expect(active()).toBe(initiator);
    expect(requests).toEqual([presentationRequest(viewport, { viewport: lastViewport(requests) })]);
  });

  it("limits map probe lifetime to native eligibility and keeps candidate fragments out of map subscriptions", async () => {
    const { canvas, initiator, map, requests } = await namedHandoffFixture("Follow");
    initiator.style.clipPath = "url(#missing-control-fragment)";
    await settle(canvas);
    const watch = vi.spyOn(MutationObserver.prototype, "observe");
    const records = new MutationObserver(() => undefined);
    records.observe(map, { childList: true });
    try {
      initiator.click();
      expect(active()).toBe(initiator);
      expect(requests).toEqual([presentationRequest(viewport, { viewport: lastViewport(requests) })]);
      expect(watch.mock.calls.some(([target]) => target === canvas.shadowRoot)).toBe(false);
      // Only the off-map target has a position. No live action or handle needs a map hit
      // test. The search may propose a viewport before the host paints the new view.
      expect(records.takeRecords()).toHaveLength(0);
    } finally {
      records.disconnect();
      watch.mockRestore();
    }
  });
});
