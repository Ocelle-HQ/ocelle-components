# T024 current in-process parity

The tested revision was `0b181e4c7af191f3c03fd32522ab3b3eee4571b2`, tree `75cfdaebbcbf8f4e3af6e01141a87a27144dda6e`. This is the signed parity-plan revision above scoped native executable `61dda374834e2ac129d99ec909d06d2a294e4cd4`. Its stock source blob `9a446d3bab8ad2559d50430758f267c50fb05899` and integration fixtures are unchanged. [Parity plan](stock-report-isolation-current-parity-plan.md) · [Scoped native green](stock-report-isolation-current-green.md)

A clean isolated checkout used Node 26.13.0 and the direct installed Vitest 5.0.5 bin with dependencies linked from the matching frozen lock. The pnpm environment was pinned to 12.16.1 and the command did not invoke pnpm or install anything. The resource gate immediately before launch observed 2,500,386,816 bytes available and 8,225,775,616 active cgroup bytes after subtracting inactive file cache. The command used one worker with an 85-second timeout and a five-second forced-stop reserve.

```text
node node_modules/vitest/vitest.mjs run --project gates --maxWorkers=1 --reporter=json --outputFile=<receipt>/result.json gates/test/mutation-split.test.ts gates/test/mutation-report.test.ts
```

| Exact file | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| `gates/test/mutation-split.test.ts` | 59 | 0 | 0 |
| `gates/test/mutation-report.test.ts` | 163 | 0 | 0 |

Exit was 0. The complete raw Vitest JSON SHA-256 is `2915628a4ff26f2659e39d94d3a4ae46abcb3aa6e1aac3c20639ca147d0ff64e`. Both files exercise the in-process selection and routing, report classification and diagnostic paths. This run made no real Stryker calls. The raw artifacts and exact ref were retained and the checkout was removed.

Full native ordinary and advisory parity, exact required CI, independent review and landing remain pending. The optional alias-publication fault was not executed. Protected T009 and T010 remain separate.
