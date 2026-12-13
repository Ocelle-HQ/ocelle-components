# Anchored popover verification

The three phases use main at `00e8b860241994bb801b382bb45b1a931df6b295`. The [input audit](reviews/main-integration.md) separates the [pilot history](reviews/pilot-retrospective.md) from this integration.

| Scope | Candidate and checks | Evidence |
| --- | --- | --- |
| Package and interaction | [d06b26443](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668) | [Phase 1](reviews/phase-1/verification.md) covers the 53-element manifest, native controls, trusted pointer and keyboard input, and strict content security. Manifest preflight against the phase base found all ten overlays with exactly their expected findings. |
| Placement | [f42466963](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525) | [Phase 2](reviews/phase-2/verification.md) covers scrolling, clipping, viewport constraints and lifecycle, including the Chromium 135 and WebKit 17.4 floors. |
| Executable stories | [609d1411d](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013) | [Phase 3](reviews/phase-3/verification.md) binds the four deferred files to the Unit plan, the 904 captures to both engines, and the shared host to ordinary Mutation. |

All three phase runs used the checked-in gate commands on the pinned sources. The optional Unit comparison was skipped. The [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/108/checks) supply the final main-targeted run and Sonar verdict. Confirm the tested merge parents, head and tree again at merge time. Repository rules and permissions remain under maintainer control.

The generated summary picks up the last nested status on each JSON line. Its Phase 1 red entry describes the expected failure on a fix parent. Use the top-level status in [Phase 1](reviews/phase-1/tdd-check.json), [Phase 2](reviews/phase-2/tdd-check.json) and [Phase 3](reviews/phase-3/tdd-check.json) for the actual verdict. All three passed.
