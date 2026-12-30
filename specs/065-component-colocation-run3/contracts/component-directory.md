# Component directory contract

## Layout

```text
src/components/<layer>/<tag>/
├── index.ts              # barrel: public interface only (rule A7)
├── <tag>.ts              # implementation; imports lit, src/shared/*, other barrels
├── <tag>.styles.ts       # component-owned styling where the element owns styles (SPEC-1-01 rule:
│                         #   elements with component-owned styling get one; an element without none
│                         #   gains none — no empty placeholder files)
├── <tag>.test.ts         # co-located in-process tests (moved assertions unchanged)
├── <tag>.touch.test.ts   # touch rows where they exist (elements-touch environment preserved)
├── <tag>.scenarios.ts    # owned scenario bodies where single-owner (restructured per R-14)
└── <tag>.stories.ts      # owned stories (compound families: the family's parent directory)
```

Package root keeps: `src/index.ts` (root barrel), `src/browser.ts` (browser entry), `src/shared/`
(multi-owner implementation modules and test infrastructure modules per research.md R-9), `test/`
(package-level node/build/browser/browser-file suites, shared scenario bodies, shared harness),
`scripts/`, `custom-elements.json`, `package.json`, `tsconfig.json`, `vite.browser.config.ts`.

## Ownership rules

- A module with exactly one element owner moves into that element's directory (R-9); a module with two or
  more owners or a build/test-infrastructure role stays in `src/shared/`; every placement is recorded in the
  migration inventory with the rule applied.
- A test moves with its element when the element owns it; package-level suites (manifest generator, build,
  strict-CSP fixtures, file: suite) and shared harness (`test/commands.ts`, `test/in-process.ts`,
  `test/scenarios/driver.ts`, `test/browser/driver.ts`, `test/live.ts`, …) keep their homes; shared-Driver
  files follow tooling/speckit/README.md's handoff (one owner per file, ops/065 procedure).
- A scenario body with exactly one top-level test importer moves with its element (restructured per R-14 and
  operator decision FRESH-1-005(a), routed through the shared-Driver handoff); multi-owner and shared scenario
  bodies and the driver harness keep their homes in `test/scenarios/` (FR-006).
- A story moves with its element when the element owns it; the 9 non-element story files stay in the
  Storybook workspace titled by role (R-4).
- Component-owned styles: `<tag>.styles.ts` holds the component's `css` templates; token references and
  brand-rule surface unchanged; no style literal escapes to a shared location.

## Barrel rules

- `index.ts` exports: the element class; public types the element declares or re-exports for consumers;
  owned public helpers consumers may use. It exports nothing internal (A7).
- The root `src/index.ts` keeps its current export names and order observable to consumers (contract:
  FR-017/FR-018); it re-exports from component barrels.
- `src/browser.ts` keeps its current behavior: importing the root barrel registers every element (the
  side-effect contract the browser bundle depends on).