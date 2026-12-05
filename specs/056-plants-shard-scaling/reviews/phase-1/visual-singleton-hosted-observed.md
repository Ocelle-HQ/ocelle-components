# Hosted Visual singleton stage observation

Official run `47502091381`, attempt 1, job `145618168920` succeeded. The observed job ran the stock Plants shard 41 command on historical synthetic subject `09dd69701fceecfce656c2dfb39c93ad50b09748` with the reviewed two-file observation patch. Workflow carrier `a0634a37a027402cfbf68fa5e154a533449c7142` adds only the observed-only workflow to that subject. The stock report records only `visual/fail-token-changed` in shard 41 of 77, with an expected outcome at 1,354.4 seconds, no skips and no unrun cases. [Official job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47502091381/job/145618168920)

| Visual child stage | Seconds |
| --- | ---: |
| Docker pin | 26.569 |
| Storybook build and existing output clear | 2.655 |
| Docker capture callback | 487.638 |
| Podman pin | 21.871 |
| Podman capture callback | 497.477 |
| Capture-run cleanup | 0.087 |
| Baseline reads, verdict and artifact writes | 317.678 |

The parent Plant measured 1,354.240 seconds for the entire Visual child, including CLI output, and 0.088 seconds for temporary repository preparation. The capture callbacks include the engine client and reading its output, and cannot establish browser-only time. The grouped baseline, verdict and artifact stage does not separate its internal operations. The exact stage and process-identity records are in the verified result. [Verified standalone spans](visual-singleton-hosted-observed-raw/verified.json)

Independent verification matched the exact carrier diff, workflow bytes, expected source hashes, positive drain and stock result, and stable final reference pins. GitHub's API and uploader agree on artifact `15926405347`, size 10,462 bytes, SHA-256 `d9ad24be1533c5bfbeedb6f5674a2c13737c9663f9f161e9cfe45eb58ce3f643`. The decoded job log SHA-256 is `149e6f9997bf0c1d52059a0cc9728ee41d79b1ac1b113e7e9d91332829d7afce`. [GitHub artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47502091381/artifacts/15926405347) · [Archived ZIP and digests](visual-singleton-hosted-observed-raw/SHA256SUMS)

Effective memory authority was unknown on this allocation. The disk samples reached a measured minimum of 104,763,215,872 free bytes and a final 104,840,773,632 free bytes. This is a standalone diagnostic. There was no paired timing run, and the required timing and disk-reserve qualification remains open. [Earlier stock singleton receipt](stock-plants-visual-shard41-timing-scope.md)
