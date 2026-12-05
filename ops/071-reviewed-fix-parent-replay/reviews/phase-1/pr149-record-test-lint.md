# Exact PR #149 record test lint failure

GitHub Actions [Code lint job 145574780307](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47488239016/job/145574780307) failed on exact draft head `a65ef38d5b7998ca9be1b572219fa375131ca76b`, synthetic checkout `c84febccab4ec77c65605beb6899a2fb5d6962f6`. The decoded native log SHA-256 is `5be42c1093a0adaab2beb8343004368ef472d156f915bf4ab189c9028ede19da`. It records eight `@typescript-eslint/no-confusing-void-expression` findings on `gates/test/story-replay-resolution.test.ts` at lines 249, 250, 252, 254, 259, 272, 278 and 280.

The private signed direct child `216911ef0962cfd84a0b5be353fd0d9bb88c2929` changes the eight callbacks to block bodies. Independent review reversed exactly those changes in memory and reproduced the parent test file byte for byte. It verified that the calls, arguments, exceptions and matchers are preserved and that no other path changed. Exact verification remains pending on the correction.
