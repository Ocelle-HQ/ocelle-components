# Data model

## Causal declaration

The tracked phase test-scope file in the named red tree includes a label and exact repository-relative path per declared data input. The label is `phase` or `fix-N`. Each data path must be part of the audited registry pair and a tracked, changed regular non-executable blob. The same red tree supplies the complete historical runnable scope. Exact consumer paths are separate from the factually changed runnable files and hunks.

## Comparison

A completed comparison names the effective candidate and comparator revisions, the expected and observed project/file/case inventories, candidate and control snapshots, and the original and changed blob IDs for every restored data path. Each newly attributed assertion includes its verified source identity and matching completed passing case in the control. Snapshot verification after setup establishes the effective tracked paths, modes and contents and checks that the only difference is the declared set.

## Phase proof

The existing red commit records and focused replay remain authoritative. The causal proof is additive and is rederived on replay from the red tree and its parent, including after a history fold. Final head scope is separate and retains the proven cases. Every phase checked at landing uses the same final PR head, which must carry that phase's proven fixture blobs. A separate PR based on the landed original can establish its own fixture identity with independent proof. Direct assertions remain valid through the existing classification and identity rules.
