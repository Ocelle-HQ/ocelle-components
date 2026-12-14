import { afterEach, expect, it } from "vitest";
import "./ocelle-workflow-canvas.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasLayoutEntry } from "../../../shared/workflow-canvas-types.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";

const driver = inProcessDriver();
const initialSpacing = { pitch: 32, arrow: 8 };
const viewport = { x: 20, y: 14, scale: 1.25 };
const fixtureId = "workflow-canvas-grid-fixture";

function hostStyles(width: number, { pitch, arrow }: typeof initialSpacing, height = 430): string {
  return `
    ocelle-workflow-canvas {
      display: block;
      inline-size: ${String(width)}px;
      block-size: ${String(height)}px;
      --ocelle-space-6: ${String(pitch)}px;
      --ocelle-space-2: ${String(arrow)}px;
    }
  `;
}

async function mount(height = 430) {
  await driver.mount("");
  const host = document.createElement("section");
  host.id = fixtureId;
  const frame = host.attachShadow({ mode: "open" });
  const hostSheet = new CSSStyleSheet();
  hostSheet.replaceSync(hostStyles(720, initialSpacing, height));
  frame.adoptedStyleSheets = [hostSheet];

  const canvas = document.createElement("ocelle-workflow-canvas");
  const sharedNode = { kind: "Approval", accountableRole: "Reviewer", outcomes: [{ id: "approved", label: "Approved" }] };
  const graph: WorkflowCanvasGraph = {
    nodes: [{ id: "review", label: "Review", ...sharedNode }, { id: "publish", label: "Publish", ...sharedNode }],
    connections: [{ sourceId: "review", outcomeId: "approved", destinationId: "publish" }],
  };
  const layout: readonly WorkflowCanvasLayoutEntry[] = [{ nodeId: "review", x: 24, y: 32 }, { nodeId: "publish", x: 340, y: 32 }];
  canvas.graph = graph;
  canvas.layout = layout;
  canvas.viewport = viewport;
  frame.append(canvas);
  document.body.append(host);

  await canvas.updateComplete;
  const root = canvas.shadowRoot;
  const map = root?.querySelector("svg.map");
  if (root === null || !(map instanceof SVGSVGElement)) throw new Error("Missing mounted workflow canvas map");

  // Stabilize the cards and surrounding controls so only the tested change can repaint the map.
  const geometrySheet = new CSSStyleSheet();
  geometrySheet.replaceSync(`ocelle-workflow-node, .navigator, .relationships, .zoom-dock { --ocelle-space-2: ${String(initialSpacing.arrow)}px; }`);
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, geometrySheet];
  return { canvas, map, hostSheet, graph, layout };
}

function hasVisibleFill(part: SVGGraphicsElement): boolean {
  const { display, visibility, fill, fillOpacity, opacity } = getComputedStyle(part);
  return display !== "none" && visibility === "visible" && fill !== "none" && fill !== "transparent"
    && fill !== "rgba(0, 0, 0, 0)" && Number(fillOpacity) > 0 && Number(opacity) > 0;
}

function readGrid(map: SVGSVGElement) {
  const pattern = map.querySelector("pattern");
  const dot = pattern?.querySelector("circle");
  const surface = map.querySelector<SVGRectElement>("rect.grid");
  if (pattern === null || dot == null || surface === null) throw new Error("Missing painted workflow grid");

  const tile = { width: pattern.width.baseVal.value, height: pattern.height.baseVal.value };
  const transforms = pattern.patternTransform.baseVal;
  let transform = new DOMMatrix();
  for (let index = 0; index < transforms.numberOfItems; index += 1) transform = transform.multiply(transforms.getItem(index).matrix);
  const anchor = new DOMPoint(pattern.x.baseVal.value, pattern.y.baseVal.value).matrixTransform(transform);
  const bounds = dot.getBBox();
  const surfaceBounds = surface.getBoundingClientRect();
  return {
    tile,
    anchor: [anchor.x, anchor.y],
    period: [tile.width * transform.a, tile.height * transform.d],
    center: [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2],
    painted: pattern.getAttribute("patternUnits") === "userSpaceOnUse"
      && getComputedStyle(surface).fill.includes(`#${pattern.id}`) && hasVisibleFill(surface)
      && surfaceBounds.width > 0 && surfaceBounds.height > 0 && hasVisibleFill(dot)
      && bounds.width > 0 && bounds.height > 0
      && bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= tile.width && bounds.y + bounds.height <= tile.height,
  };
}

function readArrow(map: SVGSVGElement) {
  const arrow = map.querySelector<SVGPolygonElement>("polygon.edge-arrow");
  const edge = map.querySelector<SVGPathElement>("path.edge");
  if (arrow === null || edge === null || arrow.points.numberOfItems === 0) throw new Error("Missing painted workflow arrow");
  const { width, height } = arrow.getBBox();
  const end = edge.getPointAtLength(edge.getTotalLength());
  const tip = arrow.points.getItem(0);
  return { width, height, end: [end.x, end.y], tip: [tip.x, tip.y], painted: hasVisibleFill(arrow) && width > 0 && height > 0 };
}

function faceGeometry(map: SVGSVGElement): number[][] {
  return [...map.querySelectorAll("ocelle-workflow-node")].map((node) => {
    const face = node.closest("foreignObject");
    const box = node.getBoundingClientRect();
    if (face === null) throw new Error("Missing painted workflow card");
    return [face.x.baseVal.value, face.y.baseVal.value, box.width, box.height];
  });
}

afterEach(() => {
  document.getElementById(fixtureId)?.remove();
});

it.each([
  { changed: "grid pitch", spacing: { pitch: 48, arrow: 8 } },
  { changed: "arrow size", spacing: { pitch: 32, arrow: 18 } },
])("repaints the $changed from host spacing while the other token and graph geometry stay put", async ({ spacing }) => {
  const { canvas, map, hostSheet, graph, layout } = await mount();
  await expect.poll(() => ({ grid: readGrid(map).tile.width, arrow: readArrow(map).width })).toEqual({ grid: initialSpacing.pitch, arrow: initialSpacing.arrow });
  const beforeGrid = readGrid(map);
  const beforeArrow = readArrow(map);
  const beforeFaces = faceGeometry(map);
  expect(beforeGrid.painted).toBe(true);
  expect(beforeGrid.anchor).toEqual([viewport.x, viewport.y]);
  expect(beforeGrid.center).toEqual([initialSpacing.pitch / 2, initialSpacing.pitch / 2]);
  expect(beforeArrow.painted).toBe(true);
  expect(beforeArrow.tip).toEqual(beforeArrow.end);
  expect(beforeFaces).toHaveLength(2);

  // Resize the observed map through CSS without assigning any new canvas inputs.
  hostSheet.replaceSync(hostStyles(736, spacing));
  await expect.poll(() => ({
    mapWidth: map.clientWidth,
    grid: readGrid(map).tile.width,
    arrow: readArrow(map).width,
  })).toEqual({ mapWidth: 736, grid: spacing.pitch, arrow: spacing.arrow });

  const grid = readGrid(map);
  expect(grid).toEqual({
    tile: { width: spacing.pitch, height: spacing.pitch },
    anchor: beforeGrid.anchor,
    period: [spacing.pitch * viewport.scale, spacing.pitch * viewport.scale],
    center: [spacing.pitch / 2, spacing.pitch / 2],
    painted: true,
  });
  const arrow = readArrow(map);
  expect(arrow).toEqual({ width: spacing.arrow, height: spacing.arrow, end: beforeArrow.end, tip: beforeArrow.tip, painted: true });
  expect(faceGeometry(map)).toEqual(beforeFaces);
  expect(canvas.graph).toBe(graph);
  expect(canvas.layout).toBe(layout);
  expect(canvas.viewport).toBe(viewport);
});

function routeFaces(map: SVGSVGElement) {
  return [...map.querySelectorAll("foreignObject")].map(({ x, y, width, height }) => ({
    x: x.baseVal.value,
    y: y.baseVal.value,
    width: width.baseVal.value,
    height: height.baseVal.value,
  }));
}

it("repaints the preferred exterior route after widening the canvas alone", async () => {
  const height = 620;
  const { canvas, map, hostSheet, graph } = await mount(height);
  await expect.poll(() => readArrow(map).painted).toBe(true);
  const [source, destination] = routeFaces(map);
  if (source === undefined || destination === undefined) throw new Error("The route needs two measured card faces");

  const { clientWidth: narrowWidth, clientHeight: mapHeight } = map;
  const x = (narrowWidth - source.width - viewport.x) / viewport.scale;
  const destinationY = (destination.y - viewport.y) / viewport.scale;
  const sourceY = destinationY + destination.height / viewport.scale;
  const layout = [{ nodeId: "review", x, y: sourceY }, { nodeId: "publish", x, y: destinationY }];
  canvas.layout = layout;

  const leftEdge = narrowWidth - source.width;
  const destinationCenterY = destination.y + destination.height / 2;
  await expect.poll(() => readArrow(map).tip).toEqual([leftEdge, destinationCenterY]);
  expect(routeFaces(map)).toEqual([
    { ...source, x: leftEdge, y: destination.y + destination.height },
    { ...destination, x: leftEdge },
  ]);
  const touchingFaces = faceGeometry(map);
  const grid = readGrid(map);
  const arrow = readArrow(map);
  const path = map.querySelector<SVGPathElement>("path.edge");
  if (path === null) throw new Error("The touching cards need a painted path");
  const fallback = path.getBBox();
  expect(fallback.x).toBeGreaterThan(0);
  expect(fallback.x + fallback.width).toBe(leftEdge);
  expect(arrow).toMatchObject({ painted: true, end: arrow.tip });

  // Both cards stay put. Only the map gains room for the original right-hand route.
  const wideWidth = narrowWidth + 32;
  hostSheet.replaceSync(hostStyles(wideWidth, initialSpacing, height));
  const rightTip = [narrowWidth, destinationCenterY];
  await expect.poll(() => ({
    mapWidth: map.clientWidth,
    direction: readArrow(map),
  }), { message: "the arrow and path reach the right edge of the fixed destination after widening" })
    .toEqual({ mapWidth: wideWidth, direction: { ...arrow, end: rightTip, tip: rightTip } });

  const preferred = path.getBBox();
  expect(preferred.x).toBe(narrowWidth);
  expect(preferred.x + preferred.width).toBeLessThan(wideWidth);
  expect(map.clientHeight).toBe(mapHeight);
  expect(faceGeometry(map)).toEqual(touchingFaces);
  expect(readGrid(map)).toEqual(grid);
  expect(canvas.graph).toBe(graph);
  expect(canvas.layout).toBe(layout);
  expect(canvas.viewport).toBe(viewport);
});

it.each([
  { changed: "grid pitch", spacing: { pitch: 48, arrow: 8 } },
  { changed: "arrow size", spacing: { pitch: 32, arrow: 18 } },
])("repaints $changed when the host changes only a spacing token", async ({ spacing }) => {
  const { canvas, map, hostSheet, graph, layout } = await mount();
  await expect.poll(() => ({ grid: readGrid(map).tile.width, arrow: readArrow(map).width }))
    .toEqual({ grid: initialSpacing.pitch, arrow: initialSpacing.arrow });
  const mapSize = [map.clientWidth, map.clientHeight];
  const faces = faceGeometry(map);
  const arrow = readArrow(map);
  const grid = readGrid(map);

  hostSheet.insertRule(`ocelle-workflow-canvas.new-spacing {
    --ocelle-space-6: ${String(spacing.pitch)}px;
    --ocelle-space-2: ${String(spacing.arrow)}px;
  }`);
  canvas.classList.add("new-spacing");
  await expect.poll(() => ({
    gridPeriod: readGrid(map).period,
    arrowWidth: readArrow(map).width,
  }), { message: "the painted geometry adopts the CSS spacing before any resize" })
    .toEqual({ gridPeriod: [spacing.pitch * viewport.scale, spacing.pitch * viewport.scale], arrowWidth: spacing.arrow });

  expect([map.clientWidth, map.clientHeight]).toEqual(mapSize);
  expect(faceGeometry(map)).toEqual(faces);
  expect(readGrid(map)).toMatchObject({ anchor: grid.anchor, painted: true });
  expect(readArrow(map)).toEqual({ ...arrow, width: spacing.arrow, height: spacing.arrow });
  expect(canvas.graph).toBe(graph);
  expect(canvas.layout).toBe(layout);
  expect(canvas.viewport).toBe(viewport);
});
