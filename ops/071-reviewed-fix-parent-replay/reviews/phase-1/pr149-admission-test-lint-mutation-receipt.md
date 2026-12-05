# T004 hosted Mutation after direct fixture assertions

GitHub Actions run 47499400552 attempt 1 tested PR #149 head 32dca810ad4e5e8fa9a0b9ec1603644568447124 at synthetic checkout 78841384a203b52a1dcfdb8f4e737a4abdbd32e3. Its ordered parents are bba4a28db59585c8eebb9ee4ab8c306666359428 and the PR head, with tree fde56db16a49b2706938bde6c9590e896e3f73eb. The official plan succeeded. 5 of 16 shards passed and 11 failed. The required aggregate reported a successful plan and failed shards, then exited 1. [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47499400552/job/145612426446)

The official shard logs report 1,040 mutation entries and 196 findings, comprising 166 Survived and 30 NoCoverage. They separately report 19 timeouts, 164 compile errors, 3 equivalence records, 0 zero-mutant entries and 0 unclassified findings. The [exact census](pr149-admission-test-lint-mutation-census.json) retains selectors, official job IDs, decoded-log digests and bounded comparisons.

The same 16 stock selectors and production source ranges were tested in run 47497243551. Between the two heads, the only changed file was the admission test. Findings changed from 194 to 196, Survived from 164 to 166, NoCoverage from 30 to 30, and timeouts from 52 to 19. Printed finding identities differ in rows 6, 7, 8. Compare timeouts separately. An omitted finding does not establish a kill. [Previous exact run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47497243551)

Required Mutation remains red on this candidate. This receipt covers only hosted Mutation. Phase, fold and landing approval remain pending.
