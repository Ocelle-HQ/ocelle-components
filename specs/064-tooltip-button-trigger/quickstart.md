# Verify the tooltip and button composition

Use the pinned repository setup and the Phase 1 base before editing. Reuse the existing source and strict-CSP tooltip fixtures. A test scenario should mount an explicit button name, a titled SVG icon, two author description elements and distinct tooltip text. Verify the actual native button AX identity, exact name, authored order and original relationship before toggling settings. Hold each authoritative reference by identity when validating release and same-tree reattachment.

Run the focused scenarios through both normal projects. During phase development, record the exact added test names and the base outcome from the canonical story tool.

```bash
pnpm exec vitest run --project elements --project elements-browser packages/elements/test/tooltip.test.ts packages/elements/test/browser/tooltip.test.ts
```

Keep positive native-trigger, explicit-name, author clear/remove and loaded-button/other-mode controls. Use real keyboard and pointer inputs. Independently confirm a shown bubble before testing focus departure, Escape or disabled while held. Record the complete built fixture diagnostics. Compare the previously recorded phase assertions against the final exact integrated candidate, and require full hosted checks before merge.
