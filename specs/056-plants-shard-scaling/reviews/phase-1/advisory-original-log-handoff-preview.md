# Private original-job-log handoff

The preparation Actions source authenticates the same exact-attempt job, artifact and original log as the discovery source. Its preparation-only interface passes the bounded raw original log directly from that private acquisition to the manifest binder. It returns the verified file inventory, exact upload identity, compressed length, log hash and one matching exporter record. No raw log buffer is returned or retained as download authorization. The preparation interface has no metadata-only call that can admit an archive before its manifest binds.

The adapter rechecks the exact run attempt after validating the manifest and again before yielding any direct archive bytes. A failed, stale, or superseded acquisition leaves that preparation unadmitted. The existing discovery interface retains its metadata and download methods. Both paths reuse the original timestamped log parser. The normal preparation receiver and required workflow are unchanged.

The signed scaffold `3116e2ad7` reached the new positive handoff assertion and failed. Transcript SHA-256 `f937a71ce541b6f62f4c84953cff40f06fc4923f9c6ef3fd8cd9ba4c4bfdc418`. At `db0ef326d1b23b5e79b57ea2bb78942f39139dcf`, all 45 focused Actions, manifest, collector and codec tests passed. Transcript SHA-256 `f8756c1269e72bb33e78c2590dcabd5144c4612866111a45c3e05f13eb365071`. Scoped strict TypeScript, Code lint and Test lint passed. The source tests use an injected fixture transport and confirm only one original-log retrieval, no incidental original-log text in the result and no archive admission for a stale attempt or mismatched manifest.

The producer must still publish canonical bytes and its exact manifest-exporter record. The hosted runner must bind the real event and workflow pins, consume the private preparation inventory through the existing receiver, verify the independently produced discovery against the received index, and assemble admissible advisory evidence. A live read of the original provider archive representation and the planned hosted proof remain separate. No workflow was run or changed.

## Direct ZIP attempt checks

Preparation and independent discovery share the direct archive retrieval function. That function now verifies the live run attempt before issuing the `/zip` request, and checks it again after verifying the archive bytes and before yielding them. A stale check revokes only the same admitted binding. If another acquisition supersedes that binding while a check is in flight, the stale download stops without clearing the new admission.

Signed tests-only `2ed175bee` reached three failures from the prior behavior. The final focused run at `1bd0194dfb507da9bc942ec14c9d24fbeaa8aa40` passed all 48 tests. Stale and superseded preflights each produce zero `/zip` requests. A stale postflight yields no bytes after one `/zip` request and revokes that admission. The newer admitted binding can still complete its own direct transfer. The red and green transcript SHA-256 values are `74d50f901607f3f9e2e0cd28fc459720e8cefe6569e10e065af68ef59aa3df15` and `b79591a0b93b2c1f76bd7273422977909353314a23165e0769b2e3325a772b46`.

The superseded-download test stores the raw transfer promise, releases the barrier, and then awaits the rejection assertion. Scoped strict TypeScript, Code lint and Test lint passed.
