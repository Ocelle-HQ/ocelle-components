# T004 exact targeted setup overwrite green

The named stock `gates-integration` case passed on source-only revision `8a80fb214b42afe3d3e3809a604a567bcdb362bd`, tree `99ff5b1c13ec1679f3b1b7a02e12b70701671465`. The fixture covers the original replay and cache controls, the persistent setup overwrite marker and structured invalid fix report, and the independent green head. One case passed in 18.832 seconds with zero failures, pending, or todo. Stock offline setup succeeded and both stderr streams were empty.

Independent review matched fixture and runner bytes, live owner refs and archive pins, exact test inventory, detached probe, process drain, and private checkout cleanup. Raw test JSON SHA-256 is `4c23fc06f3b47dc3649d2d8a07e12c3e3220a23a58df81786b551cdbeb58a1a0`; setup log SHA-256 is `71c5a7f37791f067a342de3329eea05778b48b2412ea948c717d994e8c9bc0d7`.

This verifies rejection at the sampled execution boundaries for the persistent overwrite witness. The two-red canonical replay, ordinary/helper regression checks, affected Plants, Mutation, and required CI remain pending.
