# T004 exact cold canonical replay

Stock Phase 1 replay on `041ca882c4db23eb2a01c540f6db9b30bb390d3a`, tree `f5c8eacbfcaa04888497957e37d04e5513f1c08f`, passed the selected private replay. Independent review matched the signed historical producer `4222073b95bc54cbb382c05586d8a14402767dee`, the final-test overlay at phase base `83cc294991d90013517966ae59a42c777e1c53dc`, and the one-file complete head. They returned 1, 1, and 0, respectively, in three cold lanes. The named historical assertion and complete diagnostic matched the original signed red and both fresh red lanes. The wrapper exited zero with no problems.

The raw stdout and [stock JSON verdict](tdd-check.json) have the same SHA-256 `04db305ee276d8f9f9ddbbce71dd83667d762f9846b537a418c0e950c52e931b`. The independent reviewer confirmed empty stderr, identical live main and owner refs, checked the process and worktree census, and verified cleanup of private runtime and checkout.

A separate source review found that setup or a test overlay could change a declared projected file after snapshot verification. That path needs a focused first red and independent verification of the correction. T004 and #111 remain open. No required hosted or landing credit transfers.
