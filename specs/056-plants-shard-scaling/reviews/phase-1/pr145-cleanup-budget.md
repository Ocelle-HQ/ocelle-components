# PR #145 observed Plants budget

The [exact PR #145 attempt](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47477834407/attempts/1) passed all 77 stock Plants shards. Official job and step timestamps yield 62 jobs over 570 seconds. Subtracting each observed cleanup step while holding the other timings fixed leaves 43 jobs over budget. The same 43 exceeded 570 seconds in the gate step alone. The [77-row census](pr145-cleanup-budget.json) is bound to the exact attempt and synthetic checkout.

The stock plan assigns all 43 residual jobs to visual shards that already contain one Plant each. The four shards with several gates stayed under budget. Nineteen Axe shards exceeded 570 seconds in the observed run, and all 19 fall below it in the fixed-timing calculation. The independently verified singleton shard 77 falls from 670 to 562 seconds in that calculation, leaving eight seconds for cleanup if all other timings stay fixed.

This calculation measures the effect of subtracting the recorded cleanup time on the same samples. It supplies neither a no-cleanup benchmark nor terminal disk reserve. #34 still needs calibrated cleanup and reserve evidence. #48 also needs measurement of the visual gate work already running in singleton shards.
