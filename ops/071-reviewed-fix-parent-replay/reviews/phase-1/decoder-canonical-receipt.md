# T004 exact decoder canonical result

Fresh stock Phase 1 replay passed on `23f9fd6197e5315eb74bc26d6f7c4fa479bdff0a`, tree `06b3dbc8b6f2a6ee7bb034df9b3088c207b080a8`. Both historical producers reproduced the exact line 200 and 354 assertions. Both ordinary base replays reproduced their matching one-file results. The independent stock head passed four files, covering the native integration case and the three ordinary Gates test files. All five lanes ran cold.

The raw stdout matches [the generated report](tdd-check.json) with SHA-256 `d65784d4c42f233de8dbe359f04fb15c8b0639da1fcc3dc481621eeddc2cea9f`. Independent review matched raw lane headers, the older separately retained report, effective pnpm settings, the checked package metadata sample before and after, live refs, and complete process and checkout cleanup. Only the six expected generated native reports changed in the private checkout.

The local canonical and three-file test checks are complete on the extraction revision. Fresh required Mutation, affected Plants, hosted CI and phase approval remain pending.
