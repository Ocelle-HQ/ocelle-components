# Overlay test verification

[CI run 49075835782](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49075835782) tested `b05dc839237188447159f49b4dedbc252e2bec17` on `02d2f662e907326bd79819ed232357584848d454` as `48e50ff8b5be67c2dca031791fdc587a63c4f190`. The head and merge share tree `8dec9db219080b1a704b6a65da70f7e19b275b0c`.

All 19 required checks and [Sonar](https://github.com/Ocelle-HQ/ocelle-components/runs/150959889133) passed. The run had 105 successful jobs. The optional full Unit comparison and the empty Mutation shard were skipped. The Mutation check passed with no changed production source. The Unit plan and six reports matched their archive digests. The repository verifier accepted 448 files and 15,453 tests against the tested merge.

[Motion evidence](reviews/phase-1/motion.md) distinguishes the original controls from the integrated replay. [Phase review](reviews/phase-1/round-2.md) and [landing review](reviews/landing/round-1.md) approved the change. The generated phase table shows green for the current files. The overall result is the top-level status of the [replay receipt](reviews/phase-1/tdd-check.json).

The final records update requires a fresh run against its own merge. The PR records that candidate. No permission, threshold or ruleset change is needed.
