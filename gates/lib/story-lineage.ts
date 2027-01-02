// Explicit, independently reviewed final-test lineage. Historical discovery is never replaced.
import { assertionKey } from "./test-evidence.ts";
import type { Assertion } from "./test-evidence.ts";

interface TestBlob { readonly path: string; readonly blob: string | null }
interface HistoricalRed { readonly label: string; readonly sha: string; readonly assertions: readonly Assertion[] }
interface Context {
  readonly phase: number; readonly base: string; readonly reds: readonly HistoricalRed[];
  readonly testFiles: readonly TestBlob[]; readonly scaffold: boolean;
}

function guard(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error("post-red lineage: " + detail);
}
function nonempty(x: unknown): x is string { return typeof x === "string" && x.trim().length > 0; }
function object(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}
function valid(x: unknown, paths: ReadonlySet<string>): x is Assertion {
  if (!object(x) || !object(x.source)) return false;
  const s = x.source;
  return nonempty(x.project) && typeof x.file === "string" && paths.has(x.file) && nonempty(x.test)
    && nonempty(s.text) && typeof s.occurrence === "number" && Number.isSafeInteger(s.occurrence) && s.occurrence > 0
    && typeof s.line === "number" && Number.isSafeInteger(s.line) && s.line > 0 && x.helper === undefined;
}
function unique(items: readonly Assertion[]): Assertion[] {
  return [...new Map(items.map(a => [assertionKey(a), a])).values()];
}
export function projectLineage(raw: unknown, c: Context): {
  byLane: Record<string, Assertion[]>; head: Assertion[]; reviewIds: string[];
} {
  guard(object(raw) && raw.schema === "ocelle-tdd-lineage/v1" && raw.phase === c.phase && raw.base === c.base, "schema, phase or base mismatch");
  guard(Array.isArray(raw.redCommits) && JSON.stringify(raw.redCommits) === JSON.stringify(c.reds.map(({label,sha}) => ({label,sha}))), "historical red ledger mismatch");
  guard(Array.isArray(raw.testFiles) && JSON.stringify(raw.testFiles) === JSON.stringify(c.testFiles), "final test blob inventory mismatch");
  guard(Array.isArray(raw.mappings) && Array.isArray(raw.additional) && raw.mappings.length + raw.additional.length > 0, "missing mappings or additional failures");
  guard(c.reds.length > 0 && c.reds.every(r => /^(?:phase|fix-\d+)$/.test(r.label) && r.assertions.length > 0), "historical assertion evidence missing");
  const mappings: readonly unknown[] = raw.mappings;
  const additional: readonly unknown[] = raw.additional;
  const paths = new Set(c.testFiles.filter(f => f.blob !== null).map(f => f.path));
  const mapped = new Map<string, Assertion>();
  const reviewIds: string[] = [];
  for (const [i,m] of mappings.entries()) {
    guard(object(m), "invalid mapping");
    const { label, from, to, reason } = m;
    guard(nonempty(label) && nonempty(reason) && nonempty(from) && valid(to,paths), "invalid mapping");
    guard(c.reds.some(r => r.label === label && r.assertions.some(a => assertionKey(a) === from)), "unknown historical assertion");
    const key = JSON.stringify([label,from]);
    guard(!mapped.has(key), "duplicate historical mapping");
    mapped.set(key,to);
    reviewIds.push(`mapping:${label}:${String(i)}`);
  }
  const byRed = new Map(c.reds.map(r => [r.label,r.assertions.map(a => mapped.get(JSON.stringify([r.label,assertionKey(a)])) ?? a)]));
  for (const assertions of byRed.values()) guard(unique(assertions).length === assertions.length, "collapsed historical assertions");
  const initial = byRed.get("phase") ?? unique([...byRed.values()].flat());
  const byLane: Record<string, Assertion[]> = {};
  byLane.base = [...initial];
  if(c.scaffold) byLane.scaffold = [...initial];
  for (const [label, assertions] of byRed) if(label !== "phase") byLane[label] = [...assertions];
  for (const [i,e] of additional.entries()) {
    guard(object(e), "invalid additional failure lane or identity");
    const { lane: name, assertion, reason } = e;
    guard(typeof name === "string" && Object.hasOwn(byLane,name) && nonempty(reason) && valid(assertion,paths), "invalid additional failure lane or identity");
    const lane = byLane[name];
    guard(lane !== undefined, "unknown additional lane");
    guard(!lane.some(a => assertionKey(a) === assertionKey(assertion)), "duplicate additional failure");
    lane.push(assertion);
    reviewIds.push(`additional:${name}:${String(i)}`);
  }
  return {byLane,head:unique(Object.values(byLane).flat()),reviewIds:[...reviewIds,...c.testFiles.map(f => "file:" + f.path)]};
}
