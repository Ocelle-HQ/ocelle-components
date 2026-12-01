# Landing verification for PR #115

Decision **LAND** for issue #90. The record layout gives hosts a single native link for its title and supporting content. It adds an end-aligned text slot and a localized unread description that can coexist with the current destination cue.

## Evidence

- Both development phases were approved and folded with their replay archives retained. The final Phase 2 capture recorded default, current, unread and current-unread states in both themes. The original full suite covered the native link, focused states, strict policy, all four shipped Storybook states and the matching Visual and Accessibility inventory. [Phase 2 standard gates](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964) · [Affected Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627931926)
- The independent landing review reproduced an accessibility regression when a descendant ID reference or CSS-generated title supplied the name. The three tests-only Chromium assertions exercise the native name and description through unread insertion and removal. Scoped type checks, code lint, CSP and the manifest passed on the fixed source. [Hosted assertion reds](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46685561458/job/142778448737) · [Scoped source checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46686979025/job/142783518756)
- The grouped mutation run found one observer cleanup survivor. The focused test at `1de42beeb25d18f535ff9922c9bfb60c951584bc` caught the exact deletion of the disconnect call and passed in the full 119-test Chromium run on the original implementation. [Mutation finding](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46686979025/job/142783518698) · [Phase 2 replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46691268871)

[Required CI for the published candidate](https://github.com/Ocelle-HQ/ocelle-components/pull/115/checks) verifies current-main integration. The signed independent [landing review](reviews/landing/round-2.md) records the disposition of the accessibility finding.
