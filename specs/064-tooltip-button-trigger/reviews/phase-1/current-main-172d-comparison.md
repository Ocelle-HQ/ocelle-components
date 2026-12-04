# Current-main checkout comparison

GitHub reported live main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` and unchanged PR #145 source `4220196aa1d7252a5470d9b0dd647d244a3ccbbb`. The current GitHub synthetic merge still carries the earlier base. The dry merge of the live draft source and current main produced tree `47562ce5004f04c307a8e483c0c55d68902b6dca`. The owned tooltip implementation files and source, built and shared-scenario test files preserve their published bytes in that dry merge.

The private comparison merges exact previous candidate `399d64d4e614a085af49c4c13df493c2b5143588` with actual main in commit `5cded8fca705c0f8b07ddb5e7605f62c8214349b`, tree `a7078c624b28a2dfcdca41c1c73cb5282e6b9524`. All Elements source and tests, the package and lock, and the ordinary and Mutation Vitest configs match the previous private candidate byte for byte. Gates, Spec Kit and workflow bytes match actual main. The story runner, cache and overlay helper retain the previous private candidate's bytes and acquire the independent A1 ledger and ledger tests from main.

| Historical replay input | Dry-merge tree against actual main |
| --- | --- |
| `a71681895a15b788b7b8e1df75839f2b0fcc76d2` | `b6c7b8d37386cdd275457c9089a1d550eda1326b` |
| `d7c1a800a2152f875db254d6d6f242f9f1fefeb9` | `c894bd8329ed460bf0c5e78382963133ac1456dd` |

The previous e3e9031d exact replay at main 89d8 remains a pass with 34 and two retained red assertions and nine green head files. The [supplemental 40f9 attempt](supplemental-40f9/observation.md) remains an overall failure with a green nine-file head, an unrelated unchanged hover-delay failure on the old fix-red checkpoint, and no accepted fix-base. The preserved terminal JSON is byte-identical across the new merge and previous private proof.

No exact replay has run on this actual-main candidate. The separate two-case historical probe prepared for the 40f9 overlay remains deferred behind existing native workloads. Independent phase review, scoped Mutation and T009 remain open.
