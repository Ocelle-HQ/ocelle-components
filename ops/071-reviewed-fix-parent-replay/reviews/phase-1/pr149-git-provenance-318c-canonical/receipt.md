# Replay Git provenance exact cold canonical

The reviewed launcher exited 0 on private revision `318c6742eb057228f2bc3027fc5a64eee273c22a`. Stock Phase 1 reported pass. The original phase red and fix-1 red, and their respective base lanes, each reproduced the intended sole assertion at line 200 or 354. All five roles were cold. The head ran seven exact files and passed. Each lane's selected files, input and typed evidence matched its raw phase log.

The new report equals stdout byte for byte and differs from the inherited report. The generated tracked paths correspond exactly to their expected allowlist. The launcher verified live pins, matching package metadata, worktree registry and full descendant cleanup. This receipt covers private canonical evidence. Required CI on the exact landing candidate remains separate.
