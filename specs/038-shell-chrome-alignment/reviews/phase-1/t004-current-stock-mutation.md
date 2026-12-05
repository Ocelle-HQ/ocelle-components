# T004 current stock Mutation scope

The local stock Mutation entry point ran on exact archived candidate `038e1c7de92566328969d9a4ebf94b1b73cf65a1`, tree `1e499a70b581a9a85c970d48e2100b8b314ca66e`, with Node 26.13.0. It ran separately against current main `bba4a28db59585c8eebb9ee4ab8c306666359428` and the stock integrated Phase 1 replay snapshot `b62855e7cbab770cf24e548e36ebe353b288dfc1`. The latter has ordered parents `1451b45ba68a5780693d69935e8a87f9c7419fc6` and current main.

Independent review regenerated both committed diffs and matched them byte for byte to the working diffs consumed by the stock gate. The only in-scope source change removes five CSS lines from the top bar. Neither diff adds a source line. For both bases the planner reported zero shards and cuts, and the gate exited successfully after reporting no package or gate source line changed. No Stryker workers ran.

| Output | SHA-256 |
| --- | --- |
| Both planner stdout files | `37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570` |
| Current main gate stdout | `f893f37412220eeded337dd5aad82ccb5778925c6db0e8a8af016946d2610b43` |
| Integrated Phase 1 gate stdout | `ad0211bede3c5f75bc0fec703bff8aa02dd3cc2015ea60e44460671c39c349ec` |

Both gate stderr files were empty. The invocation is in the operator execution record and the raw stock output. A separate process trace was not retained. The result establishes local deletion-only selection. Fresh behavior replay, strict CSP, Visual and required hosted checks remain pending.
