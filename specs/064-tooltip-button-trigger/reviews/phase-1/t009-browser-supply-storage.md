# T009 stock Playwright supply and storage

The locked Playwright 1.64.1 registry selects Chromium and Chromium headless shell revision 1248, Chrome for Testing version `156.0.8078.4`, plus FFmpeg revision 1013. The stock `install chromium` alias installs both browser executables. Use the same private Playwright browser root for unchanged offline setup and the initial-only diagnostic. The setup checks Playwright's full Chromium path. The headless projects may launch the shell.

Read-only queries to the official Playwright CDN returned a 307 followed by the archive service. Each final 65,557-byte HTTP 206 response contained the complete ZIP central directory. The method sums declared uncompressed sizes. Disk allocation, browser binary hashes, and executable provenance still need verification after a real stock supply step.

| Archive | Compressed bytes | Declared uncompressed bytes | Entries | SHA-256 of returned tail |
| --- | ---: | ---: | ---: | --- |
| `chrome-linux64.zip` | 200,345,244 | 420,921,737 | 309 | `2fde9b5ad93e139f6f882e07815e08f47aafcbff2a574ecd4b68966739f405f8` |
| `chrome-headless-shell-linux64.zip` | 125,797,539 | 285,084,594 | 287 | `c9b65cd84dc219129f4939cf224dbb3e9488b1cd3f9ffdadeadad4816c0bc912` |

Both browser archives declare 706,006,331 uncompressed bytes in total, before FFmpeg and filesystem overhead. During a stock serial install, the archive currently being expanded also occupies the shared filesystem. The temporary root and workspace share one overlay. The observed separate shared-memory mount is read-only. Free overlay space sampled during #95 was 1,915,273,216 bytes, below the existing pre-staging floor even before browser supply. Recheck after #95 cleanup and reserve enough for the measured install peak, checkout, workspace setup, and process drain. No full package was downloaded or executed.
