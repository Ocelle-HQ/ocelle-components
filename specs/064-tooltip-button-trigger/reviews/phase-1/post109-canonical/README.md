# Exact current-main cold Phase 1 replay

The unmodified stock replay passed on Tooltip candidate `6a3847d98d447eb6837491189f2136891d8bc2cf` with tree `739fc019bb0bf32f4d331f36b6595fa49c3a6fe7` and integrated main `2960e21623555391c151d3d39ec382b2e0da8580`. The phase replay's integrated historical base is `5c79ae82a01d9138645826fdcb3cfcfdaede0372`.

The first historical producer reproduced all 34 original assertions. The fix producer reproduced both original assertions. Both base overlays reproduced their exact assertion identities. All five replay lanes were cold, and the complete nine-file head scope passed. The stock wrapper stdout equals the preserved `tdd-check.json`. The official artifact bytes and all member digests matched their provider receipts.

Required CI and phase-scoped Mutation have their own results. This receipt covers the canonical replay gate for the stated candidate.

[Hosted stock replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47812301723/job/146605574397) · [Provider artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47812301723/artifacts/16057636091)
