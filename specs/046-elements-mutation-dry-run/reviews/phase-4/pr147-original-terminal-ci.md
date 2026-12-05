# PR #147 original terminal CI and local lint successor

GitHub Actions run 47470604401 attempt 1 completed with failure. It tested PR head `533c4f8cdda727410762ba3b0e92d2952da0e81a` with synthetic merge `3a5f264e7ce8265dbdc459d9bba90ff748fe4b06`, whose first parent was `bba4a28db59585c8eebb9ee4ab8c306666359428`. Its tree was `a9c7e753cdb86fe230742084f9a396fce94dbe07`. The two failing required non-matrix jobs in this Actions run were Code lint and Mutation testing. Across all 128 Actions jobs, 104 succeeded, 23 failed and one comparison job was skipped. [Exact run and attempt](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/attempts/1)

| Check on the original candidate | Terminal observation |
| --- | --- |
| [Code lint, job 145518007447](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/job/145518007447) | Failed on four findings in the two fetch fixtures, with a `require-await` and `no-base-to-string` finding in each. |
| [Mutation testing, job 145520718079](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/job/145520718079) | Failed after 21 of 22 stock Mutation shards failed. One shard passed. All 22 retained logs were available and matched the original terminal inventory's SHA-256 values. |
| [Plants, job 145525199385](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/job/145525199385) | All 77 stock shards passed. The aggregate judged all 331 plants from 18 gates and the registry as expected. |
| [Unit tests, job 145527010387](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/job/145527010387) | Passed after all six shards completed successfully. |
| [SonarCloud Code Analysis](https://sonarcloud.io/dashboard?id=Ocelle-HQ_ocelle-components&pullRequest=147) | Separate check 145518436619 completed with failure on the same PR head. This was an observed external check, outside the 128 Actions jobs. |

The retained stock Mutation logs emitted 412 blocking rows across three files. The archive keeps `Survived` and `NoCoverage` as reported, with compile errors outside this count.

| Source under `gates/lib/mutation/` | Survived | NoCoverage |
| --- | ---: | ---: |
| `first-use-actions.ts` | 87 | 7 |
| `first-use-attempt.ts` | 124 | 4 |
| `first-use-provenance.ts` | 189 | 1 |
| Total | 400 | 12 |

| Retained input | SHA-256 |
| --- | --- |
| Paginated terminal Actions jobs response | `9a30cdae62df3eb55681dcbea56c1dc653f2304d2b37dac34c7360ac01b58324` |
| Terminal stock Mutation inventory with all 22 per-log digests | `64552ef5836935df50833ae4f830696ed53ab8c0c75666eaf3e470388c45ed24` |
| Decoded original Mutation aggregate log | `6c5865512ebae958ef57994148390dc55859278e26e99349a3710e0b1b1cabeb` |
| Decoded original Plants aggregate log | `5e9f3a68608a17ecfdad8be8641fab56487cd03087a6b55f1969bf4d010a5e23` |

The signed tests-only lint successor `723c5a3d06ea836e76f4c66a76e3a20158395db6` passed the local stock Code lint gate on 826 files. Its focused and canonical verification is recorded separately. Hosted proof remains bound to the exact original merge. No hosted verdict transfers to the lint successor or the forthcoming replacement. The replacement phase still requires its reached controls, independent review and required CI on the exact candidate. [Successor lint fixture proof](pr147-code-lint-fixture-proof.md)
