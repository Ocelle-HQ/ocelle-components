# Ocelle Research — standalone discovery

```mermaid
flowchart TD
  A[Operator initializes isolated research worktree] --> B[Rita: scope]
  B --> C[Maya: methodology]
  C --> D{Operator approves method?}
  D -- no --> X[Stop]
  D -- yes --> E[Rita: two independent streams]
  E --> F[Timmy: bounded probes]
  F --> G[Alice: synthesize]
  G --> H[Rik, Andy, Timmy, Vera: independent assurance]
  H --> I{All blockers resolved?}
  I -- no, budget remains --> E
  I -- no, cap --> X
  I -- yes --> J{Operator decision}
  J -- adopt or pilot --> K[Draft ADR / issue handoff]
  J -- defer or decline --> L[Archive decision]
  K --> M[Separate approval and normal delivery triage]
```

See [research protocol](../../../tooling/speckit/research-protocol.md).
No delivery mission, ADR ratification or GitHub publication is implicitly authorized.
