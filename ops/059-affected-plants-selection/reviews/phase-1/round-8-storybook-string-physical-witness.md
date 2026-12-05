# Focused Storybook registration string witness

I ran the four stock-discovered classifier controls on `bbbf75dba1f5d6239606f94864f33974d8983d1f`, the test-only child of the reviewed [bounded follow-up](round-8-bounded-registration-follow-up.md). The executable source has the same blob as historical stock candidate `29061b87556fe48f3c8783a2485f933370459144`, `6f0daf0307d293a022d8b9cc3b17156046f0bb43`, and SHA-256 `dea5da73dd58c1ab9b4a993ee3ddc77d441dd519ae95408b7eb8d2c93d257f25`. The [instrumented map](round-8-mixed-selector-registration-map.md) SHA-256 is `8799bd0d6c123ca8bcf4bdba4b93875183a8fa64d340a50d3004d9eed7832387`.

The isolated lane used Node 26.13.0 and the lockfile-matched Vitest installation, with `NODE_OPTIONS` cleared. Each variant replaced precisely one verified UTF-16 slice in line 19 with `""`. Each ran its named test in a fresh Vitest process with one worker. All four initial and restored controls passed. Every variant exited 1 on its intended assertion and the driver exited 0. The source hash matched stock before each next variant and after the last lane.

| ID | UTF-16 columns | Observed assertion | Variant source SHA-256 | Raw Vitest JSON SHA-256 |
| --- | --- | --- | --- | --- |
| 42 | 3–27 | Canonical Storybook path registration returned false | `8d3679e49f4dbfd3b7db30361908d08d16ded375b96d4f6a9224700563c309c9` | `8266885ce128fd8228b956685dd97dd34b1c971f0b788fee0ea8d6c2372a0670` |
| 44 | 37–56 | The canonical name yielded full selection in place of formatting | `8f4d97a0fff2ade162469acef2306ea5e2c79316b3cd6f238f29e03875f99e13` | `b641c0eff2b6fd77eab8643b272101e3a4ad1ded26f48132292ffa5d07c61b8b` |
| 46 | 78–87 | A valid required version yielded full selection in place of formatting | `d4b4fe86ca8a939899e341341338889872e66307b40f2c07af4634b15a8eadac` | `b3f401aa49236b10e4c5a4ad99950664916d663631b4d1d384fd5aabb05c0066` |
| 47 | 89–106 | Storybook development dependencies yielded full selection in place of formatting | `df310b3d48d14d1cc270aefcc0ca3925a4b263059072d5602f0a681ac149d0d7` | `62aec56f9712d4352b989bc63bc6f43264e8d9267c1ddd2578ae1b42c1a8389a` |

The runner SHA-256 is `18b59382e5e4b0226070f99526d2dc50fd08affd862049b3943c22a5d6ebb387`. Raw initial and restored JSON hashes are `11e96e72f2f1e0978a0283310152d94ed114a609b0853443fedc618b14cb9a84` and `3e52a8ea65021464e7255e3bfc80074c69da119d9dcfeed9d269d275250a8c05`. The outer wrapper encountered unlisted ignored Vitest cache directories during cleanup after the driver had succeeded. I verified the clean tracked status and restored source, removed those local caches, and removed the detached checkout without rerunning the controls.

These results establish sensitivity to four isolated substitutions. The historical per-ID runtime attribution, complete ordinary mixed-selector Mutation result and required hosted checks remain open.
