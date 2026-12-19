import { afterEach, describe, expect, it } from "vitest";
import { readCanvasCustomClip } from "../src/shared/workflow-canvas-custom-clip.ts";
import { canvasClipping } from "../src/shared/workflow-canvas-viewport.ts";
import type { CanvasBounds } from "../src/shared/workflow-canvas-viewport.ts";

const svg = "http://www.w3.org/2000/svg";

function clipFixture() {
  const pane = document.createElement("div");
  pane.style.cssText = "position: absolute; left: 120px; top: 80px; overflow: hidden; width: 400px; height: 300px;";
  const map = document.createElementNS(svg, "svg");
  map.setAttribute("width", "400");
  map.setAttribute("height", "300");
  pane.append(map);
  document.body.append(pane);
  return { pane, map };
}

afterEach(() => { document.body.replaceChildren(); });

function corners({ left, top, right, bottom }: CanvasBounds): readonly (readonly [number, number])[] {
  return [[left + 1, top + 1], [right - 1, top + 1], [right - 1, bottom - 1], [left + 1, bottom - 1]];
}

describe("custom clip input before browser serialization", () => {
  it.each([
    ["circle", { cx: "80", cy: "80", r: "0" }],
    ["ellipse", { cx: "80", cy: "80", rx: "30", ry: "0" }],
    ["ellipse", { cx: "80", cy: "80", rx: "0", ry: "30" }],
    ["rect", { width: "0", height: "120" }],
    ["rect", { width: "120", height: "0" }],
    ["polygon", {}],
    ["path", {}],
  ] as const)("distinguishes empty %s geometry from an unsupported definition (case %#)", (tag, attributes) => {
    const { pane, map } = clipFixture();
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
    ["implicit absolute lines with an open last contour", "M30 40 150 40 150 160 30 160"],
    ["relative move measured from a tall contour's start", "M260 40 h30 v160 h-30 z m-230 0 h120 v120 h-120z"],
    ["multi-digit exponents and fractional coordinates", "M30.0 4e+01 150.25 .40e2 150.25 160 30.0 160Z"],
    ["adjacent arc flags and endpoint", "M30 40 A0 10 0 01150 40 V160 H30 Z"],
    ["implicit relative lines", "m30 40 120 0 0 120 -120 0z"],
    ["horizontal and vertical steps", "m30,40 h120 v120 h-120z"],
    ["relative move after closure", "M260 200 h30 v40 h-30 z m-230 -160 h120 v120 h-120z"],
    ["signed exponents and fractions", "M+3.0e1 .4E+2 L15e1 4E1 150.0 16e1 30 1.6e2Z"],
    ["negative exponent and adjacent signs", "M300e-1+40 L150+40 150+160 30+160Z"],
    ["repeated separators", "M30,  40\tH150\nV160\rH30 Z"],
  ] as const)("agrees with the browser on %s", (_name, data) => {
    const { pane, map } = clipFixture();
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
  ])("withholds the complete shape on malformed input %s", (input) => {
    const { pane } = clipFixture();
    const border = pane.getBoundingClientRect();
    const { left, top } = border;
    const clip = readCanvasCustomClip(pane, input, border, { x: 1, y: 1 }, () => border);
    expect(clip.kind).toBe("unverified");
    expect(clip.references).toEqual([]);
    expect(clip.contains({ left: left + 40, top: top + 40, right: left + 60, bottom: top + 60 })).toBe(false);
  });

  it.each(["url(#clip%20one)", "url('#clip%20one')", 'url("#clip%20one")'])(
    "keeps the decoded missing reference in the host tree for %s",
    (input) => {
      const { pane } = clipFixture();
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
