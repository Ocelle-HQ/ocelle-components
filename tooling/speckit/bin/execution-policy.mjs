// Shared strict policy for execution-stage receipts; phase/landing retain their own schemas.
const must = (ok, message) => { if (!ok) throw new Error(message); };
const text = (value) => typeof value === "string" && value.trim().length > 0;
export function findingPolicy(finding, severity = finding.severity) {
  must(["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(severity), finding.id + ": invalid impact");
  must(typeof finding.mandatory === "boolean", finding.id + ": mandatory classification required");
  if (finding.mandatory) must(text(finding.obligation), finding.id + ": mandatory obligation citation required");
  if (severity === "LOW" && !finding.mandatory && finding.route !== "operator")
    must(text(finding.deferralRationale), finding.id + ": low finding deferral rationale required");
  const operator = finding.route === "operator";
  return {blocking: finding.mandatory || severity !== "LOW" || operator,
    operator, deferrable: severity === "MEDIUM" && !finding.mandatory && !operator};
}

// The explicit decision is recorded by the operator, not a reviewing or fixing agent.
// Pin exact receipt bytes and the candidate so changed evidence cannot inherit a waiver.
export function executionDeferrals(decision, expected, blockers) {
  if (decision === null) return [];
  must(decision?.schema === "ocelle-execution-deferral/v1" &&
    decision.accepted_by === "human:operator" && decision.round === expected.round &&
    decision.input_digest === expected.input_digest &&
    JSON.stringify(decision.receipts) === JSON.stringify(expected.receipts), "stale or invalid execution deferral");
  must(Array.isArray(decision.findings) && decision.findings.length > 0, "execution deferral: findings required");
  const seen = new Set();
  for (const f of decision.findings) {
    must(f && text(f.id) && !seen.has(f.id) && text(f.rationale) && text(f.followUp),
      "execution deferral: unique ID, rationale and follow-up required");
    must(blockers.some(b => b.id === f.id && b.deferrable), "execution deferral: ineligible finding " + f.id);
    seen.add(f.id);
  }
  return [...seen];
}
