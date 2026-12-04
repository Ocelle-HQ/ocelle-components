import type { WorkflowCanvasPoint as Point } from "./workflow-canvas-types.ts";
import type { CanvasBounds as Bounds } from "./workflow-canvas-viewport.ts";

type Rule = "evenodd" | "nonzero";
interface Bezier {
  readonly kind: "bezier";
  readonly points: readonly [Point, Point, ...Point[]];
}
interface Arc {
  readonly kind: "arc";
  readonly first: Point;
  readonly last: Point;
  readonly center: Point;
  readonly u: Point;
  readonly v: Point;
  readonly angle: number;
  readonly sweep: number;
}
type Segment = Bezier | Arc;
type Contour = readonly Segment[];
type Tree = Document | ShadowRoot;
export interface CanvasClipReference {
  readonly root: Tree;
  readonly id: string;
}

export interface CanvasCustomClip {
  readonly kind: "unapplied" | "unverified" | "shape";
  readonly inputs: readonly Element[];
  readonly references: readonly CanvasClipReference[];
  contains(outline: Bounds): boolean;
}

const svgNamespace = "http://www.w3.org/2000/svg";
const epsilon = 1e-7;
const coordinateLimit = 1e7;
const pathLimit = 12_000;
const segmentLimit = 128;
const maxDepth = 16;
const maxWork = 12_000;

const noProof = (): boolean => false;
const unappliedCanvasClip: CanvasCustomClip = { kind: "unapplied", inputs: [], references: [], contains: noProof };
export const unverifiedCanvasClip: CanvasCustomClip = { kind: "unverified", inputs: [], references: [], contains: noProof };

function mix(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function subtract(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

function start(segment: Segment): Point {
  return segment.kind === "arc" ? segment.first : segment.points[0];
}

function end(segment: Segment): Point {
  return segment.kind === "arc" ? segment.last : segment.points.at(-1) ?? segment.points[1];
}

function line(first: Point, last: Point): Bezier {
  return { kind: "bezier", points: [first, last] };
}

function ellipseArc(
  first: Point,
  last: Point,
  radiusX: number,
  radiusY: number,
  degrees: number,
  large: boolean,
  sweepForward: boolean,
): Segment | undefined {
  if (samePoint(first, last)) return undefined;
  let rx = Math.abs(radiusX);
  let ry = Math.abs(radiusY);
  if (rx === 0 || ry === 0) return line(first, last);
  const rotation = degrees * Math.PI / 180;
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  const dx = (first.x - last.x) / 2;
  const dy = (first.y - last.y) / 2;
  const x = cosine * dx + sine * dy;
  const y = -sine * dx + cosine * dy;
  const scale = Math.max(1, Math.hypot(x / rx, y / ry));
  rx *= scale;
  ry *= scale;
  const nx = x / rx;
  const ny = y / ry;
  const length = nx * nx + ny * ny;
  const factor = (large === sweepForward ? -1 : 1) * Math.sqrt(Math.max(0, (1 - length) / length));
  const offsetX = factor * rx * ny;
  const offsetY = -factor * ry * nx;
  const center = {
    x: (first.x + last.x) / 2 + cosine * offsetX - sine * offsetY,
    y: (first.y + last.y) / 2 + sine * offsetX + cosine * offsetY,
  };
  const angle = Math.atan2((y - offsetY) / ry, (x - offsetX) / rx);
  const finish = Math.atan2((-y - offsetY) / ry, (-x - offsetX) / rx);
  let sweep = finish - angle;
  if (sweepForward && sweep < 0) sweep += 2 * Math.PI;
  if (!sweepForward && sweep > 0) sweep -= 2 * Math.PI;
  return {
    kind: "arc", first, last, center, angle, sweep,
    u: { x: rx * cosine, y: rx * sine }, v: { x: -ry * sine, y: ry * cosine },
  };
}

function normalizePath(data: string): Contour[] | undefined {
  if (data.length > pathLimit) return undefined;
  const contours: Contour[] = [];
  let segments: Segment[] = [];
  let cursor = 0;
  let command = "";
  let started = false;
  let current: Point = { x: 0, y: 0 };
  let origin: Point | undefined;
  let cubic: Point | undefined;
  let quadratic: Point | undefined;
  let count = 0;
  const number = /[+-]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][+-]?\d+)?/y;
  const separator = /[\t\r\n ,]*/y;
  const skip = () => {
    separator.lastIndex = cursor;
    cursor += separator.exec(data)?.[0].length ?? 0;
  };
  const read = (flag = false): number => {
    skip();
    number.lastIndex = cursor;
    const match = flag ? /^[01]/.exec(data.slice(cursor, cursor + 1)) : number.exec(data);
    if (match === null) throw new Error("Missing path argument");
    cursor += match[0].length;
    const value = Number(match[0]);
    if (!(Math.abs(value) < coordinateLimit)) throw new Error("Unbounded path argument");
    return value;
  };
  const append = (segment: Segment) => {
    count++;
    if (count > segmentLimit) throw new Error("Path work limit");
    if (segment.kind === "bezier" && segment.points.every((point) => samePoint(point, segment.points[0]))) return;
    segments.push(segment);
  };
  const close = () => {
    if (origin === undefined) return;
    if (!samePoint(current, origin)) append(line(current, origin));
    if (segments.length > 0) contours.push(segments);
    segments = [];
    current = origin;
    origin = undefined;
  };
  try {
    while (cursor < data.length) {
      skip();
      if (cursor === data.length) break;
      const token = data[cursor];
      if (/[a-z]/i.test(token ?? "")) {
        command = token ?? "";
        cursor++;
      }
      const absolute = command.toUpperCase();
      const relative = absolute !== command;
      if (!started && absolute !== "M") return undefined;
      const xy = (x: number, y: number): Point => relative ? { x: x + current.x, y: y + current.y } : { x, y };
      const point = (): Point => xy(read(), read());
      const reflect = (control: Point | undefined): Point => control === undefined
        ? current : { x: 2 * current.x - control.x, y: 2 * current.y - control.y };
      const draw = (next: Point, control?: Point, second?: Point) => {
        origin ??= current;
        const points: Bezier["points"] = control === undefined ? [current, next]
          : second === undefined ? [current, control, next] : [current, control, second, next];
        append({ kind: "bezier", points });
        current = next;
      };
      const previousCubic = cubic;
      const previousQuadratic = quadratic;
      cubic = undefined;
      quadratic = undefined;
      switch (absolute) {
        case "M": {
          const next = point();
          close();
          origin = current = next;
          started = true;
          command = relative ? "l" : "L";
          break;
        }
        case "Z":
          close();
          command = "";
          break;
        case "L": draw(point()); break;
        case "H": {
          const value = read();
          draw({ x: relative ? current.x + value : value, y: current.y });
          break;
        }
        case "V": {
          const value = read();
          draw({ x: current.x, y: relative ? current.y + value : value });
          break;
        }
        case "C": {
          const first = point();
          cubic = point();
          draw(point(), first, cubic);
          break;
        }
        case "S":
          cubic = point();
          draw(point(), reflect(previousCubic), cubic);
          break;
        case "Q":
          quadratic = point();
          draw(point(), quadratic);
          break;
        case "T":
          quadratic = reflect(previousQuadratic);
          draw(point(), quadratic);
          break;
        case "A": {
          const rx = read();
          const ry = read();
          const rotation = read();
          const large = read(true) === 1;
          const sweep = read(true) === 1;
          const next = point();
          const arc = ellipseArc(current, next, rx, ry, rotation, large, sweep);
          origin ??= current;
          if (arc !== undefined) append(arc);
          current = next;
          break;
        }
        default: return undefined;
      }
    }
    close();
    return contours;
  } catch {
    return undefined;
  }
}

function arcPoint(segment: Arc, angle: number): Point {
  return {
    x: segment.center.x + segment.u.x * Math.cos(angle) + segment.v.x * Math.sin(angle),
    y: segment.center.y + segment.u.y * Math.cos(angle) + segment.v.y * Math.sin(angle),
  };
}

function split(segment: Segment, fraction: number): readonly [Segment, Segment] {
  if (segment.kind === "arc") {
    const sweep = segment.sweep * fraction;
    const angle = segment.angle + sweep;
    const midpoint = arcPoint(segment, angle);
    return [
      { ...segment, sweep, last: midpoint },
      { ...segment, angle, sweep: segment.sweep - sweep, first: midpoint },
    ];
  }
  const lo = [segment.points[0]];
  const hi = [end(segment)];
  let row: readonly Point[] = segment.points;
  while (row.length > 1) {
    row = row.slice(0, -1).map((point, index) => mix(point, row[index + 1] ?? point, fraction));
    const first = row[0];
    const last = row.at(-1);
    if (first === undefined || last === undefined) break;
    lo.push(first);
    hi.unshift(last);
  }
  return [
    { kind: "bezier", points: lo as [Point, Point, ...Point[]] },
    { kind: "bezier", points: hi as [Point, Point, ...Point[]] },
  ];
}

function extrema(segment: Segment, axis: "x" | "y"): number[] {
  if (segment.kind === "arc") {
    const phase = Math.atan2(segment.v[axis], segment.u[axis]);
    const base = Math.floor((segment.angle - phase) / Math.PI);
    return [-2, -1, 0, 1, 2, 3].map((offset) => (phase + (base + offset) * Math.PI - segment.angle) / segment.sweep);
  }
  const [a, b, c, d] = segment.points.map((point) => point[axis]);
  if (a === undefined || b === undefined || c === undefined) return [];
  const first = b - a;
  const second = c - b;
  if (d === undefined) return [-first / (second - first)];
  const last = d - c;
  const slope = 2 * (second - first);
  const quadratic = first - 2 * second + last;
  if (quadratic === 0) return [-first / slope];
  const discriminant = slope * slope - 4 * quadratic * first;
  if (discriminant < 0) return [];
  const root = Math.sqrt(discriminant);
  const stable = -(slope + (slope < 0 ? -root : root)) / 2;
  return stable === 0 ? [0] : [stable / quadratic, first / stable];
}

function boundsOfPoints(points: readonly Point[]): Bounds {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const point of points) {
    left = Math.min(left, point.x);
    right = Math.max(right, point.x);
    top = Math.min(top, point.y);
    bottom = Math.max(bottom, point.y);
  }
  return { left, top, right, bottom };
}

function segmentBounds(segment: Segment): Bounds {
  if (segment.kind === "bezier") return boundsOfPoints(segment.points);
  const roots = [...extrema(segment, "x"), ...extrema(segment, "y")].filter((fraction) => fraction > 0 && fraction < 1);
  return boundsOfPoints([
    segment.first, segment.last,
    ...roots.map((fraction) => arcPoint(segment, segment.angle + fraction * segment.sweep)),
  ]);
}

function separate(a: Bounds, b: Bounds): boolean {
  return a.right + epsilon < b.left || b.right + epsilon < a.left
    || a.bottom + epsilon < b.top || b.bottom + epsilon < a.top;
}

function isLine(segment: Segment): segment is Bezier {
  return segment.kind === "bezier" && segment.points.length === 2;
}

function hitsOutline(first: Point, last: Point, outline: Bounds): boolean {
  let low = 0;
  let high = 1;
  const slabs = [
    [first.x, last.x - first.x, outline.left - epsilon, outline.right + epsilon],
    [first.y, last.y - first.y, outline.top - epsilon, outline.bottom + epsilon],
  ] as const;
  for (const [initial, delta, min, max] of slabs) {
    if (delta === 0) {
      if (initial < min || initial > max) return false;
      continue;
    }
    const before = (min - initial) / delta;
    const after = (max - initial) / delta;
    low = Math.max(low, Math.min(before, after));
    high = Math.min(high, Math.max(before, after));
    if (low > high) return false;
  }
  return true;
}

function endpointInside(point: Point, outline: Bounds): boolean {
  return point.x >= outline.left && point.x <= outline.right && point.y >= outline.top && point.y <= outline.bottom;
}

function missesOutline(segment: Segment, outline: Bounds, work: { left: number }, depth = 0): boolean {
  if (--work.left < 0) return false;
  if (separate(segmentBounds(segment), outline)) return true;
  if (isLine(segment)) return !hitsOutline(start(segment), end(segment), outline);
  if (depth === maxDepth || endpointInside(start(segment), outline) || endpointInside(end(segment), outline)) return false;
  return split(segment, 0.5).every((piece) => missesOutline(piece, outline, work, depth + 1));
}

function lineWinding(first: Point, last: Point, point: Point): number {
  const side = cross(subtract(last, first), subtract(point, first));
  if (first.y <= point.y && point.y < last.y && side > 0) return 1;
  if (last.y <= point.y && point.y < first.y && side < 0) return -1;
  return 0;
}

function winding(contour: Contour, point: Point, work: { left: number }): number | undefined {
  const box = { left: point.x, top: point.y, right: point.x, bottom: point.y };
  let total = 0;
  const contribute = (segment: Segment, depth: number): boolean => {
    if (--work.left < 0) return false;
    // Replacing this part by its chord is a homotopy inside its bounds. If
    // the point lies outside, that replacement cannot change its winding.
    if (isLine(segment) ? !hitsOutline(start(segment), end(segment), box) : separate(segmentBounds(segment), box)) {
      total += lineWinding(start(segment), end(segment), point);
      return true;
    }
    if (depth === maxDepth || isLine(segment)) return false;
    return split(segment, 0.5).every((piece) => contribute(piece, depth + 1));
  };
  return contour.every((segment) => contribute(segment, 0)) ? total : undefined;
}

function monotonePieces(segment: Segment): Segment[] {
  const fractions = [...new Set([...extrema(segment, "x"), ...extrema(segment, "y")])]
    .filter((fraction) => fraction > 0 && fraction < 1).sort((a, b) => a - b);
  const pieces: Segment[] = [];
  let remaining = segment;
  let previous = 0;
  for (const fraction of fractions) {
    const [first, last] = split(remaining, (fraction - previous) / (1 - previous));
    pieces.push(first);
    remaining = last;
    previous = fraction;
  }
  return [...pieces, remaining];
}

function sideOfLine(first: Point, last: Point, a: Point, b: Point): boolean {
  const edge = subtract(last, first);
  const x = cross(edge, subtract(a, first));
  const y = cross(edge, subtract(b, first));
  const minimum = epsilon * Math.hypot(edge.x, edge.y);
  return (x > minimum && y > minimum) || (x < -minimum && y < -minimum);
}

function separatesAtJoin(before: Segment, after: Segment, join: Point): boolean {
  const a = start(before);
  const b = end(after);
  return (["x", "y"] as const).some((axis) => {
    const before = a[axis] - join[axis];
    const after = b[axis] - join[axis];
    return (before < -epsilon && after >= 0 || before <= 0 && after > epsilon)
      || (before > epsilon && after <= 0 || before >= 0 && after < -epsilon);
  });
}

function separatedPieces(
  a: Segment,
  b: Segment,
  work: { left: number },
  join?: Point,
  depth = 0,
): boolean {
  if (--work.left < 0) return false;
  // Each piece was split at its axis extrema. Endpoints bound the piece,
  // including every subpiece created below.
  const aBounds = boundsOfPoints([start(a), end(a)]);
  const bBounds = boundsOfPoints([start(b), end(b)]);
  if (separate(aBounds, bBounds)) return true;
  if (join !== undefined && separatesAtJoin(a, b, join)) return true;
  if (isLine(a) && isLine(b)) {
    if (join !== undefined) {
      const first = subtract(start(a), join);
      const last = subtract(end(b), join);
      return Math.abs(cross(first, last)) > epsilon * Math.hypot(first.x, first.y, last.x, last.y);
    }
    return sideOfLine(start(a), end(a), start(b), end(b)) || sideOfLine(start(b), end(b), start(a), end(a));
  }
  if (depth === maxDepth) return false;
  if (Math.max(aBounds.right - aBounds.left, aBounds.bottom - aBounds.top)
    > Math.max(bBounds.right - bBounds.left, bBounds.bottom - bBounds.top)) {
    const [first, last] = split(a, 0.5);
    return separatedPieces(first, b, work, undefined, depth + 1) && separatedPieces(last, b, work, join, depth + 1);
  }
  const [first, last] = split(b, 0.5);
  return separatedPieces(a, first, work, join, depth + 1) && separatedPieces(a, last, work, undefined, depth + 1);
}

function simpleContours(contours: readonly Contour[], work: { left: number }): boolean {
  const pieces = contours.flatMap((contour, id) => {
    const ordered = contour.flatMap(monotonePieces);
    return ordered.map((segment, index) => ({ segment, id, index, length: ordered.length }));
  });
  for (const [index, first] of pieces.entries()) {
    for (const next of pieces.slice(index + 1)) {
      if (first.id === next.id) {
        if (next.index === first.index + 1) {
          if (!separatedPieces(first.segment, next.segment, work, end(first.segment))) return false;
          continue;
        }
        if (first.index === 0 && next.index === next.length - 1) {
          if (!separatedPieces(next.segment, first.segment, work, end(next.segment))) return false;
          continue;
        }
      }
      if (!separatedPieces(first.segment, next.segment, work)) return false;
    }
  }
  return true;
}

function signedArea(segment: Segment, origin: Point): number {
  if (segment.kind === "arc") {
    return cross(subtract(segment.center, origin), subtract(segment.last, segment.first)) + cross(segment.u, segment.v) * segment.sweep;
  }
  const [a, b, c, d] = segment.points;
  const vectors = [subtract(a, origin), subtract(b, a)];
  if (c !== undefined) {
    const first = vectors[1] ?? subtract(b, a);
    const next = subtract(c, b);
    const second = subtract(next, first);
    const degree = d === undefined ? 2 : 3;
    vectors[1] = { x: degree * first.x, y: degree * first.y };
    vectors.push({ x: (degree === 2 ? 1 : 3) * second.x, y: (degree === 2 ? 1 : 3) * second.y });
    if (d !== undefined) vectors.push(subtract(subtract(subtract(d, c), next), second));
  }
  let area = 0;
  for (const [i, first] of vectors.entries()) {
    for (const [j, second] of vectors.entries()) {
      if (i + j > 0) area += cross(first, second) * j / (i + j);
    }
  }
  return area;
}

function effectiveBoundaries(contours: readonly Contour[], rule: Rule): readonly Contour[] | undefined {
  const work = { left: maxWork };
  if (!simpleContours(contours, work)) return undefined;
  const boundaries: Contour[] = [];
  for (const contour of contours) {
    const segment = contour[0];
    if (segment === undefined) continue;
    const origin = start(segment);
    const area = contour.reduce((sum, part) => sum + signedArea(part, origin), 0);
    const span = contour.reduce((largest, part) => {
      const box = segmentBounds(part);
      return Math.max(largest, Math.abs(box.left - origin.x), Math.abs(box.right - origin.x),
        Math.abs(box.top - origin.y), Math.abs(box.bottom - origin.y));
    }, 0);
    const roundoff = Number.EPSILON * span * span * 128 * contour.length;
    if (!Number.isFinite(area) || Math.abs(area) <= Math.max(epsilon, roundoff)) return undefined;
    if (rule === "evenodd") {
      boundaries.push(contour);
      continue;
    }
    let outside = 0;
    for (const other of contours) {
      if (other === contour) continue;
      const value = winding(other, origin, work);
      if (value === undefined) return undefined;
      outside += value;
    }
    // Disjoint simple contours have constant winding immediately outside.
    // An enclosed contour surrounded by fill on both sides cannot cut a ring.
    const inside = outside + Math.sign(area);
    if ((inside === 0) !== (outside === 0)) boundaries.push(contour);
  }
  return boundaries;
}

const normalizedPaths = new Map<string, readonly Contour[] | undefined>();

function boundariesFor(data: string, rule: Rule): readonly Contour[] | undefined {
  if (data.length > pathLimit) return undefined;
  const key = `${rule}:${data}`;
  if (!normalizedPaths.has(key)) {
    const oldest = normalizedPaths.keys().next().value;
    if (normalizedPaths.size >= 32 && oldest !== undefined) normalizedPaths.delete(oldest);
    const contours = normalizePath(data);
    const finite = contours?.every((contour) => contour.every((segment) => bounded(segmentBounds(segment)))) === true;
    normalizedPaths.set(key, finite ? effectiveBoundaries(contours, rule) : undefined);
  }
  return normalizedPaths.get(key);
}

function mapSegment(segment: Segment, matrix: DOMMatrixReadOnly): Segment {
  const point = ({ x, y }: Point): Point => ({ x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f });
  const vector = ({ x, y }: Point): Point => ({ x: matrix.a * x + matrix.c * y, y: matrix.b * x + matrix.d * y });
  return segment.kind === "arc"
    ? { ...segment, first: point(segment.first), last: point(segment.last), center: point(segment.center), u: vector(segment.u), v: vector(segment.v) }
    : { kind: "bezier", points: segment.points.map(point) as [Point, Point, ...Point[]] };
}

function shapeProof(
  data: string,
  rule: Rule,
  matrix: DOMMatrixReadOnly,
  inputs: readonly Element[],
  references: readonly CanvasClipReference[],
): CanvasCustomClip {
  const local = boundariesFor(data, rule);
  const unverified = { ...unverifiedCanvasClip, inputs, references };
  if (local === undefined || !validMatrix(matrix)) return unverified;
  const contours = local.map((contour) => {
    const mapped = contour.map((segment) => mapSegment(segment, matrix));
    return { mapped, geometry: mapped.map((segment) => ({ segment, bounds: segmentBounds(segment) })) };
  });
  if (contours.some(({ geometry }) => geometry.some(({ bounds }) => !bounded(bounds)))) return unverified;
  return {
    kind: "shape", inputs, references,
    contains(outline) {
      if (contours.length === 0 || !bounded(outline)) return false;
      const work = { left: maxWork };
      let total = 0;
      const interior = { x: (outline.left + outline.right) / 2, y: (outline.top + outline.bottom) / 2 };
      for (const { mapped, geometry } of contours) {
        if (geometry.some(({ segment, bounds }) => !separate(bounds, outline) && !missesOutline(segment, outline, work))) return false;
        // Once every effective boundary misses the full outline, the fill
        // is constant on the rectangle. The witness is a winding proof.
        const value = winding(mapped, interior, work);
        if (value === undefined) return false;
        total += value;
      }
      return Math.abs(total) % 2 === 1;
    },
  };
}

function bounded(bounds: Bounds): boolean {
  return [bounds.left, bounds.right, bounds.top, bounds.bottom].every((number) => Math.abs(number) < coordinateLimit);
}

function validMatrix(matrix: DOMMatrixReadOnly): boolean {
  return matrix.is2D && [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].every(Number.isFinite)
    && Number.isFinite(matrix.a * matrix.d - matrix.b * matrix.c) && matrix.a * matrix.d !== matrix.b * matrix.c;
}

function localReference(element: Element, clipPath: string): CanvasClipReference | undefined {
  const match = /^url\((?:"(#[^"\\]+)"|'(#[^'\\]+)'|(#[^\s"'()\\]+))\)$/.exec(clipPath);
  const fragment = match?.[1] ?? match?.[2] ?? match?.[3];
  const root = element.getRootNode();
  if (!element.isConnected || fragment === undefined || !(root instanceof ShadowRoot || root === element.ownerDocument)) return undefined;
  try {
    const id = decodeURIComponent(fragment.slice(1));
    return id.length > 0 ? { root: root as Tree, id } : undefined;
  } catch {
    return undefined;
  }
}

function referenceTarget({ root, id }: CanvasClipReference): Element | null | undefined {
  const nodes = root.querySelectorAll(`#${CSS.escape(id)}`);
  // A same-tree duplicate has no verified resolution model.
  if (nodes.length > 1) return undefined;
  return nodes.item(0);
}

function definitionAncestors(element: Element): Element[] {
  const ancestors: Element[] = [];
  let current: Element | null = element;
  while (current !== null) {
    ancestors.push(current);
    const root = current.getRootNode();
    current = current.assignedSlot ?? current.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  return ancestors;
}

export function hasUnverifiedCanvasPaint(style: CSSStyleDeclaration, allowVerifiedHostFilter = false): boolean {
  const { filter } = style;
  // These exact computed effects change neither the silhouette nor the alpha of the host's pixels.
  const unverifiedFilter = filter !== "none" && (!allowVerifiedHostFilter || (filter !== "grayscale(1)" && filter !== "opacity(1)"));
  return style.maskImage !== "none" || unverifiedFilter || style.opacity === "0" || style.contentVisibility === "hidden";
}

function hasIndependentSvgTransform(style: CSSStyleDeclaration): boolean {
  return [style.rotate, style.scale, style.translate, style.perspective, style.offsetPath].some((value) => value !== "none")
    || style.zoom !== "1";
}

function svgMatrix(style: CSSStyleDeclaration): DOMMatrixReadOnly | undefined {
  if (hasIndependentSvgTransform(style)) return undefined;
  if (style.transform === "none") return new DOMMatrixReadOnly();
  if (style.transformBox !== "view-box" || style.transformOrigin !== "0px 0px") return undefined;
  const matrix = new DOMMatrixReadOnly(style.transform);
  return validMatrix(matrix) ? matrix : undefined;
}

function unmodifiedSvgPaint(style: CSSStyleDeclaration): boolean {
  return style.display !== "none" && style.visibility === "visible" && style.opacity === "1" && !hasUnverifiedCanvasPaint(style);
}

function missingSecondary(element: Element, style: CSSStyleDeclaration, references: CanvasClipReference[]): boolean {
  if (style.clipPath === "none") return true;
  const reference = localReference(element, style.clipPath);
  if (reference === undefined) return false;
  references.push(reference);
  return referenceTarget(reference) === null;
}

function length(value: string): number | undefined {
  return /^-?(?:\d+(?:\.\d*)?|\.\d+)px$/.test(value) ? Number.parseFloat(value) : undefined;
}

function ellipsePath(x: number, y: number, rx: number, ry: number): string {
  if (!(rx > 0 && ry > 0)) return "";
  return ["M", x - rx, y, "A", rx, ry, 0, 1, 1, x + rx, y, "A", rx, ry, 0, 1, 1, x - rx, y, "Z"].join(" ");
}

function rectPath(style: CSSStyleDeclaration): string | undefined {
  const x = length(style.getPropertyValue("x"));
  const y = length(style.getPropertyValue("y"));
  const width = length(style.width);
  const height = length(style.height);
  if (x === undefined || y === undefined || width === undefined || height === undefined) return undefined;
  if (!(width > 0 && height > 0)) return "";
  const propertyX = style.getPropertyValue("rx");
  const propertyY = style.getPropertyValue("ry");
  const valueX = propertyX === "auto" ? undefined : length(propertyX);
  const valueY = propertyY === "auto" ? undefined : length(propertyY);
  if ((propertyX !== "auto" && valueX === undefined) || (propertyY !== "auto" && valueY === undefined)) return undefined;
  const right = x + width;
  const bottom = y + height;
  const rx = Math.min(width / 2, valueX ?? valueY ?? 0);
  const ry = Math.min(height / 2, valueY ?? valueX ?? 0);
  if (!(rx > 0 && ry > 0)) return ["M", x, y, "H", right, "V", bottom, "H", x, "Z"].join(" ");
  return [
    "M", x + rx, y, "H", right - rx, "A", rx, ry, 0, 0, 1, right, y + ry,
    "V", bottom - ry, "A", rx, ry, 0, 0, 1, right - rx, bottom,
    "H", x + rx, "A", rx, ry, 0, 0, 1, x, bottom - ry,
    "V", y + ry, "A", rx, ry, 0, 0, 1, x + rx, y, "Z",
  ].join(" ");
}

function svgPath(geometry: Element, style: CSSStyleDeclaration): string | undefined {
  if (geometry.namespaceURI !== svgNamespace) return undefined;
  switch (geometry.localName) {
    case "path": {
      const d = style.getPropertyValue("d");
      return d === "none" ? "" : /^path\("([^"\\]*)"\)$/.exec(d)?.[1];
    }
    case "rect":
      return rectPath(style);
    case "circle":
    case "ellipse": {
      const x = length(style.getPropertyValue("cx"));
      const y = length(style.getPropertyValue("cy"));
      const circular = geometry.localName === "circle";
      const rx = length(style.getPropertyValue(circular ? "r" : "rx"));
      const ry = circular ? rx : length(style.getPropertyValue("ry"));
      return x === undefined || y === undefined || rx === undefined || ry === undefined ? undefined : ellipsePath(x, y, rx, ry);
    }
    case "polygon":
    case "polyline": {
      if (!(geometry instanceof SVGPolygonElement || geometry instanceof SVGPolylineElement)) return undefined;
      const { animatedPoints } = geometry;
      if (animatedPoints.numberOfItems > segmentLimit) return undefined;
      const points = Array.from({ length: animatedPoints.numberOfItems }, (_, index) => {
        const { x, y } = animatedPoints.getItem(index);
        return [x, y].join(" ");
      });
      return points.length === 0 ? "" : `M ${points.join(" L ")} Z`;
    }
    default:
      return undefined;
  }
}

function readSvgShape(element: Element, clipPath: string, border: Bounds, scale: Point | undefined): CanvasCustomClip {
  const primary = localReference(element, clipPath);
  if (primary === undefined) return unverifiedCanvasClip;
  const target = referenceTarget(primary);
  const references = [primary];
  if (target === undefined) return { ...unverifiedCanvasClip, references };
  if (!(target instanceof SVGClipPathElement)) return { ...unappliedCanvasClip, references };
  const inputs = definitionAncestors(target);
  const unverified = { ...unverifiedCanvasClip, inputs, references };
  const geometry = target.firstElementChild;
  if (geometry === null) return unverified;
  inputs.unshift(geometry);
  if (target.childElementCount !== 1 || scale === undefined || !(element instanceof HTMLElement)) return unverified;
  const view = target.ownerDocument.defaultView;
  if (view === null) return unverified;
  const clipStyle = view.getComputedStyle(target);
  const pathStyle = view.getComputedStyle(geometry);
  // Evaluate both sites even when either one fails, so both dependency IDs stay current.
  const clipSecondary = missingSecondary(target, clipStyle, references);
  const shapeSecondary = missingSecondary(geometry, pathStyle, references);
  const ancestorsSafe = inputs.slice(2).every((ancestor) => {
    if (ancestor.namespaceURI !== svgNamespace) return true;
    const style = view.getComputedStyle(ancestor);
    return unmodifiedSvgPaint(style) && style.clipPath === "none" && style.transform === "none" && !hasIndependentSvgTransform(style);
  });
  if (!clipSecondary || !shapeSecondary || !ancestorsSafe || !unmodifiedSvgPaint(clipStyle) || !unmodifiedSvgPaint(pathStyle)) return unverified;
  const units = target.getAttribute("clipPathUnits");
  if (units !== null && units !== "userSpaceOnUse" && units !== "objectBoundingBox") return unverified;
  if (target.clipPathUnits.baseVal !== target.clipPathUnits.animVal) return unverified;
  const rule = pathStyle.getPropertyValue("clip-rule");
  const data = svgPath(geometry, pathStyle);
  const clipMatrix = svgMatrix(clipStyle);
  const pathMatrix = svgMatrix(pathStyle);
  if (data === undefined || clipMatrix === undefined || pathMatrix === undefined || (rule !== "nonzero" && rule !== "evenodd")) return unverified;
  const x = units === "objectBoundingBox" ? border.right - border.left : scale.x;
  const y = units === "objectBoundingBox" ? border.bottom - border.top : scale.y;
  const screen = new DOMMatrixReadOnly([x, 0, 0, y, border.left, border.top]);
  return shapeProof(data, rule, screen.multiply(clipMatrix).multiply(pathMatrix), inputs, references);
}

export function readCanvasCustomClip(
  element: Element,
  clipPath: string,
  border: Bounds,
  scale: Point | undefined,
  referenceBox: (box: string | undefined) => Bounds | undefined,
): CanvasCustomClip {
  if (clipPath.startsWith("url(")) return readSvgShape(element, clipPath, border, scale);
  if (scale === undefined || !(element instanceof HTMLElement)) return unverifiedCanvasClip;
  const path = /^(?:(border-box|padding-box|content-box|margin-box|fill-box|stroke-box|view-box) )?path\((?:(evenodd|nonzero), )?"([^"\\]*)"\)(?: (border-box|padding-box|content-box|margin-box|fill-box|stroke-box|view-box))?$/.exec(clipPath);
  if (path === null || (path[1] !== undefined && path[4] !== undefined)) return unverifiedCanvasClip;
  const [, before, rule, data, after] = path;
  const box = referenceBox(before ?? after);
  if (data === undefined || box === undefined) return unverifiedCanvasClip;
  const matrix = new DOMMatrixReadOnly([scale.x, 0, 0, scale.y, box.left, box.top]);
  return shapeProof(data, rule === "evenodd" ? "evenodd" : "nonzero", matrix, [], []);
}
