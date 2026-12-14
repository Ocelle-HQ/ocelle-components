---
triage: 064
issues: [56]
decision: mission
target: "tooltip-button-trigger"
in_scope: [56]
out_of_scope: [1, 7, 12, 16, 27, 30, 55, 57, 58, 61, 70, 71]
semver: patch
spec_prompt: "From issue #56 and triage/064-tooltip-button-trigger.md, support an icon-only ocelle-button in button mode as an ocelle-tooltip trigger in both default and describes modes. Prove the real inner button's accessible name, description and description ownership, hover and keyboard focus open and close, and Escape in both source and built strict-CSP harnesses. Document the supported composition in the README and preserve existing tooltip, button and host ARIA behavior."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T04:17:57Z
---

# Triage 064: Describe an icon-only button through its tooltip

## Issues read

- Open issue #56 is assigned and claimed by MOES-Media. It asks for real inner-control accessibility and interaction checks for both tooltip modes in both harnesses, a README example and a fix for any demonstrated behavior defect. It has no labels, milestone, parent or sub-issues. [Issue #56](https://github.com/Ocelle-HQ/ocelle-components/issues/56)
- The source and built Chromium harnesses share `tooltipScenarios`. They already read the real accessibility tree and exercise native-button tooltip behaviors. The source harness currently imports the tooltip with its overlay controls. The built harness opens the strict-CSP `tooltip.html` fixture with the full built module and asserts its CSP, request, console and page-error recordings. Neither suite exercises the requested custom-button composition. [Source harness](../packages/elements/test/tooltip.test.ts) · [Built harness](../packages/elements/test/browser/tooltip.test.ts) · [Existing accessibility cases](../packages/elements/test/scenarios/tooltip.ts#L1593)
- Tooltip `describes` reads, writes and removes a host `aria-describedby` ID. The button consumes that attribute, stores it under its moved-ARIA policy, resolves named elements in the button host's tree and passes the result to the real native control by element reflection. Removing the consumed host attribute alone does not clear the held button value. This leaves host-authored reference preservation and tooltip-only unlinking to be proved. The old review also called out the native `:disabled` check on a custom button host. These are source findings and need runtime confirmation in the requested composition. [Tooltip description handling](../packages/elements/src/ocelle-tooltip.ts#L384) · [Moved ARIA policy](../packages/elements/src/control.ts#L90) · [Button reflection](../packages/elements/src/ocelle-button.ts#L643) · [Original R1-07](../specs/012-button-action-row/reviews/landing/round-1.md#findings)
- Read-only searches for the occurrence, component and issue reference found no implementation PR for this composition. The existing README examples use native controls and the `describes` limit expressly excludes a custom trigger whose inner control receives focus. [Tooltip README](../packages/elements/README.md#ocelle-tooltip)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #56 | Open issue | In scope | The icon-only button in its native button mode is the requested tooltip trigger. |
| #16, PR #47 and mission 008 | Completed overlay mission | Out of scope, contract precedent | Established tooltip focus, hover, Escape and description ownership. It explicitly deferred describing custom triggers whose inner control takes focus to a later mission. |
| #7, PRs #50 and #105, missions 012 and 018 | Completed action and status work | Out of scope, mechanism precedent | Established button moved ARIA and pill behavior. The #50 review identified this gap. The pill's existing default tooltip needs no new description behavior. |
| #12 and mission 015 | Completed navigation work | Out of scope | Its existing icon-only navigation tooltip uses default mode. There is no request to describe its inner link. |
| #57, PR #64 and op 022 | Completed accessibility op | Out of scope, regression control | Established the button icon exclusion and host/explicit name priority. They remain in force for the composition. |
| #70 and PR #126 | Active icon-name work | Out of scope | Covers decorative SVG titles in action rows and selection controls, separately from the button tooltip. |
| #61 and #71/PR #129 | Active overlay work | Out of scope | #61 covers dialog and drawer entry-test timing. #71 covers closed disclosures in modal focus traversal. Neither owns the tooltip description path. |
| #55 | Open Mutation timing issue | Out of scope | Retain the required Mutation checks for changed source. Shard sizing and timeout policy are separate. |
| #27, #30 and #58 | Parallel backlog lanes | Out of scope | Manifest publishing, run summary conflicts and manifest inheritance stay with their existing owners. Coordinate a shared file only if needed. |
| #1 | Release epic | Out of scope, context | This existing-element composition can ship independently. |

## Decision

**One PATCH mission.** The default tooltip and the button's own accessible name already have clear contracts. Supporting the existing `describes` attribute on this specific shadow-inner trigger extends the behavior beyond mission 008's explicit limit and needs an accessibility design decision about how the two components share description ownership. Choose the full mission review path for that cross-component contract. Keep the public element surface unchanged. The PATCH classification follows the constitution's distinction between fixing behavior and adding public manifest, token or base-style members. No active PR covers the requested seam. [Original accessibility limit](../specs/008-overlays/research.md#r-13-tooltip-semantics-without-crossing-a-shadow-root-fr-036-fr-037-spec-2-01-spec-2-05) · [Constitution](../.specify/memory/constitution.md)

## Scope

- Use a real icon-only `ocelle-button` in button mode, with a host-provided name. In default mode, repeating the name in tooltip text supplies no additional accessible description. In `describes` mode, separate tooltip text reaches the same actual inner button as its description without changing its name or exposing a duplicate painted bubble. Assert actual Chromium accessibility role, name and description from the correct inner control in the in-process and built strict-CSP harnesses.
- Prove tooltip-only description ownership through setting and unsetting `describes`, updating text and unlinking or replacing the trigger. Keep the button's host-authored descriptions and ordering through the tooltip lifecycle, including a host rewrite while the description applies. Verify the obsolete tooltip text and relation are removed after unlinking. The constitution's shadow-root ID rule stands. Keep native-trigger behavior and established moved-ARIA clearing and name priority as controls.
- In both modes and both harnesses use real pointer enter/leave and keyboard focus arrival/departure to verify opening and closing. Escape dismisses a shown bubble, leaves the inner control's focus where it was and preserves the existing dismissal and re-entry behavior. Retain a narrow disabled-button control for the existing documented hide-on-disable behavior in this composition, as flagged in R1-07. Keep general button activation, placement, timers, touch behavior, link mode and arbitrary custom triggers outside the mission.
- Add a correct icon-only `ocelle-button` example in the tooltip README, with an explicit accessible name and use of `describes` when its text supplements that name. Narrow the current unsupported-custom-trigger wording to describe the proven exception. Keep documentation for native and default-mode consumers.

## Risks and open questions

- A moved host ID, a hidden tooltip span or a generic accessibility node can look correct while the native button receives no description. Compare the actual inner control before opening, while shown and after dismissal. Check lifecycle behavior independently of the visual bubble.
- Preservation of authored descriptions, asynchronous host rewrites and cleanup can require different evidence from the positive name/description case. Test-first runtime measurements should guide the choice of a narrowly scoped contract between the components. Any direct reference must respect current supported engines and the constitution.
- Check the targeted Mutation cost if the implementation changes button source. Keep broader gate changes and generalized ARIA or disabled-control APIs for separate triage.

## What would change this decision

If runtime evidence and the existing approved contracts establish that no new supported behavior or accessibility design is needed, record that basis and reduce to a test-and-documentation op. If supporting this composition requires a public capability, arbitrary custom-trigger support or a shadow-root exception, return to triage before expanding scope. An active PR with the same proven target and both harnesses would make a fold appropriate.
