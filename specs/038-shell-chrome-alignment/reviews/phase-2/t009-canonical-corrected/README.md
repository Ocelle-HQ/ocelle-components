# T009 corrected cold canonical replay

GitHub Actions run 47537087577 and job 145726816867 passed on carrier `24c4d16ad68e07c95a79a4488c1a6355171ff0b6`. The stock replay ran against corrected subject `2e96e05befe0b29fe3b7504d89af1ae70623ed8f` and committed phase base `dc1028234733773ff2b9faee26164d052920407b`. Both ref snapshots bind main `a67dcbe9ee18c51379820acb6bb32490f14ae07c` and evidence archive `6df368b55412bc62105f63fc1a6c6de713c43f8a`.

The official artifact 15941297407 is 420905 bytes with SHA-256 `44f4802070b09d683357f3f794497802b6e77ac38b8b8874f9a82edcae1b411b`. Independent verification matched the provider log, all 55 producer checksums, and the fresh phase result and lane headers. The unchanged historical producer and the base overlay each recorded all 13 exact expected red assertions. The head ran the eight exact selected suites and returned green. All three lanes ran cold. The typed results contain no deferred lane or scaffold. The raw provider ZIP and decoded log remain in private storage.

This receipt covers the canonical Phase 2 replay on the historical mission lineage. Independent phase approval, the fold and its replay, and current-main landing requirements remain separate.

[GitHub Actions job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47537087577/job/145726816867)
