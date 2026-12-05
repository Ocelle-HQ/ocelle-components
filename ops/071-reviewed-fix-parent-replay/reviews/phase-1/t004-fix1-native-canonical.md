# T004 corrected exact cold canonical replay

Stock Phase 1 replay on `8a80fb214b42afe3d3e3809a604a567bcdb362bd`, tree `99ff5b1c13ec1679f3b1b7a02e12b70701671465`, passed. The independent reviewer matched both preserved historical producer reds and both fresh base replays. The original phase red and base reached line 200. Fix-1 red and fix base reached line 354. The independent head passed the one complete selected integration file. All five lanes ran cold with exact selection and artifact bindings.

The raw stdout equals [the stock JSON](tdd-check.json), with SHA-256 `b78979dc8a95dcccf04a2f7345caff1d9ebd2d51ed433ba4da81bc08d7d2f812`. The wrapper exited zero with no problems and empty stderr. The independent reviewer verified unchanged original and fix red logs, both archived refs, all live owner and main refs, detached process drainage, and clean removal of the private checkout and runtime.

This is exact local canonical evidence. Broader regression, applicable repository gates, affected Plants, Mutation, independent phase approval and exact hosted CI remain pending.
