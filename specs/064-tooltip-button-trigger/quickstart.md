# Verify the tooltip and button composition

Use the pinned repository setup and record the exact phase base before editing. Exercise both normal tooltip paths and retain the ordinary native-trigger cases and the built fixture diagnostics throughout.

## Description and ownership

1. Mount an explicitly named button, a visible SVG with a distinct title, and authored descriptions. Compare the actual inner button role, name, exact description and ordering in default and `describes` while hidden, shown and dismissed. Once the real bubble is painted, read its enclosing AX subtree and locate the actual control and a known exposed peer with unique text. Check that no separately exposed bubble text or node adds to that subtree. Keep the target-node read alongside this check.
2. Do identity comparisons inside each actual browser page. Retain the current inner button, ordered author elements and the exact supplemental element before each change. Reject a stale element even if a replacement has the same ID or text. Verify connectedness and compare ordered references, name, description and author mirror after nonempty rewrite, raw removal, explicit empty clear, text replacement, disabling `describes` and emptying tooltip text. Repeat with two distinct author elements with equal text, using the button-alone author list and AX text as the baseline. Exercise a distinctly named title-only button with before, during and after AX checks while `title` remains applied to the native control. Also check prevailing authored IDs and a separate control where title serves as the name.
3. In an open authored root, put the tooltip, direct trigger and author descriptions in that root. Add a document decoy with the same author ID and different text. Reconnect the same trigger in that root and compare actual refs and AX text. For the cross-tree refusal, independently observe the different roots and the preexisting author refs. Verify that no tooltip reference or host ID is acquired. Keep ordinary same-tree replacement and transfer. In another transfer, defer only the old slot cleanup at the page boundary, move the real button, then observe the new exact contribution on the same native control while old cleanup is pending. Deliver that actual stale-owner cleanup path, such as disconnecting the old tooltip with its stale target still recorded, and verify the same new node remains in the reflected array. Record the ordering and distinguish owner identities even where text matches.

## Entry isolation and upgrade

Run the reciprocal isolated entry files as their own tests. Loading the tooltip defines it without defining the button, and the button entry preserves reciprocal isolation. The normal source composition imports both explicitly. The source upgrade cases use separate fresh file contexts. For the built upgrade cases, reuse `elementsFixture`'s compiled `host/module` entries and the existing strict-CSP fixture server. Follow the standalone-module pattern in `packages/elements/test/browser/step-indicator.test.ts` with one two-entry ES build and shared chunks, serving the exact staged same-origin entry and chunk URLs through the fixture's documented request allowances. Start with a fresh upgrade fixture page without the aggregate element bundle. Load real external module URLs separately and verify which definitions actually exist at each step. Retain the response CSP and complete fixture recorder checks.

For tooltip-first readiness mount the unresolved, authored, directly assigned button before enabling the tooltip relationship. Check that the authored raw value stays author-only before upgrade. Load the real button entry with the same node and no unrelated host or slot edit. Verify the rendered inner role, exact author-only mirror and successful description attachment and unlink. Hold a separate pending case, replace or transfer that trigger before releasing the definition or native render, and verify only the current owner can attach. Test the reverse module order in a fresh context and retain an equivalent real native-trigger control. Keep reciprocal isolation independent of these tests.

## Focus, admission and dismissal

Exercise separate real pointer departure, Tab departure and Escape from a positively shown bubble under each mode. For keyboard departure keep the pointer clear. For pointer departure keep keyboard focus elsewhere. In a separate closed author-root fixture compare actual leaf focus from the tooltip's own root before and after same-focus Escape, and then re-enter through a fresh Tab arrival. Observe native focus and existing overlay propagation when a tooltip legitimately owns Escape.

For each timing comparison start with a positive enabled control. Record the trusted pointer entry, target identity, effective delay, actual bubble `beforetoggle` open and independently painted interval on the page clock. Hold the pointer through the expected admission window for the disabled comparisons. Observe native disabled and every beforetoggle transition of that same bubble for an initially disabled trigger and for a trusted entry disabled before the verified deadline. Check zero synchronous open transitions and no paint in each case. Separately prove shown-to-disabled closure and a fresh entry after enable. For a refused open preserve an independently shown eligible tooltip, and verify with trusted Escape that the refused tooltip does not claim the key. In an isolated negative with no shown owner, record Escape reaching the surrounding context. Exercise the immediate-follow close path separately where it would otherwise leave a listener. A busy control keeps actual tabbability, ARIA, blocked activation and shown help while its valid description remains attached.

## Phase evidence

Run the focused scenarios through both normal projects. Include the exact standalone entry and upgrade files in phase scope and record actual red names and outcomes from the canonical story tool.

```bash
pnpm exec vitest run --project elements --project elements-browser \
  packages/elements/test/tooltip.test.ts packages/elements/test/browser/tooltip.test.ts \
  packages/elements/test/entry-tooltip.test.ts packages/elements/test/entry-button.test.ts \
  packages/elements/test/tooltip-upgrade.test.ts packages/elements/test/tooltip-upgrade-button-first.test.ts
```

Regenerate and verify both public `describes` descriptions with the phase-base manifest preflight and exact Plant results. Compare the recorded assertions against the final exact integrated candidate and require full hosted checks before merge. [Manifest verification](plan.md#manifest-verification)
