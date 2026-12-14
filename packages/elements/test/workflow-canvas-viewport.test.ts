import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canvasActionBounds,
  canvasBoundsOverlap,
  canvasFitRooms,
  canvasRevealViewport,
  canvasViewport,
  canvasViewportPoint,
  effectiveCanvasClip,
  isInsideCanvasClip,
} from "../src/workflow-canvas-viewport.ts";
import type { CanvasBounds } from "../src/workflow-canvas-viewport.ts";

const svg = "http://www.w3.org/2000/svg";
const view = { x: 37, y: -23, scale: 2.5 };

function viewportFixture(width: number, height: number) {
  const pane = document.createElement("div");
  pane.style.cssText = `position: absolute; left: 120px; top: 80px; overflow: hidden;
    width: ${String(width)}px; height: ${String(height)}px;`;
  const map = document.createElementNS(svg, "svg");
  map.setAttribute("viewBox", "0 0 200 150");
  map.setAttribute("preserveAspectRatio", "none");
  map.style.cssText = "position: absolute; left: 0; top: 0; width: 400px; height: 300px;";
  const face = document.createElementNS(svg, "foreignObject");
  face.setAttribute("x", "110");
  face.setAttribute("y", "90");
  face.setAttribute("width", "40");
  face.setAttribute("height", "30");
  const action = document.createElement("button");
  action.type = "button";
  action.textContent = "Workflow step";
  action.style.cssText = "box-sizing: border-box; display: block; margin: 0; width: 100%; height: 100%; --ocelle-focus-offset: 2px; --ocelle-focus-width: 3px;";
  face.append(action);
  map.append(face);
  pane.append(map);
  document.body.append(pane);
  return { action, map, pane };
}

afterEach(() => { document.body.replaceChildren(); });

describe("workflow canvas viewport geometry", () => {
  it.each([
    ["visible", "visible", { left: 88, top: 53, right: 528, bottom: 593 }],
    ["clip", "visible", { left: 128, top: 53, right: 368, bottom: 593 }],
    ["visible", "clip", { left: 88, top: 98, right: 528, bottom: 368 }],
    ["clip", "clip", { left: 128, top: 98, right: 368, bottom: 368 }],
  ] as const)("uses only clipping axes in a scaled pane with %s x and %s y overflow", (overflowX, overflowY, expected) => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      transform: scale(2, 3); transform-origin: top left; overflow-x: ${overflowX}; overflow-y: ${overflowY};`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";

    expect(effectiveCanvasClip(map)).toEqual(expected);
  });

  it.each([["scroll", "scroll"], ["overlay", "auto"]] as const)("clips at the pane edges for overflow %s", (overflow, computedOverflow) => {
    const { map, pane } = viewportFixture(250, 170);
    pane.style.overflow = overflow;

    const style = getComputedStyle(pane);
    expect([style.overflowX, style.overflowY]).toEqual([computedOverflow, computedOverflow]);
    expect(effectiveCanvasClip(map)).toEqual({ left: 120, top: 80, right: 120 + pane.clientWidth, bottom: 80 + pane.clientHeight });
  });

  it.each(["paint", "layout paint", "content", "strict"])("clips both axes at the scaled pane padding edge with contain: %s", (containment) => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      padding: 3px 5px 7px 11px; transform: scale(2, 3); transform-origin: top left;
      overflow: visible; contain: ${containment};`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";

    expect(effectiveCanvasClip(map)).toEqual({ left: 128, top: 98, right: 400, bottom: 398 });
  });

  it.each([["contents", "paint"], ["inline", "paint"], ["block", "layout"]] as const)("leaves the map visible through display: %s with contain: %s", async (display, containment) => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText = `display: ${display}; contain: ${containment}; width: 120px; height: 90px;`;
    map.style.cssText = "display: inline-block; width: 400px; height: 300px;";
    const { left, top, right, bottom } = map.getBoundingClientRect();
    const intersectionRatio = await new Promise<number | undefined>((resolve) => {
      const observer = new IntersectionObserver(([entry]) => {
        observer.disconnect();
        resolve(entry?.intersectionRatio);
      });
      observer.observe(map);
    });

    expect(intersectionRatio, "Chromium reports the full SVG map visible").toBe(1);
    expect(effectiveCanvasClip(map)).toEqual({ left, top, right, bottom });
  });

  it.each(["contents", "inline"])("ignores overflow: hidden on a %s wrapper that does not establish an overflow clip", (display) => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText = `display: ${display}; overflow: hidden; width: 120px; height: 90px;`;
    map.style.cssText = "display: inline-block; width: 400px; height: 300px;";
    const { left, top, right, bottom } = map.getBoundingClientRect();

    expect(effectiveCanvasClip(map)).toEqual({ left, top, right, bottom });
  });

  it.each([
    ["inset(5px)", { left: 130, top: 95, right: 374, bottom: 377 }],
    ["inset(0 10%)", { left: 146.4, top: 80, right: 357.6, bottom: 392 }],
    ["inset(0 0 calc(100% - 20px) 0)", { left: 120, top: 80, right: 384, bottom: 140 }],
    ["inset(calc(25% + 3px) calc(25% - 2px) -5px 8px)", { left: 136, top: 167, right: 322, bottom: 407 }],
    ["inset(5px 20px 7px)", { left: 160, top: 95, right: 344, bottom: 371 }],
    ["inset(10% 20px 25% 8px)", { left: 136, top: 111.2, right: 344, bottom: 314 }],
    ["inset(5px 20px 7px 8px) padding-box", { left: 144, top: 113, right: 328, bottom: 347 }],
    ["inset(50% 75% 150% 125%)", { left: 285, top: 158, right: 285, bottom: 158 }],
  ] as const)("clips to the computed rectangular %s on a scaled host pane with visible overflow", (inset, expected) => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      transform: scale(2, 3); transform-origin: top left; overflow: visible; clip-path: ${inset};`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";
    const clipPath = getComputedStyle(pane).clipPath;

    expect(clipPath).toMatch(/^inset\(/);
    expect(effectiveCanvasClip(map)).toEqual(expected);
  });

  it.each([
    ["inset(5px 20px 7px 8px round 4px 8px / 10% 5%)", { left: 136, top: 95, right: 344, bottom: 371 }],
    ["inset(calc(25% + 3px) 20px 7px 8px round 4px) margin-box", { left: 136, top: 185, right: 344, bottom: 443 }],
  ] as const)("finds the scaled reveal bounds of %s", (path, expected) => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      margin-bottom: 24px; transform: scale(2, 3); transform-origin: top left;
      overflow: visible; clip-path: ${path};`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";

    expect(effectiveCanvasClip(map)).toEqual(expected);
  });

  it("uses all four scaled margins for an inset's margin box", () => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      margin: 2px 6px 8px 4px; transform: scale(2, 3); transform-origin: top left;
      overflow: visible; clip-path: inset(5px 20px 7px 8px) margin-box;`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";

    expect(effectiveCanvasClip(map)).toEqual({ left: 132, top: 91, right: 360, bottom: 397 });
  });

  it("uses the outer bounds of a resolved straight-edge polygon for a viewport proposal", () => {
    const { map, pane } = viewportFixture(250, 170);
    pane.style.cssText += "overflow: visible; clip-path: polygon(evenodd, 25px 10px, 75% 10px, 75% 80%, 25px 80%);";

    expect(effectiveCanvasClip(map), "pixel and percentage vertices share the HTML border box").toEqual({
      left: 145, top: 90, right: 307.5, bottom: 216,
    });
  });

  it.each([
    ["translateX(1px)", { left: 146, top: 90, right: 308.5, bottom: 216 }],
    ["scale(2, 1.25)", { left: 170, top: 92.5, right: 495, bottom: 250 }],
  ] as const)("resolves absolute and percentage polygon vertices through %s", (transform, expected) => {
    const { map, pane } = viewportFixture(250, 170);
    pane.style.cssText += `overflow: visible; transform: ${transform}; transform-origin: top left;
      clip-path: polygon(25px 10px, 75% 10px, 75% 80%, 25px 80%);`;

    expect(effectiveCanvasClip(map)).toEqual(expected);
  });

  it("bounds a resolved ellipse using its scaled radii and center", () => {
    const { map, pane } = viewportFixture(250, 170);
    pane.style.cssText += "overflow: visible; clip-path: ellipse(40% 50px at 50% 70px);";

    expect(effectiveCanvasClip(map)).toEqual({ left: 145, top: 100, right: 345, bottom: 200 });
  });

  it("resolves a percent circle radius against the unscaled reference diagonal", () => {
    const { map, pane } = viewportFixture(140, 20);
    pane.style.cssText += "overflow: visible; transform: scale(2, 1.5); transform-origin: top left; clip-path: circle(10% at 25% 50%);";

    expect(effectiveCanvasClip(map)).toEqual({ left: 170, top: 80, right: 210, bottom: 110 });
  });

  it("uses the default ellipse center through positive scaled ancestry", () => {
    const { map, pane } = viewportFixture(250, 170);
    const host = document.createElement("section");
    document.body.append(host);
    host.append(pane);
    host.style.cssText = "transform: scale(2, 1.5); transform-origin: top left;";
    pane.style.cssText += "overflow: visible; clip-path: ellipse(50px 30px);";
    const { left, top } = pane.getBoundingClientRect();

    expect(effectiveCanvasClip(map)).toEqual({
      left: left + 150, top: top + 82.5, right: left + 350, bottom: top + 172.5,
    });
  });

  it("keeps the measured map bounds when an ellipse uses unresolved radius keywords", () => {
    const { map, pane } = viewportFixture(250, 170);
    pane.style.cssText += "overflow: visible; clip-path: ellipse(closest-side farthest-side at 50% 40%);";
    const { left, top, right, bottom } = map.getBoundingClientRect();

    expect(effectiveCanvasClip(map)).toEqual({ left, top, right, bottom });
  });

  it.each([
    ["transform", "rotate(10deg)"], ["transform", "translateZ(1px)"],
    ["transform", "skewX(10deg)"], ["transform", "skewY(10deg)"],
    ["transform", "scaleX(-1)"], ["transform", "scaleY(-1)"],
    ["transform", "scaleX(0)"], ["transform", "scaleY(0)"],
    ["rotate", "10deg"], ["scale", "1.25"],
    ["perspective", "900px"], ["offset-path", 'path("M 10 20 L 50 60")'], ["zoom", "1.25"],
  ])("uses the ordinary map bounds when polygon reference ancestry has %s set to %s", (property, value) => {
    const { map, pane } = viewportFixture(250, 170);
    const host = document.createElement("section");
    document.body.append(host);
    host.append(pane);
    host.style.setProperty(property, value);
    pane.style.cssText += "overflow: visible; clip-path: polygon(30px 20px, 100% 20px, 100% 80%, 30px 80%);";
    const { left, top, right, bottom } = map.getBoundingClientRect();

    expect(effectiveCanvasClip(map)).toEqual({
      left: Math.max(0, left), top: Math.max(0, top),
      right: Math.min(document.documentElement.clientWidth, right),
      bottom: Math.min(document.documentElement.clientHeight, bottom),
    });
  });

  it.each([
    "polygon(30px 20px, 100% 20px, 100% 80%, 30px 80%) margin-box",
    "polygon(calc(20% + 5px) 20px, 100% 20px, 100% 80%, 30px 80%)",
  ])("uses the ordinary map bounds when polygon vertices or reference box need more geometry: %s", (path) => {
    const { map, pane } = viewportFixture(250, 170);
    pane.style.cssText += `overflow: visible; margin-bottom: 10px; clip-path: ${path};`;
    const { left, top, right, bottom } = map.getBoundingClientRect();

    expect(effectiveCanvasClip(map)).toEqual({ left, top, right, bottom });
  });

  it("retains native convex testing when the inset uses an SVG geometry box", async () => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { map, pane } = viewportFixture(250, 170);
    const clipPath = "inset(2px 4px 75% 20px) fill-box";
    pane.style.cssText += `overflow: visible; clip-path: ${clipPath};`;
    const { left, top, right, bottom } = map.getBoundingClientRect();

    expect(getComputedStyle(pane).clipPath).toBe(clipPath);
    const clipping = canvasClipping(map);
    expect(clipping).toEqual({ bounds: { left, top, right, bottom }, hasConvexClip: true, contours: [], ellipses: [],
      hasCustomClip: false, customClipInputs: [], customClipReferences: [], containsCustomOutline: expect.any(Function) as unknown });
    expect(clipping.containsCustomOutline({ left, top, right, bottom })).toBe(true);
  });

  it("leaves an SVG clip reference to the browser's SVG geometry", () => {
    const pane = document.createElementNS(svg, "svg");
    pane.style.cssText = "display: block; width: 250px; height: 170px; overflow: visible; clip-path: polygon(20px 10px, 100% 10px, 100% 80%, 20px 80%);";
    const map = document.createElementNS(svg, "svg");
    map.setAttribute("width", "400");
    map.setAttribute("height", "300");
    const face = document.createElementNS(svg, "rect");
    face.setAttribute("width", "400");
    face.setAttribute("height", "300");
    map.append(face);
    pane.append(map);
    document.body.append(pane);
    const { left, top, right, bottom } = map.getBoundingClientRect();

    expect(effectiveCanvasClip(map)).toEqual({ left, top, right, bottom });
  });

  it("uses the ordinary map bounds for a fragmented CSS polygon reference box", () => {
    const { map } = viewportFixture(250, 170);
    const wrapper = document.createElement("span");
    wrapper.style.clipPath = "polygon(25px 10px, 100% 10px, 100% 80%, 25px 80%)";
    wrapper.append("First line", document.createElement("br"), "Second line", map);
    document.body.append(wrapper);
    expect(wrapper.getClientRects().length).toBeGreaterThan(1);
    const { left, top, right, bottom } = map.getBoundingClientRect();

    expect(effectiveCanvasClip(map)).toEqual({ left, top, right, bottom });
  });

  it.each([
    { name: "enclosing edges", points: [[-10, -10], [30, -10], [30, 30], [-10, 30]], crosses: false },
    { name: "closing edge", points: [[10, -10], [30, -10], [30, 30], [10, 30]], crosses: true },
    { name: "left boundary", points: [[0, -10], [30, -10], [30, 30], [0, 30]], crosses: false },
    { name: "top boundary", points: [[-10, 0], [30, 0], [30, 30], [-10, 30]], crosses: false },
    { name: "exact corner", points: [[-10, 10], [10, -10], [-10, -10]], crosses: false },
    { name: "diagonal crossing", points: [[-10, 20], [20, -10], [-10, -10]], crosses: true },
    { name: "right boundary", points: [[20, -10], [30, -10], [30, 30], [20, 30]], crosses: false },
    { name: "disjoint axis intervals", points: [[10, -25], [30, 5], [30, -25]], crosses: false },
    { name: "extension before start", points: [[30, 30], [50, 50], [45, 30]], crosses: false },
    { name: "extension beyond end", points: [[-30, -30], [-5, -5], [-40, -5]], crosses: false },
  ] as const)("checks every polygon segment for an interior outline crossing at the $name", async ({ points, crosses }) => {
    const { canvasContourCrossesOutline } = await import("../src/workflow-canvas-viewport.ts");
    const [first, ...rest] = points;
    const outline = { left: 0, top: 0, right: 20, bottom: 20 };

    expect(canvasContourCrossesOutline([{ x: first[0], y: first[1] }, ...rest.map(([x, y]) => ({ x, y }))], outline))
      .toBe(crosses);
  });

  it("measures content-box inset percentages relative to the scaled content edges", () => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      padding: 3px 5px 7px 11px; transform: scale(2, 3); transform-origin: top left;
      overflow: visible; clip-path: inset(10% 20% 25% 5%) content-box;`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";

    expect(effectiveCanvasClip(map)).toEqual({ left: 162, top: 134, right: 342, bottom: 309.5 });
  });

  it("measures padding-box inset percentages from the padding edge with nonzero padding", () => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      padding: 3px 5px 7px 11px; transform: scale(2, 3); transform-origin: top left;
      overflow: visible; clip-path: inset(10% 20% 25% 5%) padding-box;`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";

    expect(effectiveCanvasClip(map)).toEqual({ left: 141.6, top: 128, right: 345.6, bottom: 323 });
  });

  it("preserves the real overflow clip of an inline SVG viewport", () => {
    const host = document.createElement("div");
    host.style.cssText = "position: absolute; left: 120px; top: 80px;";
    const pane = document.createElementNS(svg, "svg");
    pane.style.cssText = "display: inline; vertical-align: top; width: 200px; height: 150px; overflow: hidden;";
    const map = document.createElementNS(svg, "svg");
    map.setAttribute("width", "400");
    map.setAttribute("height", "300");
    const face = document.createElementNS(svg, "rect");
    face.setAttribute("width", "400");
    face.setAttribute("height", "300");
    map.append(face);
    pane.append(map);
    host.append(pane);
    document.body.append(host);

    expect(getComputedStyle(pane).display).toBe("inline");
    expect(effectiveCanvasClip(map)).toEqual({ left: 120, top: 80, right: 320, bottom: 230 });
  });

  it("intersects a rectangular border-box inset with a real overflow clip at the client edge", () => {
    const { map, pane } = viewportFixture(120, 90);
    pane.style.cssText += `box-sizing: content-box; border: solid transparent; border-width: 6px 8px 8px 4px;
      transform: scale(2, 3); transform-origin: top left; clip-path: inset(0 0 15px 6px);`;
    map.style.cssText += "left: -20px; top: -15px; width: 220px; height: 180px;";

    expect(effectiveCanvasClip(map)).toEqual({ left: 132, top: 98, right: 368, bottom: 347 });
  });

  it("avoids a layout read for an ancestor that cannot clip either axis", () => {
    const { map, pane } = viewportFixture(250, 170);
    pane.style.overflow = "visible";
    const readBounds = vi.spyOn(pane, "getBoundingClientRect");

    try {
      expect(effectiveCanvasClip(map)).toEqual({ left: 120, top: 80, right: 520, bottom: 380 });
      expect(readBounds).not.toHaveBeenCalled();
    } finally {
      readBounds.mockRestore();
    }
  });

  it("reports an empty finite clip when the enclosing pane collapses along both axes", () => {
    const { map, pane } = viewportFixture(0, 0);
    pane.style.transform = "scale(2, 3)";
    pane.style.transformOrigin = "top left";

    expect(effectiveCanvasClip(map)).toEqual({ left: 120, top: 80, right: 120, bottom: 80 });
  });

  it("keeps a collapsed overflow pane with a zero inset finite", () => {
    const { map, pane } = viewportFixture(0, 0);
    pane.style.clipPath = "inset(0)";

    expect(effectiveCanvasClip(map)).toEqual({ left: 120, top: 80, right: 120, bottom: 80 });
  });

  it("includes boundary-equal focus bounds and rejects clipping or zero area on either axis", () => {
    const clip = { left: 12, top: 18, right: 112, bottom: 98 };

    expect(isInsideCanvasClip(clip, clip)).toBe(true);
    expect(isInsideCanvasClip(clip, { ...clip, left: 11 })).toBe(false);
    expect(isInsideCanvasClip(clip, { ...clip, right: 113 })).toBe(false);
    expect(isInsideCanvasClip(clip, { ...clip, top: 17 })).toBe(false);
    expect(isInsideCanvasClip(clip, { ...clip, bottom: 99 })).toBe(false);
    expect(isInsideCanvasClip(clip, { ...clip, left: clip.right })).toBe(false);
    expect(isInsideCanvasClip(clip, { ...clip, top: clip.bottom })).toBe(false);
  });

  it("treats intersecting controls as overlapping and touching sides as separate in both orders", () => {
    const action = { left: 20, top: 30, right: 60, bottom: 70 };
    const beside = { left: 60, top: 40, right: 80, bottom: 60 };
    const below = { left: 30, top: 70, right: 50, bottom: 90 };

    expect(canvasBoundsOverlap(action, { ...beside, left: 59 })).toBe(true);
    expect(canvasBoundsOverlap(action, beside)).toBe(false);
    expect(canvasBoundsOverlap(beside, action)).toBe(false);
    expect(canvasBoundsOverlap(action, { ...below, top: 69 })).toBe(true);
    expect(canvasBoundsOverlap(action, below)).toBe(false);
    expect(canvasBoundsOverlap(below, action)).toBe(false);
  });

  it("keeps the original Fit bounds when the panel is absent, disjoint or merely touching", () => {
    const available = { left: 20, top: 30, right: 180, bottom: 140 };
    const touching = { left: 180, top: 70, right: 220, bottom: 110 };

    expect(canvasFitRooms(available)).toEqual([available]);
    expect(canvasFitRooms(available, touching)).toEqual([available]);
    expect(canvasFitRooms(available, { ...touching, left: 195 })).toEqual([available]);
  });

  it("orders candidate Fit bounds after the original for a partially overlapping panel", () => {
    const available = { left: 20, top: 30, right: 180, bottom: 140 };
    const panel = { left: 125, top: 5, right: 165, bottom: 59 };

    expect(canvasFitRooms(available, panel)).toEqual([
      available,
      { ...available, top: 59 },
      { ...available, right: 125 },
      { ...available, left: 165 },
      { ...available, bottom: 5 },
    ]);
  });

  it("expands each side of a native action by the scaled sum of its focus tokens", () => {
    const { action, map } = viewportFixture(250, 170);
    map.setAttribute("viewBox", "0 0 200 100");

    expect(canvasActionBounds(action, null)).toEqual({ left: 335, top: 345, right: 425, bottom: 445 });
    expect(canvasActionBounds(action, map.getScreenCTM())).toEqual({ left: 330, top: 335, right: 430, bottom: 455 });
  });

  it("retains a finite host view and projects both axes with the same positive fractional scale", () => {
    const zoomedOut = { ...view, scale: 0.5 };

    expect(canvasViewport(zoomedOut)).toEqual(zoomedOut);
    expect(canvasViewportPoint({ x: 40, y: -24 }, zoomedOut)).toEqual({ x: 57, y: -35 });
  });

  it.each([
    { ...view, x: Infinity },
    { ...view, y: NaN },
    { ...view, scale: Infinity },
    { ...view, scale: 0 },
    { ...view, scale: -1 },
  ])("uses the identity viewport when a host supplies an invalid view %o", (invalid) => {
    expect(canvasViewport(invalid)).toEqual({ x: 0, y: 0, scale: 1 });
  });

  it.each([
    ["a visible portion that fits", 250, 170, { x: -30.5, y: -85.5, scale: 2.5 }],
    ["a portion that fits exactly including the focus outline", 100, 80, { x: -68, y: -108, scale: 2.5 }],
    ["a portion too narrow for the focus outline", 90, 170, { x: 7, y: -53, scale: 2.5 }],
    ["a portion too short for the focus outline", 250, 70, { x: 7, y: -53, scale: 2.5 }],
  ] as const)("proposes the exact graph translation for %s", (_label, width, height, expected) => {
    const { action, map } = viewportFixture(width, height);

    expect(canvasRevealViewport(view, map, action)).toEqual(expected);
  });

  it("includes each bounded cross-section cell and contact of a translated diagonal edge", async () => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");
    const outline = { left: 0, top: 0, right: 6, bottom: 4 };
    const sections = canvasClipSections(outline, {
      bounds: { left: 10, top: 20, right: 30, bottom: 40 },
      contours: [[{ x: 10, y: 20 }, { x: 30, y: 20 }, { x: 10, y: 40 }]],
      ellipses: [],
    });
    if (sections === undefined) throw new Error("The clip bounds can fit the outline");

    // The two contact lines are x + y = 45 and x + y = 55. Their cuts divide both axes.
    expect(new Set(sections.rows(19))).toEqual(new Set([22, 24, 26, 31, 36, 37, 38]));
    expect(new Set(sections.columns())).toEqual(new Set([13, 15, 17, 20, 23, 25, 27]));
  });

  it("includes each vertex contact and the closing edge of an oblique polygon", async () => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");
    const sections = canvasClipSections({ left: 0, top: 0, right: 6, bottom: 4 }, {
      bounds: { left: 0, top: 0, right: 50, bottom: 50 },
      contours: [[{ x: 10, y: 10 }, { x: 42, y: 14 }, { x: 24, y: 44 }]],
      ellipses: [],
    });
    if (sections === undefined) throw new Error("The clip bounds can fit the outline");

    // The contacts 4x - 32y = -356 and 30x + 18y = 1386 cross at x = 37944 / 1032.
    expect([...sections.columns()]).toEqual(expect.arrayContaining([7, 13, 39, 45, 21, 27, 37944 / 1032]));
    expect([...sections.rows(23)]).toEqual(expect.arrayContaining([8, 12, 16, 42, 46, 226 / 7]));
  });

  it("retains a single outline center when both clip dimensions are an exact fit", async () => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");
    const sections = canvasClipSections({ left: 0, top: 0, right: 6, bottom: 4 }, {
      bounds: { left: 10, top: 20, right: 16, bottom: 24 }, contours: [], ellipses: [],
    });
    if (sections === undefined) throw new Error("The clip bounds fit the outline exactly");

    expect([...sections.columns()]).toEqual([13]);
    expect([...sections.rows(13)]).toEqual([22]);
  });

  it.each([
    ["width", { left: 10, top: 20, right: 15, bottom: 40 }],
    ["height", { left: 10, top: 20, right: 30, bottom: 23 }],
  ] as const)("has no cross-section when the outline exceeds the clip %s", async (_axis, bounds) => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");

    expect(canvasClipSections({ left: 0, top: 0, right: 6, bottom: 4 }, { bounds, contours: [], ellipses: [] })).toBeUndefined();
  });

  it("clamps the ellipse center into the rectangular domain and bounds curved row intervals", async () => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");
    const sections = canvasClipSections({ left: 0, top: 0, right: 6, bottom: 4 }, {
      bounds: { left: 8, top: 23, right: 17, bottom: 42 },
      contours: [],
      ellipses: [{ x: 10, y: 20, radiusX: 16, radiusY: 10 }],
    });
    if (sections === undefined) throw new Error("The ellipse admits an outline in the rectangular domain");

    expect(sections.centers).toEqual([{ x: 11, y: 25 }]);
    // At x = 13, the farthest horizontal corner is 6 pixels from the center.
    // The vertical reach before accounting for the outline is 10 * sqrt(1 - (6 / 16)^2).
    const rows = [...sections.rows(13)];
    expect(rows).toHaveLength(3);
    expect(Math.min(...rows)).toBe(25);
    expect(Math.max(...rows)).toBeCloseTo(27.2702481089, 9);
    expect([...sections.rows(25)]).toEqual([]);
  });

  it("keeps the common row of two ellipse sections that meet at their outline boundaries", async () => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");
    const sections = canvasClipSections({ left: 0, top: 0, right: 4, bottom: 2 }, {
      bounds: { left: 0, top: 0, right: 30, bottom: 35 },
      contours: [],
      ellipses: [
        { x: 10, y: 10, radiusX: 10, radiusY: 10 },
        { x: 18, y: 24, radiusX: 10, radiusY: 10 },
      ],
    });
    if (sections === undefined) throw new Error("The outline can reach the intersection column");

    expect([...sections.rows(13)]).toEqual([]);
    expect([...sections.rows(14)]).toEqual([17]);
    expect([...sections.rows(15)]).toEqual([]);
    expect([...sections.columns()]).toContain(14);
  });

  it("limits columns by the farthest corner when the ellipse center is below the map", async () => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");
    const sections = canvasClipSections({ left: 0, top: 0, right: 4, bottom: 2 }, {
      bounds: { left: 0, top: 10, right: 35, bottom: 20 },
      contours: [],
      ellipses: [{ x: 28, y: 26, radiusX: 20, radiusY: 10 }],
    });
    if (sections === undefined) throw new Error("The outline fits the top of the ellipse");

    expect(sections.centers).toEqual([{ x: 28, y: 19 }]);
    // At y = 19, the farthest corner is 8 pixels vertically from the center.
    // The horizontal reach for its center is 20 * 0.6 - 2 = 10.
    expect([...sections.columns()].sort((a, b) => a - b)).toEqual([expect.closeTo(18, 10), 23, 28, 30.5, 33]);
  });

  it("rejects a rectangular domain beyond the farthest reachable rows of an ellipse", async () => {
    const { canvasClipSections } = await import("../src/workflow-canvas-viewport.ts");
    const sections = canvasClipSections({ left: 0, top: 0, right: 4, bottom: 2 }, {
      bounds: { left: 2, top: 23, right: 30, bottom: 35 },
      contours: [],
      ellipses: [{ x: 10, y: 10, radiusX: 16, radiusY: 14 }],
    });

    expect(sections).toBeUndefined();
  });

  it("declines a reveal while the SVG has no CSS box", () => {
    const { action, map } = viewportFixture(250, 170);
    map.style.display = "none";

    expect(canvasRevealViewport(view, map, action)).toBeNull();
  });

  it("declines a reveal when the rendering transform cannot be inverted", () => {
    const { action, map } = viewportFixture(250, 170);
    map.style.transform = "scaleX(0)";
    map.style.transformOrigin = "top left";

    expect(() => canvasRevealViewport(view, map, action), "a singular host transform must never throw").not.toThrow();
    expect(canvasRevealViewport(view, map, action)).toBeNull();
  });

  it("declines a reveal when a host focus token overflows the transformed outline", () => {
    const { action, map } = viewportFixture(250, 170);
    map.setAttribute("viewBox", "0 0 200 300");
    action.style.setProperty("--ocelle-focus-width", "1e308px");

    expect(canvasRevealViewport(view, map, action)).toBeNull();
  });
});

type WorkflowCanvas = HTMLElementTagNameMap["ocelle-workflow-canvas"];

async function refreshGeometry(canvas: WorkflowCanvas): Promise<void> {
  canvas.requestUpdate();
  await canvas.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await canvas.updateComplete;
}

async function customPaneFixture(transform = "none") {
  const { inProcessDriver } = await import("./in-process.ts");
  await import("../src/ocelle-workflow-canvas.ts");
  await inProcessDriver().mount("");

  const host = document.createElement("section");
  host.id = "viewport-clip-host";
  const root = host.attachShadow({ mode: "open" });
  const outer = document.createElement("div");
  outer.style.cssText = "position: absolute; left: 98px; top: 63px; width: 720px; height: 420px;";
  const pane = document.createElement("div");
  pane.part.add("clip-pane");
  pane.style.cssText = `position: relative; width: 720px; height: 420px; transform-origin: top left; transform: ${transform};`;
  const canvas = document.createElement("ocelle-workflow-canvas");
  canvas.style.cssText = "display: block; width: 100%; height: 100%;";
  canvas.graph = {
    nodes: ["target", "peer", "lower"].map((id) => ({ id, label: id, kind: "Step", accountableRole: "Owner", outcomes: [] })),
    connections: [],
  };
  canvas.layout = [{ nodeId: "target", x: 45, y: 33 }, { nodeId: "peer", x: 388, y: 33 }, { nodeId: "lower", x: 45, y: 184 }];
  pane.append(canvas);
  outer.append(pane);
  root.append(outer);
  document.body.append(host);
  await refreshGeometry(canvas);
  const map = canvas.shadowRoot?.querySelector("svg.map");
  const rendered = [...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []];
  const nodeWithId = (id: string) => rendered.find((node) => node.nodeId === id);
  const nodes = ["target", "peer", "lower"].map(nodeWithId);
  if (!(map instanceof SVGSVGElement) || nodes.some((node) => node == null)) throw new Error("The canvas renders three positioned native actions");

  const outline = (id: string): CanvasBounds => {
    const button = nodeWithId(id)?.shadowRoot?.querySelector("button");
    if (button == null) throw new Error(`Canvas action missing for ${id}`);
    return canvasActionBounds(button, map.getScreenCTM());
  };
  const inert = () => nodes.map((node) => node?.parentElement?.inert);
  expect(inert(), "all three positioned actions are available before applying the custom clip").toEqual([false, false, false]);
  return { canvas, root, outer, pane, map, outline, inert };
}

type CustomPane = Awaited<ReturnType<typeof customPaneFixture>>;

function localOutline(pane: HTMLElement, outline: CanvasBounds) {
  const frame = pane.getBoundingClientRect();
  const x = pane.offsetWidth / frame.width;
  const y = pane.offsetHeight / frame.height;
  return {
    left: (outline.left - frame.left) * x,
    top: (outline.top - frame.top) * y,
    right: (outline.right - frame.left) * x,
    bottom: (outline.bottom - frame.top) * y,
  };
}

function paintedPoints({ root, pane }: CustomPane, points: readonly (readonly [number, number])[]): boolean[] {
  const witness = document.createElement("div");
  witness.style.cssText = "position: absolute; inset: 0; z-index: 10; pointer-events: auto;";
  pane.append(witness);
  const { left, top, width, height } = pane.getBoundingClientRect();
  try {
    return points.map(([x, y]) => root.elementFromPoint(left + x * width / pane.offsetWidth, top + y * height / pane.offsetHeight) === witness);
  } finally {
    witness.remove();
  }
}

function corners({ left, top, right, bottom }: CanvasBounds): readonly (readonly [number, number])[] {
  return [[left + 1, top + 1], [right - 1, top + 1], [right - 1, bottom - 1], [left + 1, bottom - 1]];
}

function outerPath(pane: HTMLElement): string {
  return `M 0 0 H ${String(pane.offsetWidth)} V ${String(pane.offsetHeight)} H 0 Z`;
}

function innerHole(outline: CanvasBounds): { readonly path: string; readonly inside: readonly [number, number] } {
  const x = outline.left + (outline.right - outline.left) / 3;
  const y = outline.top + (outline.bottom - outline.top) / 3;
  return { path: `M ${String(x - 4)} ${String(y - 4)} h 8 v 8 h -8 Z`, inside: [x, y] };
}

let svgClipRule: CSSStyleSheet | undefined;

async function applyLocalSvg(fixture: CustomPane, units: "userSpaceOnUse" | "objectBoundingBox", paths: readonly string[]): Promise<void> {
  const definitions = document.createElementNS(svg, "svg");
  definitions.style.cssText = "position: absolute; width: 0; height: 0;";
  const clip = document.createElementNS(svg, "clipPath");
  clip.id = "viewport-local-clip";
  clip.setAttribute("clipPathUnits", units);
  for (const d of paths) {
    const path = document.createElementNS(svg, "path");
    path.setAttribute("d", d);
    clip.append(path);
  }
  definitions.append(clip);
  fixture.root.append(definitions);
  const rule = new CSSStyleSheet();
  rule.replaceSync("#viewport-clip-host::part(clip-pane) { clip-path: url(#viewport-local-clip); }");
  svgClipRule = rule;
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, rule];
  await refreshGeometry(fixture.canvas);
}

afterEach(() => {
  if (svgClipRule === undefined) return;
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== svgClipRule);
  svgClipRule = undefined;
});

describe("custom clip input before browser serialization", () => {
  it.each([
    ["cubic", "M58 77 C49 175 184 123 168 108 L65 99 Z", 58, 77, false],
    ["rotated arc", "M110 55 A70 50 35 0 1 223 153 L185 99 Z", 110, 55, true],
    ["wide quadratic", "M227 188 Q133 184 133 86 L93 221 Z", 227, 188, false],
    ["narrow quadratic", "M67 121 Q40 57 79 162 L108 244 Z", 67, 121, false],
  ] as const)("distinguishes an inner %s hole from a redundant contour by winding", async (_name, inner, x, y, clockwise) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    // The outline straddles the starting vertex. Reversing only the outer loop
    // should exchange a hole with a redundant edge under nonzero fill.
    const outline = { left: left + x - 8, top: top + y - 8, right: left + x + 8, bottom: top + y + 8 };
    for (const [outer, filled] of [["M0 0H300V300H0Z", clockwise], ["M0 0V300H300V0Z", !clockwise]] as const) {
      pane.style.clipPath = `path("${outer} ${inner}")`;
      const samples: boolean[] = [];
      for (let u = outline.left; u <= outline.right; u++) {
        for (let v = outline.top; v <= outline.bottom; v++) {
          samples.push(pane.contains(document.elementFromPoint(u, v)));
        }
      }
      expect(samples).toContain(true);
      expect(samples.every(Boolean)).toBe(filled);
      const clip = canvasClipping(map);
      expect(clip.hasCustomClip).toBe(true);
      expect(clip.containsCustomOutline(outline)).toBe(filled);
    }
  });

  it.each([
    ["circle", { cx: "80", cy: "80", r: "0" }],
    ["ellipse", { cx: "80", cy: "80", rx: "30", ry: "0" }],
    ["ellipse", { cx: "80", cy: "80", rx: "0", ry: "30" }],
    ["rect", { width: "0", height: "120" }],
    ["rect", { width: "120", height: "0" }],
    ["polygon", {}],
    ["path", {}],
  ] as const)("distinguishes empty %s geometry from an unsupported definition (case %#)", async (tag, attributes) => {
    const { readCanvasCustomClip } = await import("../src/workflow-canvas-custom-clip.ts");
    const { pane, map } = viewportFixture(400, 300);
    const definition = document.createElementNS(svg, "clipPath");
    definition.id = "empty-clip";
    const geometry = document.createElementNS(svg, tag);
    for (const [key, value] of Object.entries(attributes)) geometry.setAttribute(key, value);
    definition.append(geometry);
    map.append(definition);
    const border = pane.getBoundingClientRect();
    const { left, top } = border;
    const box = { left: left + 70, top: top + 70, right: left + 90, bottom: top + 90 };
    const read = () => readCanvasCustomClip(pane, 'url("#empty-clip")', border, { x: 1, y: 1 }, () => border);
    expect(pane.contains(document.elementFromPoint(left + 80, top + 80))).toBe(true);
    pane.style.clipPath = "url(#empty-clip)";
    expect(pane.contains(document.elementFromPoint(left + 80, top + 80))).toBe(false);
    const empty = read();
    expect(empty.kind).toBe("shape");
    expect(empty.inputs).toContain(geometry);
    expect(empty.contains(box)).toBe(false);
    geometry.replaceWith(document.createElementNS(svg, "g"));
    const unsupported = read();
    expect(unsupported.kind).toBe("unverified");
    expect(unsupported.contains(box)).toBe(false);
  });

  // Chromium expands relative commands and rewrites quoting in computed style.
  // Compare the exact input accepted by the clip reader with a rendered host.
  it.each([
    ["implicit relative lines", "m30 40 120 0 0 120 -120 0z"],
    ["horizontal and vertical steps", "m30,40 h120 v120 h-120z"],
    ["relative move after closure", "M260 200 h30 v40 h-30 z m-230 -160 h120 v120 h-120z"],
    ["signed exponents and fractions", "M+3.0e1 .4E+2 L15e1 4E1 150.0 16e1 30 1.6e2Z"],
    ["negative exponent and adjacent signs", "M300e-1+40 L150+40 150+160 30+160Z"],
    ["repeated separators", "M30,  40\tH150\nV160\rH30 Z"],
  ] as const)("agrees with the browser on %s", async (_name, data) => {
    const { readCanvasCustomClip } = await import("../src/workflow-canvas-custom-clip.ts");
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const border = pane.getBoundingClientRect();
    const path = `path("${data}")`;
    // Literal line breaks are allowed in SVG data but CSS strings require escaping.
    pane.style.clipPath = path.replace(/[\r\n]/g, " ");
    const { left, top } = border;
    const boxes = [20, 40, 140, 160].map((x) => ({
      left: left + x - 3, top: top + 105, right: left + x + 3, bottom: top + 115,
    }));
    const wanted = [false, true, true, false];
    expect(boxes.map((box) => corners(box).every(([x, y]) => pane.contains(document.elementFromPoint(x, y)))))
      .toEqual(wanted);
    const clip = readCanvasCustomClip(pane, path, border, { x: 1, y: 1 }, () => border);
    expect(clip.kind).toBe("shape");
    expect(boxes.map((box) => clip.contains(box))).toEqual(wanted);
    const measured = canvasClipping(map);
    expect(boxes.map((box) => measured.containsCustomOutline(box))).toEqual(wanted);
  });

  it.each([
    'path("H120 V120 H0 Z")',
    'path("M10 10 H120 V120 H10 Z 10 20")',
    'path("M10 10 H120 V120 H10 Z X10 20")',
    'path("M10 10 H120 V120 H10 Z M10")',
    'path("M10 10 H120 V120 H10 Z M180 60 A20 20 0 2 1 220 60 Z")',
    'path("M10 10 H120 V120 H10 Z") padding-box border-box',
    'border-box path("M10 10 H120 V120 H10 Z") padding-box',
    'path("M10 10 H120 V120 H10 Z") trailing',
    'url("#bad%XX")',
    'url(#bad id)',
    'url(#)',
    'url("#shape") trailing',
  ])("withholds the complete shape on malformed input %s", async (input) => {
    const { readCanvasCustomClip } = await import("../src/workflow-canvas-custom-clip.ts");
    const { pane } = viewportFixture(400, 300);
    const border = pane.getBoundingClientRect();
    const { left, top } = border;
    const clip = readCanvasCustomClip(pane, input, border, { x: 1, y: 1 }, () => border);
    expect(clip.kind).toBe("unverified");
    expect(clip.references).toEqual([]);
    expect(clip.contains({ left: left + 40, top: top + 40, right: left + 60, bottom: top + 60 })).toBe(false);
  });

  it.each(["url(#clip%20one)", "url('#clip%20one')", 'url("#clip%20one")'])(
    "keeps the decoded missing reference in the host tree for %s",
    async (input) => {
      const { readCanvasCustomClip } = await import("../src/workflow-canvas-custom-clip.ts");
      const { pane } = viewportFixture(400, 300);
      const border = pane.getBoundingClientRect();
      const read = () => readCanvasCustomClip(pane, input, border, { x: 1, y: 1 }, () => border);
      const missing = read();
      expect(missing.kind).toBe("unapplied");
      expect(missing.references).toHaveLength(1);
      expect(missing.references[0]?.root).toBe(document);
      expect(missing.references[0]?.id).toBe("clip one");
      pane.remove();
      expect(read().kind).toBe("unverified");
      expect(read().references).toEqual([]);
    },
  );
});

describe("CSS path outlines in the rendered viewport", () => {
  it.each([
    ["rotated long arc", "M100 155 A105 65 30 1 1 235 175 Z", 240, 130, 100, 30],
    ["same arc in reverse", "M235 175 A105 65 30 1 0 100 155 Z", 70, 80, 270, 160],
    ["radii expanded to span the chord", "M52 138 A35 22 -25 0 1 248 138 V255 H52 Z", 180, 70, 110, 70],
    ["zero horizontal radius", "M30 30 A0 50 25 0 1 280 160 V270 H30 Z", 40, 50, 230, 80],
    ["zero vertical radius", "M30 30 A80 0 0 0 1 280 160 V270 H30 Z", 40, 50, 230, 80],
    ["coincident arc endpoints", "M30 30 A40 20 60 1 1 30 30 H270 V270 H30 Z", 40, 40, 280, 40],
    ["scientific coordinates", "M2e-9 40.5 H260.25 V250.5 H2e-9 Z", 10, 50, 10, 30],
    ["first implicit close", "M30 60 H130 V240 H30 M170 60 H270 V240 H170", 40, 70, 150, 70],
    ["last implicit close", "M30 60 H130 V240 H30 M170 60 H270 V240 H170", 180, 70, 150, 70],
  ] as const)("matches native hit testing for %s", async (_name, data, x, y, outsideX, outsideY) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    const at = (u: number, v: number) => ({
      left: left + u - 2, right: left + u + 2, top: top + v - 2, bottom: top + v + 2,
    });
    const outlines = [at(x, y), at(outsideX, outsideY)];
    const painted = () => outlines.map((box) => corners(box).map(([px, py]) => pane.contains(document.elementFromPoint(px, py))));
    const visible = [true, true, true, true];
    expect(painted()).toEqual([visible, visible]);
    pane.style.clipPath = `path("${data}")`;
    expect(painted()).toEqual([visible, [false, false, false, false]]);
    const clip = canvasClipping(map);
    expect(clip.hasCustomClip).toBe(true);
    expect(outlines.map((box) => clip.containsCustomOutline(box))).toEqual([true, false]);
  });

  it("admits the final allowed path segment and rejects additional segments even when the paint is unchanged", async () => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    const outline = { left: left + 40, right: left + 60, top: top + 40, bottom: top + 60 };
    const proofs = [125, 126].map((count) => {
      // Each horizontal step is one edge. The remaining three sides include the closing edge.
      pane.style.clipPath = `path("M10 10 ${"h2 ".repeat(count)}V200 H10 Z")`;
      expect(corners(outline).map(([x, y]) => pane.contains(document.elementFromPoint(x, y))))
        .toEqual([true, true, true, true]);
      const clip = canvasClipping(map);
      expect(clip.hasCustomClip).toBe(true);
      return clip.containsCustomOutline(outline);
    });
    expect(proofs).toEqual([true, false]);
  });

  it.each([
    ["quadratic minimum", "M400 200 Q500 -100 600 200", 50, false],
    ["cubic with a linear derivative", "M400 200 C440 0 560 0 600 200", 50, false],
    ["asymmetric cubic", "M400 200 C430 -180 540 170 600 200", 25, false],
    ["descending turn", "M400 160 C460 400 550 -240 600 130", 10, false],
    ["separated double turn", "M400 160 C460 -180 550 420 600 130", 20, true],
    ["long rotated arc", "M400 160 A120 95 30 1 1 600 150", 10, false],
  ] as const)("distinguishes a remote strip across a %s from a clear strip", async (_name, curve, y, clear) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    const outline = { left: left + 58, top: top + 58, right: left + 62, bottom: top + 62 };
    // Only the remote contour and the horizontal strip can intersect.
    // The square around the visible outline stays fixed in every frame.
    const proofs = [-200, y, 240].map((height) => {
      pane.style.clipPath = `path("M20 20H120V120H20Z ${curve} V380 H400 Z M280 ${String(height)} h420 v2 H280 Z")`;
      expect(pane.contains(document.elementFromPoint(left + 60, top + 60))).toBe(true);
      const clip = canvasClipping(map);
      expect(clip.hasCustomClip).toBe(true);
      return clip.containsCustomOutline(outline);
    });
    expect(proofs).toEqual([true, clear, false]);
  });

  it.each([
    ["straight continuation", "l-77 -21 L500 350 L500 280", true],
    ["concave return", "l80 0 L500 350 L540 269", true],
    ["crossing return", "l80 0 L500 350 L521 123", false],
    ["closing retrace from the left", "l-21 77 L500 350 L500 120", false],
    ["closing retrace from the right", "l80 0 L500 350 L500 120", false],
  ] as const)("checks the entire second contour for a %s", async (_name, sides, simple) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    pane.style.clipPath = `path("M20 20 H120 V120 H20 Z M500 200 ${sides} Z")`;
    expect(pane.contains(document.elementFromPoint(left + 60, top + 60))).toBe(true);
    const clip = canvasClipping(map);
    expect(clip.hasCustomClip).toBe(true);
    expect(clip.containsCustomOutline({ left: left + 58, top: top + 58, right: left + 62, bottom: top + 62 }))
      .toBe(simple);
  });

  it("keeps the contour comparison bounded even with fewer than 128 commands", async () => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    // Every quadratic adds two monotone pieces. The second contour alone needs
    // more than 12,000 pair comparisons at 80 curves and fewer than 4,000 at 40.
    const proofs = [40, 80].map((count) => {
      pane.style.clipPath = `path("M20 20 H120 V120 H20 Z M400 100 ${"q5 -20 10 0 ".repeat(count)} V240 H400 Z")`;
      expect(pane.contains(document.elementFromPoint(left + 60, top + 60))).toBe(true);
      const clip = canvasClipping(map);
      expect(clip.hasCustomClip).toBe(true);
      return clip.containsCustomOutline({ left: left + 58, top: top + 58, right: left + 62, bottom: top + 62 });
    });
    expect(proofs).toEqual([true, false]);
  });

  it("checks the serialized path budget before accepting a visible square", async () => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    // Moves without drawing leave the outline and segment count unchanged.
    const outcomes = [12345, 123456].map((coordinate) => {
      const moves = "M0 0 ".repeat(1994);
      pane.style.clipPath = `path("${moves}M${String(coordinate)} 0 M20 20 H120 V120 H20 Z")`;
      const serialized = getComputedStyle(pane).clipPath;
      expect(serialized).toMatch(/^path\("/);
      expect(pane.contains(document.elementFromPoint(left + 60, top + 60))).toBe(true);
      const proof = canvasClipping(map).containsCustomOutline({ left: left + 50, top: top + 50, right: left + 70, bottom: top + 70 });
      return [serialized.length - 'path("")'.length, proof];
    });
    expect(outcomes).toEqual([[12_000, true], [12_001, false]]);
  });

  it.each([
    ["unused coordinate", "M9000000 0", "M10000000 0"],
    ["narrow triangle", "M0 0 H0.001 V0.001 Z", "M0 0 H0.0001 V0.0001 Z"],
    ["long nearly flat triangle", "M0 0 H9000000 V0.00001 Z", "M0 0 H9000000 V0.0000005 Z"],
  ] as const)("withholds proof outside the numerical bounds for a %s", async (_name, admitted, rejected) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { pane, map } = viewportFixture(400, 300);
    const { left, top } = pane.getBoundingClientRect();
    const proofs = [admitted, rejected].map((extra) => {
      pane.style.clipPath = `path("${extra} M20 20 H120 V120 H20 Z")`;
      expect(pane.contains(document.elementFromPoint(left + 60, top + 60))).toBe(true);
      const clip = canvasClipping(map);
      expect(clip.hasCustomClip).toBe(true);
      return clip.containsCustomOutline({ left: left + 50, top: top + 50, right: left + 70, bottom: top + 70 });
    });
    expect(proofs).toEqual([true, false]);
  });
});

describe("custom host outline geometry", () => {
  it.each(["quadratic", "nonconvex"] as const)("rejects a %s notch although four corners and the center still paint", async (kind) => {
    const fixture = await customPaneFixture();
    const { pane, map, outline, canvas, inert } = fixture;
    const frame = outline("target");
    const box = localOutline(pane, frame);
    const x = box.left + (box.right - box.left) / 4;
    const bottom = (box.top + box.bottom) / 2;
    const notch = kind === "quadratic" ? `Q ${String(x)} ${String(2 * bottom)} ${String(x + 7)} 0` : `L ${String(x)} ${String(bottom)} L ${String(x + 7)} 0`;
    const width = pane.offsetWidth;
    pane.style.clipPath = `path("M 0 0 H ${String(x - 7)} ${notch} H ${String(width)} V ${String(pane.offsetHeight)} H 0 Z")`;
    await refreshGeometry(canvas);

    const center = [(box.left + box.right) / 2, bottom] as const;
    const insideNotch = [x, box.top + (bottom - box.top) / 2] as const;
    expect(paintedPoints(fixture, [...corners(box), center, insideNotch])).toEqual([true, true, true, true, true, false]);
    expect(outline("target")).toEqual(frame);
    expect(isInsideCanvasClip(effectiveCanvasClip(map), frame), "the rectangular measurement alone admits the same target").toBe(true);
    expect(inert(), "only the original target crosses the custom boundary").toEqual([true, false, false]);
  });

  it("distinguishes an enclosed evenodd hole from the same-winding nonzero fill", async () => {
    const fixture = await customPaneFixture();
    const { pane, outline, canvas, inert } = fixture;
    const box = localOutline(pane, outline("target"));
    const { path, inside } = innerHole(box);
    const points = [...corners(box), [(box.left + box.right) / 2, (box.top + box.bottom) / 2] as const, inside];
    const results = [];
    for (const rule of ["evenodd", "nonzero"]) {
      pane.style.clipPath = `path(${rule}, "${outerPath(pane)} ${path}")`;
      await refreshGeometry(canvas);
      results.push({ hits: paintedPoints(fixture, points), inactive: inert() });
    }
    expect(results).toEqual([
      { hits: [true, true, true, true, true, false], inactive: [true, false, false] },
      { hits: [true, true, true, true, true, true], inactive: [false, false, false] },
    ]);
  });

  it.each(["userSpaceOnUse", "objectBoundingBox"] as const)("maps a supported local SVG %s clip through translation and unequal positive scales", async (units) => {
    const fixture = await customPaneFixture("translate(29px, 17px) scale(1.25, 0.75)");
    const { pane, outline, inert } = fixture;
    const target = localOutline(pane, outline("target"));
    const peer = localOutline(pane, outline("peer"));
    const width = units === "objectBoundingBox" ? pane.offsetWidth : 1;
    const height = units === "objectBoundingBox" ? pane.offsetHeight : 1;
    const path = `M ${String((target.left - 4) / width)} ${String((target.top - 4) / height)} H ${String((target.right + 4) / width)}
      V ${String((target.bottom + 4) / height)} H ${String((target.left - 4) / width)} Z`;
    await applyLocalSvg(fixture, units, [path]);

    expect(paintedPoints(fixture, [...corners(target), ...corners(peer)])).toEqual([true, true, true, true, false, false, false, false]);
    expect(inert(), "the native outline and Chromium paint agree after mapping the local SVG units").toEqual([false, true, true]);
  });

  it("keeps an action unavailable under a resolved empty path", async () => {
    const fixture = await customPaneFixture();
    const { pane, outline, canvas, inert } = fixture;
    const box = localOutline(pane, outline("target"));
    pane.style.clipPath = 'path("M 0 0 Z")';
    await refreshGeometry(canvas);

    expect(getComputedStyle(pane).clipPath).toMatch(/^path\(/);
    expect(paintedPoints(fixture, corners(box))).toEqual([false, false, false, false]);
    expect(inert()).toEqual([true, true, true]);
  });

  it("withholds native eligibility for an applied SVG silhouette made of separate child paths", async () => {
    const fixture = await customPaneFixture();
    const { pane, outline, inert } = fixture;
    const target = localOutline(pane, outline("target"));
    const peer = localOutline(pane, outline("peer"));
    const boxPath = (box: CanvasBounds): string => `M ${String(box.left - 4)} ${String(box.top - 4)} H ${String(box.right + 4)} V ${String(box.bottom + 4)} H ${String(box.left - 4)} Z`;
    await applyLocalSvg(fixture, "userSpaceOnUse", [boxPath(target), boxPath(peer)]);

    expect(paintedPoints(fixture, [...corners(target), ...corners(peer)])).toEqual([true, true, true, true, true, true, true, true]);
    expect(inert(), "painted corners do not establish a supported effective SVG silhouette").toEqual([true, true, true]);
  });

  it("keeps a curve tangent to one outline unverified while admitting a distant outline under the same clip", async () => {
    const fixture = await customPaneFixture();
    const { pane, outline, canvas, inert } = fixture;
    const box = localOutline(pane, outline("target"));
    const x = box.left + 12;
    const y = box.top - 1;
    // The quadratic reaches the top edge at t = 1/3. Its control bounds straddle that edge under bounded bisection.
    pane.style.clipPath = `path("M 0 0 H ${String(x)} V ${String(y)} Q ${String(x + 18)} ${String(y + 3)} ${String(x + 36)} ${String(y - 3)}
      L ${String(x + 36)} 0 H ${String(pane.offsetWidth)} V ${String(pane.offsetHeight)} H 0 Z")`.replaceAll("\n", " ");
    await refreshGeometry(canvas);

    const outside = [x + 12, box.top - 0.25] as const;
    const inside = [x + 12, box.top + 0.25] as const;
    expect(paintedPoints(fixture, [...corners(box), outside, inside, ...corners(localOutline(pane, outline("peer")))]))
      .toEqual([true, true, true, true, false, true, true, true, true, true]);
    expect(inert(), "the unsettled boundary proof is specific to the first outline").toEqual([true, false, false]);
  });

  it("admits a simple diagonal clip but withholds proof when a second contour crosses itself", async () => {
    const fixture = await customPaneFixture();
    const { pane, canvas, outline, inert } = fixture;
    const frame = outline("target");
    const box = localOutline(pane, frame);
    const centerX = (box.left + box.right) / 2;
    const centerY = (box.top + box.bottom) / 2;
    const across = (box.right - box.left + box.bottom - box.top) / 4 + 8;
    const along = 2 * across;
    const point = (u: number, v: number) => [centerX + u - v, centerY + u + v] as const;
    const contour = (points: readonly (readonly [number, number])[]) =>
      `M ${points.map((pair) => pair.join(" ")).join(" L ")} Z`;
    // Opposite edges overlap in both axis projections but do not touch.
    const main = contour([point(-along, -across), point(along, -across), point(along, across), point(-along, across)]);
    const x = centerX + along + across + 18;
    const y = centerY - 18;
    const a = [x, y] as const;
    const b = [x + 36, y] as const;
    const c = [x + 36, y + 36] as const;
    const d = [x, y + 36] as const;
    const samples = [...corners(box), [centerX, centerY] as const];
    const nativeEligibility: boolean[] = [];

    for (const extra of [contour([a, b, c, d]), contour([a, c, b, d])]) {
      pane.style.clipPath = `path("${main} ${extra}")`;
      await refreshGeometry(canvas);

      expect(getComputedStyle(pane).clipPath).toMatch(/^path\(/);
      expect(paintedPoints(fixture, samples), "the far contour does not change browser paint at the target")
        .toEqual([true, true, true, true, true]);
      expect(outline("target")).toEqual(frame);
      nativeEligibility.push(inert()[0] === false);
    }

    expect(nativeEligibility, "a self-crossing effective silhouette cannot prove native eligibility")
      .toEqual([true, false]);
  });

  it("admits a simple curved contour but withholds proof when its distant boundaries cross", async () => {
    const fixture = await customPaneFixture();
    const { pane, canvas, outline, inert } = fixture;
    const frame = outline("target");
    const box = localOutline(pane, frame);
    const x = pane.offsetWidth + 32;
    const points = [...corners(box), [(box.left + box.right) / 2, (box.top + box.bottom) / 2] as const];
    const supported: boolean[] = [];

    for (const crossing of [false, true]) {
      // Both curves are monotone and their endpoint boxes overlap. The second curve's
      // center control either preserves a 16px gap or reverses the order at the midpoint.
      const bend = crossing ? 84 : 148;
      const second = `M ${String(x)} 32 Q ${String(x + 80)} 132 ${String(x + 160)} 192 L ${String(x + 160)} 208 Q ${String(x + 80)} ${String(bend)} ${String(x)} 48 Z`;
      pane.style.clipPath = `path("${outerPath(pane)} ${second}")`;
      await refreshGeometry(canvas);

      expect(getComputedStyle(pane).clipPath).toMatch(/^path\(/);
      expect(paintedPoints(fixture, points), "the separate contour leaves browser paint at the target intact")
        .toEqual([true, true, true, true, true]);
      expect(outline("target")).toEqual(frame);
      supported.push(inert()[0] === false);
    }

    expect(supported, "the native action requires a simple curved silhouette").toEqual([true, false]);
  });

  it("withholds eligibility when a contour retraces its opening or closing edge", async () => {
    const fixture = await customPaneFixture();
    const { pane, canvas, outline, inert } = fixture;
    const frame = outline("target");
    const box = localOutline(pane, frame);
    const x = pane.offsetWidth - 80;
    const y = pane.offsetHeight - 80;
    const primary = `M ${String(box.left - 8)} ${String(box.top - 8)} H ${String(box.right + 8)} V ${String(box.bottom + 8)} H ${String(box.left - 8)} Z`;
    const a = `${String(x)} ${String(y)}`;
    const b = `${String(x + 25)} ${String(y)}`;
    const c = `${String(x + 25)} ${String(y + 20)}`;
    const d = `${String(x + 50)} ${String(y + 20)}`;
    const e = `${String(x + 50)} ${String(y)}`;
    const path = (points: readonly string[]) => `M ${points.join(" L ")} Z`;
    const samples = [...corners(box), [x + 37, y + 10] as const, [x + 10, y + 10] as const];
    const supported: boolean[] = [];

    expect(box.right + 8).toBeLessThan(x);
    // Both retraces describe the same filled rectangle. Only the starting point differs.
    for (const extra of [path([b, c, d, e]), path([e, a, b, c, d]), path([a, b, c, d, e])]) {
      pane.style.clipPath = `path("${primary} ${extra}")`;
      await refreshGeometry(canvas);

      expect(getComputedStyle(pane).clipPath).toMatch(/^path\(/);
      expect(paintedPoints(fixture, samples), "the CSS path fills the same two visible regions in every case")
        .toEqual([true, true, true, true, true, false]);
      expect(outline("target")).toEqual(frame);
      supported.push(inert()[0] === false);
    }

    expect(supported, "neither position of the retraced edge proves native eligibility").toEqual([true, false, false]);
  });

  it("composes a custom interior hole with the existing polygon pane", async () => {
    const fixture = await customPaneFixture();
    const { outer, pane, outline, canvas, inert } = fixture;
    const target = localOutline(pane, outline("target"));
    const peer = localOutline(pane, outline("peer"));
    const edge = (target.right + peer.left) / 2;
    outer.style.clipPath = `polygon(0 0, ${String(edge)}px 0, ${String(edge)}px 100%, 0 100%)`;
    await refreshGeometry(canvas);
    expect(inert(), "the polygon on its own excludes only the right-hand action").toEqual([false, true, false]);

    const { path, inside } = innerHole(target);
    pane.style.clipPath = `path(evenodd, "${outerPath(pane)} ${path}")`;
    await refreshGeometry(canvas);
    expect(paintedPoints(fixture, [...corners(target), inside, ...corners(peer)]))
      .toEqual([true, true, true, true, false, false, false, false, false]);
    expect(inert(), "each pane excludes its own action and the action clear of both stays available").toEqual([true, true, false]);
  });
});

async function rectangularPaneFixture() {
  const { canvas, pane, map, inert } = await customPaneFixture();
  const action = (id: string) => {
    const node = [...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].find((item) => item.nodeId === id);
    const button = node?.shadowRoot?.querySelector("button");
    if (button == null) throw new Error(`The rectangular fixture needs the ${id} action`);
    return button;
  };
  const target = action("target");
  const peer = action("peer");
  canvas.style.width = `${String(canvas.offsetWidth)}px`;
  const peerBox = peer.getBoundingClientRect();
  const edge = peerBox.left + peerBox.width * 0.75;
  pane.style.width = `${String(edge - pane.getBoundingClientRect().left)}px`;
  pane.style.overflow = "hidden";
  await refreshGeometry(canvas);

  const measure = () => {
    const frame = pane.getBoundingClientRect();
    const left = frame.left + pane.clientLeft;
    const top = frame.top + pane.clientTop;
    const clip = { left, top, right: left + pane.clientWidth, bottom: top + pane.clientHeight };
    const read = (button: HTMLButtonElement) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      const style = getComputedStyle(button);
      const outset = Number.parseFloat(style.getPropertyValue("--ocelle-focus-width"))
        + Number.parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
      const outline = { left: left - outset, top: top - outset, right: right + outset, bottom: bottom + outset };
      return {
        bounds: { left, top, right, bottom },
        outline,
        intersection: {
          left: Math.max(left, clip.left), top: Math.max(top, clip.top),
          right: Math.min(right, clip.right), bottom: Math.min(bottom, clip.bottom),
        },
      };
    };
    return { clip, target: read(target), peer: read(peer), liveClip: effectiveCanvasClip(map) };
  };
  return { canvas, pane, inert, measure };
}

describe("rectangular host effects on workflow actions", () => {
  it.each(["grayscale(1)", "opacity(1)"])("keeps the fully contained native action available through %s", async (filter) => {
    const { canvas, pane, inert, measure } = await rectangularPaneFixture();
    const before = measure();
    expect(getComputedStyle(pane).filter).toBe("none");
    expect(before.target.intersection).toEqual(before.target.bounds);
    expect(before.target.outline.left).toBeLessThan(before.target.bounds.left);
    expect(isInsideCanvasClip(before.liveClip, before.target.outline), "the original full outline fits the live rectangular clip").toBe(true);
    expect(before.peer.intersection.right).toBeLessThan(before.peer.bounds.right);
    expect(before.peer.intersection.right).toBeGreaterThan(before.peer.bounds.left);
    expect(inert().slice(0, 2), "the ordinary rectangular pane admits only the full action").toEqual([false, true]);

    pane.style.filter = filter;
    await refreshGeometry(canvas);

    const after = measure();
    expect(getComputedStyle(pane).filter).toBe(filter);
    expect(after).toEqual(before);
    expect(isInsideCanvasClip(after.liveClip, after.target.outline), "the same full outline fits the live filtered clip").toBe(true);
    expect(inert().slice(0, 2), "the verified rectangle admits the original action and excludes its clipped peer").toEqual([false, true]);
  });

  it.each([
    ["filter", "opacity(0)"],
    ["filter", "blur(1px)"],
    ["mask-image", "linear-gradient(to right, black 50%, transparent 50%)"],
  ] as const)("withholds native eligibility under applied %s %s", async (property, effect) => {
    const { canvas, pane, inert, measure } = await rectangularPaneFixture();
    const before = measure();
    expect(getComputedStyle(pane).getPropertyValue(property)).toBe("none");
    expect(inert().slice(0, 2)).toEqual([false, true]);

    pane.style.setProperty(property, effect);
    await refreshGeometry(canvas);

    const applied = getComputedStyle(pane).getPropertyValue(property);
    expect(property === "mask-image" ? applied.startsWith("linear-gradient(") : applied === effect).toBe(true);
    expect(measure()).toEqual(before);
    expect(inert().slice(0, 2), "an applied effect without paint proof cannot admit the action").toEqual([true, true]);
  });
});

it("keeps a full outline inside a local SVG rounded rect while rejecting a corner-cut peer", async () => {
  const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
  const fixture = await customPaneFixture();
  const { canvas, root, pane, map, outline, inert } = fixture;
  const actionIds = ["target", "peer", "lower"];
  const screenOutlines = actionIds.map(outline);
  const [target, peer, lower] = screenOutlines.map((box) => localOutline(pane, box));
  if (target === undefined || peer === undefined || lower === undefined) throw new Error("Missing the three native outlines");

  const rx = 48;
  const ry = 24;
  const left = Math.min(target.left, lower.left) - rx - 8;
  const top = peer.top - 4;
  const right = peer.right + 4;
  const bottom = Math.max(peer.bottom, lower.bottom) + ry + 8;
  const rect = document.createElementNS(svg, "rect");
  for (const [attribute, value] of Object.entries({ x: left, y: top, width: right - left, height: bottom - top, rx, ry })) {
    rect.setAttribute(attribute, String(value));
  }
  await applyLocalSvg(fixture, "userSpaceOnUse", []);
  const clip = root.getElementById("viewport-local-clip");
  if (!(clip instanceof SVGClipPathElement)) throw new Error("Missing the local SVG clip definition");
  clip.append(rect);
  await refreshGeometry(canvas);

  const vertices = (box: CanvasBounds): readonly (readonly [number, number])[] => [
    [box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom],
  ];
  // This rounded rectangle is convex, so all four vertices establish containment of the complete outline.
  const inside = ([x, y]: readonly [number, number]): boolean => {
    const centerX = Math.max(left + rx, Math.min(x, right - rx));
    const centerY = Math.max(top + ry, Math.min(y, bottom - ry));
    return ((x - centerX) / rx) ** 2 + ((y - centerY) / ry) ** 2 <= 1;
  };
  expect([rect.isConnected, rect.getRootNode() === root, rect.parentNode === clip]).toEqual([true, true, true]);
  const computed = getComputedStyle(rect);
  expect([computed.getPropertyValue("rx"), computed.getPropertyValue("ry")]).toEqual(["48px", "24px"]);
  expect([target, peer, lower].map((box) => vertices(box).map(inside)))
    .toEqual([[true, true, true, true], [true, false, true, true], [true, true, true, true]]);
  expect(paintedPoints(fixture, [...corners(target), ...corners(peer), ...corners(lower)]))
    .toEqual([true, true, true, true, true, false, true, true, true, true, true, true]);

  const measured = canvasClipping(map);
  expect(actionIds.map(outline)).toEqual(screenOutlines);
  expect(measured.customClipInputs).toContain(rect);
  expect(screenOutlines.map((box) => measured.containsCustomOutline(box)),
    "the measured clip removes only the outline that crosses the actual rounded SVG corner").toEqual([true, false, true]);
  expect(inert()).toEqual([false, true, false]);
});

it.each([{ rx: 0, ry: 24 }, { rx: 48, ry: 0 }])(
  "admits full native outlines in a local SVG rect with rx=$rx and ry=$ry",
  async ({ rx, ry }) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const fixture = await customPaneFixture();
    const { canvas, root, pane, map, outline, inert } = fixture;
    const actionIds = ["target", "peer", "lower"];
    const screenOutlines = actionIds.map(outline);
    const [target, peer, lower] = screenOutlines.map((box) => localOutline(pane, box));
    if (target === undefined || peer === undefined || lower === undefined) throw new Error("Missing the three native outlines");

    // Retain the rounded-control fixture's rectangle and vary only the radii.
    const left = Math.min(target.left, lower.left) - 48 - 8;
    const top = peer.top - 4;
    const right = peer.right + 4;
    const bottom = Math.max(peer.bottom, lower.bottom) + 24 + 8;
    const boxes = [target, peer, lower];
    expect(boxes.map((box) => box.left > left && box.top > top && box.right < right && box.bottom < bottom))
      .toEqual([true, true, true]);

    const inside = boxes.flatMap(corners);
    const outside = [right + 3, (peer.top + peer.bottom) / 2] as const;
    expect(paintedPoints(fixture, [...inside, outside]), "all samples hit the pane before clipping")
      .toEqual([...inside.map(() => true), true]);

    const rect = document.createElementNS(svg, "rect");
    for (const [attribute, value] of Object.entries({ x: left, y: top, width: right - left, height: bottom - top, rx, ry })) {
      rect.setAttribute(attribute, String(value));
    }
    await applyLocalSvg(fixture, "userSpaceOnUse", []);
    const clip = root.getElementById("viewport-local-clip");
    if (!(clip instanceof SVGClipPathElement)) throw new Error("Missing the local SVG clip definition");
    clip.append(rect);
    await refreshGeometry(canvas);

    expect([rect.isConnected, rect.getRootNode() === root, rect.parentNode === clip]).toEqual([true, true, true]);
    const computed = getComputedStyle(rect);
    expect([computed.getPropertyValue("rx"), computed.getPropertyValue("ry")])
      .toEqual([`${String(rx)}px`, `${String(ry)}px`]);
    expect(paintedPoints(fixture, [...inside, outside]), "the square corner hits and the exterior sample stays clipped")
      .toEqual([...inside.map(() => true), false]);

    const measured = canvasClipping(map);
    expect(actionIds.map(outline)).toEqual(screenOutlines);
    expect(measured.customClipInputs).toContain(rect);
    expect(screenOutlines.map((box) => measured.containsCustomOutline(box))).toEqual([true, true, true]);
    expect(inert()).toEqual([false, false, false]);
  },
);

it.each([{ radiusAxis: "rx", autoAxis: "ry" }, { radiusAxis: "ry", autoAxis: "rx" }] as const)(
  "uses the specified SVG rectangle $radiusAxis for the automatic $autoAxis",
  async ({ radiusAxis, autoAxis }) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const fixture = await customPaneFixture();
    const { canvas, root, pane, map, outline, inert } = fixture;
    const actionIds = ["target", "peer", "lower"];
    const screenOutlines = actionIds.map(outline);
    const [target, peer, lower] = screenOutlines.map((box) => localOutline(pane, box));
    if (target === undefined || peer === undefined || lower === undefined) throw new Error("Missing the three native outlines");

    const radius = 32;
    const right = peer.right + 4;
    const top = peer.top - 4;
    const left = Math.min(target.left - radius - 8, lower.left - radius - 8, right - 2 * radius - 8);
    const bottom = Math.max(target.bottom, peer.bottom, lower.bottom, top + radius) + radius + 8;
    const samples = [target, peer, lower].flatMap(corners);
    expect(paintedPoints(fixture, samples), "the pane owns all samples before clipping")
      .toEqual([true, true, true, true, true, true, true, true, true, true, true, true]);

    const rect = document.createElementNS(svg, "rect");
    for (const [attribute, value] of Object.entries({ x: left, y: top, width: right - left, height: bottom - top })) {
      rect.setAttribute(attribute, String(value));
    }
    rect.setAttribute(radiusAxis, String(radius));
    await applyLocalSvg(fixture, "userSpaceOnUse", []);
    const clip = root.getElementById("viewport-local-clip");
    if (!(clip instanceof SVGClipPathElement)) throw new Error("Missing the local SVG clip definition");
    clip.append(rect);
    await refreshGeometry(canvas);

    expect(rect.getAttribute(autoAxis)).toBeNull();
    const computed = getComputedStyle(rect);
    expect([computed.getPropertyValue(radiusAxis), computed.getPropertyValue(autoAxis)])
      .toEqual(["32px", "auto"]);
    expect(paintedPoints(fixture, samples), "native clipping cuts just the peer's near corner")
      .toEqual([true, true, true, true, true, false, true, true, true, true, true, true]);

    const measured = canvasClipping(map);
    expect(actionIds.map(outline)).toEqual(screenOutlines);
    expect(measured.customClipInputs).toContain(rect);
    expect(screenOutlines.map((box) => measured.containsCustomOutline(box)),
      "the measured clip uses the native automatic radius and rejects only the crossing outline")
      .toEqual([true, false, true]);
    expect(inert()).toEqual([false, true, false]);
  },
);

it.each([{ axis: "rx", dimension: "width" }, { axis: "ry", dimension: "height" }] as const)(
  "clamps an oversized $axis to half the SVG rectangle $dimension",
  async ({ axis }) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const fixture = await customPaneFixture();
    const { canvas, root, pane, map } = fixture;
    const transpose = axis === "ry";
    const point = (x: number, y: number): readonly [number, number] => transpose ? [80 + y, 70 + x] : [80 + x, 70 + y];
    const box = (left: number, top: number, right: number, bottom: number): CanvasBounds => {
      const [x0, y0] = point(left, top);
      const [x1, y1] = point(right, bottom);
      return { left: x0, top: y0, right: x1, bottom: y1 };
    };

    // The oversized 180px radius is used as 120px on the 240px axis. The other radius stays 32px.
    // The first outline is inside that curve, near where letting the radius exceed 120px moves the edge.
    const inside = box(49, 8, 55, 12);
    const crossing = box(22, 8, 46, 12);
    const samples = [
      point(49, 8), point(55, 8), point(55, 12), point(49, 12),
      point(22, 8), point(46, 8), point(46, 12), point(22, 12),
    ];
    expect(paintedPoints(fixture, samples), "the pane owns both outlines before clipping")
      .toEqual([true, true, true, true, true, true, true, true]);

    const rect = document.createElementNS(svg, "rect");
    const width = transpose ? 160 : 240;
    const height = transpose ? 240 : 160;
    const rx = transpose ? 32 : 180;
    const ry = transpose ? 180 : 32;
    for (const [attribute, value] of Object.entries({ x: 80, y: 70, width, height, rx, ry })) {
      rect.setAttribute(attribute, String(value));
    }
    await applyLocalSvg(fixture, "userSpaceOnUse", []);
    const clip = root.getElementById("viewport-local-clip");
    if (!(clip instanceof SVGClipPathElement)) throw new Error("Missing the local SVG clip definition");
    clip.append(rect);
    await refreshGeometry(canvas);

    const computed = getComputedStyle(rect);
    expect([computed.width, computed.height, computed.getPropertyValue("rx"), computed.getPropertyValue("ry")])
      .toEqual([width, height, rx, ry].map((value) => `${String(value)}px`));
    expect(paintedPoints(fixture, samples), "the native radius clamp keeps the full inside outline and cuts the crossing one")
      .toEqual([true, true, true, true, false, true, true, false]);

    const frame = pane.getBoundingClientRect();
    const scaleX = frame.width / pane.offsetWidth;
    const scaleY = frame.height / pane.offsetHeight;
    const screen = (value: CanvasBounds): CanvasBounds => ({
      left: frame.left + value.left * scaleX,
      top: frame.top + value.top * scaleY,
      right: frame.left + value.right * scaleX,
      bottom: frame.top + value.bottom * scaleY,
    });
    const measured = canvasClipping(map);
    expect(measured.customClipInputs).toContain(rect);
    expect([inside, crossing].map((value) => measured.containsCustomOutline(screen(value))),
      "the measured clip uses the native radius cap for both complete outlines").toEqual([true, false]);
  },
);

it("matches native SVG ellipse paint for a contained outline and an exterior outline", async () => {
  const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
  const fixture = await customPaneFixture();
  const { canvas, root, pane, map } = fixture;
  const cx = 180;
  const cy = 140;
  const rx = 72;
  const ry = 40;
  const outlines = [
    { left: cx - 8, top: cy - 6, right: cx + 8, bottom: cy + 6 },
    { left: cx + rx + 12, top: cy - 6, right: cx + rx + 28, bottom: cy + 6 },
  ];
  const samples = outlines.map(({ left, top, right, bottom }) =>
    [[left, top], [right, top], [right, bottom], [left, bottom]] as const);
  const painted = [true, true, true, true];
  expect(samples.map((points) => paintedPoints(fixture, points)), "the unclipped pane paints both outlines")
    .toEqual([painted, painted]);

  const ellipse = document.createElementNS(svg, "ellipse");
  for (const [attribute, value] of Object.entries({ cx, cy, rx, ry })) {
    ellipse.setAttribute(attribute, String(value));
  }
  await applyLocalSvg(fixture, "userSpaceOnUse", []);
  const clip = root.getElementById("viewport-local-clip");
  if (!(clip instanceof SVGClipPathElement)) throw new Error("Missing the local SVG clip definition");
  clip.append(ellipse);
  await refreshGeometry(canvas);

  const computed = getComputedStyle(ellipse);
  expect(["cx", "cy", "rx", "ry"].map((property) => computed.getPropertyValue(property)))
    .toEqual([cx, cy, rx, ry].map((value) => `${String(value)}px`));
  const nativeHits = samples.map((points) => paintedPoints(fixture, points));
  expect(nativeHits, "the native ellipse paints only the center outline")
    .toEqual([painted, [false, false, false, false]]);

  const frame = pane.getBoundingClientRect();
  const scaleX = frame.width / pane.offsetWidth;
  const scaleY = frame.height / pane.offsetHeight;
  const measured = canvasClipping(map);
  expect(measured.customClipInputs).toContain(ellipse);
  const measuredInside = outlines.map(({ left, top, right, bottom }) => measured.containsCustomOutline({
    left: frame.left + left * scaleX,
    top: frame.top + top * scaleY,
    right: frame.left + right * scaleX,
    bottom: frame.top + bottom * scaleY,
  }));
  expect(measuredInside, "measured ellipse containment agrees with native paint")
    .toEqual(nativeHits.map((hits) => hits.every(Boolean)));
});

async function localShapeFixture() {
  const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
  const fixture = await customPaneFixture();
  const { root, pane, map, canvas } = fixture;
  await applyLocalSvg(fixture, "userSpaceOnUse", []);
  const clip = root.getElementById("viewport-local-clip");
  if (!(clip instanceof SVGClipPathElement)) throw new Error("Missing the local SVG clip definition");

  const measure = async (shape: SVGElement, centers: readonly (readonly [number, number])[]) => {
    clip.replaceChildren(shape);
    await refreshGeometry(canvas);
    const measured = canvasClipping(map);
    expect(measured.customClipInputs).toContain(shape);
    const frame = pane.getBoundingClientRect();
    const paint = paintedPoints(fixture, centers);
    const contained = centers.map(([x, y]) => measured.containsCustomOutline({
      left: frame.left + x - 2, right: frame.left + x + 2,
      top: frame.top + y - 2, bottom: frame.top + y + 2,
    }));
    return { paint, contained };
  };
  return { clip, measure, fixture };
}

describe("local SVG clip geometry", () => {
  it("cuts all four corner outlines when a square-edged SVG clip becomes rounded", async () => {
    const { measure } = await localShapeFixture();
    const rect = document.createElementNS(svg, "rect");
    rect.setAttribute("x", "36");
    rect.setAttribute("y", "24");
    rect.setAttribute("width", "288");
    rect.setAttribute("height", "192");
    // Reflect the same 10px by 7px inset across each axis. All four probes
    // start inside the box, but outside the quarter ellipses once rounded.
    const probes = [[46, 31], [314, 31], [314, 209], [46, 209], [180, 120]] as const;
    const full = [true, true, true, true, true];
    expect(await measure(rect, probes)).toEqual({ paint: full, contained: full });

    rect.setAttribute("rx", "60");
    rect.setAttribute("ry", "40");
    const rounded = await measure(rect, probes);
    expect(rounded.paint).toEqual([false, false, false, false, true]);
    expect(rounded.contained).toEqual([false, false, false, false, true]);
  });

  it.each(["circle", "polygon", "polyline"] as const)(
    "maps a transformed %s and its clip in the same order as the browser", async (kind) => {
      const { clip, measure } = await localShapeFixture();
      const shape = document.createElementNS(svg, kind);
      if (kind === "circle") {
        shape.setAttribute("cx", "50");
        shape.setAttribute("cy", "50");
        shape.setAttribute("r", "30");
      } else {
        shape.setAttribute("points", "20,50 50,20 80,50 50,80");
      }
      shape.setAttribute("transform", "scale(2)");
      clip.setAttribute("transform", "translate(80 40)");
      // The mapped center is (180, 140). The diagonal sample is inside the circle
      // but outside the diamond, including the implicit closing edge of the polyline.
      const expected = [true, true, kind === "circle", false, false];
      const result = await measure(shape, [[180, 140], [128, 140], [144, 176], [250, 140], [180, 70]]);
      expect(result.paint).toEqual(expected);
      expect(result.contained).toEqual(expected);
    },
  );

  it.each([
    ["smooth cubic", "C 120 60 160 40 180 100 S 240 140 260 100"],
    ["smooth quadratic", "Q 140 20 180 100 T 260 100"],
    ["opposing semicircles", "A 20 20 0 0 1 180 100 A 20 20 0 0 0 260 100"],
  ] as const)("follows both sides of a %s boundary", async (_, commands) => {
    const { measure } = await localShapeFixture();
    const shape = document.createElementNS(svg, "path");
    shape.setAttribute("d", `M 100 100 ${commands} V 260 H 100 Z`);
    // At x=140 the crest is above y=80. At x=220 the trough lies between
    // y=130 and y=150. The arc diameters force both radii to expand to 40.
    const result = await measure(shape, [[140, 80], [220, 130], [220, 150], [140, 40]]);
    expect(result.paint).toEqual([true, false, true, false]);
    expect(result.contained).toEqual([true, false, true, false]);
  });

  it.each(["rx", "ry"])("withholds proof for an unresolved percentage %s", async (axis) => {
    const { measure } = await localShapeFixture();
    const rect = document.createElementNS(svg, "rect");
    rect.setAttribute("width", "300");
    rect.setAttribute("height", "200");
    rect.setAttribute("rx", "16");
    rect.setAttribute("ry", "16");
    const center = [[150, 100]] as const;
    expect(await measure(rect, center)).toEqual({ paint: [true], contained: [true] });
    rect.setAttribute(axis, "10%");
    expect(await measure(rect, center)).toEqual({ paint: [true], contained: [false] });
    expect(getComputedStyle(rect).getPropertyValue(axis)).toBe("10%");
  });

  it("withholds outline proof for unsupported paint and transform changes at each definition site", async () => {
    const { clip, measure, fixture } = await localShapeFixture();
    const definitions = clip.ownerSVGElement;
    if (definitions === null) throw new Error("Missing the SVG definition owner");
    const shape = document.createElementNS(svg, "path");
    shape.setAttribute("d", outerPath(fixture.pane));
    const center = [[180, 140]] as const;
    expect(await measure(shape, center)).toEqual({ paint: [true], contained: [true] });
    for (const [element, css] of [
      [shape, "visibility: hidden"], [shape, "display: none"], [shape, "filter: grayscale(1)"],
      [shape, "transform: translateX(2px); transform-box: fill-box"],
      [shape, "transform: scale(1.1); transform-origin: 1px 2px"],
      [shape, "transform: scale(0)"], [shape, "translate: 1px"], [shape, "zoom: 2"],
      [clip, "opacity: 0.5"], [clip, "clip-path: inset(1px)"],
      [definitions, "opacity: 0.5"], [definitions, "transform: translateX(2px)"],
      [definitions, "rotate: 1deg"], [definitions, "clip-path: inset(1px)"],
    ] as const) {
      const previous = element.style.cssText;
      element.style.cssText += `;${css};`;
      expect((await measure(shape, center)).contained, `${element.localName} with ${css}`).toEqual([false]);
      element.style.cssText = previous;
    }
    expect(await measure(shape, center)).toEqual({ paint: [true], contained: [true] });
  });
});

describe("local SVG clip verification", () => {
  it("maps the center and both circular arcs through a shear", async () => {
    const { measure } = await localShapeFixture();
    const circle = document.createElementNS(svg, "circle");
    circle.setAttribute("cx", "60.25");
    circle.setAttribute("cy", "120");
    circle.setAttribute("r", "60");
    circle.setAttribute("transform", "matrix(1 0 1 1 0 0)");
    // At y=160 the horizontal chord is centered on x=220.25 with half-width sqrt(2000).
    expect(await measure(circle, [[180, 120], [250, 160], [140, 160]])).toEqual({
      paint: [true, true, false], contained: [true, true, false],
    });
  });

  it("admits an invertible transform with unequal diagonal and off-diagonal products", async () => {
    const { measure } = await localShapeFixture();
    const rect = document.createElementNS(svg, "rect");
    rect.setAttribute("width", "100");
    rect.setAttribute("height", "100");
    rect.setAttribute("transform", "matrix(1 1 .5 2 0 0)");
    expect(await measure(rect, [[75, 150], [75, 30]])).toEqual({ paint: [true, false], contained: [true, false] });
  });

  it("withholds the entire proof when one remote contour reaches the screen coordinate limit", async () => {
    const { measure, fixture } = await localShapeFixture();
    const path = document.createElementNS(svg, "path");
    // Keep path coordinates short enough for Chromium's computed d serialization.
    const shift = 100 - fixture.pane.getBoundingClientRect().left;
    path.setAttribute("transform", `translate(${String(shift)} 0) scale(100 2)`);
    const right = 99_999;
    const primary = "M 0 0 H 160 V 100 H 0 Z";
    const probe = [[150, 100]] as const;
    for (const inset of [1, 0]) {
      path.setAttribute("d", `${primary} M 400 10 H ${String(right - inset)} V 50 H 400 Z`);
      expect(await measure(path, probe), `inset ${String(inset)}`).toEqual({ paint: [true], contained: [inset === 1] });
    }
  });

  it("counts a repeated closing vertex against the SVG polygon point budget", async () => {
    const { measure } = await localShapeFixture();
    const polygon = document.createElementNS(svg, "polygon");
    const points = Array.from({ length: 128 }, (_, index) => {
      const angle = index * Math.PI / 64;
      return [180 + 100 * Math.cos(angle), 120 + 100 * Math.sin(angle)].join(",");
    });
    polygon.setAttribute("points", points.join(" "));
    const probe = [[180, 120]] as const;
    expect(await measure(polygon, probe)).toEqual({ paint: [true], contained: [true] });
    polygon.setAttribute("points", [...points, "280,120"].join(" "));
    expect(await measure(polygon, probe)).toEqual({ paint: [true], contained: [false] });
  });

  it("rejects an ambiguous fragment until only one local definition remains", async () => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { clip, fixture } = await localShapeFixture();
    const path = document.createElementNS(svg, "path");
    path.setAttribute("d", outerPath(fixture.pane));
    clip.append(path);
    const duplicate = document.createElementNS(svg, "clipPath");
    duplicate.id = clip.id;
    clip.after(duplicate);
    const outline = fixture.outline("target");
    const ambiguous = canvasClipping(fixture.map);
    expect(ambiguous.customClipReferences.map(({ id }) => id)).toEqual([clip.id]);
    expect(ambiguous.containsCustomOutline(outline)).toBe(false);
    duplicate.remove();
    expect(canvasClipping(fixture.map).containsCustomOutline(outline)).toBe(true);
  });

  it("admits a definition under a translucent HTML wrapper with an unused transform origin", async () => {
    const { clip, measure, fixture } = await localShapeFixture();
    const wrapper = document.createElement("div");
    wrapper.style.opacity = "0.5";
    fixture.root.append(wrapper);
    const definitions = clip.ownerSVGElement;
    if (definitions === null) throw new Error("Missing the SVG definition owner");
    wrapper.append(definitions);
    const path = document.createElementNS(svg, "path");
    path.style.transformOrigin = "10px 20px";
    path.setAttribute("d", outerPath(fixture.pane));
    expect(await measure(path, [[180, 120]])).toEqual({ paint: [true], contained: [true] });
  });

  it("declines unsupported units and 3D transforms even when the projection covers the outline", async () => {
    const { clip, measure, fixture } = await localShapeFixture();
    const path = document.createElementNS(svg, "path");
    path.setAttribute("d", outerPath(fixture.pane));
    const probe = [[180, 120]] as const;
    clip.setAttribute("clipPathUnits", "viewport");
    expect((await measure(path, probe)).contained).toEqual([false]);
    clip.removeAttribute("clipPathUnits");
    path.style.transform = "translateZ(1px)";
    expect((await measure(path, probe)).contained).toEqual([false]);
    path.style.transform = "none";
    expect(await measure(path, probe)).toEqual({ paint: [true], contained: [true] });
  });

  it.each(["opacity: 0", "content-visibility: hidden"])("requires a visible canvas ancestor under %s", async (css) => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { map, pane } = viewportFixture(400, 300);
    expect(canvasClipping(map).hasCustomClip).toBe(false);
    pane.style.cssText += css;
    expect(canvasClipping(map).hasCustomClip).toBe(true);
  });

  it("declines animated clip units that disagree with the authored coordinates", async () => {
    const { clip, measure, fixture } = await localShapeFixture();
    const path = document.createElementNS(svg, "path");
    path.setAttribute("d", outerPath(fixture.pane));
    const animation = document.createElementNS(svg, "set");
    animation.setAttribute("href", `#${clip.id}`);
    animation.setAttribute("attributeName", "clipPathUnits");
    animation.setAttribute("to", "objectBoundingBox");
    clip.after(animation);
    const result = await measure(path, [[180, 120]]);
    expect(clip.clipPathUnits.animVal).not.toBe(clip.clipPathUnits.baseVal);
    expect(result.contained).toEqual([false]);
  });

  it("requires SVG geometry even when an HTML namesake has the same path data", async () => {
    const { canvasClipping } = await import("../src/workflow-canvas-viewport.ts");
    const { clip, fixture } = await localShapeFixture();
    const path = document.createElement("path");
    path.style.display = "block";
    path.style.setProperty("d", `path("${outerPath(fixture.pane)}")`);
    clip.append(path);
    expect(getComputedStyle(path).getPropertyValue("d")).toMatch(/^path/);
    expect(canvasClipping(fixture.map).containsCustomOutline(fixture.outline("target"))).toBe(false);
  });

  it("withholds proof for an undecodable secondary reference", async () => {
    const { measure, fixture } = await localShapeFixture();
    const shape = document.createElementNS(svg, "path");
    shape.setAttribute("d", outerPath(fixture.pane));
    shape.setAttribute("clip-path", "url(#%FF)");
    const probe = [[180, 120]] as const;
    expect((await measure(shape, probe)).contained).toEqual([false]);
    shape.removeAttribute("clip-path");
    expect((await measure(shape, probe)).contained).toEqual([true]);
  });

  it("withholds proof for empty SVG geometry and unsupported text", async () => {
    const { measure } = await localShapeFixture();
    const probe = [[180, 120]] as const;
    const rect = document.createElementNS(svg, "rect");
    rect.setAttribute("width", "0");
    rect.setAttribute("height", "200");
    const ellipse = document.createElementNS(svg, "ellipse");
    ellipse.setAttribute("cx", "180");
    ellipse.setAttribute("cy", "120");
    ellipse.setAttribute("rx", "100");
    ellipse.setAttribute("ry", "0");
    for (const shape of [rect, ellipse, document.createElementNS(svg, "path"), document.createElementNS(svg, "polygon")]) {
      expect(await measure(shape, probe), `empty ${shape.localName}`).toEqual({ paint: [false], contained: [false] });
    }
    const label = document.createElementNS(svg, "text");
    label.textContent = "Step";
    expect((await measure(label, probe)).contained).toEqual([false]);
  });

  it.each(["rx", "ry"])("keeps square corners when only %s is zero", async (axis) => {
    const { measure } = await localShapeFixture();
    const rect = document.createElementNS(svg, "rect");
    rect.setAttribute("width", "300");
    rect.setAttribute("height", "200");
    rect.setAttribute("rx", "50");
    rect.setAttribute("ry", "50");
    rect.setAttribute(axis, "0");
    expect(await measure(rect, [[6, 6], [150, 100]])).toEqual({ paint: [true, true], contained: [true, true] });
  });

  it("does not read an exponent suffix as an ordinary pixel length", async () => {
    const { measure } = await localShapeFixture();
    const rect = document.createElementNS(svg, "rect");
    rect.setAttribute("width", "300");
    rect.setAttribute("height", "200");
    rect.setAttribute("x", "1e-8");
    expect(await measure(rect, [[150, 100]])).toEqual({ paint: [true], contained: [false] });
    expect(getComputedStyle(rect).getPropertyValue("x")).toMatch(/e-\d+px$/);
  });
});
