# Data model

## Causal declaration

The existing phase test-scope file includes a label and exact repository-relative path per declared data input. The label is `phase` or `fix-N`. Each data path must be tracked, changed, non-runnable and an eligible regular fixture. Explicit runnable selection is separate.

## Comparison

A completed comparison names the effective candidate and comparator revisions, selected project/file/case identities, candidate and control snapshots, and the original and changed blob IDs for every restored data path. Each unsupported candidate assertion has an exact corresponding passing control case. Candidate and control must share all other relevant inputs.

## Phase proof

The existing red commit records and focused replay remain authoritative. The causal proof is additive and is rederived on replay after a history fold. Direct assertions remain valid through the existing classification and identity rules.
