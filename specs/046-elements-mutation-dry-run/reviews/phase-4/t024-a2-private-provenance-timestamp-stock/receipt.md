# Focused stock run for run timestamp cases

The exact private tests-only candidate `f05f073d89c92e193c8ce46d46da98ea54bc66fa` with tree `748d1e450836978f637f125a2ed738dd469f9631` extends the published PR #148 head `8a797c535352e23b4aff105c2ecc99073f925323`. Its GitHub synthetic merge is `607c29f0559b5463fb1b9d0f46386e49938edbd7` on main `bba4a28db59585c8eebb9ee4ab8c306666359428`. Read-only pins matched before and after the private run.

After frozen offline setup, stock Vitest ran the complete provenance test file in project `gates` with one worker. All 90 cases passed. The exact names comprise 86 unchanged titles, the existing fractional equality case under its renamed table title and three additional cases. The new cases accept whole-second creation at the same instant as fractional run start, reject a normalized February 31 creation time, and reject hour 25 as a typed run failure. The setup, test and supervisor exited 0. Cleanup removed the private checkout and runtime.

The result JSON SHA-256 is `b14f07bae981cbdcb85726b964d8ac59551c9190786903e5308380d6f2b47286`. The stock launcher SHA-256 was `62a8e6d81dad239efac8d1de2aafabb314ef21bf53d988440dbcb458474d1d84`. This receipt verifies the ordinary test fixture behavior. Exact cold canonical and required hosted Mutation still need separate results for this candidate.
