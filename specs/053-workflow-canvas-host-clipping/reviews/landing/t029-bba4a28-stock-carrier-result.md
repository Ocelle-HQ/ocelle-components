# Hosted T029 exact-stock advisory result

[Run 47468080936, attempt 1](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47468080936/attempts/1) was a push to `ci/095-t029-stock-20986f73` in GitHub repository 1442951599. Carrier `d808acd89b4a11d9b84291a99f434392e073371f` directly descends from payload `20986f737b2ee0ae14130434f7678dce5ba0c841`, tree `7173f264a42fa406be36e84bee3aa0d319ce3179`, with tested base `bba4a28db59585c8eebb9ee4ab8c306666359428`. At review that base still matched main. The carrier adds only the advisory workflow, capture module and inert module tests. The workflow blob is `7c865793bf45990f27094d7341ffb5ef701d71e6`, and the capture module blob is `8d149a5ba8cc067df3faecc6750f9be8246b2515`.

The exact [job 145509720891](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47468080936/job/145509720891) completed with failure. Payload admission and ordinary setup succeeded. The gate step failed from 02:32:24 to 03:10:41 UTC and the attempt-qualified upload succeeded from 03:10:41 to 03:10:43 UTC. The preserved provider ZIP is artifact `15911928776`, `issue-95-t029-stock-attempt-1`, 5,663 bytes, SHA-256 `4773128f7f6a463383d95c44978b718b77c453109c88abbe43582f800412ac3d`. Its size, digest, carrier and run match the artifact API. The exact job log independently associates the ZIP with this successful upload. The upload action reports the matching SHA-256 at 03:10:42.8353399 UTC and the matching final size and artifact ID at 03:10:43.3624237 UTC, within the attempt's upload step.

| Original ZIP member | SHA-256 |
| --- | --- |
| `identity.json` | `800cf3e60a146f30b00359f2e81536bac74ec995c1eb1c9b29860a0f477d388b` |
| `ordinary-plan.json` | `27a0cf84b450d5611d57743876ca0a3a80517866892bb120711125be8e83e607` |
| `result.json` | `85fe62a1d3da9234b6858e7c4d748e4501eaa3386fb4c4aa8e381cd759777413` |

The identity member binds the payload, base, plan digest and nine checkout blobs, including the lockfile, required CI, setup, stock gate, configs and selected source and test. The installed lock digest also matches the committed lockfile bytes. The 38-row plan contains `packages/elements/src/workflow-canvas-custom-clip.ts:691-720` exactly once at ordinal 30, with 30 lines. The command was `pnpm run gate:mutation -- --base bba4a28db59585c8eebb9ee4ab8c306666359428 --files packages/elements/src/workflow-canvas-custom-clip.ts:691-720`. The image was `ubuntu24/20261129.29.1/Linux/X64`. Recorded tools were Node 26.13.0, pnpm 12.16.1, Vitest 5.0.5, Stryker 10.1.1 and Playwright 1.64.1 with installed Chromium headless shell revision 1248.

The bounded projection reports a complete ordinary gate observation with exit 1 and 4,254 initial tests in 2,046.496 seconds. The 99 unique native IDs reconcile with 50 Killed, 36 Survived, 10 CompileError and 3 NoCoverage, all within the selected source span. The five physical controls match by operator, exact span and SHA-256 of the replacement bytes.

| L700 columns | Operator and replacement | Replacement SHA-256 | Native ID and status |
| --- | --- | --- | --- |
| 9–25 | ConditionalExpression, `false` | `fcbcf165908dd18a9e49f7ff27810176db8e9f63b4352213741664245224f8aa` | 41 Killed |
| 9–25 | LogicalOperator, `rx > 0 \|\| ry > 0` | `243b1ad1f88292838b6980e0404dbaa0be44ec8c0c70da97ae684aba43632017` | 42 Survived |
| 7–26 | ConditionalExpression, `false` | `fcbcf165908dd18a9e49f7ff27810176db8e9f63b4352213741664245224f8aa` | 39 Survived |
| 35–84 | ArrayDeclaration, `[]` | `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` | 49 Killed |
| 80–83 | StringLiteral, `""` | `12ae32cb1ec02d01eda3581b127c1fee3b0dc53572ed6baf239721a03d82e126` | 54 Survived |

Custody is producer hashes only for the unmodified report and command streams. The projected report records original report size 2,438,203 bytes and SHA-256 `c3257b1e9318a9829efe1d446555effb6d2004192ae686229ea6300a1daad76b`. This review independently rehashed the provider ZIP and projected members. The raw report and streams were unavailable for independent rehash. The observation records findings for the exact advisory payload only. Required Mutation CI and independent landing review for PR #140 remain due. Earlier results remain tied to their own tested subjects.
