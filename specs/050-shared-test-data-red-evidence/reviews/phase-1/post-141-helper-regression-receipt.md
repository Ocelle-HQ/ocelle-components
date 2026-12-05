# Exact private helper regression receipt

Vitest 5.0.5 exited 0 in 194.66 seconds on private integration `7b5056ca0729300dd263092cb061fa9097ac25d9`, tree `6645f94730e61a4601632fc2209b3244e0708f4f`. The ordered parents were `083a3ea266ac36084707c5001b5ca31aed57653d` and `aa99e4b8b1266857a267cdef6d0448330a6eb6c4`. Live main matched the second parent immediately before and after the run. The tracked checkout was clean at both points.

One Vitest worker ran the `gates` and `gates-integration` projects with full-file selectors for the twelve files in the [scope decision](post-141-helper-regression-scope.md). The detached checkout linked existing installed dependencies from the #111 resumption checkout. Its package manifest, workspace manifest, lockfile and Vitest config matched the tested revision. Node was v26.13.0. No tracked file changed during execution.

All 426 cases passed across 12 files, with no pending or failed cases. The native integration file contributed 58 cases and the eleven unit files contributed 368. The native results include same-file helper phase and fix composition, the independent failing-head check, wrong effective helper blob refusal, real direct red/base/head with malformed cache refusal, the causal working-directory control, generated timestamp comparison, and both workers’ held timestamp rejection. The phase suite also passed both helper/causal same-lane refusal cases.

The private raw JSON SHA-256 is `3c822fe0a426434481403ce7d6b9278270ae9bf59f1673669fb243ca3616c26e`. The raw text log SHA-256 is `3a0a6d14aa8c7c67e56edfc77b2d15922a9594286c9bb67c7a8c3ec5c1d3f6dd`. The command script SHA-256 is `d29beef739598c196d81b5880f3f4a05363dc760760f386afb400b74c0b0ac65`. The fixtures emitted an expected missing-scope Git diagnostic while the phase file passed.

This receipt covers exact private candidate regression. The original op 068 canonical receipt retains its historical pin. #111’s own fresh canonical replay, hosted diagnostic and required CI, and independent approval remain due.
