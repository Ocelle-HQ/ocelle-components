# T009 Chromium reference fingerprints

The reviewed one-shot ran against the Playwright 1.64.1 Chromium revision 1248 endpoints for Chrome for Testing version `156.0.8078.4`. Its two complete receipts and cleanup records are in `t009-browser-reference-raw/`. Both reference requests reached the same versioned Google archive endpoints for their suffix and body. Both reported suffix digests match the independently retained official 65,557-byte ranges in the prior supply receipt. Archive length, ZIP entry count, declared uncompressed totals and selected member mode, size and CRC likewise agree with the prior central directories.

| Asset | Compressed bytes | Observed archive SHA-256 | Observed executable member SHA-256 |
| --- | ---: | --- | --- |
| Chromium | 200,345,244 | `43fd31766c7533a02dda2ded5ad50c2f861cd5400be7509c0abad71129f79d79` | `377a9fc07b495c3b8d0ab8ec1fdfd153641759f9756fea34d8dfce4de82f5025` |
| Chromium headless shell | 125,797,539 | `c3e50596aef52c58f8fda3c6b3411c33d34c88b177b3ed1c2243359fd3b8ba20` | `4fa61f0ba0b4f89b7bec242c32ca16d3bccf69dbfef0651924a9ba8fede5f9d6` |

The verifier reported that both temporary archive directories were removed. Final cleanup recorded zero retained archive directories and 94.697 seconds elapsed. The retained JSON records the verifier's observations. The deleted full archive and member bytes are unavailable for independent rehashing. The observed hashes are HTTPS reference fingerprints. Publisher checksum verification, installed browser comparison and hosted stock Mutation admission remain open.

The same one-shot reached FFmpeg revision 1013 and ended with the recorded exception class `HTTPError`. Its raw receipt provides neither an HTTP status nor the precise failed request. The earlier official 2,302,701-byte length remains the expected reference length; no FFmpeg body or member hash was admitted. The invocation marker records that the one-shot was consumed. Any further full acquisition requires separate review.
