# PR #145 button Mutation plan comparison

The [completed stock plan job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47477834407/job/145541405995) selected button ranges 45–608, 609–700, and 701–726. The first selector has 30 sparse changed lines. Only two of them, lines 511–512, overlap the historical #55 selector of lines 511–540. The final button range shares a shard with Tooltip changes.

The plan ran on synthetic checkout `09dd69701fceecfce656c2dfb39c93ad50b09748` with the exact current button blob `2c6fd9dc5c0028d179cab8c81799ee5c1b9e1764`. The historical #55 comparison used button blob `e3e86feb0ab084c76246b5067c6f7957ff1553f5`, base `b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f`, and its 45-minute control. A result on the PR #145 selectors has its own checkout and coverage scope. The historical #55 timing and re-split controls remain pending.
