# Visual singleton timing scope

Independent review verified the exact 270-byte ZIP for [PR #145 shard 41](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47477834407/job/145541570215), attempt 1, checkout `09dd69701fceecfce656c2dfb39c93ad50b09748`. Artifact 15915736379 has SHA-256 `00986ccf33d98cd0104c82e15069db9391dde5137fc26520329defc8c7ccecef`. It records the sole passing Plant `visual/fail-token-changed` in 1,360.4 seconds.

The whole job took 1,440 seconds, including 55 seconds of cleanup, 17 seconds of shared setup, and 1,361 seconds in the Plants gate. Holding other timings fixed and subtracting all cleanup leaves 1,385 seconds. Reaching 570 seconds for this observed job would still require an 815-second reduction in gate time or other work. The last rounded disk sample was 98G before upload and post-job steps.

The stock Plant stopwatch covers temporary repository preparation, the child gate, result handling, and cleanup. An independently reviewed private timing sample should measure existing Visual boundaries for repository preparation, engine pins, Storybook build, both captures, verdict, and teardown. The existing Visual reuse advisory observes a separate top-level job. The current artifact records only the inclusive Plant time, and the protected timing and disk-reserve qualification remains open.
