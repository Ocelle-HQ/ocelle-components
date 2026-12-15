---
op: 043
triage: triage/052-slotted-selection-icon-names.md
issues: [70]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: patch
status: started
---

# Op 043 — Keep decorative icons out of selection control names

## Intent

A screen reader should announce the visible or author-provided label for each supported selection control. A titled SVG in its decorative icon slot must contribute neither a name fragment nor an image node.

## Acceptance

- In a listbox, tabs and both segmented-choice variants, an option, tab or segment with a titled bare SVG and a visible label has its exact expected role and label. The shown tab panel is named by its paired tab. The browser accessibility tree contains no image from the icon.
- With the icon still assigned, valid host `aria-labelledby` and `aria-label` keep their existing order. Removing both restores the visible label. A companion control without an icon gives the same expected naming results.
- Adding or moving artwork into the icon slot, changing its title and visible label, and removing or moving the artwork out leaves the control and shown panel correctly named. A one-character visible label stays available to assistive technology and produces no new Axe naming finding or incomplete result.
- Run the same witnesses against source in Chromium and the built package under strict CSP. Existing keyboard and selection tests stay green. The landed Action Row button and link cases supply a passing control.

## Constitution principles touched

- III preserves the actual accessibility roles, naming, same-root panel association and keyboard behavior.
- IV retains the built browser's strict CSP and offline operation.
- VII makes this a patch to an existing decorative-slot contract.
- VIII requires assertion-level red in both harnesses before the fix and a passing independent replay afterward.
