# Advisory mixed-selector preflight on landed prose main

## Pinned baseline

A clean detached checkout of signed candidate `29061b87556fe48f3c8783a2485f933370459144`, tree `bc0fa10a5bfc02c1672badfc8e0524e34179c971`, was planned against actual main `aa99e4b8b1266857a267cdef6d0448330a6eb6c4` using Node 26.13.0 and pnpm 12.16.1. Only the stock `--plan` command ran. Its exact stdout SHA-256 is `bbb0916f5b88dbe99d90583629629b3792000418b21e10856270418c034f6519`. It returned eight rows and seven within-file cuts. A separate static computation importing the same stock selection/ranges libraries checked equality against that JSON and resolved all eight effective range arguments. Static selection and Git input pins SHA-256 `82ada3ce78a317a7b4b763aee588f65d32165c70eeef002dc768a51c005ef9e6`.

| Lane | Pinned requested selector | Stock effective range argument |
| --- | --- | --- |
| Mixed baseline | `gates/bin/plants.ts:768-833,gates/lib/affected-manifests.ts:1-30` | `gates/bin/plants.ts:768-769,gates/bin/plants.ts:832-833,gates/lib/affected-manifests.ts:1-30` |
| Immediate lower neighbor | `gates/bin/plants.ts:738-767` | `gates/bin/plants.ts:738-767` |
| Immediate upper neighbor | `gates/lib/affected-manifests.ts:31-60` | `gates/lib/affected-manifests.ts:31-60` |
| Next manifest cut | `gates/lib/affected-manifests.ts:61-90` | `gates/lib/affected-manifests.ts:61-90` |
| Manifest tail and Plants runner | `gates/lib/affected-manifests.ts:91-120,gates/lib/plant-runner.ts` | `gates/lib/affected-manifests.ts:91-120,gates/lib/plant-runner.ts:7-8,gates/lib/plant-runner.ts:404-405,gates/lib/plant-runner.ts:416-421,gates/lib/plant-runner.ts:428-447` |

The pin record binds all five actual manifest blobs, the affected-manifests, CLI Plants and runner test blobs, changed source blobs, stock gate and planner/checker inputs, workflow and setup blobs, root Vitest and the mutation Vitest config. The signed 46-pair classifier behavior corpus was reconstructed without executing either classifier. Its exact JSON SHA-256 matches the historical receipt `eb8be9b89ac511fa9244150e55a7db3539ba80b55998c6095ccfd1ecca98d29c`. Keep that small behavior matrix separate from the complete stock native test inventory. The plan did not run native discovery and does not establish that the earlier 6,102-test inventory transfers to this tree. The later line-28 guard witness was excluded from the baseline to keep its test corpus unchanged.

## Observer boundary and admission

Reuse the T017 observer `observe.mjs` byte for byte from signed carrier `cfcc630a9df977f624d03418e67f85385cd382ba`, SHA-256 `cc8ba9ae0a5df5a44434eecbbe4b126aa4221663c3c6b171dc7488c8cbe10d24`. Its fresh static mixed input binds both paths and their effective ranges. This input does not establish an installed graph, provider image or event. Keep the existing inert observer passthrough test and its exact-single-child checks. Retain the graph checks and raw/report capture from the signed T017 transport where compatible, with separate review for the new pins.

The old carrier cannot run this experiment unmodified. Its `selection.mjs` asserts T017 ancestry and the lone old source diff. The old `receipt.py` admits only its one source path, so it would reject a legitimate two-file mixed report. Before any advisory execution, independently review a scratch-only selection and receipt adaptation that verifies this pinned plan and exact two target files, hashes the full installed graph on both arms, and records the actual observed image and evidence transport. Keep raw report/source byte checks, no inherited Node overrides, the eight stock workers, normal Vitest discovery, 590-second cap and eight-second kill grace. Preserve stdout, stderr, child/gate timing, wrapper status, raw JSON and report/test inventory. Require exact identity, SHA-256, size and original archive evidence; provider rerun permissions and job IDs do not yet exist.

The next discriminating measurement is a complete unchanged mixed run on the reviewed advisory carrier. It must return raw Stryker variant source ranges including columns, status, duration and completed-test counts, plus the full native inventory and actual tool/runner pins. Map those rows to the 17 repeated registration strings and one empty-array replacement observed on the prior capped retry. Host cancellation without complete evidence remains censored. Do not start a source trial until the unchanged measurement shows material cost or broad dispatch in lines 12–19. Require physical witnesses on identified registrations, all 46 expected classifier outcomes, an identical native test inventory, reconciliation for every moved boundary, and the agreed elapsed thresholds on a valid paired baseline. [Retry evidence](round-8-mixed-selector-retry.md)

The mixed static observer input SHA-256 is `e13ec6925edb7af0960ef040b58fb2e5c9f8f5019a41ac3381ce6e8526a9b092`. No observer, Stryker, browser, install, dispatch or workflow change occurred.
