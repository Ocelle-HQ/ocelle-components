# Phase 1 round 4 SonarCloud fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| `AaI_M3LJT-C89-FLb1NL` | fixed | The public `observe` test records the focused request before Vitest starts. It asserts the current Node executable, the checkout's installed Vitest CLI, and the complete projects, test selection, reports, cwd and inherited observation environment. | [Launcher](../../../../tooling/speckit/bin/pixel-text.ts#L141) |
| `AaI_M3LJT-C89-FLb1NM` | fixed | The same test records the exact `rev-parse HEAD` request. The signed tests-only run fails on this assertion, receiving `git` where it expects `/usr/bin/git`. | [Revision check](../../../../tooling/speckit/bin/pixel-text.ts#L187) |
| `AaI_M3JVT-C89-FLb1NK` | fixed | The fixed Linux Fontconfig executable receives the existing arguments, with the font identity and measurement checks preserved. | [Font query](../../../../packages/elements/test/pixel-text-node.ts#L123) |

The tests-only commit is `6dc5ec309da5621de8208ff97e60fe341a4fbc6b`. The official phase runner selected all 15 files and recorded exit 1 with exactly that assertion in the test-only commit. [Recorded fix red](red-fix-1.log) The public observer's targeted Vitest test passed after the correction. Scoped Code and Test ESLint and TypeScript passed. The checkout's installed CLI reports Vitest 5.0.5 on Node 26.13.0, and the configured system executables report Git 2.47.3 and Fontconfig 2.15.0. The preflight's exact Fontconfig query returned identical font identity, settings and font path on stdout for both invocations. A separate temporary checkout with Playwright present and Vitest absent returned exit 2 and the setup remedy before launching a child. [Public observer witness](../../../../gates/test/integration/pixel-text.test.ts#L123)

The prior four phase-red assertion texts and test names are preserved, including the grayscale test that observes no focused product test request. The existing evidence remains in the phase record. The current candidate awaits independent phase and landing reviews and fresh hosted CI and SonarCloud checks. [Historical phase red](red-phase.log) · [Earlier hosted RGB receipt](hosted-pixel-text.json)

## Canonical replay on integrated main

The ordinary phase runner passed on signed executable head `1f1a57fca1784fa3f2defd46e13eff7c0d01abf4`, with actual integrated main `65bf0c8745488d16d20ea98db3139517128da598`. Git merged the historical base and scaffold with its ordinary strategy. The runner verified the four original assertion identities on both checkpoints, the single new launcher assertion on the exact pre-fix parent, and a green head across the same 15 selected files. [Canonical receipt](tdd-check.json) · [Pre-fix replay](check-final-tests-on-fix-1-base.log) · [Head result](check-head.log)

## Local replay of the recorded hosted RGB profile

The documented `run --reference` command ran on that same executable head with the byte-identical hosted RGB reference. It exited 0 with all 14 selected tests passing in 11 files. The result covers all five exact pixel cases in both the source and strict-CSP fixture harnesses, both launcher observations, and the independent RGB Link guard. The observer removed its temporary report after validating the results. The local run log has SHA-256 `30df729f42401af59907a195ebb7c27cc2581c6fcc71b219b76b5b79fa5cdce6`. [Hosted reference](hosted-pixel-text.json)
