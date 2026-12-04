# Plants of phase 1

- base: 4582d16e11fff0e7b7395e341cd09c165d51f25c
- command: `pnpm run gate:plants -- --affected 4582d16e11fff0e7b7395e341cd09c165d51f25c --list`
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 4582d16e11fff0e7b7395e341cd09c165d51f25c --list
note: affected: every plant, by packages/elements/custom-elements-manifest.config.mjs (not mapped)
plants: affected since 4582d16e11fff0e7b7395e341cd09c165d51f25c: 326 of 326 plants selected, none judged (--list)
```

The affected selection is full. The [standing CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf) leaves the full run to the required hosted Plants check.

The focused run used an exact archive of signed implementation `197076c038fd6a5c178deb3b761b082fc3dac712`. The scratch repository's only diff was JSON whitespace in the twelve Manifest Plant descriptors, preserving their expected results while selecting those cases. The command was `node gates/bin/plants.ts --root <scratch> --affected HEAD` and exited 0. An earlier scratch invocation selected unrelated Plants because its dependency symlink was untracked. That process was stopped, and the corrected scratch selection was checked before running.

```text
note: affected: manifest/break-missing, by gates/plants/manifest/break-missing/plant.json
note: affected: manifest/break-not-json, by gates/plants/manifest/break-not-json/plant.json
note: affected: manifest/fail-lost-attribute, by gates/plants/manifest/fail-lost-attribute/plant.json
note: affected: manifest/fail-stale-property, by gates/plants/manifest/fail-stale-property/plant.json
note: affected: manifest/fail-undescribed-attribute, by gates/plants/manifest/fail-undescribed-attribute/plant.json
note: affected: manifest/fail-undescribed-css-part, by gates/plants/manifest/fail-undescribed-css-part/plant.json
note: affected: manifest/fail-undescribed-css-property, by gates/plants/manifest/fail-undescribed-css-property/plant.json
note: affected: manifest/fail-undescribed-event, by gates/plants/manifest/fail-undescribed-event/plant.json
note: affected: manifest/fail-undescribed-property, by gates/plants/manifest/fail-undescribed-property/plant.json
note: affected: manifest/fail-undescribed-slot, by gates/plants/manifest/fail-undescribed-slot/plant.json
note: affected: manifest/pass-reordered, by gates/plants/manifest/pass-reordered/plant.json
note: affected: manifest/pass-repository, by gates/plants/manifest/pass-repository/plant.json
note: plant time: manifest/break-not-json: 5.6 s
note: plant time: manifest/break-missing: 6.0 s
note: plant time: manifest/fail-lost-attribute: 11.5 s
note: plant time: manifest/fail-stale-property: 11.9 s
note: plant time: manifest/fail-undescribed-attribute: 16.5 s
note: plant time: manifest/fail-undescribed-css-property: 18.3 s
note: plant time: manifest/fail-undescribed-css-part: 20.5 s
note: plant time: manifest/fail-undescribed-slot: 21.3 s
note: plant time: manifest/fail-undescribed-event: 25.0 s
note: plant time: manifest/pass-reordered: 25.8 s
note: plant time: manifest/pass-repository: 29.2 s
note: plant time: manifest/fail-undescribed-property: 30.2 s
plants: affected since HEAD: 12 of 326 plants judged, every plant as expected; not the Plants check
```
