import { riskIntegrity } from "./probe-integrity.mjs";
import { findingPolicy } from "./execution-policy.mjs";
// Structural checks only. Independent reviewers verify actual sources, completeness and probe execution.
const must = (ok, message) => { if (!ok) throw new Error("design assurance: " + message); };
const object = (x, label) => { must(x && typeof x === "object" && !Array.isArray(x), label + ": object required"); return x; };
const list = (x, label) => { must(Array.isArray(x), label + ": array required"); return x; };
const string = (x, label) => { must(typeof x === "string" && x.trim().length > 0, label + ": evidence required"); return x; };
const sha = (x, label) => { must(typeof x === "string" && /^[0-9a-f]{40}$/.test(x), label + ": full SHA required"); };
function ids(actual, expected, label) {
  must(new Set(actual).size === actual.length, label + ": duplicate IDs");
  if (expected) must(actual.length === expected.length && expected.every(id => actual.includes(id)), label + ": incomplete or unexpected inventory");
}
const CATEGORIES = ["public-api", "build-packaging", "stories-visual-accessibility", "mutation",
  "manifest-registration", "governance-evidence", "dependencies-ownership", "docs-consumers"];
export const REGRESSION_TOPICS = ["impact-completeness", "baseline-compatibility", "gate-contracts", "feasibility-proof", "task-coverage"];

export function planAssurance(data) {
  object(data, "plan");
  must(["ocelle-design-assurance/v1","ocelle-design-assurance/v2","ocelle-design-assurance/v3"].includes(data.schema), "unknown schema");
  sha(data.base, "base");
  string(data.scope, "scope");
  string(data.discovery, "repository discovery");
  const invariants = list(data.invariants, "invariants");
  must(invariants.length > 0, "at least one invariant is required, including preserve-only missions");
  const obligations = [];
  for (const i of invariants) {
    object(i, "invariant");
    must(/^INV-\d+$/.test(i.id), "invalid invariant ID");
    obligations.push(i.id);
    for (const field of ["rule", "authority", "enforcement", "transitive", "exceptions", "positive", "negative", "error", "lifecycle"])
      string(i[field], i.id + " " + field);
  }
  const impact = list(data.impact, "impact");
  ids(impact.map(c => object(c,"category").id), CATEGORIES, "impact categories");
  for (const c of impact) {
    string(c.evidence, c.id + " source search / rationale");
    must(["impacted", "not-applicable"].includes(c.status), c.id + ": invalid status");
    const rows = list(c.obligations, c.id + " obligations");
    must((c.status === "impacted") === (rows.length > 0), c.id + ": impacted category needs obligations; N/A needs none");
    for (const row of rows) {
      object(row, "impact obligation");
      must(/^IMP-\d+$/.test(row.id), "invalid impact ID");
      obligations.push(row.id);
      for (const field of ["consumer", "baseline", "source", "verification"]) string(row[field], row.id + " " + field);
      must(["preserve", "intentional-change"].includes(row.decision), row.id + ": invalid compatibility decision");
      string(row.decisionEvidence, row.id + " decision evidence");
    }
  }
  ids(obligations, null, "design obligations");
  string(data.assumptionScope, "assumption discovery / none rationale");
  const assumptions = list(data.assumptions, "assumptions");
  const pending = [];
  ids(assumptions.map(a => object(a, "assumption").id), null, "assumptions");
  for (const a of assumptions) {
    must(/^RISK-\d+$/.test(a.id), "invalid assumption ID");
    for (const field of ["claim", "source", "rationale"]) string(a[field], a.id + " " + field);
    must(["high", "low"].includes(a.risk), a.id + ": invalid risk");
    if (!data.schema.endsWith("/v1")) riskIntegrity(a);
    if (a.risk === "low") { must(a.probe === undefined, a.id + ": low risk must use rationale, not a purported probe"); continue; }
    const p = object(a.probe, a.id + " probe");
    for (const field of ["command", "expected"]) string(p[field], a.id + " " + field);
    must(["pending", "failed", "passed"].includes(p.status), a.id + ": invalid probe status");
    if (p.status !== "passed") { string(p.reason, a.id + " probe gap"); pending.push(a.id); continue; }
    must(["local", "ci"].includes(p.mode), a.id + ": invalid probe mode");
    sha(p.base, a.id + " probe base"); sha(p.head, a.id + " probe head");
    must(p.base === data.base, a.id + ": probe baseline differs from assurance base");
    must(p.exit === 0, a.id + ": probe assertion must exit zero");
    for (const field of ["observed", "toolchain", "evidence", "isolation"]) string(p[field], a.id + " " + field);
    if (p.mode === "ci") must(typeof p.run === "string" && /^https:\/\/github\.com\/[^/]+\/[^/]+\/actions\/runs\/\d+(?:\/job\/\d+)?$/.test(p.run), a.id + ": exact CI run URL required");
  }
  return { base: data.base, obligations, pending, ready: pending.length === 0 };
}

export function assuranceTasks(assurance, contract) {
  const mappings = list(contract.assuranceTasks, "execution mappings");
  ids(mappings.map(m => object(m,"mapping").id), assurance.obligations, "execution obligation mappings");
  const tasks = new Map(contract.tasks.map(t => [t.id, t]));
  function depends(id, ancestor) {
    const seen = new Set(), queue = [id];
    while (queue.length) {
      const current = queue.pop();
      if (current === ancestor) return true;
      if (seen.has(current)) continue;
      seen.add(current);
      queue.push(...(tasks.get(current)?.dependsOn ?? []));
    }
    return false;
  }
  for (const m of mappings) {
    must(tasks.has(m.owner), m.id + ": owner must be an existing task");
    const proofs = list(m.verify, m.id + " verification tasks");
    must(proofs.length > 0, m.id + ": verification task required");
    ids(proofs, null, m.id + " verification");
    for (const proof of proofs)
      must(tasks.has(proof) && depends(proof, m.owner), m.id + ": verification must be the owner or explicitly depend on it");
  }
  return { mapped: mappings.length };
}

export function regressionReview(review, snapshot, round, strict = false) {
  object(review, "regression review");
  must(review.schema === "ocelle-design-regression/v1" && review.reviewer === "reviewer-renata" &&
    review.complete === true && review.round === round, "invalid regression receipt");
  sha(review.head, "review head");
  must(review.input_digest === snapshot.digest, "stale regression review");
  const topics = list(review.topics, "regression topics");
  ids(topics.map(t => object(t,"topic").id), REGRESSION_TOPICS, "regression topics");
  const findings = list(review.findings, "regression findings");
  ids(findings.map(f => object(f,"finding").id), null, "regression findings");
  for (const f of findings) {
    must(/^REG-\d+$/.test(f.id), "invalid regression finding ID");
    must(["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(f.severity) && ["tasks", "operator"].includes(f.route), f.id + ": invalid classification");
    for (const field of ["claim", "evidence", "remedy"]) string(f[field], f.id + " " + field);
  }
  const policy = f => strict ? findingPolicy(f) : {blocking:["CRITICAL", "HIGH"].includes(f.severity) || f.route === "operator",deferrable:false};
  const blocks = f => policy(f).blocking;
  const blockers = findings.filter(blocks).map(f=>({id:f.id,deferrable:policy(f).deferrable,claim:f.claim}));
  for (const t of topics) {
    string(t.evidence, t.id + " evidence");
    must(["checked", "not-applicable", "unknown"].includes(t.assessment), t.id + ": invalid assessment");
    if (t.assessment === "unknown") must(blockers.some(f => f.id === t.finding && !f.deferrable), t.id + ": unknown requires a blocking finding");
  }
  const blocking = findings.filter(blocks).length;
  const operator_required = findings.filter(f => f.route === "operator").length;
  return {blocking, operator_required, findings: findings.length, blockers, ready: blocking === 0};
}
