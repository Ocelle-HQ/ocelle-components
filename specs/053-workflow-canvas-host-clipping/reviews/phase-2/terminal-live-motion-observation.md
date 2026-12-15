# Historical Phase 2 live-motion replay observation

The terminal wrapper JSON has SHA-256 `4cc0fd94f527159c8ebb540e5fb408d546867e1791657d14c4537cce0ecf2165`. It identifies the original Phase 2 base `63f6e1c80333be85bfba443d02bdaf6700cf9388`, signed red producer `ba940a0693b12ff3e284a2b7e60824d3d1ad31fb`, tested upstream `7200ba9edcbdebe26fcfe2486a7831e60caf93ad` and tested head `e1c305608eec0e970f947f1315d7629bd6557df3`. The replay base `5cf83abd2774c476e0f478f50e7b8a2a7edaf2d4` has the original base and the tested upstream as ordered parents.

| Lane | Terminal outcome | Raw lane log SHA-256 |
| --- | --- | --- |
| Signed producer | Exit 1. Three project and file selections, 17 reached red assertions. | `e029f3b5b870d85aae63067f16b0edd890ae51408b6ef68cf403e2f2bc303480` |
| Tests on projected base | Exit 1. Three project and file selections, 17 reached red assertions. | `80d7d824f04d1be12c144b5dcd5cc7c1a0f06e7935fd8cff9374c6a5b9227584` |
| Independent head | Exit 2. Invalid result after 5191.873 seconds with 413 selections and no accepted assertion records. | `99860c503ed618edd6e67ade101f6eedf069ae7da08f8ad508e103f2a5847540` |

All three lanes report no resume. The two fresh red lanes each match the 17 unique historical assertion identities by project, path, test name, exact source text and occurrence. The wrapper result is `fail`.

The head receipt identifies a non-assertion error in `elements-browser` at `packages/elements/test/browser/workflow-canvas.test.ts`, in the test named “workflow canvas live motion in the strict-CSP aggregate > keeps viewport and host route updates direct with reduced motion and retains normal final geometry and focus”. The complete named describe block is byte-identical across the original base, signed producer and tested head, with SHA-256 `ba4d487462da83e7a027b19194fb642f99a9a003d0ee72c3eaaf069bd01c889e`. The head receipt retains the case and classification. It does not retain the underlying exception, stack, timing substep or browser state. The same three Lit optimization warnings occur in both valid red lanes and the invalid head lane, so they do not distinguish this error. Keep the separately recorded [historical Phase 1 Notice observation](../phase-1/terminal-notice-plant-observation.md) distinct.

## Single-case diagnostic

When the native slot is available, use a fresh isolated checkout at exact tested head `e1c305608eec0e970f947f1315d7629bd6557df3` and the stock offline setup, ordinary Playwright Chromium and unchanged timeouts. Record the lock blob `7b883ac9dbdd3866f907a7102f401575bb1f1a69`, Vitest config blob `17893af3f8df99853603ce595573c5b5a46fe60d`, test blob `e732be3bb477a5d6c4751c52bb368ef528b2bebc` and actual setup and Chromium versions. Select only the named row using the ordinary project and unchanged file.

```sh
pnpm run setup:offline
pnpm exec vitest run --project elements-browser \
  packages/elements/test/browser/workflow-canvas.test.ts \
  --testNamePattern 'keeps viewport and host route updates direct with reduced motion and retains normal final geometry and focus$' \
  --reporter=json --outputFile=/path/to/private/run/result.json
```

Record the exact native exit, checksummed raw JSON, stdout and stderr. Require one executed exact case. Preserve the actual error, stack and stage on failure, or record a passing isolated control when green. A setup error or missing executed case is inconclusive. An isolated control supplies diagnosis on the old head. Full Phase 2 replay, current-main proof and landing remain open.
