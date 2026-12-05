# T029 rounded SVG corners physical sensitivity

The exact test commit `1b696ddffbde555af0882f540d58a95536a51202`, tree `c2197a5f17803d579663a853c3398eec9cd70ee2`, passed the stock and restored named browser case. Six one-at-a-time source substitutions from the [original hosted T029 diagnostic](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47468080936/attempts/1) each failed at the complete measured outline assertion.

| Original native IDs | Changed corner |
| --- | --- |
| 64 and 66 | Bottom right |
| 68 and 70 | Bottom left |
| 72 and 74 | Top left |

Every substituted arm preserved the other two corner observations and the positive center control. The stock and restored vectors were `[false, false, false, true]`. Independent review recomputed the edited source hashes from the native coordinates, verified the exact logs and assertion diagnostics, and matched clean restoration to `13a9d2fa43fa9fec289188848bac7b7e28995fd3` and unchanged live main and PR #140 refs.

The private terminal record SHA-256 is `cb3e5e132eb6436166ce5a8d8bceae8536d905e4c0dbaedf6a3c4ba4916077a0`. These local physical controls cover the six substitutions in the table. Stock Mutation, ID 75 disposition, the remaining T029 witnesses, and exact required CI are pending.
