# Plants of phase 1

## Round 3 after integration

Both list commands exited 0 and judged zero plants. The permanent phase-base comparison includes the main-branch lockfile update and therefore selects the entire inventory. Using the pinned integrated main revision isolates the current PR change and reproduces all 21 earlier affected selections. The full hosted Plants verdict remains required.

```text
$ pnpm run gate:plants -- --affected 7347079bdbc0b63a00d5e12ef9ea475ac934251d --list
note: affected: every plant, by pnpm-lock.yaml (not mapped)
plants: affected since 7347079bdbc0b63a00d5e12ef9ea475ac934251d: 326 of 326 plants selected, none judged (--list)
$ pnpm run gate:plants -- --affected b8969c59182468be74687eb2b03e1aecba5a164a --list
plants: affected since b8969c59182468be74687eb2b03e1aecba5a164a: 21 of 326 plants selected, none judged (--list)
```

## Original implementation

- base: 7347079bdbc0b63a00d5e12ef9ea475ac934251d
- command: `pnpm run gate:plants -- --affected 7347079bdbc0b63a00d5e12ef9ea475ac934251d --skip-container`
- exit: pending when this receipt was recorded

The list-only inventory selected 21 of 326 plants and exited 0 without judging any plants. The partial run had printed 15 completed plant timings. Five container visual plants were skipped by the selected flag, and the repository-wide `axe/pass-repository` plant was still in progress under shared load. The selected component's short-label Axe assertions passed in both actual browser harnesses. Under the standing CI-first decision in op 022, the final PR still requires the full hosted Plants, Visual and Axe checks.

```text
$ node gates/bin/plants.ts -- --affected 7347079bdbc0b63a00d5e12ef9ea475ac934251d --skip-container
note: affected: contrast/repository-values, by packages/elements/src/ocelle-option.ts
note: affected: brand-rules/repository-values, by packages/elements/src/ocelle-option.ts
note: affected: manifest/break-missing, by packages/elements/src/ocelle-option.ts
note: affected: manifest/break-not-json, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-lost-attribute, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-stale-property, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-undescribed-attribute, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-undescribed-css-part, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-undescribed-css-property, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-undescribed-event, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-undescribed-property, by packages/elements/src/ocelle-option.ts
note: affected: manifest/fail-undescribed-slot, by packages/elements/src/ocelle-option.ts
note: affected: manifest/pass-reordered, by packages/elements/src/ocelle-option.ts
note: affected: manifest/pass-repository, by packages/elements/src/ocelle-option.ts
note: affected: storybook-build/pass-repository, by packages/elements/src/ocelle-option.ts
note: affected: visual/fail-missing-baseline, by packages/elements/src/ocelle-option.ts
note: affected: visual/fail-one-pixel, by packages/elements/src/ocelle-option.ts
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/src/ocelle-option.ts
note: affected: visual/fail-token-changed, by packages/elements/src/ocelle-option.ts
note: affected: visual/pass-repository, by packages/elements/src/ocelle-option.ts
note: affected: axe/pass-repository, by packages/elements/src/ocelle-option.ts
note: plant time: contrast/repository-values: 2.7 s
note: plant time: brand-rules/repository-values: 2.9 s
note: plant time: manifest/break-missing: 4.2 s
note: plant time: manifest/fail-lost-attribute: 5.7 s
note: plant time: manifest/break-not-json: 6.2 s
note: plant time: manifest/fail-undescribed-css-part: 8.5 s
note: plant time: manifest/fail-undescribed-attribute: 10.3 s
note: plant time: manifest/fail-undescribed-css-property: 12.0 s
note: plant time: manifest/fail-undescribed-event: 13.2 s
note: plant time: manifest/fail-stale-property: 15.7 s
note: plant time: manifest/fail-undescribed-property: 18.3 s
note: plant time: manifest/fail-undescribed-slot: 19.6 s
note: plant time: manifest/pass-repository: 21.6 s
note: plant time: manifest/pass-reordered: 22.6 s
note: plant time: storybook-build/pass-repository: 9.5 s
```
