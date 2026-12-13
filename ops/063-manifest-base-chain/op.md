---
op: 063
triage: triage/063-manifest-base-chain.md
issues: [58]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 063: Discover the manifest's internal superclass chain

## Intent

The analyzer can link a complete superclass chain when it receives the relevant source modules. The generator currently supplies the published element sources and two named bases. Discover reachable internal bases from the declarations so a deeper base's documented properties, attributes and events reach its descendants in the manifest. [Issue #58](https://github.com/Ocelle-HQ/ocelle-components/issues/58) · [Approved triage](../../triage/063-manifest-base-chain.md)

## Acceptance

- The normal generator and raw analyzer CLI read a published custom element, its immediate internal base and a deeper internal base reached by a relative source edge. The element's inherited properties, attributes and events carry the analyzer's exact declaring class and module provenance. Internal base modules and declarations are absent from the published module list.
- The normal manifest gate accepts an independently specified complete manifest for the chain. Removing one deeper inherited row yields its exact stale finding and regeneration remedy. A legacy-shaped manifest missing all deeper entries fails with each missing member identified, reproducing the old generator and gate's false pass on those inputs.
- The current element inventory and serialized manifest match the active baseline exactly. Existing manifest checks and Plants retain their findings and exit behavior.

## Constitution principles touched

Principle I applies to complete public metadata, Principle VII to the approved `none` scope, and Principle VIII to real generator and gate assertions proved red before implementation.
