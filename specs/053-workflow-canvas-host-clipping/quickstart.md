# Verify custom canvas clips

1. Run the retained browser-mode viewport, canvas and Fit geometry suites with pinned Node, pnpm and Chromium.

   ```sh
   pnpm exec vitest run --project elements \
     packages/elements/test/workflow-canvas-viewport.test.ts \
     packages/elements/test/workflow-canvas.test.ts \
     packages/elements/test/workflow-canvas-fit-geometry.test.ts
   ```

2. Run the built strict-CSP workflow-canvas suite. Use its raw accessibility-tree and trusted capture helpers.

   ```sh
   pnpm exec vitest run --project elements-browser packages/elements/test/browser/workflow-canvas.test.ts
   ```

3. In the built fixtures, compare same-corner, different-interior shapes, correct tree lookup, unapplied and unsupported sources, and effective SVG geometry changes. For each secondary clipping site, insert and remove a same-tree target while both URLs and the primary shape stay fixed. Check the painted region and read the raw accessibility tree before input. Audit the representative clipped and restored states with Axe. For capture and move negatives, verify that trusted input reached the original native target and that painted hits or handle eligibility were lost after targeting.
4. Prove accepted, withheld and cancelled named Reveal and Follow. Observe the whole focus outline of the initiating or recovery control, the single exposing proposal and the native action's identity after acceptance. Repeat the representative custom clip handoff in light, dark and forced colors. Disable focused Fit by changing only the host clip in a nonuniformly scaled pane. Verify recovery skips the zoom button whose raw outset fits while its transformed ring is clipped. Record both host scroll axes and zero requests for that transition.

## Matched performance check

The opt-in runner compares two isolated shipped browser builds. Install with the same pinned toolchain in both worktrees. Use the exact candidate commit chosen for verification.

```sh
baseline=81f6b5ea41140459dbf8622bbf8c4b4e13372678
candidate=$(git rev-parse HEAD)
bench_dir=$(mktemp -d)

git worktree add --detach "$bench_dir/base" "$baseline"
git worktree add --detach "$bench_dir/candidate" "$candidate"
for checkout in "$bench_dir/base" "$bench_dir/candidate"; do
  pnpm --dir "$checkout" install --frozen-lockfile
  pnpm --dir "$checkout" --filter @ocelle/elements exec vite build --config vite.browser.config.ts
done

node packages/elements/test/browser/workflow-canvas-clipping-benchmark.ts \
  --baseline-worktree "$bench_dir/base" --candidate-worktree "$bench_dir/candidate" \
  > "$bench_dir/results.json"
```

The runner serves both aggregates from the same strict-CSP harness and verifies the revision and bundle digest. It uses the graph, settings, trial order and fixed sample counts in the plan. Record operation witnesses, counts, per-page timing summaries and separate elapsed duration from the JSON in the mission verification record. A baseline behavior miss stays visible in the comparison. The benchmark supplies measurement evidence. The focused test-first cases and full required hosted CI establish behavior.
