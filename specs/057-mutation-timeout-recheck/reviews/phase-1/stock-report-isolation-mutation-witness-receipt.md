# In-process stock report ownership witnesses

The earlier witness `ad96302410871a611c963dbd0dc061093ac524ec` passed all eight named cases with stock Node and Vitest, with no pending tests. Its raw JSON SHA-256 is `52934f83bf24b4ed4b112489685b79221e20e3e194fed71920bac19b75a62c5f`. It exposed one fixture limitation when compared against the failed hosted run. The empty comma replacement on line 348 passed that witness because it selected only one range.

The current test revision `b70681f1f61f3d0f7b3b9a5a4183ca1a2d9ae819` extends the existing ordinary adapter fixture to two ordered selectors. No production source changed. Its stock run passed eight with zero failures and zero skipped. Raw JSON SHA-256 `fc58247477fa9ea87de682ee9233e7586d17b37d5626d842d2c8dbd4456d13d3`. Both scoped ESLint configurations returned zero errors and zero warnings for the new test file.

The pinned Stryker 10.1.1 instrumenter supplied the actual source spans for all 22 findings in [CI run 47428908840](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47428908840). Each replacement was applied independently to an untracked archive copy of the exact source and run against the same eight-case in-process suite. Every replacement produced at least one failing named test and no skips. Source blob `9a446d3bab8ad2559d50430758f267c50fb05899` was restored and rehashed after every run. The following IDs are local to the static inventory, while the published shard logs identify variants by location and replacement.

| Source line | Local IDs | Replacements exercised | Named failures per replacement |
| --- | --- | --- | --- |
| 250 | 242, 243, 244, 245, 246 | Whole predicate true, whole predicate false, outer AND, inner predicate false, inner AND | 5, 3, 3, 2, 1 |
| 320 | 351 | Empty generated driver | 4 |
| 340 | 353, 354 | Empty mkdir options, nonrecursive mkdir | 4, 4 |
| 342, 344, 345 | 355, 357, 358 | Empty directory, driver and report name components | 4, 4, 4 |
| 348 | 359, 360, 361, 362 | Empty argv, empty run command, empty mutate flag, empty comma delimiter | 4, 4, 4, 4 |
| 350 | 364, 365, 366 | Publication condition always true, always false, inverted | 2, 2, 4 |
| 352, 353 | 368, 369, 370, 371 | Omitted cleanup, empty cleanup options, nonrecursive cleanup, nonforced cleanup | 3, 4, 3, 1 |

The two identical false messages on line 250 name the inner and outer logical expressions. The actual related option alone was not a replacement site. The validated behavior of admitted routes required no production rewrite or equivalence exception.

The exact static inventory SHA-256 is `0fda30358763a6ff2146cdbee475e5975c01846cd62472f2dd7d04b4eaa184cb`. The current comma replacement result SHA-256 is `0d0177a6bb4ae77ee2cf053f20bbf33f8d4ca0217a03f3c0e05359291b36dc69`. The manifest of stock, physical results, source hashes and exits has SHA-256 `c2cbcd335259da43f5fcfdcfc794cdd7420912d875157434e0ab4d5beee0de12`.

The required workflow has not yet run on the witness candidate. Physical witnesses check these reached alternatives without changing the configured mutation gate or counting compiled-out alternatives. Required CI, independent landing review and protected-runner work remain open.
