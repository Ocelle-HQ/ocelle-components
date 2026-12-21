import { afterEach, describe, expect, it } from "vitest";
import { commands, page } from "vitest/browser";
import "./ocelle-workflow-canvas.ts";
import type { OcelleWorkflowCanvas } from "./ocelle-workflow-canvas.ts";
import type { WorkflowCanvasNode, WorkflowCanvasPositionRequestDetail, WorkflowCanvasViewportRequestDetail } from "../../../shared/workflow-canvas-types.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";

const viewport = "ocelle-workflow-canvas-viewport-request";
const position = "ocelle-workflow-canvas-position-request";

interface ObservedRequest {
  readonly type: string;
  readonly detail: unknown;
  readonly bubbles: boolean;
  readonly composed: boolean;
  readonly cancelable: boolean;
}

function request(type: string, detail: unknown): ObservedRequest {
  return { type, detail, bubbles: true, composed: true, cancelable: false };
}

async function mount() {
  await inProcessDriver().mount("");
  const host = document.createElement("section");
  const canvas = document.createElement("ocelle-workflow-canvas");
  canvas.graph = {
    nodes: [
      { id: "review", label: "Review", accountableRole: "Reviewer", kind: "Approval", outcomes: [{ id: "approved", label: "Approved" }] },
      { id: "publish", label: "Publish", accountableRole: "Author", kind: "Publication", outcomes: [] },
    ],
    connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "publish" }],
  };
  canvas.layout = [{ nodeId: "review", x: 25, y: 20 }, { nodeId: "publish", x: 470, y: 65 }];
  canvas.viewport = { x: 18, y: 24, scale: 1 };
  canvas.mode = "author";
  Object.assign(canvas.style, { inlineSize: "430px", blockSize: "430px" });
  const requests: ObservedRequest[] = [];
  for (const type of [viewport, position, "ocelle-workflow-node-select", "ocelle-workflow-canvas-connection-request"]) {
    host.addEventListener(type, (event) => {
      const { detail } = event as CustomEvent<unknown>;
      requests.push({ type, detail, bubbles: event.bubbles, composed: event.composed, cancelable: event.cancelable });
    });
  }
  host.append(canvas);
  document.body.append(host);
  await settle(canvas);
  return { canvas, host, requests };
}

async function settle(canvas: OcelleWorkflowCanvas): Promise<void> {
  await canvas.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await canvas.updateComplete;
}

/** The map's center point in client coordinates. */
function mapCenter(canvas: OcelleWorkflowCanvas): { x: number; y: number } {
  const map = canvas.shadowRoot?.querySelector("svg.map");
  if (map === null || map === undefined) throw new Error("Map missing");
  return { x: map.clientWidth / 2, y: map.clientHeight / 2 };
}

/** Replaces the graph with the review node carrying an added alternate outcome and settles the canvas. */
async function withAlternateOutcome(canvas: OcelleWorkflowCanvas, review: WorkflowCanvasNode, publish: WorkflowCanvasNode): Promise<void> {
  canvas.graph = {
    nodes: [{ ...review, outcomes: [...review.outcomes, { id: "alternate", label: "Approved" }] }, publish],
    connections: canvas.graph.connections,
  };
  await settle(canvas);
}

async function tap(element: Element): Promise<void> {
  const { left, top, width, height } = element.getBoundingClientRect();
  await commands.touchTap(left + width / 2, top + height / 2);
}

function corner(element: Element): { x: number; y: number } {
  const { left, top } = element.getBoundingClientRect();
  return { x: Math.ceil(left + 3), y: Math.ceil(top + 3) };
}

function minimumTarget(canvas: OcelleWorkflowCanvas): number {
  const measure = document.createElement("span");
  Object.assign(measure.style, { position: "fixed", visibility: "hidden", width: "var(--ocelle-target-min)" });
  canvas.shadowRoot?.append(measure);
  const { width } = measure.getBoundingClientRect();
  measure.remove();
  expect(width, "the canvas resolves its target-size token").toBeGreaterThan(0);
  return width;
}

function measureTarget(target: Element, minimum: number): void {
  const { width, height } = target.getBoundingClientRect();
  expect(width).toBeGreaterThanOrEqual(minimum);
  expect(height).toBeGreaterThanOrEqual(minimum);
}

function pressed(target: Element): PointerEvent[] {
  const input: PointerEvent[] = [];
  target.addEventListener("pointerdown", (event) => { input.push(event as PointerEvent); }, { once: true });
  return input;
}

async function tapCorner(target: Element): Promise<void> {
  const input = pressed(target);
  const { x, y } = corner(target);
  await commands.touchTap(x, y);
  expect(input.map(({ isTrusted, pointerType }) => [isTrusted, pointerType]), "a trusted touch near both edges reaches its own action")
    .toEqual([[true, "touch"]]);
}

function command(canvas: OcelleWorkflowCanvas, name: string): HTMLButtonElement {
  const target = [...canvas.shadowRoot?.querySelectorAll("button") ?? []].find((button) =>
    name === "Fit" ? button.value === "fit" : button.textContent.trim() === name);
  expect(target, `there is a native ${name} touch target`).toBeInstanceOf(HTMLButtonElement);
  if (target === undefined) throw new Error("Canvas command missing");
  return target;
}

async function disclose(canvas: OcelleWorkflowCanvas): Promise<void> {
  const summary = canvas.shadowRoot?.querySelector("summary");
  expect(summary?.textContent.trim(), "a real tap can open the canvas controls").toBe("Canvas controls");
  if (summary === null || summary === undefined) throw new Error("Canvas controls missing");
  const input: string[] = [];
  summary.addEventListener("pointerdown", (event) => { input.push(event.pointerType); }, { once: true });
  await tap(summary);
  expect(input).toEqual(["touch"]);
  await expect.poll(() => canvas.shadowRoot?.querySelector("details[open] button")).toBeInstanceOf(HTMLButtonElement);
}

afterEach(() => { document.body.replaceChildren(); });

describe("workflow canvas real touch arranging", () => {
  it("keeps three minimum-size native dock targets at lower left with the navigator closed in both modes", async () => {
    const { canvas, requests } = await mount();
    const minimum = minimumTarget(canvas);
    const names = ["Zoom out", "Fit", "Zoom in"];
    const proposals: ObservedRequest[] = [];
    for (const mode of ["author", "read-only"] as const) {
      canvas.mode = mode;
      await settle(canvas);
      const groups = page.getByRole("group", { name: "Zoom and fit", exact: true }).elements();
      expect(groups, "closing navigation leaves a discoverable Zoom and fit dock").toHaveLength(1);
      const group = groups[0];
      if (group === undefined) throw new Error("Zoom and fit dock missing");
      const buttons = names.map((name) => command(canvas, name));
      expect(buttons.map((button) => group.contains(button))).toEqual([true, true, true]);
      expect(names.map((name) => page.getByRole("button", { name, exact: true }).elements())).toEqual(buttons.map((button) => [button]));
      const frame = canvas.getBoundingClientRect();
      const dock = group.getBoundingClientRect();
      expect(dock.left).toBeGreaterThanOrEqual(frame.left);
      expect(dock.left).toBeLessThan(frame.left + minimum);
      expect(dock.bottom).toBeLessThanOrEqual(frame.bottom);
      expect(dock.top).toBeGreaterThan(frame.top + frame.height / 2);
      for (const button of buttons) measureTarget(button, minimum);
      const { x, y } = mapCenter(canvas);
      proposals.push(request(viewport, { viewport: { x: x - (x - 18) * 1.25, y: y - (y - 24) * 1.25, scale: 1.25 } }));
      await tapCorner(command(canvas, "Zoom in"));
      expect(requests).toEqual(proposals);
      expect(canvas.shadowRoot?.querySelector("details")?.open).toBe(false);
    }
    expect(canvas.viewport).toEqual({ x: 18, y: 24, scale: 1 });
  });

  it("pans in every direction, zooms both ways and fits from single native taps", async () => {
    const { canvas, host, requests } = await mount();
    canvas.mode = "read-only";
    await settle(canvas);
    host.addEventListener(viewport, (event) => {
      canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
    });
    const graph = canvas.graph;
    const layout = canvas.layout;
    await disclose(canvas);
    const { x, y } = mapCenter(canvas);
    const poses = [
      { name: "Pan left", view: { x: -46, y: 24, scale: 1 } },
      { name: "Pan right", view: { x: 18, y: 24, scale: 1 } },
      { name: "Pan up", view: { x: 18, y: -40, scale: 1 } },
      { name: "Pan down", view: { x: 18, y: 24, scale: 1 } },
      { name: "Zoom in", view: { x: x - (x - 18) * 1.25, y: y - (y - 24) * 1.25, scale: 1.25 } },
      { name: "Zoom out", view: { x: 18, y: 24, scale: 1 } },
    ];
    for (const [index, { name, view }] of poses.entries()) {
      const button = command(canvas, name);
      await tap(button);
      await settle(canvas);
      expect(requests).toEqual(poses.slice(0, index + 1).map(({ view }) => request(viewport, { viewport: view })));
      expect(canvas.viewport).toEqual(view);
      const { width, height } = button.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(Number.parseFloat(getComputedStyle(button).minBlockSize));
    }
    const fit = command(canvas, "Fit");
    await tapCorner(fit);
    await settle(canvas);
    expect(requests).toEqual([...poses.map(({ view }) => request(viewport, { viewport: view })),
      request(viewport, { viewport: canvas.viewport })]);
    const map = canvas.shadowRoot?.querySelector("svg.map");
    if (map === null || map === undefined) throw new Error("Map missing");
    const clip = map.getBoundingClientRect();
    for (const face of map.querySelectorAll("foreignObject")) {
      const rect = face.getBoundingClientRect();
      expect(rect.left).toBeGreaterThanOrEqual(clip.left);
      expect(rect.right).toBeLessThanOrEqual(clip.right);
      expect(rect.top).toBeGreaterThanOrEqual(clip.top);
      expect(rect.bottom).toBeLessThanOrEqual(clip.bottom);
    }
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
    expect({ active: canvas.shadowRoot?.activeElement === fit, disclosed: canvas.shadowRoot?.querySelector("details")?.open },
      "operable Fit retains focus and leaves the navigator open after the host applies the request")
      .toEqual({ active: true, disclosed: true });
  });

  it("taps the absolute Move step request in author mode and retains map commands in read-only", async () => {
    const { canvas, host, requests } = await mount();
    const graph = canvas.graph;
    host.addEventListener(position, (event) => {
      const { detail } = event as CustomEvent<WorkflowCanvasPositionRequestDetail>;
      canvas.layout = canvas.layout.map((entry) => entry.nodeId === detail.nodeId ? { ...entry, ...detail.position } : entry);
    });
    await disclose(canvas);
    const move = command(canvas, "Move step");
    const x = canvas.shadowRoot?.querySelector('input[name="x"]');
    const y = canvas.shadowRoot?.querySelector('input[name="y"]');
    expect(x).toBeInstanceOf(HTMLInputElement);
    expect(y).toBeInstanceOf(HTMLInputElement);
    if (!(x instanceof HTMLInputElement) || !(y instanceof HTMLInputElement)) throw new Error("Position fields missing");
    x.value = "64";
    y.value = "72";
    await tap(move);
    await settle(canvas);
    const moved = request(position, { nodeId: "review", position: { x: 64, y: 72 } });
    expect(requests).toEqual([moved]);
    expect(canvas.layout[0]).toEqual({ nodeId: "review", x: 64, y: 72 });
    canvas.mode = "read-only";
    await settle(canvas);
    expect(move.isConnected).toBe(false);
    await disclose(canvas);
    await tap(command(canvas, "Pan right"));
    expect(requests).toEqual([moved, request(viewport, { viewport: { x: 82, y: 24, scale: 1 } })]);
    expect(canvas.graph).toBe(graph);
  });
});

function touchChoice(canvas: OcelleWorkflowCanvas, field: "source" | "outcome" | "destination", id: string): HTMLButtonElement {
  const button = canvas.shadowRoot?.querySelector(`button[data-${field}-id="${id}"]`);
  expect(button, `single taps can choose the named ${field}`).toBeInstanceOf(HTMLButtonElement);
  if (!(button instanceof HTMLButtonElement)) throw new Error("Touch choice missing");
  return button;
}

async function tapNative(button: HTMLButtonElement): Promise<void> {
  const types: string[] = [];
  button.addEventListener("pointerdown", (event) => { types.push(event.pointerType); }, { once: true });
  const { width, height } = button.getBoundingClientRect();
  const target = Number.parseFloat(getComputedStyle(button).minBlockSize);
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(target);
  await tap(button);
  expect(types).toEqual(["touch"]);
}

const connectionEvent = "ocelle-workflow-canvas-connection-request";

function edit(operation: "connect" | "reassign" | "disconnect", destinationId: string): ObservedRequest {
  return request(connectionEvent, { operation, sourceId: "review", outcomeId: "approved", destinationId });
}

function readyHandle(map: SVGSVGElement, selector: string): SVGRectElement {
  const target = map.querySelector(selector);
  expect(target, "the visible step has its own eligible drag target").toBeInstanceOf(SVGRectElement);
  if (!(target instanceof SVGRectElement)) throw new Error("Eligible drag target missing");
  expect(target.hasAttribute("data-ready")).toBe(true);
  return target;
}

function hasHandlePaint(handle: SVGRectElement): boolean {
  const style = getComputedStyle(handle);
  const painted = (color: string, opacity: string) => color !== "none" && color !== "transparent"
    && !/^rgba\(.*?,\s*0\)$/.test(color) && Number(opacity) > 0;
  return Number(style.opacity) > 0 && (painted(style.fill, style.fillOpacity)
    || (Number.parseFloat(style.strokeWidth) > 0 && painted(style.stroke, style.strokeOpacity)));
}

async function dragCorner(map: SVGSVGElement, target: SVGRectElement, end: { x: number; y: number }): Promise<void> {
  const input = pressed(target);
  await commands.pointerPath([{ ...corner(target), down: true }, end]);
  try {
    expect(input.map(({ isTrusted, pointerType }) => [isTrusted, pointerType]),
      "the measured edge delivers a real drag to that stable action").toEqual([[true, "mouse"]]);
    expect(map.hasPointerCapture(input[0]?.pointerId ?? -1)).toBe(true);
  } finally {
    await commands.pointerPath([{ ...end, up: true }]);
  }
}

describe("workflow canvas real touch inspection", () => {
  it("follows the current clipped destination with one tap and selects it with a separate tap", async () => {
    const { canvas, requests } = await mount();
    canvas.mode = "read-only";
    canvas.graph = {
      nodes: [...canvas.graph.nodes, { id: "revise", label: "Revise", accountableRole: "Editor", kind: "Planning", outcomes: [] }],
      connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "revise" }],
    };
    canvas.layout = [...canvas.layout, { nodeId: "revise", x: 840, y: 65 }];
    canvas.selectedNodeId = "review";
    await settle(canvas);
    const graph = canvas.graph;
    const layout = canvas.layout;
    const supplied = canvas.viewport;
    const native = page.getByRole("button", { name: /\b(?:follow|reveal)\b.*\bRevise\b/i }).elements();
    expect(native, "read-only offers a single accessible native follow target for the newly supplied destination").toHaveLength(1);
    expect(page.getByRole("button", { name: /\b(?:follow|reveal)\b.*\bPublish\b/i }).elements()).toEqual([]);
    const follow = native[0];
    if (!(follow instanceof HTMLButtonElement)) throw new Error("Native follow target missing");
    const geometry = follow.getBoundingClientRect();
    expect(Math.min(geometry.width, geometry.height)).toBeGreaterThanOrEqual(Number.parseFloat(getComputedStyle(follow).minBlockSize));
    const down: { trusted: boolean; type: string }[] = [];
    follow.addEventListener("pointerdown", (event) => { down.push({ trusted: event.isTrusted, type: event.pointerType }); }, { once: true });
    await tap(follow);
    expect(down).toEqual([{ trusted: true, type: "touch" }]);
    const proposed = (requests[0]?.detail as WorkflowCanvasViewportRequestDetail | undefined)?.viewport;
    expect([proposed?.x, proposed?.y].every(Number.isFinite)).toBe(true);
    expect(proposed?.scale).toBe(supplied.scale);
    if (proposed === undefined) throw new Error("Native follow request missing");
    const reveal = request(viewport, { viewport: proposed });
    expect(requests).toEqual([reveal]);
    expect(canvas.viewport).toBe(supplied);
    expect(canvas.shadowRoot?.activeElement).toBe(follow);

    canvas.viewport = proposed;
    await settle(canvas);
    const actions = page.getByRole("button", { name: "Revise", exact: true }).elements();
    expect(actions).toHaveLength(1);
    const action = actions[0];
    if (!(action instanceof HTMLButtonElement)) throw new Error("Revealed Revise action missing");
    expect(action.matches(":focus")).toBe(true);
    expect(requests).toEqual([reveal]);
    await tap(action);
    expect(requests).toEqual([reveal, request("ocelle-workflow-node-select", { nodeId: "revise" })]);
    expect(canvas.selectedNodeId).toBe("review");
    expect(canvas.graph).toBe(graph);
    expect(canvas.layout).toBe(layout);
  });
});

describe("workflow canvas real touch editing", () => {
  it("keeps the later transparent stroke live and suppresses the earlier wire when only the strokes overlap", async () => {
    const { canvas, requests } = await mount();
    Object.assign(canvas.style, { inlineSize: "620px", blockSize: "535px" });
    canvas.layout = [{ nodeId: "review", x: 25, y: 20 }, { nodeId: "publish", x: 320, y: 65 }];
    const [review, publish] = canvas.graph.nodes;
    const root = canvas.shadowRoot;
    if (review === undefined || publish === undefined || root === null) throw new Error("Canvas fixture missing steps");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('.outcome-handle[data-node-id="review"] { stroke-width: 6px; }');
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    await withAlternateOutcome(canvas, review, publish);
    const graph = canvas.graph;
    const map = root.querySelector("svg.map");
    if (!(map instanceof SVGSVGElement)) throw new Error("Map missing");
    const earlier = map.querySelector('.outcome-handle[data-node-id="review"][data-outcome-id="approved"]');
    const later = readyHandle(map, '.outcome-handle[data-node-id="review"][data-outcome-id="alternate"]');
    if (!(earlier instanceof SVGRectElement)) throw new Error("Earlier wire rectangle missing");
    const first = earlier.getBoundingClientRect();
    const second = later.getBoundingClientRect();
    expect(second.top).toBeCloseTo(first.top);
    expect(second.height).toBeCloseTo(first.height);
    const halfStroke = (handle: SVGRectElement) => {
      const matrix = handle.getScreenCTM();
      if (matrix === null) throw new Error("Wire screen geometry missing");
      const { a, b } = matrix;
      return Math.hypot(a, b) * Number.parseFloat(getComputedStyle(handle).strokeWidth) / 2;
    };
    const firstStroke = halfStroke(earlier);
    const secondStroke = halfStroke(later);
    expect(first.right).toBeLessThan(second.left - secondStroke);
    expect(first.right + firstStroke).toBeLessThan(second.left);
    expect(first.right + firstStroke, "the two full hit regions overlap beyond their fills").toBeGreaterThan(second.left - secondStroke);
    expect([hasHandlePaint(earlier), hasHandlePaint(later)]).toEqual([false, false]);

    const laterInput = pressed(later);
    await commands.touchTap(second.right + secondStroke / 2, second.top + second.height / 2);
    expect(laterInput.map(({ isTrusted, pointerType }) => [isTrusted, pointerType]),
      "trusted touch reaches the later action beyond the fill edge").toEqual([[true, "touch"]]);
    expect(requests, "a tap alone has no proposed destination").toEqual([]);

    const publishAction = page.getByRole("button", { name: "Publish", exact: true }).elements()[0];
    if (publishAction === undefined) throw new Error("Publish action missing");
    const { left, top, width, height } = publishAction.getBoundingClientRect();
    await dragCorner(map, later, { x: left + width / 2, y: top + height / 2 });
    await settle(canvas);
    const wired = request(connectionEvent, { operation: "connect", sourceId: "review", outcomeId: "alternate", destinationId: "publish" });
    expect(requests).toEqual([wired]);
    expect(canvas.graph).toBe(graph);

    const earlierInput = pressed(earlier);
    const mapInput = pressed(map);
    await commands.touchTap(first.left + first.width / 2, first.top + first.height / 2);
    expect(mapInput.map(({ isTrusted, pointerType }) => [isTrusted, pointerType])).toEqual([[true, "touch"]]);
    expect(requests).toEqual([wired]);
    expect({ ready: earlier.hasAttribute("data-ready"), presses: earlierInput.length },
      "a covered wire rejects trusted input even inside its unblocked fill").toEqual({ ready: false, presses: 0 });
  });

  it("delivers trusted corner taps and drags through the unpainted portions of stable authoring targets", async () => {
    const { canvas, host, requests } = await mount();
    Object.assign(canvas.style, { inlineSize: "620px", blockSize: "535px" });
    canvas.layout = [{ nodeId: "review", x: 25, y: 20 }, { nodeId: "publish", x: 320, y: 65 }];
    const [review, publish] = canvas.graph.nodes;
    if (review === undefined || publish === undefined) throw new Error("Canvas fixture missing steps");
    await withAlternateOutcome(canvas, review, publish);
    const graph = canvas.graph;
    const layout = canvas.layout;
    const view = canvas.viewport;
    const map = canvas.shadowRoot?.querySelector("svg.map");
    if (!(map instanceof SVGSVGElement)) throw new Error("Map missing");
    const moveSelector = '.move-handle[data-node-id="review"]';
    const wireSelector = '.outcome-handle[data-node-id="review"][data-outcome-id="alternate"]';
    const move = readyHandle(map, moveSelector);
    const wire = readyHandle(map, wireSelector);
    const minimum = minimumTarget(canvas);
    for (const handle of [move, wire]) {
      measureTarget(handle, minimum);
      await tapCorner(handle);
      await settle(canvas);
    }
    expect(requests, "pressing an authoring target without a destination or movement emits no proposal").toEqual([]);
    const hitPaint = [hasHandlePaint(move), hasHandlePaint(wire)];

    let accept = false;
    host.addEventListener(position, (event) => {
      if (!accept) return;
      const { nodeId, position: coordinates } = (event as CustomEvent<WorkflowCanvasPositionRequestDetail>).detail;
      canvas.layout = canvas.layout.map((entry) => entry.nodeId === nodeId ? { nodeId, ...coordinates } : entry);
    });
    const connection = { sourceId: "review", outcomeId: "alternate", destinationId: "publish" };
    host.addEventListener(connectionEvent, () => {
      if (accept) canvas.graph = { ...canvas.graph, connections: [...canvas.graph.connections, connection] };
    });

    const start = corner(move);
    const end = { x: start.x + 19, y: start.y + 13 };
    const moved = request(position, { nodeId: "review", position: { x: 44, y: 33 } });
    await dragCorner(map, move, end);
    await settle(canvas);
    expect(requests).toEqual([moved]);
    expect(canvas.layout).toBe(layout);
    expect(corner(move)).toEqual(start);

    accept = true;
    await dragCorner(map, move, end);
    await settle(canvas);
    expect(requests).toEqual([moved, moved]);
    expect(canvas.layout).toEqual([{ nodeId: "review", x: 44, y: 33 }, layout[1]]);
    expect(corner(readyHandle(map, moveSelector))).toEqual(end);
    expect(canvas.graph).toBe(graph);

    const actions = page.getByRole("button", { name: "Publish", exact: true }).elements();
    expect(actions).toHaveLength(1);
    const publishAction = actions[0];
    if (publishAction === undefined) throw new Error("Publish action missing");
    const { left, top, width, height } = publishAction.getBoundingClientRect();
    const destination = { x: left + width / 2, y: top + height / 2 };
    const wired = request(connectionEvent, { operation: "connect", ...connection });
    const movedLayout = canvas.layout;
    accept = false;
    await dragCorner(map, readyHandle(map, wireSelector), destination);
    await settle(canvas);
    expect(requests).toEqual([moved, moved, wired]);
    expect(canvas.graph).toBe(graph);

    accept = true;
    await dragCorner(map, readyHandle(map, wireSelector), destination);
    await settle(canvas);
    expect(requests).toEqual([moved, moved, wired, wired]);
    expect(canvas.graph.connections).toEqual([...graph.connections, connection]);
    expect(canvas.layout).toBe(movedLayout);
    expect(canvas.viewport).toBe(view);

    const authorPoints = [corner(readyHandle(map, moveSelector)), corner(readyHandle(map, wireSelector))];
    canvas.mode = "read-only";
    await settle(canvas);
    expect(map.querySelectorAll(".move-handle, .outcome-handle")).toHaveLength(0);
    for (const point of authorPoints) await commands.touchTap(point.x, point.y);
    expect(requests).toEqual([moved, moved, wired, wired]);
    expect(canvas.layout).toBe(movedLayout);
    expect(canvas.viewport).toBe(view);
    expect(hitPaint, "move and wiring hit geometry paints no full-size fill or outline").toEqual([false, false]);
  });

  it("connects, rejects and accepts a reassignment, and disconnects through separate native taps", async () => {
    const { canvas, host, requests } = await mount();
    canvas.style.inlineSize = "575px";
    const [review, publish] = canvas.graph.nodes;
    if (review === undefined || publish === undefined) throw new Error("Canvas fixture missing steps");
    canvas.graph = {
      nodes: [
        { ...review, outcomes: [{ id: "approved", label: "Approved" }, { id: "alternate", label: "Approved" }] },
        { ...publish, label: "Destination" },
        { ...publish, id: "revise", label: "Destination", kind: "Revise" },
      ],
      connections: [],
    };
    canvas.layout = [...canvas.layout, { nodeId: "revise", x: 1080, y: 65 }];
    canvas.selectedNodeId = "review";
    await settle(canvas);
    const layout = canvas.layout;
    const view = canvas.viewport;
    const initial = canvas.graph;
    let reject = false;
    host.addEventListener(connectionEvent, (event) => {
      if (reject) return;
      const { operation, sourceId, outcomeId, destinationId } = (event as CustomEvent<{
        operation: string; sourceId: string; outcomeId: string; destinationId: string;
      }>).detail;
      const other = canvas.graph.connections.filter((edge) => edge.sourceId !== sourceId || edge.outcomeId !== outcomeId);
      canvas.graph = { ...canvas.graph, connections: operation === "disconnect" ? other : [...other, { sourceId, outcomeId, destinationId }] };
    });
    await disclose(canvas);
    const touchOne = async (target: HTMLButtonElement) => {
      const panel = target.closest<HTMLElement>(".command-panel");
      if (panel === null) throw new Error("Canvas command panel missing");
      const outerScroll = [host.scrollLeft, host.scrollTop, window.scrollX, window.scrollY];
      const frame = panel.getBoundingClientRect();
      const top = frame.top + panel.clientTop;
      const left = frame.left + panel.clientLeft;
      const bottom = top + panel.clientHeight;
      const right = left + panel.clientWidth;
      const before = target.getBoundingClientRect();
      const offset = before.top < top ? before.top - top : Math.max(0, before.bottom - bottom);
      if (offset !== 0) panel.scrollBy({ top: offset, behavior: "instant" });
      const exposed = target.getBoundingClientRect();
      const x = exposed.left + exposed.width / 2;
      const y = exposed.top + exposed.height / 2;
      expect(x).toBeGreaterThan(left);
      expect(x).toBeLessThan(right);
      expect(y).toBeGreaterThan(top);
      expect(y).toBeLessThan(bottom);
      await tapNative(target);
      await settle(canvas);
      expect([host.scrollLeft, host.scrollTop, window.scrollX, window.scrollY]).toEqual(outerScroll);
    };
    const start = async () => {
      await touchOne(command(canvas, "Edit connection"));
      await touchOne(touchChoice(canvas, "source", "review"));
      const approved = touchChoice(canvas, "outcome", "approved");
      expect(approved.textContent).toContain("approved");
      expect(touchChoice(canvas, "outcome", "alternate").textContent).toContain("alternate");
      await touchOne(approved);
    };

    await start();
    const publishChoice = touchChoice(canvas, "destination", "publish");
    expect(publishChoice.textContent).toContain("publish");
    expect(touchChoice(canvas, "destination", "revise").textContent).toContain("revise");
    await touchOne(publishChoice);
    expect(requests).toEqual([]);
    await touchOne(command(canvas, "Apply connection"));
    const connect = edit("connect", "publish");
    const reassign = edit("reassign", "revise");
    expect(requests).toEqual([connect]);
    expect(canvas.graph.connections.map((edge) => edge.destinationId)).toEqual(["publish"]);
    reject = true;
    await start();
    await touchOne(touchChoice(canvas, "destination", "revise"));
    await touchOne(command(canvas, "Apply connection"));
    expect(requests).toEqual([connect, reassign]);
    expect(canvas.graph.connections.map((edge) => edge.destinationId)).toEqual(["publish"]);
    reject = false;
    await start();
    await touchOne(touchChoice(canvas, "destination", "revise"));
    await touchOne(command(canvas, "Apply connection"));
    expect(requests).toEqual([connect, reassign, reassign]);
    expect(canvas.graph.connections.map((edge) => edge.destinationId)).toEqual(["revise"]);
    await start();
    await touchOne(command(canvas, "Disconnect connection"));
    expect(requests).toEqual([connect, reassign, reassign, edit("disconnect", "revise")]);
    expect(canvas.graph).toEqual(initial);
    expect(canvas.layout).toBe(layout);
    expect(canvas.viewport).toBe(view);
    expect(canvas.selectedNodeId).toBe("review");
    expect(canvas.shadowRoot?.querySelectorAll("path.edge")).toHaveLength(0);
  });
});
