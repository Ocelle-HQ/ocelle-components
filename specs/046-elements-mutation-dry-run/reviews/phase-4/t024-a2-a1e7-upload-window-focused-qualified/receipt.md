# A2 upload-window focused run with title mismatch

The reviewed launcher SHA-256 `5edcb290509d262ab47864694ff9d797ce66b7c6b0b267ffb931d890a6a72dcb` ran against private tests-only candidate `a1e7f87717c6c6ac523fe453fcebfbdfb3e30b41`. Native stock recorded 113 passed in one file with no failed, pending or todo cases. Setup, stock test and process supervisor each returned 0.

The wrapper returned 1 when the exact expected title census differed by one entry. Native Vitest shortened the second parameterized title to end in `in the s…`, while the reviewed roster pins the complete title ending in `in the same recorded second`. The unmodified expected roster, native report and exact difference are retained. The wrapper produced no success seal. This is a qualified native observation and does not carry focused gate acceptance.

Before and after live pins, dependency metadata, selected blobs and sparse paths match. The supervisor drained, and the private checkout and runtime were removed.
