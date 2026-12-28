---
name: ocelle-change-impact
description: Determine cross-cutting consumers, compatibility baselines, architectural obligations and high-risk feasibility assumptions for a new mission before implementation.
---

# Change-impact analysis

Read the approved mission scope and current repository at the supplied pre-change pin. Read
`tooling/speckit/design-assurance.md` for the required artifact and validation procedure.

1. Enumerate artifacts that change (including renames, generated files, build output and tests).
2. Follow their actual consumers recursively; read gate scripts, registry and fixture contracts, test
   discovery, differential selectors, downstream entry points and documentation rather than assuming
   filename search alone is complete. Record searches, pin, exact citations and limits.
3. For each of the eight categories, identify impacted consumers and baseline, compatibility decision
   and observable verification, or evidence-backed inapplicability. Capture architectural invariants,
   indirect dependencies, exceptions, positive/negative/error controls and lifecycle.
4. Identify high-risk empirical assumptions and secure bounded isolated executable proofs, using the
   orchestrator's authorized CI for expensive checks. Record outcome honestly. Do not mutate the mission
   implementation or grant GitHub writes to a review role.
5. Produce the plan assurance artifact when assigned as Planner Pim; in a review role, independently
   challenge it and write only the assigned finding/receipt file. Use the ordinary plan/fix/review loop
   and operator gates. No work outside the assigned scope.
