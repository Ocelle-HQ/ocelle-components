# Ocelle Research — standalone discovery (v6)

```mermaid
flowchart TD
  A[Operator initializes isolated research worktree] --> B[Rita: scope and exclusions]
  B --> C[Maya: criteria, comparison and validation scenarios]
  C --> C1[Timmy: independent methodology challenge]
  C1 --> C2{Method blockers resolved?}
  C2 -- no, budget remains --> C
  C2 -- no, cap --> X[Stop]
  C2 -- yes --> D{Operator approves method?}
  D -- no --> X
  D -- yes --> E[Rita: two independent streams and exact retrievals and raw captures]
  E --> F[Timmy: bounded probes]
  F --> G[Alice: evidence, alternatives and scenario case matrix]
  G --> H[Rik, Andy, Timmy, Vera: independent assurance]
  H --> I{All blockers resolved?}
  I -- no, group by shared defect without dropping IDs --> E
  I -- no, cap --> X
  I -- yes --> R[Vera: current source and search reconciliation]
  R --> S{Fresh and no material or unknown drift?}
  S -- no --> X
  S -- yes --> J{Operator decision on exact digest}
  J -- eligible adopt or pilot --> K[Draft ADR / issue handoff]
  J -- defer or decline --> L[Archive decision]
  K --> V[Vera: independent handoff verification]
  V --> W{Accurate and no blockers?}
  W -- no, numbered draft revision --> K
  W -- no, cap --> X
  W -- yes --> M[Separate approval and normal delivery triage]
```

See [research protocol](../../../tooling/speckit/research-protocol.md).
V1, v2 and v3 dossiers retain their original gates and digests. V3 adds scope fidelity,
required discovery coverage, outcome-neutral controls and comparable complete alternatives. No delivery mission, ADR ratification or GitHub
publication is implicitly authorized.

V4 adds pre-approval executable decision-policy reconciliation and scope-item checks;
source/search/claim item mappings and independent per-item coverage; stable identities and
explicit source/search and alternative lineage between rounds; a previous-candidate digest
chain; and a deterministic citation/evidence appendix enforced at synthesis. Only new v4
missions use these contracts. Existing v1–v3 missions remain pinned.

V5 additionally enforces exact source and search retrieval commands, lossless blocker grouping
after independent assurance, approved scenario IDs mapped to planned/uncovered validation cases,
and a separate independent review of draft handoff claims before completion. Existing v1–v4
missions and decisions remain pinned.

V6 separates expected, pre-approved observed negative retrieval controls from unavailable content.
Material/unknown drift still stops the original decision. For eligible redundant-channel cases only,
use a new isolated reconciliation worktree:
```mermaid
flowchart TD
  A[Operator pins original and corroborating dossiers] --> B[Verify legacy candidate digests and immutable full file]
  B --> C[Vera: independent narrow rechecks and proof receipt]
  C --> D{Operator accepts exact reviewed digest?}
  D -- no --> E[Reject or stop]
  D -- yes --> F[Separate reconciliation decision]
  F --> G[Original gate remains blocked; separate authorization for next validation]
```
Existing research manifests remain unchanged.

V7: exact operator-approved installed baseline, status-pinned discovery, independently
challenged structured admission policy; contradictions block methodology approval. Reconcile
v2 exposes deadline and choice semantics. Consolidation v2 derives legacy scenario and
individual control inventory without rewriting historical ledgers.
