# Physical Chromium controls for automatic SVG rectangle radii

Four focused `elements (chromium)` arms exercised the two native automatic-radius cases on private candidate `ff1ca0b6ca2c1e52008b2e9f4742610d105d49a5`, tree `deac11fed8ee51e65b66cc7dd06b153a6217e4c5`. Each arm used Node 26.13.0, Vitest 5.0.5, pinned Chromium and one worker. The stock and restored arms used the exact candidate bytes. Each negative arm replaced one source expression in a disposable checkout, with a 35-second process deadline and up to five seconds of termination grace. The prior checkout was restored cleanly. [Earlier exact stock result](t029-bba4-auto-radius-stock.md)

The hosted T029 projection identifies both exact survivors in `packages/elements/src/workflow-canvas-custom-clip.ts` at line 695. Columns are one-based with exclusive ends. The source bytes match the hosted stock candidate. The checked map SHA-256 `8a82a192fb9846ec76cf778e59f04530ea5e488bbc74c7eec40372272aa3661d` binds each replacement digest and variant source SHA-256 to that projection. Both mirrored cases ran in every arm, with the other 112 cases skipped.

| Arm | Exact substitution | Exit | Specified rx, automatic ry | Specified ry, automatic rx | Raw JSON SHA-256 |
| --- | --- | ---: | --- | --- | --- |
| Stock | None | 0 | Pass | Pass | `cbea32b47f72ebbd06e7f7c1ee871a88dbe4ef9dbd4cbb27644f4e2a613648aa` |
| ID 16 | Columns 8–28, `propertyX !== "auto"` to `propertyX === "auto"` | 1 | Pass | Fail | `e0c805b0b68b152eeea57dba7a371f27e81509e31be3f4282791182041b6d0d2` |
| ID 23 | Columns 58–78, `propertyY !== "auto"` to `propertyY === "auto"` | 1 | Fail | Pass | `0c8a22ddb6c1bbcbbd1bb67ae07f2c0c161227bb7f89fb3e0aaceb677427fbeb` |
| Restored stock | None | 0 | Pass | Pass | `d6d8ac073f6dcf956d3487e8e1d246df4a61372c0bfe9fd1335153fde77ce5fc` |

Both variants reached the named measured-containment assertion after the computed radius and native hit checks passed. Each variant rejected all three outlines in its matching case, producing `[false, false, false]` where the native clip supported `[true, false, true]`. The opposite case passed in each arm. The stock source SHA-256 `1b5384cb5befda2815356d1275142b78c3f0b2aeaebb12a78f1b8eec5788aa32` matched before and after each restoration. The bounded acceptance record SHA-256 is `eb5601f737f8446ebc4364d0a9a58d61fe56868f30f39323204a67f3c3a7429b`. This offline paired run checked the cached main and PR refs locally.

These physical controls establish sensitivity to the two exact equality replacements. IDs 15, 17, 22 and 24 remain unexecuted. Fresh ordinary Mutation, canonical evidence and required CI remain due.
