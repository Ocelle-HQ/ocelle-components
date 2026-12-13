# Authoring story capture and measured inventory

The source revision `1ef54b709672dd7f338049c1e9f134ab8c66088d`, tree `15768a5498d61e8632f5bf113fd12dfe2f0e9a51`, was captured with pinned Docker and Podman using `mcr.microsoft.com/playwright@sha256:ee15712262f017b8157421b212b12099146645f44b1bc5c0514cbbe6a229b1d0` on `linux/amd64`. This checkout's Visual CLI uses the full pin. The capture agreed across both engines and wrote exactly two new files. The capture step took 1,008 seconds. [Capture run, attempt 1](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46498479273/job/142129700672) · [Byte and Git blob verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46502101408)

| Baseline | Dimensions | SHA-256 | Git blob |
| --- | --- | --- | --- |
| `workflow-studio-authoring--journey.light.png` | 1280 × 907 | `af7430dedd7667282e4767741752b05c7ebc07af92676ce9fe66ff59e61b33ac` | `5f62b9f17905898b6e4e71f5ffe1b12c1f08f538` |
| `workflow-studio-authoring--journey.dark.png` | 1280 × 907 | `d021ba8d0d48fb96338dd367add42da059e4ad6b66f7668d6828c7867fcf6e69` | `bf81e790677a5f7f25fbeff7cd636a88e381406b` |

The reviewer-status regression fix corrected the default example’s rendered height. Both pinned engines agreed on the replacement images from source `c6c407c0a73adf2b884032594fd53e03e79cdf80`, tree `efd7d91096a9b835a041097b36ec667eb2230326`. The capture took 901 seconds and the ingestion step verified the prior and replacement blob IDs. [Corrected capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46509565868/job/142168895580) · [Byte verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46512691489)

| Replacement baseline | Dimensions | SHA-256 | Git blob |
| --- | --- | --- | --- |
| `workflow-studio-authoring--journey.light.png` | 1280 × 872 | `b7c8798aca9e99a770fae5dfe4999f08da3185fc8856f8a2c757fc6fc38eb02d` | `972a6fd68b83bd41fc915bf1ddd0fa4bcac42b76` |
| `workflow-studio-authoring--journey.dark.png` | 1280 × 872 | `84e2a56007fc9cef8bb6e726078a16254ab2bebd94713b51140ab7c7af12caae` | `6c781f26fac58d5ee5c07ca98b0b7c3fb11d7010` |

Git lists 840 tracked baselines on the integrated candidate. The built index read 420 stories. The corrected authoring layout passed Axe in 840 story-theme runs with zero serious or critical findings and 132 previously excepted notes. Its separate negative fixture produced the two intended button-name findings in 842 story-theme runs. [Built inventory](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46502984514/job/142145675435) · [Axe](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46497947968/job/142127801974) · [Negative fixture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46497947968/job/142127802201)

The four deferred fixtures change existing aggregate count assertions. Their exact hosted Unit shard assignments and passing Visual or Axe companion results remain part of the Phase 1 evidence. Storybook build and Plant repository inventory stay in the focused replay.
