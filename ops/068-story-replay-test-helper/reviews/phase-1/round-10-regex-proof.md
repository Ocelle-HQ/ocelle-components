# Committed tree-header regex controls

The ordinary PR #141 run `47400149921` tested published head `30f23066bf7e932e4529afb29e648ab6fce7a8cd` on main `7200ba9edcbdebe26fcfe2486a7831e60caf93ad`. Synthetic merge `bcaedcb0e17c95677c4d12e3a8280e75ceaaa31a` has the ordered base and head parents and the candidate tree `6a63d37102aed4a764bb75dd23655bfc44948b54`. The stock `story-test-overlay.ts:61-90` job failed on the line 85 Regex replacement `/^100(?:644|755) blob ([a-f0-9]+)/`, which removes the end anchor. [Exact run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400149921) · [Stock selector](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400149921/job/145276383178)

Signed tests-only return `e7f651cb500fcc103147c25825b5c9c0f4553680` preserves the full object ID, regular mode, filename and NUL terminator from the real Git tree listing. It inserts a non-hex suffix between the valid ID and the filename tab. The assertion requires refusal before any blob read.

The pinned Stryker 10.1.1 instrumenter emitted four Regex replacements for the exact expression. Each physical test applied a single replacement to the same committed production bytes and used the ordinary dedicated committed-file suite under the stock Mutation Vitest configuration.

| Instrumented ID | Replacement | Physical result |
| --- | --- | --- |
| 204 | `/100(?:644\|755) blob ([a-f0-9]+)$/` | Only the existing malformed-prefix row failed. |
| 205 | `/^100(?:644\|755) blob ([a-f0-9]+)/` | Only the new malformed-suffix row failed. |
| 206 | `/^100(?:644\|755) blob ([a-f0-9])$/` | Both valid SHA-1 and SHA-256 controls failed, along with nine other cases. |
| 207 | `/^100(?:644\|755) blob ([^a-f0-9]+)$/` | Both valid SHA-1 and SHA-256 controls failed, along with nine other cases. |

After restoration, the stock-config suite passed all 14 cases and scoped Test lint passed. The source SHA-256 was `4c241dbbbb3c0d8b0e04257b5b7ecc312d9e7882a16d7854cc4b6366169bbf97` and the physical receipt SHA-256 was `6b1a9e14dfb2ec7750f329863a9d8a180c4c0db19738f08da24eee8db830749d`. These local results cover the pinned regex expression only. The preserved fresh canonical replay passed at prior published head `30f23066bf7e932e4529afb29e648ab6fce7a8cd`, with main `7200ba9edcbdebe26fcfe2486a7831e60caf93ad` already integrated. Its distinct story phase base is `7c81cbca36db05030974b2923b3dbf228aae7b10`. It reproduced 17 phase and two fix-one identities on their respective producer and final overlays, and all 12 selected head files passed. The raw receipt and captured terminal output share SHA-256 `37530cd93da0f420b4d11f8cda09fa8e13f209eed024067204fcc7f9e84ad330`. The updated suffix test and later evidence are outside this run. [Preserved canonical replay](tdd-check.json) Fresh replay, required hosted CI and independent review remain due for the updated candidate. [Prior canonical and stock evidence](round-10-stock-proof.md)
