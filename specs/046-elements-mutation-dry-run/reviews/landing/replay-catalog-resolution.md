# Historical replay catalog resolution

The integrated phase 1 replay initially stopped while merging `715cfec2a5b5ba1508dd53a670e12daa6984867e` into the historical fix parent `1058cb2a83a80a02159f06febb9dcd68ab3dd47f`. The only replay conflict was in the generated run catalog, `knowledge/speckit-flows/runs/index.md`. The original failure receipt was retained.

For the local repeat, Git used its built-in union merge for that exact catalog path through a process-scoped attributes file containing `knowledge/speckit-flows/runs/index.md merge=union`. A direct tree check verified the merged catalog contains the run entries from both sides. All other paths used the normal merge driver. The actual landing branch already includes both catalog entries through its signed merge. The original red revisions, exact main pin, phase tests and required hosted workflow are unchanged.
