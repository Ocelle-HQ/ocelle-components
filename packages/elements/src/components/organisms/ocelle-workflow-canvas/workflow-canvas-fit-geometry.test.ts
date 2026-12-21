import { afterEach, expect, it } from "vitest";
import { commands } from "vitest/browser";
import { OcelleWorkflowCanvas } from "./ocelle-workflow-canvas.ts";
import { canvasClipping, canvasControlOutline, canvasRevealViewport } from "../../../shared/workflow-canvas-viewport.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasLayoutEntry, WorkflowCanvasMode, WorkflowCanvasViewportRequestDetail } from "../../../shared/workflow-canvas-types.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";

const tag = "test-workflow-canvas-fit-geometry";
customElements.define(tag, class extends OcelleWorkflowCanvas {});
const driver = inProcessDriver();
const request = "ocelle-workflow-canvas-viewport-request";
const graph: WorkflowCanvasGraph = {
  nodes: [
    { id: "review", label: "Review", kind: "Approval", accountableRole: "Reviewer", outcomes: [{ id: "ready", label: "Ready" }] },
    { id: "publish", label: "Publish", kind: "Release", accountableRole: "Author", outcomes: [{ id: "again", label: "Recheck" }] },
  ],
  connections: [
    { sourceId: "review", outcomeId: "ready", destinationId: "publish" },
    { sourceId: "publish", outcomeId: "again", destinationId: "publish" },
  ],
};

afterEach(() => { document.body.replaceChildren(); });

async function settle(canvas: OcelleWorkflowCanvas): Promise<void> {
  await canvas.updateComplete;
  await Promise.all([...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].map((node) => node.updateComplete));
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
  await canvas.updateComplete;
}

/** Records the canvas's viewport requests, applies each proposal, waits for Fit to enable and presses it once. */
async function pressFitRecordingRequests(pane: HTMLElement, canvas: OcelleWorkflowCanvas, fit: HTMLButtonElement) {
  const proposals: WorkflowCanvasViewportRequestDetail[] = [];
  pane.addEventListener(request, (event) => {
    const { detail } = event as CustomEvent<WorkflowCanvasViewportRequestDetail>;
    proposals.push(detail);
    canvas.viewport = detail.viewport;
  });
  await expect.poll(() => fit.disabled).toBe(false);
  await activateFit(canvas, fit);
  return { proposals, accepted: canvas.viewport };
}

/** Focuses Fit and presses it once, then settles the canvas. */
async function activateFit(canvas: OcelleWorkflowCanvas, fit: HTMLButtonElement): Promise<void> {
  fit.focus({ preventScroll: true });
  await commands.press("Enter");
  await settle(canvas);
}

async function mount(layout: readonly WorkflowCanvasLayoutEntry[], suppliedGraph = graph, mode: WorkflowCanvasMode = "read-only") {
  await driver.mount("");
  const pane = document.createElement("div");
  pane.style.cssText = "inline-size:740px;block-size:620px;overflow:hidden;margin:24px 0 0 108px";
  const canvas = document.createElement(tag) as OcelleWorkflowCanvas;
  canvas.style.cssText = "display:block;inline-size:100%;block-size:100%";
  canvas.graph = suppliedGraph;
  canvas.layout = layout;
  canvas.mode = mode;
  const originalViewport = { x: 0, y: 0, scale: 1 };
  canvas.viewport = originalViewport;
  pane.append(canvas);
  document.body.append(pane);
  await canvas.updateComplete;
  const root = canvas.shadowRoot;
  const map = root?.querySelector<SVGSVGElement>("svg.map");
  const navigator = root?.querySelector<HTMLElement>(".navigator");
  const fit = root?.querySelector<HTMLButtonElement>('[role="group"][aria-label="Zoom and fit"] button[value="fit"]');
  const review = map?.querySelector("ocelle-workflow-node");
  if (root === null || map == null || navigator == null || fit == null || review == null) {
    throw new Error("The Fit fixture requires the real map, its dock, and the Review action");
  }
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    .canvas { position: relative; }
    svg.map {
      position: absolute;
      inset-inline-start: -71px;
      inset-block-start: -37px;
      inline-size: calc(100% + 124px);
      block-size: calc(100% + 98px);
    }
    .navigator, .canvas-footer { position: absolute; z-index: 1; inset-inline-start: 0; inline-size: 180px; }
    .navigator { inset-block-start: 0; }
    .canvas-footer { inset-block-end: 0; }
    .canvas-footer .relationships { position: absolute; inset-inline-start: 562px; inset-block-end: 0; inline-size: 178px; }
  `);
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  // Only Review has an outline that reaches beyond its card's leading edges.
  review.style.setProperty("--ocelle-focus-offset", "25px");
  await settle(canvas);
  return { pane, canvas, root, map, navigator, fit, originalViewport };
}

function fittedHull(parts: readonly Element[]) {
  const boxes = parts.map((part) => {
    const box = part.getBoundingClientRect();
    const stroke = part.matches("path.edge") ? (Number.parseFloat(getComputedStyle(part).strokeWidth) || 0) / 2 : 0;
    return { left: box.left - stroke, top: box.top - stroke, right: box.right + stroke, bottom: box.bottom + stroke };
  });
  return {
    left: Math.min(...boxes.map(({ left }) => left)), right: Math.max(...boxes.map(({ right }) => right)),
    top: Math.min(...boxes.map(({ top }) => top)), bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
  };
}

it.each([
  { axis: "width", x: 1110, y: 115 },
  { axis: "height", x: 156, y: 1060 },
] as const)("accepts and centers the $axis-limited Fit inside an asymmetric host clip", async ({ axis, x, y }) => {
  const layout = [{ nodeId: "review", x: 34, y: 65 }, { nodeId: "publish", x, y }];
  const { pane, canvas, root, map, navigator, fit, originalViewport } = await mount(layout);
  const clip = pane.getBoundingClientRect();
  const raw = map.getBoundingClientRect();
  expect([clip.left - raw.left, clip.top - raw.top, raw.right - clip.right, raw.bottom - clip.bottom],
    "the real host cuts all four unequal sides from the SVG's local viewport").toEqual([71, 37, 53, 61]);
  const midX = (clip.left + clip.right) / 2;
  const midY = (clip.top + clip.bottom) / 2;
  const mapHit = (left: number, top: number) => map.contains(root.elementFromPoint(left, top));
  expect([mapHit(midX, midY), mapHit(clip.left - 4, midY), mapHit(midX, clip.top - 4),
    mapHit(clip.right + 4, midY), mapHit(midX, clip.bottom + 4)], "the browser hits only the exposed portion of the map")
    .toEqual([true, false, false, false, false]);
  const fitBounds = fit.getBoundingClientRect();
  expect(root.elementFromPoint(fitBounds.left + fitBounds.width / 2, fitBounds.top + fitBounds.height / 2)).toBe(fit);
  await expect.poll(() => fit.disabled).toBe(false);

  const clicks: boolean[] = [];
  const proposals: WorkflowCanvasViewportRequestDetail[] = [];
  fit.addEventListener("click", (event) => { clicks.push(event.isTrusted); });
  pane.addEventListener(request, (event) => {
    const { detail } = event as CustomEvent<WorkflowCanvasViewportRequestDetail>;
    proposals.push(detail);
    canvas.viewport = detail.viewport;
  });
  fit.focus({ preventScroll: true });
  await commands.press("Enter");
  await settle(canvas);
  expect(clicks).toEqual([true]);
  expect(canvas.viewport).not.toEqual(originalViewport);
  expect(canvas.viewport.scale).toBeGreaterThan(0);
  expect(canvas.viewport.scale).toBeLessThan(1);
  expect(proposals).toEqual([{ viewport: canvas.viewport }]);
  expect(Object.keys(canvas.viewport).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))).toEqual(["scale", "x", "y"]);
  expect(canvas.layout).toBe(layout);
  expect(canvas.graph).toBe(graph);
  expect(root.activeElement).toBe(fit);

  const cards = [...map.querySelectorAll("foreignObject")];
  const outlines = [...map.querySelectorAll(".focus-bounds")];
  const routeParts = [...map.querySelectorAll("path.edge, .edge-arrow")];
  expect([cards.length, outlines.length, routeParts.length]).toEqual([2, 2, 4]);
  expect(outlines[0]?.getBoundingClientRect().top).toBeLessThan(cards[0]?.getBoundingClientRect().top ?? 0);
  const hull = fittedHull([...cards, ...outlines, ...routeParts]);
  const marginsX = [hull.left - clip.left, clip.right - hull.right];
  const marginsY = [hull.top - clip.top, clip.bottom - hull.bottom];
  const padding = Number.parseFloat(getComputedStyle(navigator).paddingInlineStart);
  expect(padding).toBeGreaterThan(0);
  expect(Math.min(...marginsX, ...marginsY), "both cards, their outlines, the connecting route, and the self-loop clear the live host clip")
    .toBeGreaterThan(0);
  expect((hull.left + hull.right) / 2).toBeCloseTo(midX, 0);
  expect((hull.top + hull.bottom) / 2).toBeCloseTo(midY, 0);
  for (const margin of axis === "width" ? marginsX : marginsY) expect(margin).toBeCloseTo(padding, 0);
  expect(Math.min(...(axis === "width" ? marginsY : marginsX)), "only the requested axis limits the fitted scale").toBeGreaterThan(padding + 10);
  for (const card of cards) {
    const action = card.querySelector("ocelle-workflow-node")?.shadowRoot?.querySelector("button");
    if (action == null) throw new Error("Each fitted card must expose its native selection action");
    const bounds = action.getBoundingClientRect();
    const hit = root.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
    expect(card.contains(hit), "the accepted native card is physically available inside the clip").toBe(true);
  }
});

it("keeps Fit silent when a real host notch clips only the connecting route", async () => {
  const layout = [{ nodeId: "review", x: 34, y: 65 }, { nodeId: "publish", x: 1110, y: 115 }];
  const { pane, canvas, root, map, fit } = await mount(layout);
  const { proposals, accepted } = await pressFitRecordingRequests(pane, canvas, fit);
  expect(proposals).toEqual([{ viewport: accepted }]);

  const paths = [...map.querySelectorAll<SVGPathElement>("path.edge")];
  const connecting = paths.sort((first, second) => second.getTotalLength() - first.getTotalLength())[0];
  const transform = connecting?.getScreenCTM();
  if (connecting === undefined || transform == null) throw new Error("The fitted graph needs its real connecting route");
  const middle = connecting.getPointAtLength(connecting.getTotalLength() / 2).matrixTransform(transform);
  const clip = pane.getBoundingClientRect();
  const notch = Math.round(middle.x - clip.left);
  const left = notch - 5;
  const right = notch + 5;
  const outlines = [...map.querySelectorAll(".focus-bounds")].map((outline) => outline.getBoundingClientRect())
    .sort((first, second) => first.left - second.left);
  expect(outlines).toHaveLength(2);
  expect(outlines[0]?.right).toBeLessThan(clip.left + left);
  expect(outlines[1]?.left).toBeGreaterThan(clip.left + right);
  expect([...map.querySelectorAll(".edge-arrow")].map((arrow) => arrow.getBoundingClientRect().left > clip.left + right),
    "both terminal arrows clear the route-only obstruction").toEqual([true, true]);
  expect(map.contains(root.elementFromPoint(middle.x, middle.y))).toBe(true);

  pane.style.clipPath = `polygon(0px 0px, 100% 0px, 100% 100%, ${String(right)}px 100%, ${String(right)}px 1px, ${String(left)}px 1px, ${String(left)}px 100%, 0px 100%)`;
  expect(map.contains(root.elementFromPoint(middle.x, middle.y)), "the host clips pixels at the actual route midpoint").toBe(false);
  for (const card of map.querySelectorAll("foreignObject")) {
    const action = card.querySelector("ocelle-workflow-node")?.shadowRoot?.querySelector("button");
    if (action == null) throw new Error("The notch fixture needs both native selection actions");
    const box = action.getBoundingClientRect();
    expect(card.contains(root.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)),
      "both native card actions stay reachable past the route obstruction").toBe(true);
  }
  await expect.poll(() => fit.disabled, { message: "Fit is unavailable while no proposed route clears the notch" }).toBe(true);
  const button = fit.getBoundingClientRect();
  const point = { x: button.left + button.width / 2, y: button.top + button.height / 2 };
  expect(root.elementFromPoint(point.x, point.y)).toBe(fit);
  await commands.pointerPath([{ ...point, down: true, up: true }]);
  expect(proposals, "trusted input on the visible disabled Fit emits no additional request").toEqual([{ viewport: accepted }]);
  expect(canvas.viewport).toBe(accepted);

  pane.style.removeProperty("clip-path");
  await expect.poll(() => fit.disabled).toBe(false);
  expect(map.contains(root.elementFromPoint(middle.x, middle.y))).toBe(true);
  await activateFit(canvas, fit);
  const restored = canvas.viewport;
  expect(proposals).toEqual([{ viewport: accepted }, { viewport: restored }]);
  expect(restored.x).toBeCloseTo(accepted.x, 1);
  expect(restored.y).toBeCloseTo(accepted.y, 1);
  expect(restored.scale).toBeCloseTo(accepted.scale, 3);
});

it("reserves the entire author handle stroke and withholds Fit when only that stroke is clipped", async () => {
  const authorGraph: WorkflowCanvasGraph = {
    nodes: [{ id: "review", label: "Review", kind: "Approval", accountableRole: "Reviewer", outcomes: [] }],
    connections: [],
  };
  const { pane, canvas, root, map, fit } = await mount([{ nodeId: "review", x: 34, y: 65 }], authorGraph, "author");
  const strokeSheet = new CSSStyleSheet();
  strokeSheet.replaceSync(".move-handle { stroke-width: 16px; }");
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, strokeSheet];
  await settle(canvas);
  const handle = map.querySelector<SVGRectElement>(".move-handle");
  const card = map.querySelector("foreignObject");
  const outline = map.querySelector(".focus-bounds");
  const action = card?.querySelector("ocelle-workflow-node")?.shadowRoot?.querySelector("button");
  if (handle == null || card == null || outline == null || action == null) {
    throw new Error("The authored card requires a native action, focus outline and SVG move target");
  }
  const { proposals, accepted } = await pressFitRecordingRequests(pane, canvas, fit);
  expect(accepted.scale).toBe(1);
  expect(proposals).toEqual([{ viewport: accepted }]);

  const clip = pane.getBoundingClientRect();
  const fill = handle.getBoundingClientRect();
  const halfStroke = Number.parseFloat(getComputedStyle(handle).strokeWidth) / 2;
  const face = fittedHull([card, outline]);
  expect(halfStroke).toBeGreaterThan(0);
  expect(face.right).toBeLessThan(fill.right);
  const leftEdge = Math.min(face.left, fill.left - halfStroke);
  expect((leftEdge + fill.right + halfStroke) / 2, "Fit centers the card and the full stroked author target together")
    .toBeCloseTo((clip.left + clip.right) / 2, 1);
  const notch = fill.right - clip.left + 3 * halfStroke / 4;
  const end = notch + halfStroke / 2;
  const strokeX = clip.left + notch + halfStroke / 8;
  const fillY = (fill.top + fill.bottom) / 2;
  expect(root.elementFromPoint(strokeX, fillY), "the point beyond the fill really belongs to the interactive stroke").toBe(handle);
  pane.style.clipPath = `polygon(0px 0px, 100% 0px, 100% 100%, ${String(end)}px 100%, ${String(end)}px 1px, ${String(notch)}px 1px, ${String(notch)}px 100%, 0px 100%)`;
  expect(map.contains(root.elementFromPoint(strokeX, fillY)), "the host notch clips pixels in the stroke alone").toBe(false);
  const native = action.getBoundingClientRect();
  expect(card.contains(root.elementFromPoint((native.left + native.right) / 2, (native.top + native.bottom) / 2))).toBe(true);
  await expect.poll(() => fit.disabled, { message: "one clipped author target disables Fit even when the card and outline fit" }).toBe(true);
  const dock = fit.getBoundingClientRect();
  const point = { x: (dock.left + dock.right) / 2, y: (dock.top + dock.bottom) / 2 };
  expect(root.elementFromPoint(point.x, point.y)).toBe(fit);
  await commands.pointerPath([{ ...point, down: true, up: true }]);
  expect(proposals).toEqual([{ viewport: accepted }]);
  expect(canvas.viewport).toBe(accepted);

  pane.style.removeProperty("clip-path");
  pane.style.inlineSize = "780px";
  await expect.poll(() => fit.disabled).toBe(false);
  await activateFit(canvas, fit);
  const restored = canvas.viewport;
  const wider = pane.getBoundingClientRect();
  expect(proposals).toEqual([{ viewport: accepted }, { viewport: restored }]);
  expect(restored.x).toBeCloseTo(accepted.x + (wider.width - clip.width) / 2, 1);
  expect(restored.y).toBeCloseTo(accepted.y, 1);
  expect(restored.scale).toBe(accepted.scale);
  expect(handle.hasAttribute("data-ready")).toBe(true);
});

type RevealRoute = "Reveal" | "Follow";

function setRevealPocket(pane: HTMLElement, { left, right, top, bottom }: DOMRectReadOnly, radius: number): void {
  // The horizontal strips expose the named controls outside the map.
  const pocketPath = [
    "M", left + radius, top, "H", right - radius, "Q", right, top, right, top + radius,
    "V", bottom - radius, "Q", right, bottom, right - radius, bottom, "H", left + radius,
    "Q", left, bottom, left, bottom - radius, "V", top + radius, "Q", left, top, left + radius, top, "Z",
  ].join(" ");
  pane.style.clipPath = `path("${pocketPath} M 0 0 H 740 V 130 H 0 Z M 0 494 H 740 V 620 H 0 Z")`;
}

async function customRevealFixture(left: number, right: number) {
  const layout = [{ nodeId: "review", x: -620, y: -180 }, { nodeId: "publish", x: 1030, y: 64 }];
  const revealGraph = { ...graph, connections: graph.connections.slice(0, 1) };
  const { pane, canvas, root, map, navigator, originalViewport } = await mount(layout, revealGraph);
  const separateControls = new CSSStyleSheet();
  separateControls.replaceSync(`svg.map { inset-inline-start: 0; inset-block-start: 144px; inline-size: 100%; block-size: 336px; }`);
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, separateControls];
  const top = 206;
  const bottom = 416;
  setRevealPocket(pane, new DOMRect(left, top, right - left, bottom - top), 12);
  await document.fonts.ready;
  await settle(canvas);
  const host = pane.getBoundingClientRect();
  const mapBounds = map.getBoundingClientRect();
  const pocket = new DOMRect(host.left + left, host.top + top, right - left, bottom - top);
  const target = [...map.querySelectorAll("ocelle-workflow-node")].find((node) => node.nodeId === "publish");
  const outline = target?.closest("foreignObject")?.nextElementSibling;
  const action = target?.shadowRoot?.querySelector("button");
  const picker = navigator.querySelector("select");
  const reveal = navigator.querySelector<HTMLButtonElement>("button.control");
  const follow = root.querySelector<HTMLButtonElement>('button[data-follow-source="review"]');
  if (target === undefined || !(outline instanceof SVGRectElement) || action == null || picker === null || reveal === null || follow === null) {
    throw new Error("The named placement fixture needs the original action, its outline, and both named controls");
  }
  expect([mapBounds.left - host.left, mapBounds.top - host.top, mapBounds.width, mapBounds.height]).toEqual([0, 144, 740, 336]);
  expect(reveal.getBoundingClientRect().bottom).toBeLessThan(mapBounds.top);
  expect(follow.getBoundingClientRect().top).toBeGreaterThan(mapBounds.bottom);
  for (const control of [reveal, follow]) {
    const box = control.getBoundingClientRect();
    expect(root.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)).toBe(control);
  }
  expect([...map.querySelectorAll<HTMLElement>(".face")].map((face) => face.inert),
    "neither original map action can seed placement").toEqual([true, true]);

  const hitsMap = (x: number, y: number) => map.contains(root.elementFromPoint(x, y));
  const corners = ({ left, top, right, bottom }: DOMRectReadOnly) => [
    hitsMap(left, top), hitsMap(right, top), hitsMap(left, bottom), hitsMap(right, bottom),
  ];
  const measureOutline = () => outline.getBoundingClientRect();
  const proposals: WorkflowCanvasViewportRequestDetail[] = [];
  const clicks: boolean[] = [];
  pane.addEventListener(request, (event) => { proposals.push((event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail); });
  const accept = async (route: RevealRoute) => {
    picker.value = "publish";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(canvas);
    const trigger = route === "Reveal" ? reveal : follow;
    expect(trigger.disabled).toBe(false);
    const scroll = [pane.scrollLeft, pane.scrollTop];
    trigger.addEventListener("click", (event) => { clicks.push(event.isTrusted); }, { once: true });
    trigger.focus({ preventScroll: true });
    await commands.press("Enter");
    await settle(canvas);
    expect(clicks).toEqual([true]);
    expect(root.activeElement).toBe(trigger);
    expect(canvas.viewport).toBe(originalViewport);
    expect(proposals).toHaveLength(1);
    const proposal = proposals[0];
    if (proposal === undefined) throw new Error("Expected one host viewport proposal");
    expect(Object.keys(proposal.viewport).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))).toEqual(["scale", "x", "y"]);
    expect([proposal.viewport.x, proposal.viewport.y, proposal.viewport.scale].every(Number.isFinite)).toBe(true);
    expect(proposal.viewport.scale).toBe(originalViewport.scale);
    const clip = getComputedStyle(pane).clipPath;
    canvas.viewport = proposal.viewport;
    await settle(canvas);
    expect(canvas.viewport).toBe(proposal.viewport);
    expect(canvas.layout).toBe(layout);
    expect(canvas.graph).toBe(revealGraph);
    expect(getComputedStyle(pane).clipPath).toBe(clip);
    expect([pane.scrollLeft, pane.scrollTop]).toEqual(scroll);
    expect(proposals).toEqual([proposal]);
    return trigger;
  };
  return { action, canvas, root, target, pane, pocket, mapBounds, hitsMap, corners, measureOutline, accept };
}

it.each(["Reveal", "Follow"] as const)("uses the off-center curved pocket for a %s proposal with no visible map seed", async (route) => {
  const { action, root, target, pocket, mapBounds, corners, measureOutline, accept } = await customRevealFixture(88, 372);
  const before = measureOutline();
  const centerX = pocket.x + pocket.width / 2;
  const centerY = pocket.y + pocket.height / 2;
  expect(before.width).toBeGreaterThan(0);
  expect(before.height).toBeGreaterThan(0);
  const knownFit = new DOMRect(centerX - before.width / 2, centerY - before.height / 2, before.width, before.height);
  expect(corners(knownFit), "the native convex pocket paints all four corners of a full-sized outline").toEqual([true, true, true, true]);
  const legacyColumns = [mapBounds.left + before.width / 2, mapBounds.x + mapBounds.width / 2, mapBounds.right - before.width / 2];
  expect(centerX).toBeGreaterThan(legacyColumns[0] ?? Infinity);
  expect(centerX).toBeLessThan(legacyColumns[1] ?? -Infinity);
  expect(legacyColumns.every((x) => x - before.width / 2 < pocket.left || x + before.width / 2 > pocket.right),
    "no vertical position in an inherited column can contain the full outline").toBe(true);
  expect(legacyColumns.map((x) => corners(new DOMRect(x - before.width / 2, knownFit.y, before.width, before.height)).every(Boolean)),
    "each inherited rectangular sample column leaves some of the full outline outside the pocket").toEqual([false, false, false]);

  await accept(route);
  const accepted = measureOutline();
  expect(accepted.width).toBeCloseTo(before.width, 4);
  expect(accepted.height).toBeCloseTo(before.height, 4);
  expect(corners(accepted), "the normal proposal, applied by the host, exposes the complete outline in the convex pocket")
    .toEqual([true, true, true, true]);
  expect(root.activeElement).toBe(target);
  expect(target.shadowRoot?.activeElement).toBe(action);
});

it("keeps the finite framing proposal provisional when the curved pocket is too narrow", async () => {
  const { root, pocket, mapBounds, hitsMap, corners, measureOutline, accept } = await customRevealFixture(214, 246);
  const before = measureOutline();
  expect(hitsMap(pocket.x + pocket.width / 2, pocket.y + pocket.height / 2)).toBe(true);
  expect(before.width).toBeGreaterThan(pocket.width);
  const trigger = await accept("Reveal");
  const framed = measureOutline();
  expect(framed.x + framed.width / 2).toBeCloseTo(mapBounds.x + mapBounds.width / 2, 3);
  expect(framed.y + framed.height / 2).toBeCloseTo(mapBounds.y + mapBounds.height / 2, 3);
  expect(corners(framed).every(Boolean)).toBe(false);
  expect(root.activeElement).toBe(trigger);
});

it.each([
  { outcome: "focuses the complete outline in a shallow off-center pocket", extraWidth: 8, fits: true, tolerance: 1.5 },
  { outcome: "keeps the narrower pocket provisional", extraWidth: -2, fits: false, tolerance: 0.01 },
])("$outcome after the host accepts Follow", async ({ extraWidth, fits, tolerance }) => {
  const { action, canvas, root, target, pane, mapBounds, hitsMap, corners, measureOutline, accept } = await customRevealFixture(88, 372);
  const before = measureOutline();
  const host = pane.getBoundingClientRect();
  const pocketCenter = { x: mapBounds.left + 232, y: mapBounds.top + 134 };
  const mapCenter = { x: mapBounds.x + mapBounds.width / 2, y: mapBounds.y + mapBounds.height / 2 };
  const width = before.width + extraWidth;
  const height = before.height + 8;
  setRevealPocket(pane, new DOMRect(pocketCenter.x - host.left - width / 2, pocketCenter.y - host.top - height / 2, width, height), 8);
  await settle(canvas);

  expect([...root.querySelectorAll<HTMLElement>("svg.map .face")].map((face) => face.inert),
    "the new pocket has no visible original action to supply a placement").toEqual([true, true]);
  expect(hitsMap(pocketCenter.x, pocketCenter.y), "the off-center pocket is painted in both shapes").toBe(true);
  expect(hitsMap(pocketCenter.x - width / 2 + 1, pocketCenter.y - height / 2 + 1),
    "the pocket's curved corner excludes a point inside its bounding rectangle").toBe(false);
  const centered = new DOMRect(pocketCenter.x - before.width / 2, pocketCenter.y - before.height / 2, before.width, before.height);
  expect(corners(centered).every(Boolean), "the browser witnesses the full-size outline's geometric fit").toBe(fits);
  const atMapCenter = new DOMRect(mapCenter.x - before.width / 2, mapCenter.y - before.height / 2, before.width, before.height);
  expect(corners(atMapCenter).every(Boolean), "the map center offers only provisional framing").toBe(false);

  const trigger = await accept("Follow");
  const projected = measureOutline();
  const expected = fits ? pocketCenter : mapCenter;
  expect(canvas.viewport.scale).toBe(1);
  expect(Math.abs(canvas.viewport.x - (expected.x - (before.x + before.width / 2)))).toBeLessThan(tolerance);
  expect(Math.abs(canvas.viewport.y - (expected.y - (before.y + before.height / 2)))).toBeLessThan(tolerance);
  expect(projected.width).toBeCloseTo(before.width, 4);
  expect(projected.height).toBeCloseTo(before.height, 4);
  expect(corners(projected).every(Boolean), "the accepted projection proves the complete ring only in the wider pocket").toBe(fits);
  expect(root.activeElement).toBe(fits ? target : trigger);
  expect(target.shadowRoot?.activeElement ?? null).toBe(fits ? action : null);
});

it("keeps the preferred Reveal center when the curved pocket also offers an off-center fit", async () => {
  const { root, target, action, mapBounds, corners, measureOutline, accept } = await customRevealFixture(195, 722);
  const centerX = mapBounds.x + mapBounds.width / 2;
  const centerY = mapBounds.y + mapBounds.height / 2;
  const { width, height } = measureOutline();
  const preferred = new DOMRect(centerX - width / 2, centerY - height / 2, width, height);
  expect(corners(preferred)).toEqual([true, true, true, true]);
  await accept("Reveal");
  const projected = measureOutline();
  expect(projected.x).toBeCloseTo(preferred.x, 3);
  expect(projected.y).toBeCloseTo(preferred.y, 3);
  expect(root.activeElement).toBe(target);
  expect(target.shadowRoot?.activeElement).toBe(action);
});

// Use the unmeasured viewport entry with a real SVG action. Its 144 by 64 outline
// leaves 600 by 320 CSS pixels for placement, independent of label metrics.
function revealSurface(path: string) {
  const host = document.createElement("div");
  host.style.cssText = "position:absolute;left:16px;top:16px;width:744px;height:384px;overflow:hidden";
  const pane = document.createElement("div");
  pane.style.cssText = "width:100%;height:100%";
  pane.style.clipPath = `path("${path}")`;
  const ns = "http://www.w3.org/2000/svg";
  const map = document.createElementNS(ns, "svg");
  map.style.cssText = "display:block;width:100%;height:100%";
  const face = document.createElementNS(ns, "foreignObject");
  face.setAttribute("x", "1044");
  face.setAttribute("y", "60");
  face.setAttribute("width", "136");
  face.setAttribute("height", "56");
  const action = document.createElement("button");
  action.type = "button";
  action.textContent = "Publish";
  action.style.cssText = "display:block;box-sizing:border-box;width:100%;height:100%;margin:0;--ocelle-focus-offset:2px;--ocelle-focus-width:2px";
  face.append(action);
  map.append(face);
  pane.append(map);
  host.append(pane);
  document.body.append(host);
  const box = map.getBoundingClientRect();
  const button = action.getBoundingClientRect();
  expect([box.width, box.height, button.width, button.height]).toEqual([744, 384, 136, 56]);
  expect(getComputedStyle(pane).clipPath).toMatch(/^path\(/);
  const place = (seeds: readonly DOMRect[] = []) => {
    const proposal = canvasRevealViewport({ x: 0, y: 0, scale: 1 }, map, action, undefined, seeds);
    if (proposal === null) throw new Error("The rendered map needs a finite viewport proposal");
    expect(proposal.scale).toBe(1);
    return {
      x: button.left + button.width / 2 - box.left + proposal.x,
      y: button.top + button.height / 2 - box.top + proposal.y,
    };
  };
  const painted = (x: number, y: number) => document.elementFromPoint(box.left + x, box.top + y) === map;
  return { host, pane, map, face, action, box, place, painted };
}

it("takes the first usable Reveal seed before sampling the custom fill", () => {
  const { box, place, painted } = revealSurface("M -40 0 H 330 V 384 H -40 Z");
  const seed = (x: number) => new DOMRect(box.left + x - 20, box.top + 100, 40, 40);
  expect([painted(50, 120), painted(170, 120), painted(372, 192)]).toEqual([true, true, false]);
  // The first visible action is small enough to fit, but centering Publish
  // there would take its left edge 22 pixels outside the map.
  expect(place([seed(50), seed(170), seed(220)])).toEqual({ x: 170, y: 120 });
  expect(place([seed(220), seed(170)])).toEqual({ x: 220, y: 120 });
  const leading = Array.from({ length: 12 }, (_, index) => seed(30 + index * 3));
  expect(place([...leading, seed(220)])).toEqual({ x: 197, y: 192 });
});

it.each([
  { first: 0, row: 192 },
  { first: 295, row: 332 },
])("uses the final open Reveal run below y=$first before trying refinement", ({ first, row }) => {
  const { place, painted } = revealSurface(`M 420 ${String(first)} H 744 V 384 H 420 Z`);
  // The rightmost five sample columns span 447..647. Their midpoint is
  // viable both in the middle row and in the pocket confined to the last row.
  expect([painted(475, row - 32), painted(619, row + 32), painted(372, row)]).toEqual([true, true, false]);
  expect(place()).toEqual({ x: 547, y: row });
});

it("refines a Reveal pocket that extends through the map edge", () => {
  const { place, painted } = revealSurface("M -4 -4 H 151 V 388 H -4 Z");
  expect([painted(3, 160), painted(147, 224), painted(169, 192)]).toEqual([true, true, false]);
  const projected = place();
  // The painted columns at 97 and 147 seed x=122. The left edge reaches
  // the map boundary. On the right, 23 of the 512 subdivisions from 122
  // to 744 lie before the cut at 151. The next one crosses it.
  const step = (744 - 122) / 512;
  const edge = 122 + 23 * step;
  expect([painted(edge, 192), painted(edge + step, 192)]).toEqual([true, false]);
  expect(projected).toEqual({ x: edge / 2, y: 192 });
  expect([painted(projected.x - 72, 160), painted(projected.x + 72, 224)]).toEqual([true, true]);
});

it.each(["inset(0px)", "polygon(0 0, 100% 0, 100% 100%, 0 100%)"])(
  "keeps unmeasured Reveal provisional when a custom pocket is composed with %s", (clip) => {
    const { host, place, painted } = revealSurface("M 420 0 H 744 V 384 H 420 Z");
    expect(place()).toEqual({ x: 547, y: 192 });
    host.style.clipPath = clip;
    expect([painted(547, 192), painted(372, 192)]).toEqual([true, false]);
    expect(place()).toEqual({ x: 372, y: 192 });
  },
);

function namedControl() {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Reveal";
  button.style.cssText = `
    position:absolute;left:100px;top:80px;width:100px;height:40px;padding:0;border:0;margin:0;
    appearance:none;transform-origin:top left;transform:scale(2,3);
    --ocelle-focus-width:12.25px;--ocelle-focus-offset:.75px;
  `;
  document.body.append(button);
  return button;
}

it("projects the named Reveal control outline on both scaled axes", () => {
  const button = namedControl();
  expect(canvasControlOutline(button)).toEqual({ left: 74, top: 41, right: 326, bottom: 239 });
  button.style.setProperty("--ocelle-focus-offset", "-13px");
  expect(canvasControlOutline(button)).toEqual({ left: 100, top: 80, right: 300, bottom: 200 });
  button.remove();
  expect(canvasControlOutline(button)).toBeUndefined();
});

it.each([
  "visibility:hidden", "opacity:0", "width:0", "height:0", "transform:rotate(5deg)",
  "--ocelle-focus-offset:1em", "--ocelle-focus-width:thin",
  "--ocelle-focus-width:2px 3px", "--ocelle-focus-offset:1px solid",
])("withholds the named Reveal control outline for %s", (declaration) => {
  const button = namedControl();
  button.style.cssText += `; ${declaration};`;
  expect(canvasControlOutline(button)).toBeUndefined();
});

it.each([
  { stripTop: 60, spent: 7, exposed: true },
  { stripTop: 40, spent: 8, exposed: false },
])("bounds Reveal refinement after $spent earlier unworkable runs", ({ stripTop, exposed }) => {
  // A thin strip crosses every earlier row except the one at y=52 in
  // the shorter variant. The last row needs refinement in either clip.
  const strip = `M 90 ${String(stripTop)} H 104 V 315 H 90 Z`;
  const { place, painted } = revealSurface(`${strip} M 403 296 H 555 V 368 H 403 Z`);
  expect(painted(97, 52)).toBe(!exposed);
  expect([painted(407, 300), painted(551, 364), painted(569, 332)]).toEqual([true, true, false]);
  const projected = place();
  const expected = exposed ? { x: 479, y: 332 } : { x: 372, y: 192 };
  const tolerance = exposed ? 1 : 0.01;
  expect(Math.abs(projected.x - expected.x)).toBeLessThan(tolerance);
  expect(Math.abs(projected.y - expected.y)).toBeLessThan(tolerance);
});

it("skips an unpainted midpoint between disconnected Reveal islands", () => {
  // Two tiny islands share x=97. Their midpoint is empty, so placement
  // should come from the large pocket centered on (310, 206).
  const { place, painted } = revealSurface("M 90 190 H 104 V 194 H 90 Z M 90 214 H 104 V 218 H 90 Z M 160 167 H 460 V 245 H 160 Z");
  expect([painted(97, 192), painted(97, 204), painted(97, 216)]).toEqual([true, false, true]);
  expect([painted(238, 174), painted(382, 238)]).toEqual([true, true]);
  const projected = place();
  expect(projected.x).toBeCloseTo(310, 0);
  expect(projected.y).toBeCloseTo(206, 0);
});

it.each([
  { reference: "border-box", shift: 0 },
  { reference: "stroke-box", shift: 0 },
  { reference: "padding-box", shift: 12 },
  { reference: "content-box", shift: 28 },
  { reference: "fill-box", shift: 28 },
  { reference: "margin-box", shift: -20 },
])("positions the custom Reveal path relative to the $reference", ({ reference, shift }) => {
  const { pane, map } = revealSurface("M 80 80 H 280 V 240 H 80 Z");
  pane.style.cssText = "box-sizing:border-box;width:660px;height:340px;margin:20px;border:12px solid;padding:16px";
  pane.style.clipPath = `path("M 80 80 H 280 V 240 H 80 Z") ${reference}`;
  const border = pane.getBoundingClientRect();
  const x = border.left + 80 + shift;
  const y = border.top + 80 + shift;
  const clipping = canvasClipping(map);
  expect(getComputedStyle(pane).clipPath).toMatch(/^path\(/);
  const hit = (left: number, top: number) => document.elementFromPoint(left, top) === map;
  expect([hit(x - 4, y + 16), hit(x + 4, y + 16), hit(x + 16, y - 4)]).toEqual([false, true, false]);
  expect(clipping.containsCustomOutline(new DOMRect(x + 4, y + 4, 144, 64))).toBe(true);
  expect(clipping.containsCustomOutline(new DOMRect(x - 4, y + 4, 144, 64))).toBe(false);
});

it("limits the verified grayscale exception to enclosing HTML hosts", () => {
  const { host, pane, map, action } = revealSurface("M 0 0 H 744 V 384 H 0 Z");
  pane.style.clipPath = "none";
  host.style.filter = "grayscale(1)";
  expect(canvasClipping(map).hasCustomClip).toBe(false);
  expect(canvasClipping(host).hasCustomClip).toBe(true);
  map.style.filter = "grayscale(1)";
  expect(canvasClipping(action).hasCustomClip).toBe(true);
});

it("keeps a polygon with an independent transform unverified", () => {
  const { pane, map } = revealSurface("M 0 0 H 744 V 384 H 0 Z");
  pane.style.clipPath = "polygon(0 0, 50% 0, 50% 100%, 0 100%)";
  expect(canvasClipping(map).contours).toHaveLength(1);
  pane.style.rotate = "3deg";
  const clipping = canvasClipping(map);
  expect(clipping.hasCustomClip).toBe(true);
  expect(clipping.containsCustomOutline(new DOMRect(100, 100, 144, 64))).toBe(false);
});

it.each(["scaleX(1e-20)", "scaleY(1e-20)", "scaleX(1e20)", "scaleY(1e20)"])(
  "rejects a polygon when repeated %s loses a finite positive scale", (transform) => {
    const { pane, map } = revealSurface("M 0 0 H 744 V 384 H 0 Z");
    pane.style.clipPath = "polygon(0 0, 50% 0, 50% 100%, 0 100%)";
    // Each individual matrix is finite and positive. The product reaches
    // 10^340 or 10^-340 on just one axis, outside the range of a double.
    let child = pane;
    for (let index = 0; index < 17; index += 1) {
      const wrapper = document.createElement("div");
      wrapper.style.transform = transform;
      child.replaceWith(wrapper);
      wrapper.append(child);
      child = wrapper;
    }
    expect(canvasClipping(map).hasCustomClip).toBe(true);
  },
);

it("accepts whitespace in focus token substitutions", () => {
  const button = namedControl();
  button.style.setProperty("--empty", " ");
  button.style.setProperty("--ocelle-focus-offset", "var(--empty) .75px");
  button.style.setProperty("--ocelle-focus-width", "var(--empty) 12.25px");
  expect(getComputedStyle(button).getPropertyValue("--ocelle-focus-width")).toMatch(/^\s/);
  expect(canvasControlOutline(button)).toEqual({ left: 74, top: 41, right: 326, bottom: 239 });
});

it("withholds an outline when scaling overflows its finite focus width", () => {
  const button = namedControl();
  button.style.setProperty("--ocelle-focus-width", `1${"0".repeat(308)}px`);
  expect(canvasControlOutline(button)).toBeUndefined();
});

it("frames the map when a narrower host would round away the Reveal overhang", () => {
  const { host, pane, face, map, action } = revealSurface("M 0 0 H 800 V 384 H 0 Z");
  host.style.left = "616px";
  host.style.width = "144px";
  pane.style.width = "744px";
  pane.style.marginLeft = "-600px";
  face.setAttribute("x", "0");
  // A subpixel excess is representable at the original x=16 but rounds
  // away at the visible seed near x=688. The original ring must fit first.
  action.style.setProperty("--ocelle-focus-width", "2.00000000000003px");
  const button = action.getBoundingClientRect();
  const clip = host.getBoundingClientRect();
  expect(button.width + 2 * 4.00000000000003).toBeGreaterThan(clip.width);
  const proposal = canvasRevealViewport({ x: 0, y: 0, scale: 1 }, map, action, undefined, [clip]);
  expect(proposal?.x).toBeCloseTo(304, 8);
  expect(proposal?.y).toBeCloseTo(104, 8);
});
