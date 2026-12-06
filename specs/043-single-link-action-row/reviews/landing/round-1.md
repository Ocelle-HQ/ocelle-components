---
scope: landing
phase: landing
round: 1
verdict: changes_requested
base: f44991a3c626614aa9ff20adc5128c7112a4e699
head: 51d3b07cfa8a35dd5aa282f86e0eb8197094d84b
tree: 2a6e3695fbbc1c3ab01d4294a95934838acdf72
tdd_check: pass
---

# Landing review, round 1 — PR #115, issue #90

**Changes requested.** One blocking accessibility finding. No other blocking findings.

## L1-01 — Unread can erase an eligible tooltip description

FR-006 requires the localized unread text and the existing effective description, including an eligible native tooltip title, to remain available together. The link's name and tooltip must stay unchanged. `hasNamingContent` and `#hasNameBeforeTitle` omit native naming sources used in the fixtures below. When unread adds the accessible description relationship, native tooltip fallback stops applying and the component omits the equivalent title text.

I reproduced this with the exact reviewed source bundled in memory and Chromium's accessibility tree. Each record has no authored description or supporting slots. The generated-text case uses a resolved host naming reference.

```html
<span id="external">External title</span>
<style>
  .before::before { content: "Generated title" }
</style>
<span id="external-css" class="before"></span>

<ocelle-action-row layout="record" href="#nested" title="File tooltip">
  <span aria-labelledby="external"></span>
</ocelle-action-row>
<ocelle-action-row layout="record" href="#image" title="File tooltip">
  <img aria-labelledby="external" alt="">
</ocelle-action-row>
<ocelle-action-row layout="record" href="#generated" title="File tooltip"
                   aria-labelledby="external-css"></ocelle-action-row>
```

The first two links are named `External title`. The third is named `Generated title`. Before setting `unread-label="Unread"`, all three have the description `File tooltip`. After setting it, each retains its name but has the description `Unread`. The expected description is `File tooltip Unread`. Add test-first assertions on native computed name and description before, during and after the unread update. Keep the existing case where the native title supplies the name and must stay out of the description.

## Integrated review and evidence

Main is an ancestor of the reviewed head, and the integrated whitespace check passed. The product, test, Storybook and gate trees match the exact Phase 2 candidate `df33aac7`. The diff preserves native link activation and unavailable behavior. The manifest, exported entry, README and changelog describe the additive record layout, unread label and trailing-text slot. The native control uses the existing destination validator. The feature adds no runtime dependency or dynamic HTML.

The gate changes reconcile the measured inventory of 435 stories, 870 captures and the seeded Visual and Axe diagnostics. They preserve the gate implementations and required check names. The exact Phase 2 hosted run passed the full Mutation aggregate, 13,239 Unit tests, 870 captures in both pinned engines, Axe with zero serious or critical findings, and all 326 Plants. The affected run passed all 21 selected Plants. [Phase 2 standard gates](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964) · [Affected Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627931926)

Both phase reviews approved and the unit gate lists no open phases. Folded Phase 1 preserves 10 original red assertions and four correction assertions. Folded Phase 2 preserves 22 original red assertions and six correction assertions across three tests-only commits. Both recorded replays pass with no problems. Both pre-fold archives are present. Phase 2's scoped Mutation reported zero survivors, one report-only timeout, 39 compile errors and zero equivalent exclusions. [Phase 1 replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46512521790) · [Phase 2 post-fold replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46644338095)

The exact PR-head run had 17 required checks passing. Two Mutation shards were still running and the required aggregate was pending when checked. [PR head CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46676681158)
