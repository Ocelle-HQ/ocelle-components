# #66 line-28 ordinary stock transport design

Live pins at static review were main `bba4a28db59585c8eebb9ee4ab8c306666359428` and PR #135 head `523e7566bb899828056b1479cb8d2b9bc43f33ac`. The pull merge ref `9497db77668e6ec699f28dbc06887aeff539b5b5` is stale. Use only a reviewed exact integration with ordered live main and PR source parents and prospective tree `1a7ccdafa32a13901b9eb0503551ed63e9aada54`, or the separately reviewed unchanged historical-control integration with R2 subject `29061b87556fe48f3c8783a2485f933370459144` and tree `2cf8b36e8e553865a831258eacf39000b35e19ca`. The two prospective trees differ only in four review-evidence paths. Pin one exact tested commit before any run. The signed static receipt `2aeed07a24de8644285c9f4c2a925b4d1ad424cf`, when projected against current main, yields tree `79d32140c1197c7bed63787f33db191903d0b713`. That archive inherits the additional focused test file changes and is useful for source and plan verification, separately from the unchanged control corpus.

Regenerate the unchanged eight-row ordinary plan, with newline-included digest `bbb0916f5b88dbe99d90583629629b3792000418b21e10856270418c034f6519`. The fifth row remains `gates/bin/plants.ts:768-833,gates/lib/affected-manifests.ts:1-30`. Existing planner functions already accept 28–28 on all the pinned trees with one effective range exactly `gates/lib/affected-manifests.ts:28-28`. That is a diagnostic intersection of row five, outside the required matrix rows. The line's tracked manifest blob `6f0daf0307d293a022d8b9cc3b17156046f0bb43` contains the function-local guard `return Object(value) === value && !Array.isArray(value);`. It avoids mutating the module-scope registration family at lines 12–19. The proposed ordinary diagnostic command is:

```text
pnpm run gate:mutation -- --base bba4a28db59585c8eebb9ee4ab8c306666359428 --files gates/lib/affected-manifests.ts:28-28
```

This still runs the unchanged ordinary full discovery and initial tests, with the TypeScript checker and eight configured workers. Never use dry-run-only, a name/project filter, related mode, modified config or a shortened workflow deadline. Existing ten-minute non-Elements job cap includes setup and capture. Time seen here is diagnostic and may include observation overhead. No line-28 evidence, even green, establishes registration cost or a full mixed-shard verdict.

## Process proof

The default stock source blob `9a446d3bab8ad2559d50430758f267c50fb05899` emits a 409-byte private driver whose exact SHA-256 is `0fc2cc6acb9b1319288a62891c9bf1e9795bc3b6dd2b0e4e52b2b1627209bbb7`. In a clean disposable checkout, with external NODE_OPTIONS absent, the spawned Node argv is:

```text
<installed Node process.execPath>
<checkout>/reports/mutation/.gate-XXXXXX/run.mjs
<checkout>/node_modules/@stryker-mutator/core/bin/stryker.js
<checkout>/reports/mutation/.gate-XXXXXX/report.json
run
stryker.config.json
--mutate
gates/lib/affected-manifests.ts:28-28
```

The stock gate adds its own coverage-record preload. The generated driver rewrites JavaScript argv for the stock Stryker CLI and sets `process.title = "stryker"`, which can overwrite the kernel-visible command line. Polling `/proc/PID/cmdline` alone cannot reliably authenticate original argv. Use a separately reviewed, preexisting kernel-level exec observer confined to this invocation, such as scoped `strace -f -e trace=execve,execveat` on a runner that already supports it. Verify the observer, allowed invocation, capability and narrowly bounded capture at admission. Decline execution if the runner lacks the approved observation capability. Admit exactly one successful exec event with the full bounded argv above. Join it to the launched wrapper's descendant chain, executable identity and checkout CWD. Hold raw exec and file events only inside the private bounded observer for validation. Keep environment values, raw events, absolute trace paths and arbitrary process output out of logs and uploads. The allowlisted receipt may contain the exact tested Git pins, executable and driver digests, verified parent-child relationship, validation checks, normalized relative source/config/selector names, move status, native exit and bounded report digest, size and typed summary. Keep raw report access and custody claims separate from that projection. An unavailable or forbidden tracing capability, truncated exec event, unknown parentage or missing matching child leaves exact exec evidence incomplete. Never substitute a preload or spawn interception. Review observer startup, capability and bounded processing independently before signing any hosted job.

## File and receipt proof

Open a read-only watch on the otherwise empty ignored `reports/mutation` before launch. Reject prior alias, unknown private directories, unpaired events or watch overflow. Confirm the unique generated directory and privately hash the exact driver before completion. If a noninvasive per-directory watch is available, pair the private `report.json` move-out with `mutation.json` move-in on the parent using the shared move cookie. Verify stable regular alias bytes after awaited child and wrapper exits, with no symlink traversal, and verify private cleanup. If independent movement evidence is missing, keep the transport verdict inconclusive even when the sole exec, stock config and alias bytes match. Missing or partial reports and external cancellation remain distinct from a native scored result.

For a new read-only collector, reuse #66 R2's static plan, range, installed graph, bounded receipt and official exact-attempt transport patterns. Its previous preload and direct-Stryker argv matcher target the old subprocess path. Do not enable them. The #95 stock carrier's bounded stable file reader, private report target validation and terminal/report join are shape precedents, with #66's default config and sole line-28 source replacing the #95 Elements constants. The mixed-report validator's prior two-source scope and fixed historical counts are inapplicable. Require a single report source byte-match, exact selector and actual private filename, typed rows and deterministic replacement digests, no duplicated native IDs, and terminal classification consistent with native exit. Preserve raw hashes and distinguish independent raw access from producer-held bytes. Any provider receipt must join the immutable artifact digest and length to the uploader and official exact attempt. No existing workflow, source, dispatch or push is part of this design.
