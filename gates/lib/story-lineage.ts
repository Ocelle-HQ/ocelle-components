// Explicit, independently reviewed final-test lineage. Historical discovery is never replaced.
import { assertionKey } from "./test-evidence.ts";
import type { Assertion } from "./test-evidence.ts";

interface TestBlob { readonly path: string; readonly blob: string | null }
interface HistoricalRed { readonly label: string; readonly sha: string; readonly assertions: readonly Assertion[] }
interface Context {
  readonly phase: number; readonly base: string; readonly reds: readonly HistoricalRed[];
  readonly testFiles: readonly TestBlob[]; readonly scaffold: boolean;
}
interface Mapping { label: string; from: string; to: Assertion; reason: string }
interface Extra { lane: string; assertion: Assertion; reason: string }
interface Descriptor {
  schema: string; phase: number; base: string; redCommits: {label: string; sha: string}[];
  testFiles: TestBlob[]; mappings: Mapping[]; additional: Extra[];
}

function guard(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error("post-red lineage: " + detail);
}
function nonempty(x: unknown): x is string { return typeof x === "string" && x.trim().length > 0; }
function valid(x: Assertion, paths: ReadonlySet<string>): boolean {
  const s = x?.source;
  return nonempty(x?.project) && paths.has(x?.file) && nonempty(x?.test) && s !== undefined
    && nonempty(s.text) && Number.isSafeInteger(s.occurrence) && s.occurrence > 0
    && Number.isSafeInteger(s.line) && s.line > 0 && x.helper === undefined;
}
function unique(items: readonly Assertion[]): Assertion[] {
  return [...new Map(items.map(a => [assertionKey(a), a])).values()];
}
export function projectLineage(raw: unknown, c: Context): {
  byLane: Record<string, Assertion[]>; head: Assertion[]; reviewIds: string[];
} {
  const d = raw as Descriptor;
  guard(d?.schema === "ocelle-tdd-lineage/v1" && d.phase === c.phase && d.base === c.base, "schema, phase or base mismatch");
  guard(Array.isArray(d.redCommits) && JSON.stringify(d.redCommits) === JSON.stringify(c.reds.map(({label,sha}) => ({label,sha}))), "historical red ledger mismatch");
  guard(Array.isArray(d.testFiles) && JSON.stringify(d.testFiles) === JSON.stringify(c.testFiles), "final test blob inventory mismatch");
  guard(Array.isArray(d.mappings) && Array.isArray(d.additional) && d.mappings.length + d.additional.length > 0, "missing mappings or additional failures");
  guard(c.reds.length > 0 && c.reds.every(r => r.assertions.length > 0), "historical assertion evidence missing");
  const paths = new Set(c.testFiles.filter(f => f.blob !== null).map(f => f.path));
  const mapped = new Map<string, Assertion>();
  const reviewIds: string[] = [];
  for (const [i,m] of d.mappings.entries()) {
    guard(m && nonempty(m.reason) && nonempty(m.from) && valid(m.to,paths), "invalid mapping");
    guard(c.reds.some(r => r.label === m.label && r.assertions.some(a => assertionKey(a) === m.from)), "unknown historical assertion");
    const key = JSON.stringify([m.label,m.from]);
    guard(!mapped.has(key), "duplicate historical mapping");
    mapped.set(key,m.to);
    reviewIds.push("mapping:" + m.label + ":" + i);
  }
  const byRed = new Map(c.reds.map(r => [r.label,r.assertions.map(a => mapped.get(JSON.stringify([r.label,assertionKey(a)])) ?? a)]));
  for (const assertions of byRed.values()) guard(unique(assertions).length === assertions.length, "collapsed historical assertions");
  const initial = byRed.get("phase") ?? unique([...byRed.values()].flat());
  const byLane: Record<string, Assertion[]> = Object.create(null);
  byLane.base = [...initial];
  if(c.scaffold) byLane.scaffold = [...initial];
  for (const [label, assertions] of byRed) if(label !== "phase") byLane[label] = [...assertions];
  for (const [i,e] of d.additional.entries()) {
    guard(e && Object.hasOwn(byLane,e.lane) && nonempty(e.reason) && valid(e.assertion,paths), "invalid additional failure lane or identity");
    const lane = byLane[e.lane];
    guard(lane !== undefined, "unknown additional lane");
    guard(!lane.some(a => assertionKey(a) === assertionKey(e.assertion)), "duplicate additional failure");
    lane.push(e.assertion);
    reviewIds.push("additional:" + e.lane + ":" + i);
  }
  return {byLane,head:unique(Object.values(byLane).flat()),reviewIds:[...reviewIds,...c.testFiles.map(f => "file:" + f.path)]};
}
