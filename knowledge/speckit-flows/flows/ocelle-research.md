# Ocelle Research — standalone discovery (v4)

```mermaid
flowchart TD
  A[Operator initializes isolated research worktree] --> B[Rita: scope and exclusions]
  B --> C[Maya: neutral criteria and comparison axis]
  C --> C1[Timmy: independent methodology challenge]
  C1 --> C2{Method blockers resolved?}
  C2 -- no, budget remains --> C
  C2 -- no, cap --> X[Stop]
  C2 -- yes --> D{Operator approves method?}
  D -- no --> X
  D -- yes --> E[Rita: two independent streams and raw captures]
  E --> F[Timmy: bounded probes]
  F --> G[Alice: evidence and alternative/lifecycle matrix]
  G --> H[Rik, Andy, Timmy, Vera: independent assurance]
  H --> I{All blockers resolved?}
  I -- no, budget remains --> E
  I -- no, cap --> X
  I -- yes --> R[Vera: current source and search reconciliation]
  R --> S{Fresh and no material or unknown drift?}
  S -- no --> X
  S -- yes --> J{Operator decision on exact digest}
  J -- eligible adopt or pilot --> K[Draft ADR / issue handoff]
  J -- defer or decline --> L[Archive decision]
  K --> M[Separate approval and normal delivery triage]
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
