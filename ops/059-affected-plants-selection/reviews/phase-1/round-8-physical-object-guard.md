# Focused physical object-guard controls

The private test-only commit `6d8650e2d846ff5b1dff87c50d502d787bd3ee6a` is based on PR #135 tested candidate `523e7566bb899828056b1479cb8d2b9bc43f33ac`. Its three cases run the normal `manifestImpact` entry for a canonically formatted root manifest and equivalent pretty JSON. The stock source requires `full` for `scripts: []` and `scripts: ""` and gives `formatting` for `scripts: {}`.

The disposable checkout materialized exact relevant files from the private commit, including stock `vitest.config.ts` and its TypeScript config. It used the existing pinned Node 26.13.0 and Vitest 5.0.5. Each sequential invocation used the existing Node `gates` project, one worker, file `gates/test/affected-manifests.test.ts` and name filter `classifies a root manifest with scripts as an`. The output contains precisely the three matching cases. A preliminary sparse checkout omitted `tsconfig.base.json` and stopped before running any case. Its raw setup output is preserved separately. The successful checkout used the exact file from the commit.

| Lane and exact line 28 replacement | Exit | Failing named cases | Raw console SHA-256 |
| --- | ---: | --- | --- |
| Stock source | 0 | None | `2f03f70c9c540ed24622748ffddcc865ef9113c560b660fdae84475f7201cdb3` |
| Whole guard expression to `true`, columns 9–57 | 1 | Empty array, empty string | `e440ef1d3162f63d4564f4b844fe4f4fcba3cabb092a72831558a696ea322b7a` |
| Whole guard expression with `||` in place of `&&`, columns 9–57 | 1 | Empty array, empty string | `8d0e2e179887b617220d309e49a884bb8796334ee634e529c876e19080f7b4c4` |
| Equality child to `true`, columns 9–32 | 1 | Empty string | `91f28b47d0df52b28d06def158f6b2a69a7d4f7e3fdb30eda79cdbacb45421cd` |

Columns are zero-based with exclusive ends. The console and JSON both report the reached `expected 'formatting' to be 'full'` assertion for each named failure. The empty record stayed green in all four lanes. Both conditional ranges were exercised because the old required console identifies the operator and replacement but omits columns. The stock source blob `6f0daf0307d293a022d8b9cc3b17156046f0bb43` was restored and rehashed after each lane to SHA-256 `dea5da73dd58c1ab9b4a993ee3ddc77d441dd519ae95408b7eb8d2c93d257f25`. Full receipts, physical source hashes and argv are in `/workspace/scratch/pr66-guard-physical.KMrVXi7f`. The execution driver SHA-256 is `d60d39a4c723494a892c66f2bf3399b2e6027df0c754fab8db30b1518e629bd7`; exact replacement definitions SHA-256 is `5bb043527388fd4a25b2f3731d21ebe67abff2396db5e881ce15d40cbed77b11`.

These controls establish that the private named witnesses distinguish the three physical replacements. They do not measure registration dispatch, Stryker duration or required hosted coverage. The published candidate and required workflow were untouched.
