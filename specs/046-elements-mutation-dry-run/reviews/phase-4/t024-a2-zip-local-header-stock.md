# T024 exact stock ZIP local-header tests

The stock Vitest Gates project passed all 104 tests in gates/test/mutation-first-use-provenance.test.ts on 7fde5c0bae658a4e336372487b5ca2fc911f4eba. The native inventory matched all 100 previous titles and all four added cases. Each new case changes exactly one local ZIP header field and rehashes the fixture envelope. [Exact stock receipt](t024-a2-zip-local-header-stock.json)

Independent review matched the exact test and production blobs, the native title inventories, the live GitHub pins before and after each run, offline setup, zero exit statuses, and the private descendant and checkout cleanup. The receipt contains repository-relative paths and hash bindings for the privately retained raw output.

Fresh canonical replay and exact required hosted checks remain pending. The stock test pass alone does not establish a Mutation result.
