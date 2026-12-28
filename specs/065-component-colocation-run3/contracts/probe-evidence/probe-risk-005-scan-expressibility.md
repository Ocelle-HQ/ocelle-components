# Probe receipt — RISK-005, narrowed claim (AST-scan expressibility)

- **Assumption (narrowed per research R-16)**: a TypeScript-AST dependency scan over
  `packages/elements/src` is expressible with the pinned toolchain (typescript 6.0.3, node:fs/node:path) and
  runs clean, producing the dependency graph. The former second half of RISK-005 (every rejection rule fires
  for its intended reason in plants) is implementation-phase TDD evidence (Principle VIII), owned by the
  architecture gate's invariant lifecycle and the plants job — not a design assumption.
- **Mode**: ci (probe-only step wired into the typecheck job of the probe branch's CI; no mission gate).
- **Run**: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52225230349
- **PR**: https://github.com/Ocelle-HQ/ocelle-components/pull/177 (draft, isolated probe branch)
- **Base**: d59b3e4522d0992802f75085d20fd26534e5475f
- **Tested head**: 34ce99c724a2d723b3e2df12df298d3432fa7f9d (`probe/component-colocation-run3`)
- **Command**: the run's `Typecheck` job, final step:
  `node packages/elements/scripts/architecture-scan-probe.mjs` (after `pnpm run gate:typecheck`).
- **Expected**: exit 0 — the scan parses the nested+flat source tree with the pinned TypeScript and prints the
  dependency graph as JSON.
- **Observed**: `Typecheck: success` (the scan step runs in that job; a non-zero exit would fail the job).
- **Exit**: 0 (job conclusion success).
- **Toolchain**: node 26.13.0, pnpm 12.16.1, typescript 6.0.3 (package.json pins; CI setup action).
- **Isolation**: probe branch isolated; the scan script is probe-only scaffolding (unwired from any mission
  gate); commits never cherry-picked; operator authorization 2026-12-28 (MOES-Media).
- **Limits**: proves API expressibility on this tree, not rule correctness — rule enforcement is proven by the
  implementation-phase gate + its plants (red-first, Principle VIII).