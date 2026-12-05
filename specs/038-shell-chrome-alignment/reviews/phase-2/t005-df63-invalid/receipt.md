# T005 Phase 2 stock red attempt

The reviewed launcher SHA-256 `4924774701b7e4491c7db101c2756cda30b42335281728ef802aeb7cda4c1da0` invoked stock `red.sh 2 phase` on tests-only `df63e9e0c86f7e8dfbc575efcd754cf22d318263`. The process wrapper exited 0 and the stock result reported `exit_code: 2`, `red: false`, `recorded: false` and `resumed: false` in 106.194 seconds.

The stock result selected `elements-browser / packages/elements/test/browser/personal-rail.test.ts` and `elements (chromium) / packages/elements/test/personal-rail.test.ts`. It classified the first reported built-browser case `038 US2: places the divider beside Sett…` as an unrelated failure and emitted an empty assertion list. The raw log includes three dependency optimization warnings but establishes no cause for the unrelated failure. There is no Phase 2 red ledger entry and this receipt grants no Phase 2 red, canonical, or required-CI credit.

Both live ref captures and the package metadata digests match. The outer and nested sparse audits completed, the supervisor recorded zero remaining descendants, and wrapper cleanup completed. The archive stores only bounded raw output and its verification metadata. The archive parent is the public signed T004 post-fold evidence commit `32495c2bdb941ad88d122f840e340e305f809f68`.
