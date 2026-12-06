# T015 mutation coverage correction

Stock Mutation reported one surviving changed-line mutant on `66c079e7365a6a64a9ff1c583fdda377c67e17b8`. Two independent reconstructions matched the 377-byte native stdout against the official receipt's SHA-256. The mutant changed the app shell's accessory check from `.some(hasContent)` to `.every(hasContent)`. The report also recorded one compile error for replacing the named slot with an empty string. That row is a stock nonfinding.

Commit `49c765a717064c9facbdf342a742af9a9e751e6a` adds one test for a populated badge alongside an empty assigned accessory. It preserves all earlier assertion source lines and the exact production bytes. In a disposable checkout, the reported mutation failed only the new visibility assertion. With the original production bytes restored, all six tests passed. An independent reviewer verified the exact correction and its witness.

This records the finding and the focused correction. Fresh Phase 3 gate and canonical replay results are collected on the corrected candidate.

[Official Mutation job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47697913603/job/146235057533)
