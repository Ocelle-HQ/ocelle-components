import { describe, expect, it } from "vitest";
import {
  effectiveBoundaries, outlineWinding, segmentBounds, separatedPieces, split, stationaryFractions,
} from "../src/shared/workflow-canvas-clip-geometry.ts";
import type { Arc, Bezier, Contour, Segment } from "../src/shared/workflow-canvas-clip-geometry.ts";
import type { WorkflowCanvasPoint as Point } from "../src/shared/workflow-canvas-types.ts";

const p = (x: number, y: number): Point => ({ x, y });
const curve = (...points: [Point, Point, ...Point[]]): Bezier => ({ kind: "bezier", points });
const origin = p(0, 0);
const e = 1e-7;
const half: Arc = {
  kind: "arc", first: p(7, 2), last: p(-1, 2), center: p(3, 2),
  u: p(4, 0), v: p(0, 7), angle: 0, sweep: Math.PI,
};

function square(x: number, y: number, size: number): Contour {
  const a = p(x, y);
  const b = p(x + size, y);
  const c = p(x + size, y + size);
  const d = p(x, y + size);
  return [curve(a, b), curve(b, c), curve(c, d), curve(d, a)];
}

function winding(segments: readonly Segment[], x: number, y: number, left = 12000, size = 0) {
  const geometry = segments.map((segment) => ({ segment, bounds: segmentBounds(segment) }));
  return outlineWinding(geometry, { left: x, right: x + size, top: y, bottom: y + size }, { left });
}

describe("clip curve bounds and subdivision", () => {
  it("preserves both controls of a cubic when cut at a quarter of its duration", () => {
    const cubic = curve(origin, p(4, 8), p(12, 8), p(16, 0));
    expect(split(cubic, 0.25)).toEqual([
      curve(origin, p(1, 2), p(2.25, 3.5), p(3.625, 4.5)),
      curve(p(3.625, 4.5), p(7.75, 7.5), p(13, 6), p(16, 0)),
    ]);
    expect(segmentBounds(cubic)).toEqual({ left: 0, top: 0, right: 16, bottom: 8 });
  });

  it("bounds an arc by its endpoints and interior extrema, excluding the opposite half", () => {
    expect(segmentBounds(half)).toEqual({ left: -1, right: 7, top: 2, bottom: 9 });
    expect(stationaryFractions(half, "x")).toEqual([]);
    expect(stationaryFractions(half, "y")).toEqual([0.5]);
    const [a, b] = split(half, 0.25);
    expect(a).toMatchObject({ first: half.first, angle: 0, sweep: Math.PI / 4 });
    expect(b).toMatchObject({ last: half.last, angle: Math.PI / 4, sweep: 3 * Math.PI / 4 });
    expect(segmentBounds(a).left).toBeCloseTo(3 + 2 * Math.SQRT2, 12);
    expect(segmentBounds(a).bottom).toBeCloseTo(2 + 3.5 * Math.SQRT2, 12);
  });

  it("locates both extrema on a backward major arc with rotated axes", () => {
    const arc: Arc = {
      ...half, u: p(0, 7), v: p(-4, 0), angle: Math.PI * 0.75, sweep: -Math.PI * 1.5,
      first: p(3 - 2 * Math.SQRT2, 2 - 3.5 * Math.SQRT2), last: p(3 + 2 * Math.SQRT2, 2 - 3.5 * Math.SQRT2),
    };
    expect(stationaryFractions(arc, "x")).toEqual([1 / 6, 5 / 6]);
    expect(stationaryFractions(arc, "y")).toEqual([0.5]);
  });

  it("handles linear derivatives, double roots and monotone cubics", () => {
    const cubic = (b: number, c: number, d: number) => curve(origin, p(b, 1), p(c, 2), p(d, 3));
    expect(stationaryFractions(curve(origin, p(1, 2)), "x")).toEqual([]);
    expect(stationaryFractions(cubic(1, 1, 0), "x")).toEqual([0.5]);
    expect(stationaryFractions(cubic(1, 0, 1), "x")).toEqual([0.5]);
    expect(stationaryFractions(cubic(1, 2, 1), "x")[0]).toBeCloseTo(Math.SQRT1_2, 14);
    expect(stationaryFractions(cubic(1, 3, 7), "x")).toEqual([]);
    expect(stationaryFractions(cubic(0, 0, 1), "x")).toEqual([]);
    expect(stationaryFractions(curve(origin, p(1, 4), p(2, 0)), "y")).toEqual([0.5]);
  });

  it("retains a small extremum on either side of the axis without cancellation", () => {
    const roots = (sign: number) => stationaryFractions(
      curve(origin, p(-1e-14 * sign, 1), p(sign, 2), p(3 * sign, 3)), "x");
    expect(roots(1)[0]).toBeCloseTo(5e-15, 27);
    expect(roots(-1)[0]).toBeCloseTo(5e-15, 27);
  });
});

describe("bounded winding for the complete outline", () => {
  it("counts signed crossings only once at a vertex and ignores horizontal edges", () => {
    const diamond = [curve(origin, p(3, 3)), curve(p(3, 3), p(0, 6)), curve(p(0, 6), p(-3, 3)), curve(p(-3, 3), origin)];
    expect(winding(diamond, 0, 3)).toBe(1);
    expect(winding(diamond, -4, 3)).toBe(0);
    expect(winding(diamond, -1, 0)).toBe(0);
    expect(winding(diamond, -1, 6)).toBe(0);
    expect(winding(square(0, 0, 10), 1, 1, 4)).toBe(1);
    expect(winding(square(0, 0, 10), 1, 1, 3)).toBeUndefined();
  });

  it("requires a strictly positive margin beyond the tolerance on all sides", () => {
    const edges = [curve(p(0, -1), p(0, 1)), curve(p(-1, 0), p(1, 0))];
    for (const sign of [-1, 1]) {
      expect(winding(edges, sign * e, 0.1)).toBeUndefined();
      expect(winding(edges, 0.1, sign * e)).toBeUndefined();
      expect(winding(edges, sign * 2 * e, 0.1)).toBeDefined();
      expect(winding(edges, 0.1, sign * 2 * e)).toBeDefined();
    }
  });

  it("treats a tangent at the expanded corner as contact", () => {
    const tangent = [curve(p(-2 * e, 0), p(0, -2 * e))];
    expect(winding(tangent, 0, 0, 1, 1)).toBeUndefined();
    expect(winding(tangent, e, 0, 1, 1)).toBe(0);
    expect(winding(tangent, 0, e, 1, 1)).toBe(0);
  });

  it("subdivides only within the proof budget and rejects a curve clipping the interior", () => {
    const arch = [curve(origin, p(2, 4), p(4, 0))];
    expect(winding(arch, 1.5, 0.5, 1)).toBeUndefined();
    expect(winding(arch, 1.5, 0.5)).toBe(-1);
    expect(winding(arch, 1, 1, 12000, 2)).toBeUndefined();
    expect(winding(arch, 2, 2)).toBeUndefined();
    expect(winding([half], 3, 4)).toBe(1);
  });
});

describe("simple contour proof", () => {
  it("allows straight continuation and orthogonal joins but rejects backtracking", () => {
    for (const sign of [-1, 1]) {
      const first = curve(p(sign, 0), origin);
      expect(separatedPieces(first, curve(origin, p(-sign, 0)), { left: 1 }, origin)).toBe(true);
      expect(separatedPieces(first, curve(origin, p(0, sign)), { left: 1 }, origin)).toBe(true);
      expect(separatedPieces(first, curve(origin, p(sign, 0)), { left: 1 }, origin)).toBe(false);
      expect(separatedPieces(first, curve(origin, p(-sign, 0)), { left: 0 }, origin)).toBe(false);
    }
  });

  it("rejects intersections within a contour, at closure and between distinct contours", () => {
    const a = p(1, 1);
    const b = p(3, 1);
    const c = p(3, 3);
    const d = p(1, 3);
    const backtrack: Contour = [curve(a, b), curve(b, p(2, 1)), curve(p(2, 1), c), curve(c, a)];
    const closure: Contour = [curve(a, b), curve(b, c), curve(c, p(2, 1)), curve(p(2, 1), a)];
    expect(effectiveBoundaries([backtrack], "evenodd")).toBeUndefined();
    expect(effectiveBoundaries([closure], "nonzero")).toBeUndefined();
    expect(effectiveBoundaries([[curve(a, c), curve(c, b), curve(b, d), curve(d, a)]], "evenodd")).toBeUndefined();
    expect(effectiveBoundaries([square(0, 0, 2), square(1, 1, 2)], "nonzero")).toBeUndefined();
  });

  it("distinguishes a filled island from an actual hole", () => {
    const outside = square(-2, -2, 5);
    const island = square(0, 0, 1);
    expect(effectiveBoundaries([outside, island], "nonzero")).toEqual([outside]);
    expect(effectiveBoundaries([outside, island], "evenodd")).toEqual([outside, island]);
  });
});

describe("precision at clipping limits", () => {
  it("finds the rotated radii across the angle branch cut", () => {
    const arc: Arc = {
      kind: "arc", center: origin, u: p(-1, -1), v: p(-1, 1),
      first: p(-1, -1), last: p(1, -1), angle: 0, sweep: 1.5 * Math.PI,
    };
    expect(stationaryFractions(arc, "x")).toEqual([1 / 6, 5 / 6]);
    expect(segmentBounds(arc).left).toBeCloseTo(-Math.SQRT2, 14);
    expect(segmentBounds(arc).right).toBeCloseTo(Math.SQRT2, 14);
    const [quarter] = split(arc, 1 / 6);
    expect(segmentBounds(quarter).bottom).toBeCloseTo(0, 14);
    expect(segmentBounds(quarter).left).toBeCloseTo(-Math.SQRT2, 14);
    expect(stationaryFractions(curve(p(2, 1), p(4, 2), p(2, 3)), "x")).toEqual([0.5]);
  });

  it("scales parallel and oblique line margins by length", () => {
    const diagonal = curve(origin, p(3, 4));
    const vertical = (gap: number) => curve(p(0, gap), p(0, 1));
    expect(separatedPieces(diagonal, vertical(5 * e / 3), { left: 1 })).toBe(false);
    expect(separatedPieces(diagonal, vertical(e), { left: 1 })).toBe(false);
    expect(separatedPieces(diagonal, vertical(2 * e), { left: 1 })).toBe(true);
    expect(separatedPieces(vertical(2 * e), diagonal, { left: 1 })).toBe(true);
    expect(separatedPieces(vertical(e), vertical(2 * e), { left: 1 })).toBe(false);
    expect(separatedPieces(vertical(0.5), curve(p(0, 2), p(0, 3)), { left: 1 })).toBe(true);
  });

  it("requires a strict margin at acute joins and on straight continuations", () => {
    const first = curve(p(18, 24), origin);
    const tail = (rise: number) => curve(origin, p(e, rise));
    expect(separatedPieces(first, tail(3 * e), { left: 1 }, origin)).toBe(false);
    expect(separatedPieces(first, tail(2 * e), { left: 1 }, origin)).toBe(false);
    expect(separatedPieces(first, tail(4 * e), { left: 1 }, origin)).toBe(true);
    const short = curve(p(e, 0), origin);
    expect(separatedPieces(short, curve(origin, p(-e, 0)), { left: 1 }, origin)).toBe(false);
    expect(separatedPieces(short, curve(origin, p(-2 * e, 0)), { left: 1 }, origin)).toBe(true);
    const arc = curve(p(2, 0), p(1, 0), origin);
    expect(separatedPieces(arc, curve(origin, p(0, -2)), { left: 1 }, origin)).toBe(true);
  });

  it("applies the relative area floor to the local span and rejects exact threshold equality", () => {
    const atOffset = square(1e6, -1e6, 0.01);
    expect(effectiveBoundaries([atOffset], "evenodd")).toEqual([atOffset]);
    const triangle = (w: number, h: number): Contour => [
      curve(origin, p(w, 0)), curve(p(w, 0), p(0, h)), curve(p(0, h), origin),
    ];
    expect(effectiveBoundaries([triangle(0.5, 2 * e)], "evenodd")).toBeUndefined();
    expect(effectiveBoundaries([triangle(0.5, 3 * e)], "evenodd")).toBeDefined();
    expect(effectiveBoundaries([triangle(9e6, 4 * e)], "evenodd")).toBeUndefined();
    expect(effectiveBoundaries([triangle(9e6, 12 * e)], "evenodd")).toBeDefined();
  });

  it("keeps curved joins bounded when the chord would miss a nearby edge", () => {
    const bent = curve(p(2, 3), p(6, 3), p(6, 1));
    const line = curve(p(5, 4), p(7, 1));
    expect(separatedPieces(bent, line, { left: 3 })).toBe(false);
    const cross = curve(p(6, 2), p(6, 6), p(1, 6));
    expect(separatedPieces(cross, curve(origin, p(5, 6)), { left: 10 })).toBe(false);
  });

  it("splits the longer projection first within a limited subdivision budget", () => {
    const run = (a: Segment, b: Segment, depth: number) => separatedPieces(a, b, { left: 40 }, undefined, depth);
    const left = curve(p(2, 5), p(2, 5), p(0, 3));
    const right = curve(p(1, 0), p(5, 3));
    expect(run(left, right, 15)).toBe(true);
    expect(run(right, left, 15)).toBe(true);
    const tall = curve(p(4, 0), p(4, 0), p(2, 8));
    const edge = curve(p(1, 2), p(2, 4));
    expect(run(tall, edge, 14)).toBe(true);
    expect(run(edge, tall, 14)).toBe(true);
    const arc = curve(p(0, 6), p(4, 6), p(4, 0));
    const gap = curve(p(1, 5), p(2, 5));
    expect(run(arc, gap, 14)).toBe(false);
    expect(run(gap, arc, 14)).toBe(false);
    expect(run(arc, gap, 0)).toBe(true);
  });
});

describe("whole contour topology", () => {
  it("debits nonzero winding and separation against one bounded proof", () => {
    const triangles = Array.from({ length: 41 }, (_, index): Contour => {
      const x = index * 3;
      return [curve(p(x, 0), p(x + 1, 0)), curve(p(x + 1, 0), p(x, 1)), curve(p(x, 1), p(x, 0))];
    });
    expect(effectiveBoundaries(triangles, "evenodd")).toEqual(triangles);
    expect(effectiveBoundaries(triangles, "nonzero")).toBeUndefined();
    const fewer = triangles.slice(0, 40);
    expect(effectiveBoundaries(fewer, "nonzero")).toEqual(fewer);
  });

  it("treats first and last edges as adjacent only in their own contour", () => {
    const polygon = (a: Point, b: Point, ...rest: Point[]): Contour => {
      const vertices = [b, ...rest];
      return [curve(a, b), ...vertices.map((point, index) => curve(point, vertices[index + 1] ?? a))];
    };
    const crossed = [
      polygon(p(2, 3), p(1, 3), p(3, 0), p(1, 2), p(2, 0)),
      polygon(p(2, 3), p(0, 2), origin, p(1, 3), p(1, 1)),
      polygon(p(0, 2), p(1, 2), origin, p(1, 0), p(3, 1), p(3, 2)),
    ];
    for (const shape of crossed) expect(effectiveBoundaries([shape], "evenodd")).toBeUndefined();
    const adjacent = [
      polygon(p(1, 2), p(1, 3), p(3, 1), p(2, 1)),
      polygon(p(0, 2), p(0, 3), p(1, 1), origin),
    ];
    expect(effectiveBoundaries(adjacent, "evenodd")).toEqual(adjacent);
  });

  it("uses the available steps to separate monotone pieces in overlapping projections", () => {
    const corner = curve(p(2, 1), p(1, 1), origin);
    expect(separatedPieces(corner, curve(origin, p(0, 1)), { left: 1 }, origin)).toBe(true);
    const bend = curve(p(7, 5), p(7, 2), p(6, 2));
    expect(separatedPieces(bend, curve(p(2, 2), p(7, 1)), { left: 3 })).toBe(true);
    const slant = curve(p(4, 5), p(0, 3), p(0, 3));
    const near = curve(p(6, 4), p(3, 4));
    expect(separatedPieces(slant, near, { left: 5 }, undefined, 14)).toBe(false);
    expect(separatedPieces(slant, near, { left: 20 })).toBe(true);
  });

  it("preserves island and hole winding on curved subpaths", () => {
    const outer = square(-10, -10, 30);
    const arc: Contour = [half, curve(half.last, p(3, -2)), curve(p(3, -2), half.first)];
    const cubic: Contour = [
      curve(origin, p(3, 8), p(8, 3), p(5, 0)), curve(p(5, 0), p(2, -1)), curve(p(2, -1), origin),
    ];
    const quad: Contour = [
      curve(origin, p(8, 8), p(4, 1)), curve(p(4, 1), p(1, -3)), curve(p(1, -3), origin),
    ];
    expect(effectiveBoundaries([outer, arc], "nonzero")).toEqual([outer]);
    expect(effectiveBoundaries([outer, cubic], "nonzero")).toEqual([outer, cubic]);
    expect(effectiveBoundaries([outer, quad], "nonzero")).toEqual([outer, quad]);
  });
});

describe("signed curved area and simplicity", () => {
  const outer = square(-10, -10, 30);

  function cap(a: Point, controls: [Point, ...Point[]], b: Point, c: Point): Contour {
    return [curve(a, controls[0], ...controls.slice(1), b), curve(b, c), curve(c, a)];
  }

  it("counts filled caps when the corresponding triangle alone gives the wrong orientation", () => {
    const caps = [
      cap(p(6, 2), [p(3, 0), p(2, 2)], p(6, 0), p(6, 1)),
      cap(p(0, 2), [p(2, 0)], p(4, 1), p(5, 5)),
    ];
    for (const shape of caps) expect(effectiveBoundaries([outer, shape], "nonzero")).toEqual([outer]);
  });

  it("keeps holes where the directed curve and closure enclose negative area", () => {
    const holes = [
      cap(p(2, 5), [p(5, 1), p(6, 1)], p(1, 2), p(2, 3)),
      cap(p(2, 4), [p(4, 1)], p(3, 1), p(0, 6)),
      cap(p(3, 3), [p(3, 1)], p(5, 1), p(3, 1)),
    ];
    for (const shape of holes) expect(effectiveBoundaries([outer, shape], "nonzero")).toEqual([outer, shape]);
  });

  it("credits the sector area over a rectangular cutout in a quarter circle", () => {
    const arc: Arc = {
      kind: "arc", first: p(1, 0), last: p(0, 1), center: origin,
      u: p(1, 0), v: p(0, 1), angle: 0, sweep: Math.PI / 2,
    };
    const shape: Contour = [
      arc, curve(arc.last, p(0, 0.65)), curve(p(0, 0.65), p(0.65, 0.65)),
      curve(p(0.65, 0.65), p(0.65, 0)), curve(p(0.65, 0), arc.first),
    ];
    expect(effectiveBoundaries([outer, shape], "nonzero")).toEqual([outer]);
  });

  it("withholds proof for ambiguous joins, including extrema inside a curve", () => {
    const ambiguous: Contour[] = [
      [half, curve(half.last, p(1, 6)), curve(p(1, 6), half.first)],
      cap(p(5, 6), [p(1, 2), p(4, 5)], p(2, 5), p(2, 1)),
      cap(p(6, 2), [p(6, 6)], p(3, 5), p(6, 6)),
      cap(p(4, 0), [p(2, 0)], p(4, 1), p(0, 5)),
      cap(p(0, 1), [p(3, 5), origin], p(6, 1), p(5, 0)),
    ];
    for (const shape of ambiguous) expect(effectiveBoundaries([outer, shape], "nonzero")).toBeUndefined();
  });
});
