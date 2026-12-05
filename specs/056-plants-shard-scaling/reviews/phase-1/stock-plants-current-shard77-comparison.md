# Current stock Plants shard 77 comparison

Independent review verified both immutable 260-byte artifacts against GitHub's exact attempt-1 metadata and actual uploader job logs. Each archive contains one `77.json` record with 77/77, one passing `axe/pass-second-render` Plant, and no skipped or unrun cases.

| Candidate and job | Whole job | Cleanup | Gate | Case time | Artifact and ZIP SHA-256 |
| --- | ---: | ---: | ---: | ---: | --- |
| [PR #145, job 145541573005](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47477834407/job/145541573005) | 670 s | 108 s | 532 s | 531.4 s | 15914927145 · `97d691680c239a36b71c966aef5dda5b99a36e7dc79b36be371578c10561ca15` |
| [PR #149, job 145546585293](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47479377014/job/145546585293) | 650 s | 98 s | 527 s | 527.4 s | 15915921541 · `0a5fb277036ee8c227aaba0ee342e7432ad4c653387a5b18aab24aff750fd271` |

The exact GitHub merge checkouts were `09dd69701fceecfce656c2dfb39c93ad50b09748` and `5a083bcedae8905ea7c2ea36296d3d7d4b3b64e7`. The current PR #145 Plants aggregate passed with all 77 shards green, and 62 jobs exceeded 570 seconds. PR #149 had 75 green shards at capture.

Both logs report 85G free before toolset removal, 108G after removal, and 105G after the gate. These rounded samples precede upload and post-job steps. The new exact case times extend the [historical comparison](stock-plants-pr145-timing-comparison.md). Terminal byte reserve, causal timing attribution, and protected #34/#48 qualification remain pending.
