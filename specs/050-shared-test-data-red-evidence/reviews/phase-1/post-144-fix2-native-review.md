# Independent review of the private Fix 2 native replay

Approved for the second historical fix-parent lane only. The authorized launcher accepted the exact native result and recorded native exit 0 and live-pin exit 0. One ordinary fix-mode invocation returned the expected assertion-red result after 40.203 seconds without cache resume or unrelated assertions. [Staged inputs](post-144-fix2-rebind-staging.md) · [Historical projection](post-144-fix2-static-projection-plan.md)

I checked projected snapshot `087bad894fa5ea60b9be38a807ceef85dabd0e6b`, tree `a9e24c976031fb3c8db9519c95ece836f93675bb`, and its ordered parents, original Fix 2 parent `4282f47047416055714e90a2514428cc3e21099f` followed by main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b`. The proof tip was `083a3ea266ac36084707c5001b5ca31aed57653d` and the live PR #136 source pin was `6a47b304bb67e51dbebdc7e2847b7bbf1e2e4749`. All nine overlay blobs resolved from that tip, including the selected test blob `a305ceee1f401febc190d56862a1fa3d267a8637`.

I compared the raw result and native log against signed producer `40b4649086753991ed2971b206eab1627ba74092` by project, path, case, exact assertion text and occurrence. The only selected file was `gates-integration / gates/test/integration/test-workflow-evidence.test.ts`. The generated timestamp difference case reached the expected assertion at overlay line 1245, and the candidate-worker and control-worker held timestamp cases each reached their registered assertion at overlay line 1254. All three raw identities match the signed producer, and the result and native log agree.

| Preserved private evidence | SHA-256 |
| --- | --- |
| Native result JSON | `3eb567fa454a0f668c03a3b67d95b444020fef29eef83b88906105f525a6d72c` |
| Native Fix 2 log | `ec55daa7766c2c77696d5662b3688a18c5cd640a1a92c9662b5f689dcfbd9568` |
| Checked input JSON | `5d83394adadf322aad99b5a68c9109610c2e93f868040a58046268439be134d3` |
| Approved manifest | `515f61a814efee7c0f91067840c7970f3bef66adbb6380c742c76970ef81a11f` |
| Projection receipt | `6e5d5aa6ace3ecbfb4845960d20d2fcaae63b45162dd4a65a409bb14fdfa6c76` |

Fix 3 still needs its separate projection and independently verified native evidence. The landed #141 compatibility obligations, current combined candidate and hosted drift checks, and full canonical phase replay remain open. This receipt authorizes no durable runner override and records no required CI, phase completion or landing approval.
