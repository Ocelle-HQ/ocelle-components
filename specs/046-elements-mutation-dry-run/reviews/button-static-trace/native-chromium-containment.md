# Private Chromium containment correction

The [Chromium transport plan](native-chromium-admission.md) has a drafting-only R2 follow-up. The local preflight verified canonical provider, server, tester and Playwright paths, including the exact `playwright-core/browsers.json` SHA-256 `2cfd419f71ac6475d81e1301fa86c34cf2a2a6bae2a0da4b5a2b18310216b6bf`, and the cached Chromium headless shell and ffmpeg support-file inventory. Both proposed arms use the same default Playwright provider and fixture files. Writable home, temporary, XDG and browser profile state belongs to each arm.

| R2 scratch evidence | SHA-256 |
| --- | --- |
| Exact draft manifest `SHA256SUMS` | `046d19db4ef2f33a4d11c6fcd43c74490ae84bbb59914486173cacdbe0090843` |
| Clean `preflight.json` | `e217a9727b000b765d3f312ce2b0b80bffb20612a6701a95aa7f9af1c396d079` |
| `inert.log` | `c3f84d738df78bb73bbbc5786849746a4456e7c5c7ccf4ea963b9082d2d080bf` |

Seven inert tests passed. They cover ordered raw task delivery, refusal of malformed or ambiguous event batches, bounded process identity and NUL-framed arguments, exact stock root and worker argv, and normalized Chromium argv parity. The browser comparison preserves flag values and order and normalizes only the single checked Playwright profile path in each arm. The original arrays remain in the evidence. The checks reject unknown or duplicate profile arguments, remote debugging port or address arguments and other differences. No Chromium or Stryker process was launched.

The current shell has external network interfaces and a read-only cgroup v2 mount. An external disposable runner must provide the loopback-only namespace and independently owned containment before any Chromium attempt. The draft's run path is disabled. A future controller must create one fresh scope per arm below its own delegated root, start the root inside that scope before it can create descendants, and remain outside the scope with authority to tear it down. Verify the initial scope identity and emptiness, give the arm no cgroup administration or host credentials, and retain stable scope handles in the controller. Check membership independently of browser samples.

On every terminal path, including refusal before process sampling, timeout or controller-side disconnect, verify the same owned scope and prove it is empty via `cgroup.events`. If it is populated, the external controller may use `cgroup.kill` only on that verified scope and must obtain `populated 0` within the teardown bound. Process group changes do not leave the scope. Browser PID discovery does not select a cleanup target. A missing empty-scope receipt rejects the arm and prevents the next arm or final admission. The disposable runner's owner must be able to destroy the runner independently if scope teardown cannot be proved.

The next approval must cover the exact external controller and fixture harness after an inert detached-child rehearsal verifies early refusal, normal exit, timeout, interruption, sibling isolation and refusal of missing teardown authority. The static review covered the drafting direction. Live containment, stock Chromium task delivery and the later matched full row 238 evidence remain pending.
