# Independent native review of Fix 3 after PR #132

I accept the isolated historical assertion replay against main `aa99e4b8b1266857a267cdef6d0448330a6eb6c4` with PR #136 published at `6a47b304bb67e51dbebdc7e2847b7bbf1e2e4749`. I reviewed the terminal evidence at `/workspace/scratch/pr111-fix3-aa99-native-run-6JpBlACB`.

- The report admitted the native result with `accepted: true`, `nativeExit: 0` and `livePinExit: 0`. The lane records one selected file and one red assertion under `gates-integration`, with no resume.
- The runtime tip was `7b5056ca0729300dd263092cb061fa9097ac25d9`, tree `6645f94730e61a4601632fc2209b3244e0708f4f`. Its parents, in order, were `083a3ea266ac36084707c5001b5ca31aed57653d` and the pinned main. The input snapshot was `10305de34189946752c4cf2fc0bddb2511a2396f`, tree `c0ff91991b1332f0b2f7a9e9c5c20e17b7771033`. Its parents, in order, were `9b0d24eaec5dfeb5b1243372b1813358e80c4027` and the pinned main. The exact overlay source blob was `10b9398c4ab2b7a6ee977aaeb5e3494baeb782ce`.
- The historical producer `bbe734c0f54e95b07aecd3960e3f4ce1e80164df` supplied the signed assertion in `gates/test/integration/story-replay-setup.test.ts`, in the test “isolates native dependency imports for cold HEAD and both causal setups.” The failing occurrence was `expect({ head: headSetup, causal: readObservations() }).toEqual({` at producer line 105 and overlay line 144.
- The assertion expects `copy` for the recorded imports. Native output reports the deep-equality mismatch and explicitly records `importMethodEvidence: not-exposed`. The actual copy or hardlink values remain unverified.
- SHA-256 values were `6c76be97da81e3be15e6bb88e147774f27505dc9f4e9e529c98938dcf0247f85` for the raw result, `7ebfada6afb582bb6ecf36a05aac9aff444eb612171d0c597a64e6b33fa49a86` for admission, and `2123dc8e738995ead045fc33bbb4b3f1b36923c2a9bd7b1efbc5e11ddf612e47` for the lane report.

Acceptance is limited to this isolated Fix 3 lane. Full current-candidate replay, review, and required CI remain separate.
