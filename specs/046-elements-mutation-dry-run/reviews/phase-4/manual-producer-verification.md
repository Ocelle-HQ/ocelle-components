# Manual verification for one advisory producer

Run the following command using the pinned Node version, an independently reviewed JSON manifest, and an authorized read-only GitHub token in `GH_TOKEN`.

```sh
node tooling/speckit/bin/mutation-first-use-acquire.ts producer-manifest.json
```

The manifest uses the [checked producer pins](../../../../gates/lib/mutation/first-use-provenance.ts). Use the exact repository and compact advisory workflow IDs and path, workflow blob, run and attempt, PR and ordered merge parents, merge and source tree pins, source base, runtime, arm and job name, and upload step, action and artifact name. Independently derive those values before collection. The command checks the Git objects, reads the exact current Actions attempt and original bytes, and outputs a small producer identity with immutable digests on success. A refusal exits 2 and reports a stable category. There is no credential or raw receipt output.

The implementation originally retained the deployed modules byte for byte at `e75e119b5014d6b7cf542d253c14d2c34ecc516f`. The current parser in `153947d7b3adfb4e0c5550fd9018408b7bbd1375` uses an explicit early return for an absent archive member match, followed by the same three path checks. The deployed historical proof applies to the archived parser blob `2408c1c981b782d063ca2fe2d70109701f987442`. The current parser blob `b5d3f84e998c08947faf95a64d758a809cbefcb1` is covered by the focused and canonical replay on the current revision. [Historical transport receipt](https://github.com/Ocelle-HQ/ocelle-components/blob/8998a8a44a138a0090089332292632d75f874975/specs/046-elements-mutation-dry-run/reviews/a2-same-process-attempt-collector.md)

On `e75e119b`, the full canonical run reached the same 85 producer and scaffold red assertions and a green head. Its base overlay could not classify the missing subprocess entry because that fixture attempted to spawn the absent script before Vitest resolved it. The superseded canonical JSON SHA-256 is `8fd59727692be192e46fc20349d1407c413999fc82c7e1d13f9ad214c4ea03a5`. The tests-only successor `0e82f30093c1f20cb67bda00fd5a219d064354b3` imports the checked entry before spawning it and retains the original usage assertion. The final base records missing-module, and the producer and scaffold agree on all 85 identities by project, path, test, source assertion and occurrence.

The final canonical raw JSON SHA-256 is `514f8ced5853e966889a5960c91c4fc683bea19be7c6faeff5c836f7b870fec1`. Its base exited 3 for missing modules, the scaffold exited 1 on assertions, and the head exited 0. The focused run recorded 105 passes with zero failures, SHA-256 `41599265a32ad64783abf4130b0eb940fc0aa5fbc4220fe916ddb9edc338d77c`. Scoped strict TypeScript, Code lint and Test lint also passed. Independent phase review, scoped Mutation and affected Plants accounting, and required CI remain open. No live hosted check ran for the revised parser. [Canonical replay](tdd-check.json)
