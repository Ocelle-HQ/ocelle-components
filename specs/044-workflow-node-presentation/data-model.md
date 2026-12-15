# Data model

| State | Inputs | Contract |
| --- | --- | --- |
| Workflow semantics | Stable `nodeId`, `label`, `kind`, accountable role, ordered outcomes and host states | The host supplies data and owns accepted selection. A selection request carries the stable ID after rename. |
| Compact display | `presentation`, `typeLabel`, `icon`, `iconTint` | Opt in independently of semantics. A nonblank type or provider label overrides the displayed kind. The existing icon registry determines eligibility and direction. An eligible icon uses a supported tint or neutral. |
| Accessible context | Existing host name and description references, semantic state and assigned `status` | The computed name keeps the full title and host context. The compact description combines ordered context and eligible current status. Empty or host-hidden content does not contribute. Assignments, observations and presentation changes do not mutate the host’s source data. |
| Native action | The node’s stable button, host-managed `selectionTabIndex` and accepted `selected` state | This is one action for both presentations. It retains focus and element identity through presentation or compact input updates, with no request. |
