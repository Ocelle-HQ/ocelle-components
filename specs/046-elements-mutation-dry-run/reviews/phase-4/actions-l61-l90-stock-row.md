# Local stock Mutation for Actions lines 61–90

One independently reviewed local invocation ran on commit `862be0b3254bad260053993cec52e51fb7a085b3`, tree `cd8f2bfcec7a8f43c8fa3290b91a0d3795e3a4ee`, from 03:38:00 to 03:42:44 UTC on December 5, 2026.

```sh
pnpm run gate:mutation -- --base bba4a28db59585c8eebb9ee4ab8c306666359428 --files gates/lib/mutation/first-use-actions.ts:61-90
```

The stock initial run passed 6,194 tests in 97,537 ms. The command exited 0 with no blocking findings. The native report contains 53 unique rows within the one selected file and range. Stryker classified 31 as Killed, 21 as CompileError, and one as Timeout. There were zero empty selector entries and zero equivalence records. The effective stock configuration used per-test coverage, eight workers, and the full stock test selection with related-test selection disabled. The gate started with no report alias. Its completed report was copied into private storage and byte-compared with the new alias.

| Retained input | SHA-256 |
| --- | --- |
| Native Stryker report | `1d9b615641f4a7847e9a45e927d8c9e2e57e123b47219015782f61b564e56013` |
| Gate standard output | `8314b08c3eb60fbb263636f923714dd03b2c9f273b9ff8538161188fdcd911bd` |
| Gate standard error | `22248364c8000a95d7c503fc74425c79bde790db7da9b2a5fca0ea74cea9430b` |
| Native row comparison | `2df679fd9bd107120e570bbde83e6062c426059e0f9238594f0d0c500dc985a9` |
| Original hosted job log | `2933a75ccbd9ac2690567cd7cf9445043a518b02ae94646eab671f3703b2762d` |

The previous hosted job used the same Actions source blob `2d4bc145ab8107827e7fdb37cebd89f5aae650ab` and reported 14 blocking findings. Ten findings have unique matching Killed rows in the local report. Two findings at line 80 share a historical log signature and both local matches are Killed. The remaining two findings at line 79 share a historical log signature with five local CompileError rows and two local Killed rows. The aggregate for the row is clear and the historical log lacks the columns or native IDs needed to resolve those two individually. [Original hosted job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/job/145518167380)

GitHub main and the draft PR #147 head were unchanged before and after the run. The worktree returned clean to the evidence branch. This receipt covers one local stock selector. Its timing and verdict apply only to that invocation. Full scoped Mutation, affected Plants, and required hosted CI remain open on the eventual exact candidate.
