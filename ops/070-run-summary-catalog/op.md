---
op: 070
triage: triage/070-run-summary-catalog.md
issues: [30]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: patch
status: started
---

# Op 070 — Make run-summary publication merge cleanly

## Intent

Let independent missions and ops publish their run summaries from one base and combine without a catalog conflict, so ordinary pull-request CI can start. Keep each run's signed summary and evidence discoverable. [Issue #30](https://github.com/Ocelle-HQ/ocelle-components/issues/30) · [Approved triage](../../triage/070-run-summary-catalog.md)

## Acceptance

- Normal summary publication on two independent branches changes only the respective per-run files. The two commits merge cleanly through Git even when the entries would have been adjacent in the old catalog.
- The merged result preserves both summaries, their phase metrics and links to the source reviews. Each summary has its own sign-off and retains the existing command's JSON result.
- Readers can find new and existing summaries from the flow bundle and from the previous catalog location. Existing summary files and evidence remain intact.

## Constitution principles touched

- Principle VIII requires the merge regression to fail on the original writer, pass on the new writer and run through the normal test gate.
- Principle VII keeps the published component surface unchanged. Repository landing policy supplies the independent review and required CI on the exact candidate.
