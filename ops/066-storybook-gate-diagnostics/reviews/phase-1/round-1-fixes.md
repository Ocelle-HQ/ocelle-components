# Phase 1 review round 1 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | fixed | Signed test-only checkpoint `db5876fb03c3028da7b6fad6387adb0f67aa45d0`. The actual emitter tests red on a direct cause, generic framing and wrapper fallback with bare CR, U+2028 and U+2029. The three native direct-error witnesses red on the same boundaries. [Canonical red](red-fix-1.log) | The config reader emits the first logical line of a direct detail, or the single logical wrapper line containing the recognized evaluation error. The existing transform branch still requires its bounded, separate detail line. [Config extraction](../../../../gates/lib/storybook-build.ts#L122) |

The LF and CRLF controls passed on the predecessor for both direct and fallback output and through the real CLI. The native red kept exit 2 and empty stdout. The failing cause contained the separator and additional context, generic framing or the surrounding wrapper text. The focused suite also verifies real syntax errors in both Storybook terminal modes and the separate story-file findings. [Approved fix plan](round-1-fix-plan.md)

Signed test follow-up `c641f927144355a2944386707d8566771f2fa7d8` checks whitespace at the logical boundary and keeps an unrelated but well-shaped transform diagnostic after a malformed continuation out of the emitted cause. The fix-1 assertion expressions remain the same. [Local checks](plants.md#review-round-1-diagnostic-correction)

Canonical replay passed on `b3051745169dda953a7b1dfba7477bda7be640c4`. It retained all six original assertion identities and reproduced the 12 fix assertions on the review fix predecessor. The corrected head passed both Storybook test files. [Canonical replay](tdd-check.json)
