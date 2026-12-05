# T009 FFmpeg revision 1013 reference fingerprint

The reviewed FFmpeg-only R4 downloader, SHA-256 `3cccf8b0a7f9a3556dc023c2153974bd31084611acedfbf716c16dd81073ee86`, completed its one-shot in 4.636 seconds. The Chromium reference receipts in the parent commit matched the exact archived bytes before review. No Chromium files were reacquired.

The verifier followed the exact Playwright CDN 307 to Microsoft's versioned FFmpeg revision 1013 endpoint independently for HEAD, interval and body. It accepted the expected 2,302,701 bytes, and the 65,557-byte explicit interval 2,237,144–2,302,700 matched the downloaded ZIP's final bytes. Its observed interval SHA-256 was `f8b483d3080fd4035147385912c7373189e973d76aa367a97a6231ccfb41f842`. Its observed ZIP SHA-256 was `ee986434d158f74fb5d9c5ff1092026ceedb63f324fe90b5be89460926b7b679`.

The ZIP contained two entries with a declared total uncompressed size of 5,296,998 bytes. The verifier streamed the selected 5,270,472-byte executable `ffmpeg-linux`, checked its ZIP CRC `36f42cf8` and Linux x86-64 ELF header, and recorded member SHA-256 `e829f7f8c497178109f4a388247b778a86637bf075d7bba5834c797a9d61a269` with member mode `100755`. No selected member was extracted or executed. Both cleanup records confirm the temporary download directory was removed. The retained JSON and checksums are in `t009-ffmpeg-reference-raw/`. Archive and member bytes were removed and remain unavailable for independent rehashing.

These are public HTTPS reference fingerprints. The actual hosted installed executables still require their own provenance, exact digest comparison and evidence of the relevant browser processes. No installation, hosted runtime observation, Mutation result or required CI result is established here.
