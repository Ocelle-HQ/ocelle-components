# Operator decisions for phase 2

## CAP-076-01: non-src mutation-shard timeout cap 10 -> 15 min

- Decision: raise the non-src mutation-shard timeout cap in
  `.github/workflows/ci.yml` from 10 to 15 minutes, with the gate contract
  pin synced in the same wave.
- Approved by: operator, Run 4 (multiple-choice decision "raise-cap").
- Rationale (commit 40a331cc9): the densest mutant region
  (packages/elements/scripts/flatten-for-build.ts:61-90, 45 regex-driven
  mutants) finished its whole sweep seconds inside the old 10-minute cap
  before the job was killed; 15 min gives headroom under CI load.
- Policy impact: none. Every mutant still runs and Timeout remains a
  passing verdict; mutation detection is unchanged.
- Commits: 40a331cc9 (ci.yml cap), 56ea0bdc5 (contract pin sync in
  gates/test/ci-workflow.test.ts).
- Recorded 2027-01-01 in response to ARCH-001
  (reviews/phase-2/architecture-1.json): the approval was claimed in the
  commit message but had no in-repo decision record.

## ARCH-002 disposition: P-2a receipt filename alignment

- execution-contract.json T013's write scope names
  reviews/phase-2/p2a-receipt.md; the receipt had been committed as
  p-2a.md. Renamed in an evidence-only commit to align the tree with the
  contract write scope; no content change. The architecture receipt
  (8752ca62a) independently re-verified the receipt content.