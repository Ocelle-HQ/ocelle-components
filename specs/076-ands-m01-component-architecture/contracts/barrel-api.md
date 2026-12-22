# Contract: barrel APIs

## Component barrel (`src/components/<layer>/<tag>/index.ts`)

Exports exactly the component's public member set as it is exported today: the CEM-declared element class plus the component's public types from the frozen pre-migration per-module declaration-surface baseline (R-05; the CEM lacks the 7 root-barrel types and the root barrel re-exports only 9 of the canvas module's 11 public types, so the committed baseline `architecture/public-api-baseline.json` — the module's pre-migration declaration surface, what its sources and `.d.ts` export today (the classes plus the non-`@internal` public types; type exports are erased from the JS emit and `@internal` exports are never baseline or barrel members), generated deterministically by `pnpm --filter @ocelle/elements run architecture:baseline` — is the type-surface authority). Nothing else:

- no internal helpers, no `define` plumbing, no stylesheet import unless a consumer-visible contract needs it (styles are imported by the implementation module, not the barrel, unless today's public entry already does);
- no re-export of another component's members (cross-component use goes through the target's barrel only, and only for declared edges, R-04/R-05);
- existing public types stay public where applicable (FR-002); types the root barrel exports today (e.g. `AppShellTier`, `BreadcrumbItem`, icon unions) remain exported from the root barrel in the file's current export order (registration order, per the header history).

The gate's R7 finding names the barrel and each differing member; there is no exemption list.

## Root barrel (`src/index.ts`)

Unchanged contract: importing it defines every element (registration side effects via each element module's guarded `define`) and exports every element class and public type in the file's current export order (registration order, per the header history — not code-point order; the file header comment's history grows one sentence naming this mission's move). The measurement modules, overlay base, form-control base and icon drawing stay unexported (today's `stripInternal`/non-export set is preserved).

## Browser entry (`src/browser.ts`)

Unchanged: `import "./index.ts";`, bundled by `vite.browser.config.ts` into `dist/browser/ocelle-elements.js` defining every element including the workflow canvas and node.

## Shipped surface

`dist/` layout and the package `exports` map are frozen (R-02): `./dist/index.js`, `./ocelle-<tag>.js` per element, `dist/browser/ocelle-elements.js`, declaration files alongside. Tests, stories, scenarios and their dependencies never ship (FR-016): `tsconfig.json` excludes the story, test and scenario patterns (`**/*.stories.ts`, `**/*.test.ts`, `**/*.scenarios.ts`) from emit; the flatten step never moves test/story output because none is emitted; the pilot wave and the packed-package comparison prove it — no development-only file emits or ships (IR-004). The root typecheck gate runs `tsc -p` over the root tsconfig, which includes co-located stories, so `@ocelle/elements` declares `@storybook/html-vite` (`10.6.5`, the Storybook workspace's existing pin) as a devDependency — without it the gate fails the stories' type imports (TS2307, spike-proven `reviews/premigration-proof/spike.md`); emit stays excluded and nothing dev-only ships.