import { afterEach, expect, it } from "vitest";
import "../src/ocelle-workflow-canvas.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasLayoutEntry } from "../src/workflow-canvas-types.ts";
import { inProcessDriver } from "./in-process.ts";

const driver = inProcessDriver();
const initialSpacing = { pitch: 32, arrow: 8 };
const viewport = { x: 20, y: 14, scale: 1.25 };
const fixtureId = "workflow-canvas-grid-fixture";

function hostStyles(width: number, { pitch, arrow }: typeof initialSpacing): string {
  return `
    ocelle-workflow-canvas {
      display: block;
      inline-size: ${String(width)}px;
      block-size: 430px;
      --ocelle-space-6: ${String(pitch)}px;
      --ocelle-space-2: ${String(arrow)}px;
    }
  `;
}

async function mount() {
  await driver.mount("");
  const host = document.createElement("section");
  host.id = fixtureId;
  const frame = host.attachShadow({ mode: "open" });
  const hostSheet = new CSSStyleSheet();
  hostSheet.replaceSync(hostStyles(720, initialSpacing));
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

  // Keep the cards at the same measured size so their resize cannot request a render on the grid's behalf.
  const cardSheet = new CSSStyleSheet();
  cardSheet.replaceSync(`ocelle-workflow-node { --ocelle-space-2: ${String(initialSpacing.arrow)}px; }`);
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, cardSheet];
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
