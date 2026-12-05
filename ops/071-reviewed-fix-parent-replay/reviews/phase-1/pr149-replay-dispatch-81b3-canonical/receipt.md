# Replay dispatch exact cold canonical

Reviewed launcher SHA-256 `3cacaac6557945b9795f4e8c61186069380caef81ad3a5695b8d30bee19fe0f2` exited 0 on private revision `81b3e6b825ae7e2902db1a9f4ab9ddb339ceb3ef`. Stock Phase 1 reported pass. The original phase red and fix-1 red, and their respective base lanes, each reproduced the intended sole assertion at line 200 or 354. All five roles were cold. The head ran seven exact files and passed. Each lane's selected files, input and typed evidence matched its raw phase log.

The new report equals stdout byte for byte and differs from the inherited report. The generated tracked paths correspond exactly to their expected allowlist. The launcher verified live pins, matching package metadata, worktree registry and full descendant cleanup. This receipt covers private canonical evidence. Required CI on the exact landing candidate remains separate.
