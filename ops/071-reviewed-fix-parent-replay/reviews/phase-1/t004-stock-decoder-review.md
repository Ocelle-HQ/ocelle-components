# T004 exact decoder extraction review

Tests-first revision `69dd62d2af26ccd1eab6d6409901e5d9def4bd95` adds the deterministic decoder contract tests. Signed production revision `23f9fd6197e5315eb74bc26d6f7c4fa479bdff0a` extracts the existing parser into an internal library consumed by the ordinary runner. Static review matched validation and diagnostic ordering, output representation, the Git and worktree calls, the protected-role and material checks, and both retained historical red records.

The new module is included by the existing native fixture's tracked library copy. Scoped TypeScript and stock lint passed. The independent stock Gates run, representative reached behavior controls, exact scoped Mutation, and fresh native canonical replay remain pending. The tests-first revision records test intent and supplies no native assertion-red evidence.
