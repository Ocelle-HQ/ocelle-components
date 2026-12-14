import { afterEach, expect, it } from "vitest";
import { commands } from "vitest/browser";
import { OcelleWorkflowCanvas } from "./ocelle-workflow-canvas.ts";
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
  expect(Object.keys(canvas.viewport).sort()).toEqual(["scale", "x", "y"]);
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
  const proposals: WorkflowCanvasViewportRequestDetail[] = [];
  pane.addEventListener(request, (event) => {
    const { detail } = event as CustomEvent<WorkflowCanvasViewportRequestDetail>;
    proposals.push(detail);
    canvas.viewport = detail.viewport;
  });
  const activateFit = async () => {
    fit.focus({ preventScroll: true });
    await commands.press("Enter");
    await settle(canvas);
  };
  await expect.poll(() => fit.disabled).toBe(false);
  await activateFit();
  const accepted = canvas.viewport;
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
  await activateFit();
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
  const proposals: WorkflowCanvasViewportRequestDetail[] = [];
  pane.addEventListener(request, (event) => {
    const { detail } = event as CustomEvent<WorkflowCanvasViewportRequestDetail>;
    proposals.push(detail);
    canvas.viewport = detail.viewport;
  });
  const activateFit = async () => {
    fit.focus({ preventScroll: true });
    await commands.press("Enter");
    await settle(canvas);
  };
  await expect.poll(() => fit.disabled).toBe(false);
  await activateFit();
  const accepted = canvas.viewport;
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
  await activateFit();
  const restored = canvas.viewport;
  const wider = pane.getBoundingClientRect();
  expect(proposals).toEqual([{ viewport: accepted }, { viewport: restored }]);
  expect(restored.x).toBeCloseTo(accepted.x + (wider.width - clip.width) / 2, 1);
  expect(restored.y).toBeCloseTo(accepted.y, 1);
  expect(restored.scale).toBe(accepted.scale);
  expect(handle.hasAttribute("data-ready")).toBe(true);
});
