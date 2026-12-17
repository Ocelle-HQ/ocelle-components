import { describe, expect, it } from "vitest";
import { CanvasPathCache, readCanvasCustomClip, readCanvasSvgPath } from "../src/shared/workflow-canvas-custom-clip.ts";

const bounds = { left: 0, top: 0, right: 200, bottom: 200 };
const inset = { left: 20, top: 20, right: 40, bottom: 40 };
const square = "M0 0 H100 V100 H0 Z";
const svg = "http://www.w3.org/2000/svg";

function read(path: string, scale = { x: 1, y: 1 }, box = bounds) {
  return readCanvasCustomClip(document.body, path, bounds, scale, () => box);
}

describe("Canvas path proof limits", () => {
  it("reuses the last 32 distinct normalizations, evicting in insertion order", () => {
    const cache = new CanvasPathCache();
    const first = cache.read(square, "evenodd");
    expect(first).toHaveLength(1);
    const second = cache.read(square, "nonzero");
    expect(second).not.toBe(first);
    for (let size = 1; size <= 30; size++) cache.read(`M0 0 H${String(size)} V20 H0 Z`, "nonzero");
    expect(cache.read(square, "evenodd")).toBe(first);
    cache.read("M0 0 H40 V40 Z", "nonzero");
    expect(cache.read(square, "nonzero")).toBe(second);
    expect(cache.read(square, "evenodd")).not.toBe(first);
  });

  it("rejects oversized raw input even when it would normalize to one square", () => {
    const input = square.padEnd(12_000);
    expect(read(`path("${input}")`).contains(inset)).toBe(true);
    expect(read(`path("${input} ")`).kind).toBe("unverified");
  });

  it("checks every accumulated local coordinate before a shrinking transform", () => {
    const scale = { x: 0.00001, y: 1 };
    expect(read('path("M9999900 0 h20 v100 h-20 Z")', scale).kind).toBe("shape");
    expect(read('path("M9999990 0 h20 v100 h-20 Z")', scale).kind).toBe("unverified");
  });

  it.each([
    [0, 1, 0, 0], [1e200, 1e200, 0, 0], [1, 1, Infinity, 0], [1, 1, 0, Number.NaN],
  ] as const)("refuses unusable matrices before mapping an empty shape (case %#)", (x, y, left, top) => {
    expect(read('path("")').kind).toBe("shape");
    expect(read('path("")', { x, y }, { ...bounds, left, top }).kind).toBe("unverified");
  });

  it("checks each edge after projection and refuses a crossed boundary", () => {
    const clip = read(`path("${square}")`);
    expect(clip.contains({ ...inset, left: -10 })).toBe(false);
    expect(clip.contains({ ...inset, left: 110, right: 120 })).toBe(false);
    expect(read(`path("${square}")`, { x: 100_000, y: 1 }).kind).toBe("unverified");
  });

  it("requires a bounded outline even for an interior witness", () => {
    const clip = read(`path("${square}")`);
    expect(clip.contains(inset)).toBe(true);
    expect(clip.contains({ ...inset, right: -10_000_000 })).toBe(false);
  });

  it.each(["padding-box", "content-box"])("accepts exactly one %s on either side", (name) => {
    const path = `path("${square}")`;
    const parse = (input: string) => readCanvasCustomClip(document.body, input, bounds, { x: 1, y: 1 },
      (box) => box === name ? bounds : undefined);
    expect(parse(`${name} ${path}`).contains(inset)).toBe(true);
    expect(parse(`${path} ${name}`).contains(inset)).toBe(true);
    expect(parse(`${name} ${path} ${name}`).kind).toBe("unverified");
    expect(parse(`invalid ${path} ${name}`).kind).toBe("unverified");
  });

  it("never resolves an unrecognized shadow tree against the containing document", () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    try {
      const owner = frame.contentDocument;
      if (owner === null) throw new Error("Missing frame document");
      const host = owner.createElement("div");
      owner.body.append(host);
      const shadow = host.attachShadow({ mode: "open" });
      const pane = owner.createElement("div");
      shadow.append(pane);
      const readLocal = (node: Element) => readCanvasCustomClip(node, "url(#missing)", bounds, { x: 1, y: 1 }, () => bounds);
      expect(readLocal(host).references[0]?.root).toBe(owner);
      expect(readLocal(pane).kind).toBe("unverified");
      expect(readLocal(pane).references).toEqual([]);
    } finally {
      frame.remove();
    }
  });

  it("rejects a second local resource after an invalid URL", () => {
    expect(read("url(#missing)").kind).toBe("unapplied");
    expect(read("url(invalid) url(#missing)").kind).toBe("unverified");
  });
});

describe("Canvas live SVG transforms", () => {
  it.each(["clipPath", "path"] as const)("checks the transform on the %s independently", (site) => {
    const surface = document.createElementNS(svg, "svg");
    const clip = document.createElementNS(svg, "clipPath");
    const path = document.createElementNS(svg, "path");
    clip.id = "canvas-transform";
    path.setAttribute("d", square);
    clip.append(path);
    surface.append(clip);
    document.body.append(surface);
    try {
      const target = site === "clipPath" ? clip : path;
      const reference = "url(#canvas-transform)";
      expect(read(reference).contains(inset)).toBe(true);
      // The square becomes a diamond. Its diagonal products cancel only if added.
      target.setAttribute("transform", "matrix(1 1 -1 1 100 0)");
      const diamond = read(reference);
      expect(diamond.contains({ left: 90, top: 90, right: 110, bottom: 110 })).toBe(true);
      expect(diamond.contains(inset)).toBe(false);
      target.style.translate = "5px";
      expect(read(reference).kind).toBe("unverified");
      target.style.removeProperty("translate");
      path.replaceWith(document.createElementNS(svg, "text"));
      expect(read(reference).kind).toBe("unverified");
    } finally {
      surface.remove();
    }
  });
});

describe("Canvas SVG geometry before browser normalization", () => {
  function shape(tag: string, properties: Record<string, string>) {
    return readCanvasSvgPath(document.createElementNS(svg, tag), (key) => properties[key] ?? "");
  }
  const rect = { x: ".25px", y: "-4px", width: "40px", height: "20px", "clip-rule": "evenodd" };
  const ellipse = { cx: "40px", cy: "60px", rx: "30px", ry: "10px", "clip-rule": "nonzero" };

  it("normalizes the exact pixel grammar and rejects unsupported rules", () => {
    const plain = { ...rect, rx: "auto", ry: "auto" };
    expect(shape("rect", plain)).toEqual({ data: "M 0.25 -4 H 40.25 V 16 H 0.25 Z", rule: "evenodd" });
    expect(shape("rect", { ...plain, x: "3px trailing" })).toBeUndefined();
    expect(shape("rect", { ...plain, x: "prefix3px" })).toBeUndefined();
    expect(shape("rect", { ...plain, x: "0.25px" })).toEqual(shape("rect", plain));
    expect(shape("rect", { ...plain, rx: "50%" })).toBeUndefined();
    expect(shape("rect", { ...plain, ry: "50%" })).toBeUndefined();
    expect(shape("rect", { ...plain, "clip-rule": "inherit" })).toBeUndefined();
  });

  it.each([["0px", "8px"], ["8px", "0px"]])("uses square corners for radii %s and %s", (rx, ry) => {
    expect(shape("rect", { ...rect, rx, ry })?.data).toBe("M 0.25 -4 H 40.25 V 16 H 0.25 Z");
  });

  it.each([["5px", "auto"], ["auto", "5px"]])("resolves auto radii %s and %s before closing the last arc", (rx, ry) => {
    expect(shape("rect", { ...rect, rx, ry })?.data).toBe(
      "M 5.25 -4 H 35.25 A 5 5 0 0 1 40.25 1 V 11 A 5 5 0 0 1 35.25 16 H 5.25 A 5 5 0 0 1 0.25 11 V 1 A 5 5 0 0 1 5.25 -4 Z",
    );
  });

  it("emits a closed ellipse from two arcs and no path for either zero radius", () => {
    expect(shape("ellipse", ellipse)).toEqual({ data: "M 10 60 A 30 10 0 1 1 70 60 A 30 10 0 1 1 10 60 Z", rule: "nonzero" });
    expect(shape("ellipse", { ...ellipse, rx: "0px" })?.data).toBe("");
    expect(shape("ellipse", { ...ellipse, ry: "0px" })?.data).toBe("");
  });

  it("accepts a complete path function only and refuses unknown geometries", () => {
    const path = { d: `path("${square}")`, "clip-rule": "nonzero" };
    expect(shape("path", path)?.data).toBe(square);
    expect(shape("path", { ...path, d: `invalid ${path.d}` })).toBeUndefined();
    expect(shape("path", { ...path, d: `${path.d} invalid` })).toBeUndefined();
    expect(shape("g", path)).toBeUndefined();
  });
});
