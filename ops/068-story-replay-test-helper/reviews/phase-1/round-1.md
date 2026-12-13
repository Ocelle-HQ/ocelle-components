---
phase: 1
round: 1
reviewer: human:MOES-Media (operator round, recorded by the orchestrator)
verdict: changes_requested
base: 7c81cbca36db05030974b2923b3dbf228aae7b10
head: f2b12df1fb9f2df4d519465949e90bacec67fc61
tdd_check: pass
---

# Preserve exact file identity in historical replay

The signed configured replay retained all 17 historical assertions and passed all four current test files. Its independent static assessment identified two file-identity corrections. The operator's standing approval covers this fix round. [Canonical replay](tdd-check.json)

1. Attribute changed lines to the exact discovered Git path. The per-file diff currently interprets legitimate filenames containing pattern characters as pathspecs. Keep the configured selection glob and use literal identity only for the discovered file. Exercise two changed files with distinct line changes and independently verify each file's hunks. [Per-file diff](../../../../gates/bin/story-evidence.ts#L263)
2. Require one linked name for the opened detached regular test file before writing its verified historical bodies. Preserve the existing no-follow mode, regular-file and blob checks. Exercise the metadata guard in the disposable worktree, require no call to setup or the runner on refusal, and retain the exact single-file success. [Detached writer](../../../../gates/lib/story-test-overlay.ts#L219)

Record the intended native assertions in `red.sh 1 fix-1`, then apply the two scoped guards. Repeat the configured historical and committed-head replays before the exact #29 consumer proof. Preserve the prior successful receipts and the shared #111 causal-control handoff.
