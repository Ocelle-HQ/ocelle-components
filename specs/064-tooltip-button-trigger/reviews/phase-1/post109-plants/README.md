# Exact current-main Phase 1 Plants evidence

Stock PR CI attempt 1 on pull request #145 head `6a3847d98d447eb6837491189f2136891d8bc2cf` tested GitHub merge `5307e502dc2316b5e828182324c13830aedc90b2`. The merge has ordered parents `2960e21623555391c151d3d39ec382b2e0da8580` and `6a3847d98d447eb6837491189f2136891d8bc2cf` and tree `739fc019bb0bf32f4d331f36b6595fa49c3a6fe7`, identical to the phase replay head tree.

The stock Plants plan, all 77 shard jobs and the Plants aggregate passed. The official plan and aggregate logs record the exact GitHub merge checkout. The aggregate judged all 334 cases as expected. The independent ZIP intake matched the provider SHA-256, byte length, member CRC, and independently derived stock partition for every shard. Each roster had zero skipped and zero unrun cases.

The stock historical phase-base `--affected --list` selected all 334 cases because it inherits an unmapped workflow change. Both current main and the projected integrated phase base select the same 24 cases. All 24 narrower cases judged as expected within ten stock shards, each with its own exact checkout and verified provider job upload binding. The affected listing itself ran no cases. The full stock verdict supplies the runtime judgment for the complete historical selection.

[Stock CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47813957913) · [Plants aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47813957913/job/146623123560)
