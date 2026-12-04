# Independent review of the private Fix 1 native replay

Approved for the first historical fix-parent lane only. The authorized launcher accepted the exact native result and recorded native exit 0 and live-pin exit 0. The native runner produced the expected assertion-red result in one ordinary fix-mode invocation without cache resume. No extra or unrelated assertions were reported. [Exact staged inputs](post-144-fix1-rebind-staging.md) · [Resource admission](post-144-fix1-resource-admission.md)

I checked projected snapshot `266fc83f74cb4c82dde943bef1e2a4b54dd96a30`, tree `6a53eb35bcf37986cbc58d5e7d8e696db8c5f03f`, and its ordered parents, original Fix 1 parent `e60ffdadf76a2ac672c9fac74bd10f884b8ae406` followed by main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b`. The proof tip was `083a3ea266ac36084707c5001b5ca31aed57653d` and the live PR #136 source pin was `6a47b304bb67e51dbebdc7e2847b7bbf1e2e4749`. I resolved all nine overlay blobs from the proof tip, including the selected workflow tests at `a305ceee1f401febc190d56862a1fa3d267a8637`.

The signed producer `5d0c3e599dab66feecdf6cf68c6c3e9f02c6378f` supplies the four independent reference identities. The raw fix result selected only `gates-integration / gates/test/integration/test-workflow-evidence.test.ts`. I compared all four records against the signed producer by project, path, case, exact assertion text and occurrence. The same-working-directory case reached its assertion at overlay line 1216. The generated-input, generated-consumer and generated-helper cases each reached their registered assertion at overlay line 1227. The result and native fix log carry the same four assertions.

| Preserved private evidence | SHA-256 |
| --- | --- |
| Native result JSON | `e7f9d526d8af0d94957216ca022329c683245bd31d2a97007e47ed9c88e26d73` |
| Native fix-one log | `2efe3d7f5d1547ccf65d545b484b5793fbdd06b1ccef14a5ca8ed8833064c5d6` |
| Checked input JSON | `f1b4fab3d72594730852b37a178b488852a68883ed17683d5dad105fc2953526` |
| Approved manifest | `3a0938d856f10891c00c231f9b16f640a307f8ee039388e4ee2929a1ac40d06a` |
| Projection receipt | `362662fba710fe4bf423c1ab5619dc14cd2b688803dfc6f05385eefb1becc243` |

Fix 2 and Fix 3 still need separate projections and independently verified native evidence. The landed #141 compatibility obligations, current combined candidate drift check and full canonical phase replay remain open. This receipt authorizes no durable runner override and records no required CI, phase completion or landing approval. [Projection scope](post-144-fix1-rebind-plan.md)
