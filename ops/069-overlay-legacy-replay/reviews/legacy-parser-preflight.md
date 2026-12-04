# T005 legacy parser and retained receipt preflight

Exact archive `35289e3389099623d27069a7ef06ad5ae9c49d79` and target main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` were compared locally. No new test ran. Available bytes were 1,837,215,744 on both workspace and tmp, below the 2.45 GB floor. The observed memory working set was 9,318,699,008 bytes after subtracting inactive file cache, below 10 GiB. Both guards must be rechecked before a future run.

The archive and previously tested `f72524d5feadaec25c247ecbd47fa8dcda862d2a` have identical blobs for the parser and fixture (`4dfa65a1d02330f7e7e47afad122b46e1d30fb81` and `1be7ca668c2889e442e8aed661e9ce1dd73f8613`). The related runner, cache, Vitest config and lockfile also have no diff between those two heads. The retained canonical receipt hashes to `0677fb72880aaff83744640e9c6c4ffe07a30a9214b340ca9c9d3a2affbfa9cd` and names `f72524d5feadaec25c247ecbd47fa8dcda862d2a` with head exit 0 and no problems. [Archived receipt](phase-1/tdd-check.json)

On main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b`, the parser and its fixture are absent and both shared runner and cache differ from the archive. Main and archive share lockfile blob `7b883ac9dbdd3866f907a7102f401575bb1f1a69`. The archive fixture is in the ordinary `gates` project, imports the archived runner and cache, and uses temporary Git repos and injected execution tools. The parser is independently scoped. It admits two distinct exact producer witnesses in one package, two producer/final scenario blob pins, and one introduced and one retained support file. It checks base/replay-base support equality and verifies restored bytes and executable modes. Those static properties describe the archived parser and do not establish that the main runner invokes it.

After both resource guards pass, in an isolated exact archive checkout with already installed dependencies verified against the lockfile, the bounded command is `pnpm exec vitest run --project gates --maxWorkers 1 gates/test/story-legacy-inputs.test.ts`. Preserve the native exit and raw JSON for all five named cases covering producer dispatch with independent full head scope, support materialization, rejection of a wrong producer blob, legacy versus ordinary cache identity, and a phase without a legacy declaration. Skip if reusable dependencies cannot resolve the stock config with zero installation. No browser setup or native configured-runner fixture is part of this check.

T005 remains open for single-owner runner reconciliation with #111, exact combined replay and required hosted CI. This checkpoint does not change shared source or take over #139.

## Exact archived parser run

The clean detached test checkout was `35289e3389099623d27069a7ef06ad5ae9c49d79`, tree `74a2284278861622153fe633a0adca494e066cc8`, with the retained parser and fixture blobs above. At launch the workspace had 2,525,081,600 bytes available and the cgroup working set was 7,781,773,312 bytes after subtracting inactive file cache. The guard passed again after creating the checkout. The command used Node 26.13.0 and direct installed Vitest 5.0.5 from the pinned pnpm 12.16.1 dependency layout with exact lockfile blob `7b883ac9dbdd3866f907a7102f401575bb1f1a69`. Dependencies were linked before execution. The invocation had one worker and an 85-second timeout with a five-second forced-stop reserve.

```text
node node_modules/vitest/vitest.mjs run --project gates --maxWorkers=1 --reporter=json --outputFile=<receipt>/result.json gates/test/story-legacy-inputs.test.ts
```

Exit was 0 with five passed, zero failed and zero skipped. The fixture dispatched the two signed producer witnesses with independent six-file head scope, materialized the two producer support blobs, rejected a wrong producer blob, separated legacy and ordinary cache identities, and retained existing behavior without a declaration. Raw Vitest JSON SHA-256 is `6bc46b17ba2fa7711615223f0beac92d8be06d660cdf310f32900ac285ceca03`. The raw result and exit record were retained before the temporary checkout was removed.

This is positive parser-only evidence for the archived input. Main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` still has different shared runner and cache bytes and lacks the archived parser and fixture. Combined runner reconciliation, exact combined replay and required hosted CI remain open under T005. No browser, installer, native configured-runner fixture, or #111/#139 work ran here.
