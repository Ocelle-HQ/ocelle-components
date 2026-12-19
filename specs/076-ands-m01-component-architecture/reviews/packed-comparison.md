# Packed-package comparison (T022)

Date: 2026-12-14. Branch `076-ands-m01-component-architecture`, HEAD `efc8973a9`. Compared against the T001 baseline evidence `reviews/baseline/packed-files.txt` (285 files) and `reviews/baseline/exports-map.json` (56 export keys), captured on the pre-migration tree.

## Commands

```
cd packages/elements
pnpm run build                      # tsc && flatten-dist && vite build && cp notices (exit 0, 2.7 s)
pnpm pack --pack-destination /tmp/t022   # -> ocelle-elements-0.0.0.tgz (pnpm 12.16.1)
tar xzf ocelle-elements-0.0.0.tgz
find . -type f | sed 's|^\./|package/|' | sort   # 603 files
```

HEAD advanced to `67c5c377d` after this capture (the dialog/drawer `ocelle-icon` registration fix): the commit touches only `ocelle-dialog.ts`/`ocelle-drawer.ts` plus docs — no new packed file, no exports-map or forced-colours change — so the comparison above remains valid at `67c5c377d`.

Note: the first pack was taken over a stale `dist/` (nested `dist/components/**` emit left behind by a `tsc` run after the last flatten); the package was rebuilt with the pinned `build` script before the comparison pack, so the tarball reflects a clean HEAD build.

## File list vs baseline

Current pack: **603 files**; baseline: **285 files**. Every baseline file that the migration did not supersede is present, and every pre-migration public path exists:

- All 56 `exports` targets resolve inside the tarball (`for t in $(jq -r '.exports[]' package.json); do [ -f "$t" ] || ...` → 0 missing), including all 53 `./dist/ocelle-<tag>.js` entries, `./dist/index.js`, `./dist/browser/ocelle-elements.js` and every `.d.ts`.
- 53 flat `dist/ocelle-<tag>.js` + `.d.ts` + `.js.map` triples — identical pre-migration paths to the baseline's 159 flat element files.

Exact delta (baseline → current):

| Delta | Files | Cause |
|---|---|---|
| only in baseline | 3: `dist/components/atoms/ocelle-pill-tag/ocelle-pill-tag.{d.ts,js,js.map}` | The baseline tree's one pre-barrel nested emit (pilot move, no `index.ts`, no flatten wiring yet). Superseded by the migrated layout: flat `dist/ocelle-pill-tag.*` plus the R-05 barrel `dist/components/atoms/ocelle-pill-tag/index.*` — both present in the current pack. |
| only in current | 156: flat `dist/ocelle-<tag>.styles.{js,d.ts,js.map}` (52 tags; `ocelle-form-input` has no own stylesheet) | T013 stylesheet split: each element's `css` extracted verbatim into `<tag>.styles.ts` (076 R-02), emitted flat by flatten-dist. |
| only in current | 159: nested `dist/components/<layer>/<tag>/index.{js,d.ts,js.map}` (53 barrels) | 076 R-05 declaration-surface barrels; `flatten-dist.ts` deliberately keeps `index.*` files nested (a barrel must never move onto the root `dist/index.*`), and `dist/index.js` re-exports from them, so they are runtime-reachable and must ship. |

No file present in the baseline outside these 3 is missing; no development-only code (`*.test.*`, `*.stories.*`) is packed (0 matches).

## Exports map

```
jq '.exports' <packed>/package.json | jq -S . > cur.json
jq -S . reviews/baseline/exports-map.json > base.json
diff base.json cur.json   # empty — IDENTICAL, 56 keys
```

Key set and every target path are byte-identical to the baseline `exports-map.json`; `files`, `customElements` unchanged.

## Registration / side-effect semantics (FR-013)

- Each of the 53 flat `dist/ocelle-<tag>.js` entries contains `define("<tag>", …)` through the same shared `dist/define.js` helper (`customElements.define` guarded by `customElements.get`) as the baseline — checked per file: all 53 define exactly their own tag; the 52 `*.styles.js` modules define nothing (pure `css` exports), as expected.
- `dist/index.js` re-exports each class from its nested barrel, whose `export { Ocelle<…> } from "../../../ocelle-<tag>.js"` evaluates the element module — importing the root barrel still defines every element, the baseline semantics.
- `dist/browser/ocelle-elements.js` present at the pre-migration path; the bundle contains the single `define` helper.

## Verdict

**No migration regression.** The packed surface is the baseline surface plus the two intended migration additions (styles modules, declaration-surface barrels); the export map is identical and registration semantics are unchanged.

Working-tree notes: `pnpm-lock.yaml` picked up pnpm self-recording churn (`@pnpm/exe` in `packageManagerDependencies`) from running pnpm — reverted per mission contract. `packages/elements/architecture/inventory.json` carries a pre-existing uncommitted one-line change (`base` sha `11202021…` → `c3811e1de…`, from the T021 inventory run); untouched by this task.