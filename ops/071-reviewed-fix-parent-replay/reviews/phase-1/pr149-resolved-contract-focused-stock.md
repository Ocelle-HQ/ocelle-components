# T004 resolved contract focused Gates and scoped lint

Stock `gate:unit-tests` passed all six cases in `gates/test/story-replay-admission.test.ts` at `00eff2a8fb3776cd62d7101d3221dc53d96c55b2`. The two added cases use the real Git projection to reject an incorrect committed replacement digest and an incorrect resolved tree. The four previous case names were preserved. The native inventory matched the exact selected names with no skips or errors.

The same wrapper exited zero after scoped Code lint and Test lint on the selected file. Both reported zero findings or warnings. The [receipt](pr149-resolved-contract-focused-stock.json) includes the exact candidate, selected blobs, native inventory, live ref pins, and private raw SHA-256 digests. Independent review verified offline setup, matching pre/post live pins and worktree registrations, descendant drain, and private worktree/runtime cleanup.

Fresh canonical replay and required hosted checks are separate. The published PR head during this run was `32dca810ad4e5e8fa9a0b9ec1603644568447124`.
