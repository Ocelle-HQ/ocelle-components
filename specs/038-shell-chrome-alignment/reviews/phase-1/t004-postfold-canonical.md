# T004 post-fold stock replay

The stock fold reduced Phase 1 from nine commits to five and retained the pre-fold review `3abdf1154997fdadfef91e1d32586950143c0f4a`. Its remap head is `a739de7c783de503619fd987622ce8ac3924813c`, tree `26cd12abe4b65b76d6a6cdb3b0019e156cac6583`. Stock verdict still reports round 1 approved. The mapped producer `24d43db8ae703c4b409b6257bf2dcb22023fb43e` preserves the old signed red tree.

The reviewed launcher `a1270ec8c7762540baed68b7888fe4477171e6e3f7d6d0facc768d5217ab8ff4` exited zero. All three native lanes were cold. The mapped red producer and historical phase base each reproduced the same six signed assertions, and the two selected head files passed. The native headers match the report. The output allowlist contains exactly the three regenerated lane logs and new `tdd-check.json`. Stdout and the report match byte for byte.

Independent review verified the exact fold mapping, base overlay, omitted sibling specs, resource checks, live pins, package metadata, descendant drain, cleanup and native checksums. [Archive checksums](t004-postfold-canonical-raw/archive-manifest.sha256) and [stock replay result](t004-postfold-canonical-raw/canonical.stdout).

This is post-fold Phase 1 evidence. Publication and eventual required landing CI are separate.
