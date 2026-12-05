# Exact PR #149 stock Gates regression

Independent review verified the exact local five-file stock run on `014d500b81d4882197b0b88ae11515397af704d0`, also pinned by synthetic checkout `65a8fbfb9ad89f88c921184be460b99751c5e78b`. Native exit was zero. All 325 cases passed without skips or errors. File counts were 66 replay, 109 phase, 70 decoder, 35 redaction and 45 workflow-evidence. The two integration fixtures that previously omitted the decoder imported it successfully and completed their full inventories.

The expected and independently serialized actual case-name multisets match byte for byte, including the inherited duplicate title, with SHA-256 `2bdbec4f22f6a35d2dbaab2613d3ca74406d9a029dca5e11e238072d4fdb5b82`. The native JSON inventory SHA-256 is `640bea452865166bc244718d2e752a29f355f7f3d886288409298b6ac7e76f85`. Selected input blobs matched the candidate. Live pins matched before and after, the pinned warm package exemplar digest was stable, and the private checkout was removed after verified child teardown.

This is the separate focused stock regression result. Canonical replay and required hosted Mutation are separate.
