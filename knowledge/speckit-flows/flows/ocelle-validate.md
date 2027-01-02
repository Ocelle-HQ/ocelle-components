# Ocelle Validate — empirical validation (v1)

[Normative protocol](../../../tooling/speckit/validation-protocol.md).

```mermaid
flowchart TD
  R[Research decision or operator hypothesis] --> H[Maya: falsifiable hypotheses]
  H --> D[Timmy: experimental contract]
  D --> C[Rik, Andy, Peter, Vera: independent design review]
  C -->|Blocking; bounded revision| D
  C -->|Ready| G{Human design approval}
  G -->|Approved| T[Timmy: independent harness first]
  T --> P[Ivan: zero, one or two independently authored experimental peers]
  P --> F[Freeze exact candidate revision]
  F --> A{Human run authorization}
  A -->|Authorized| E[Fresh Timmy: bounded captures and controls]
  E --> S[Alice: synthesize supported, refuted or inconclusive]
  S --> V[Rik, Andy, Peter, Timmy, Vera: independent results review]
  V -->|Blocking; same candidate, within budget| A
  V -->|Ready| Q{Human decision}
  Q -->|Proceed| I[Eligible for separate delivery triage]
  Q -->|Revise or retest| N[New validation mission only with approval]
  Q -->|Abandon| X[Complete]
```

The design cap is three rounds. Evidence collection is limited to 1–3 operator-authorized
rounds on the frozen candidate. Cap exhaustion or approval rejection stops; no override.
Optional experimental peers are dossier-local and never production code. Heavy checks use
existing operator-authorized CI, not an active delivery worktree. No automatic transition
from empirical evidence into implementation.

V2: use init-brief on a new operator-approved exact baseline to consume accepted pinned
research consolidation, map source cases/controls/findings/conflicts and revalidation,
then follow the same design/run/final gates. A valid experiment can refute a hypothesis;
invalid/ incomplete execution is inconclusive, never support. Historical v1 remains readable.
