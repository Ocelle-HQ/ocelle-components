---
round: 1
verdict: approved
base: b843a430f7bac08aca55b9797c2560acf5ab153e
head: 3aa9d4a866217675aefa64239f402160062f5281
---

# Independent landing review, round 1

No blocking implementation findings. This approval covers the integrated diff and the reviewed image replacements. The final folded revision still needs fresh replay and a successful hosted verdict before merge.

## Product and design

I checked the clipping reader, geometry kernel, viewport placement and component against FR-001 through FR-007. The new helpers remain internal. They add no event, public entry point or network dependency. The parser caps work, records a bounded local path cache, and recomputes live references and transforms. Same-tree fragment lookup escapes decoded IDs. Ambiguous definitions, unsupported operations, nonfinite geometry and exhausted budgets withhold proof. Known unapplied references retain the other effective constraints. The full-outline test considers contacts and holes before the native paint witness. Placement seeds do not authorize focus.

The component observes definition changes and invalidates queued work across reconnects. Capture rechecks the source and handle. The one-proposal handoff retains the original action, validates focus ownership and uses scroll-preserving recovery. The native Tab margin and focused dock stacking address separate clearance problems. I checked the signed stroke, native scroll, delayed handoff and recovery cases. The restriction to supported static clip behavior and the cost of the larger graph are described in the contract and [verification](../../verification.md).

## Tests and gates

The two phase receipts for `d6e3ea003` report 22 selected suites each, zero head exits and no problems. The recorded failures comprise 40, 4, 2 and 2 in Phase 1 and 17 in Phase 2. All package sources and tests match that reviewed revision. I checked changes to existing assertions. The scroll fixture still checks a nonzero offset before and after recovery. The placement expectations derive coordinates from measured geometry before the action, preserve exact equality and check resulting focus or paint. I found no new skip, assertion bypass or mutation exemption.

[CI 49424718008](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49424718008) passed the stock Mutation aggregate and all 40 shards, Sonar, lint, typecheck and Accessibility. Visual, Unit and Plants failed before image adoption. I compared all 24 changed PNG digests against the [per-image approvals](visual-image-review.md) and hosted stock results. They match exactly. No other baseline changed. I also matched the benchmark candidate tree to `d52cf206d` and verified all 36 trials completed, with interception and named proposals in all 18 candidate trials.

The optional benchmark checks registered worktrees and served bundle identities and returns a failure for fatal, incomplete, omitted or missed candidate outcomes. It is a verification tool. No gate, registry, fixture selector, workflow, threshold or existing gate exit contract changed. The required Visual, Unit and Plants checks must confirm the adopted images on the actual merge candidate along with every other required check.
