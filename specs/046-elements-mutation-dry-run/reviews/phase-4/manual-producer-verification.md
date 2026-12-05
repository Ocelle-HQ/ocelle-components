# Manual verification for one advisory producer

Run the following command using the pinned Node version, an independently reviewed JSON manifest, and an authorized read-only GitHub token in `GH_TOKEN`.

```sh
node tooling/speckit/bin/mutation-first-use-acquire.ts producer-manifest.json
```

The manifest uses the [checked producer pins](../../../../gates/lib/mutation/first-use-provenance.ts). Use the exact repository and compact advisory workflow IDs and path, workflow blob, run and attempt, PR and ordered merge parents, merge and source tree pins, source base, runtime, arm and job name, and upload step, action and artifact name. Independently derive those values before collection. The command checks the Git objects, reads the exact current Actions attempt and original bytes, and outputs a small producer identity with immutable digests on success. A refusal exits 2 and reports a stable category. There is no credential or raw receipt output.

The deployed historical proof applies to parser blob `2408c1c981b782d063ca2fe2d70109701f987442`. The current parser blob `b5d3f84e998c08947faf95a64d758a809cbefcb1` uses an early return for an absent archive member match and then performs the same three path checks. Its evidence comes from this revision's focused tests and canonical replay. [Historical transport receipt](https://github.com/Ocelle-HQ/ocelle-components/blob/8998a8a44a138a0090089332292632d75f874975/specs/046-elements-mutation-dry-run/reviews/a2-same-process-attempt-collector.md)

On source tip `862be0b3254bad260053993cec52e51fb7a085b3`, stock Code lint passed on 826 files and the five scoped files passed 199 tests across the stock gates and gates-integration projects. Cold canonical replay classified missing modules on the base, assertion failures on the scaffold, and a passing head with exits 3, 1, and 0, respectively. All four replay entries ran without resume. Both the producer and final scaffold reached the same 129 assertions by project, path, title, source statement, and occurrence. The earlier 85 assertion identities are all present. [Canonical replay](tdd-check.json)

| Retained input | SHA-256 |
| --- | --- |
| Stock Code lint output | `c8ae7f35624287bdd74e83a89da5fc725cdfe8c22d0f9bb98624f50bf4920104` |
| Focused project and file inventory | `871c94aacc1bff3faa0e5f61abd2598889a4866be11077b02c2061be5e02027d` |
| Cold canonical replay | `85591c19624904bcdb9446e6ab024be8c9f749b1dea03123dd2420dfec19cca3` |
| Original expanded tests-only producer replay | `6c38c627d448968697a0771c316b90bbb37cd812f12cf90522716e7522f79049` |
| Stock Mutation plan at both main and phase base | `3d7eeff142793daec138c09e22400b4d303be749f6bcbc79957fd348221d768b` |

The previous PR head `533c4f8cdda727410762ba3b0e92d2952da0e81a` had 412 blocking stock Mutation findings across the three verifier modules (400 survived and 12 without coverage). Its inventory separately recorded 19 timeouts, 460 compile errors, and two empty rows. The expanded tests cover verified contract cases from that inventory. Fresh ordinary Mutation must establish their effect. The previous candidate's 331 successful Plants results are bound to that candidate. [Original required CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/attempts/1)

After independent approval and resource scheduling, the first useful local ordinary Mutation run is the existing Actions L61–90 row with its full stock suite and options.

```sh
pnpm run gate:mutation -- --base bba4a28db59585c8eebb9ee4ab8c306666359428 --files gates/lib/mutation/first-use-actions.ts:61-90
```

The previous run of that row took 2 minutes 52 seconds and reported 14 blocking findings. The local run can measure how the added URL, transport, header, and response bounds tests affect the original findings. Phase acceptance still needs independent review, scoped Mutation and affected Plants accounting, and required CI on the exact candidate. [Previous Actions L61–90 job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47470604401/job/145518167380)
