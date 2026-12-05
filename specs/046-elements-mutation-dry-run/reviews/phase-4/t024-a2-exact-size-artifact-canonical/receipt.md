# T024 A2 exact-size artifact canonical replay

The admitted R3 launcher `9c88a13d2afaf8564f7be1bc3865b26102546ac293333513642a1f62b41972cd` completed successfully on private head `ff85c561dcadc90aaa6da6cfc3d3cda8c63e882e`, tree `a18ce00ec7140a3475ead9f08a32aa87acec829b`, phase base `34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346`. The admitted producer is `b606efb35bfa0cf9331a854c6ecfa561d90ada2a`.

The stock replay passed with producer, base, scaffold and head outcomes 1, 3, 1 and 0, and all four lanes freshly executed. Exact producer identities and semantic scaffold identities each total 140. Supplemental stock reports passed all 263 expected cases across five files. The raw verifier report was independently regenerated from the original saved outputs and matched byte for byte.

Both launcher manifests verified. The stock stdout, staged report and generated report matched. Expected and observed write sets, before and after ref pins, and checked package metadata matched. The exact public pins were main `bba4a28db59585c8eebb9ee4ab8c306666359428`, PR #148 head `0591b9907fe95f6bbc775ced512cf463ec62bdc2`, ordered synthetic merge `46f6eb24efff163105dfd3d25bcf6f82bf9fb3c2`, and archive `04c5e9cb8cd7690533b5319e92674c8ef94129c7`. The owned process drained and private checkout and temp directory were removed.

The R2 archive remains directly underneath this receipt. R2's stock replay and supplemental tests passed, then its outer verifier exited 1 when comparing producer input digests from different locale domains. R3 verifies the exact applicable digest domain and the retained assertion at producer line 175 and scaffold line 177. Required CI and independent landing review remain separate.
