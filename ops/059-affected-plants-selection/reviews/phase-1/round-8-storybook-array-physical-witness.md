# Physical Storybook array witness

The isolated checkout was detached and clean at `29061b87556fe48f3c8783a2485f933370459144`. The unmodified source blob was `6f0daf0307d293a022d8b9cc3b17156046f0bb43`. The driver verified that SHA-256 `dea5da73dd58c1ab9b4a993ee3ddc77d441dd519ae95408b7eb8d2c93d257f25` matched before each variant and after every restoration. For each physical lane it checked the original text at the exact zero-based UTF-16 span, replaced it with `[]`, and verified that only `gates/lib/affected-manifests.ts` was changed. The restored checkout was clean.

Node 26.13.0 ran two built-in test cases per lane, with no browser, package installation or stock mutation command. The first case called the stock `isAffectedManifest` and `manifestImpact` entry points for an otherwise valid Storybook manifest with `devDependencies`. It compared compact and pretty JSON with equal property order and values. The second case checked that the styles neighbor remained recognized and classified as `formatting`, and that the unknown neighboring path remained unrecognized and classified as `full`.

| Lane | Storybook recognized | Storybook classification | Test result | Physical source SHA-256 |
| --- | --- | --- | --- | --- |
| Stock | true | `formatting` | 2 passed | `dea5da73dd58c1ab9b4a993ee3ddc77d441dd519ae95408b7eb8d2c93d257f25` |
| Whole Storybook registration tuple, line 19 columns 2–110 (artifact branch 41) | false | `full` | 2 passed | `8acddcc69c619c70036cd1babc20d601ccfd7b46d2e0e25224cbd17d71d28304` |
| Storybook field array, line 19 columns 66–107 (artifact branch 45) | true | `full` | 2 passed | `f18595ab8a4584d25fd80cf4ac50543aaf1e30911df314e0c0f7e7ffd41039a2` |
| Restored | true | `formatting` | 2 passed | `dea5da73dd58c1ab9b4a993ee3ddc77d441dd519ae95408b7eb8d2c93d257f25` |

The first driver invocation passed both stock cases, then refused the default Node spec reporter output because it expected TAP. It stopped before either physical variant. The authorized retry added only explicit child argument `--test-reporter=tap` and ran with `NODE_OPTIONS` unset. Driver SHA-256 `9b3045b9ec65b708d6df342db96a66dba582262adfe74759e16b3f2fa555a6a4`. Witness SHA-256 `e5b97ff09d513c42ac1e1c50102d5b57f0ab20f30ae4f08305ab336cb47512fb`. The four completed TAP log hashes are, in execution order, `ef021f74abc48bdf4465e067fbd1b369aa1884f5c8b4f13206324f65d5bd6399`, `891281eee1880fbc4630eb3dd71299cd6bf82215ec7f7cb6646bcfbdfa7a8cf2`, `82219509ec152ace628453e076aa3d4235053a501d7ac6265596ebcdd1bb0ecc`, and `8e79392d3d944df81c8ea454130f1037a6c2819653eb9f417aa0cff938f54ee0`.

The recognition result distinguishes the two physical replacements. The earlier hosted console reported only one line-19 empty-array replacement and omitted columns, so its specific variant remains unidentified. This focused witness supplies no hosted verdict, per-mutant duration or required CI result. [Static registration map](round-8-mixed-selector-registration-map.md)
