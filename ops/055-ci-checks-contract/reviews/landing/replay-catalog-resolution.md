# Historical replay catalog resolution

On current `main` the historical fix-6 parent has a conflict only in the generated run catalog, `knowledge/speckit-flows/runs/index.md`. The other historical merge arms applied without a conflict. The process-scoped attributes file used Git's built-in union driver for that exact catalog path and no other path. The actual integrated branch already contains both catalog entries. The immutable red revisions, exact upstream pin and ordinary source merge paths were used for the full successful replay.
