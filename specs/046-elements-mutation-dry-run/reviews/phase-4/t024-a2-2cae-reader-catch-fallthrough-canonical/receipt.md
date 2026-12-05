# A2 reader catch fallthrough exact cold canonical

Reviewed R2 launcher SHA-256 `6002637cc9c528acfe6c137b36ea6746392987f37de036c45ccf9a2e4278ae28` exited 0 on private revision `2cae72a1e5fccbbffe92a47dbbef757cec2ec58c`. Stock Phase 4 canonical passed. The four native roles ran cold and returned 1 for recorded red, 3 for the expected missing-module base, 1 for scaffold red, and 0 for head green. Red and scaffold retained 140 assertion identities. Each raw lane log matches its typed report. Stdout matches the newly generated report.

Separate full-file stock head runs passed 245 ordinary Gates cases and 12 Gates integration cases across five files. Counts were 5 acquire, 67 actions, 60 attempt, 113 provenance and 12 acquisition entry. No failures, skips or todos were recorded. Both checksum manifests, tracked writes, before/after pins and metadata, and supervisor teardown and worktree cleanup were verified.

The R1 stock report was cold and passed, with supervisor exit 0. Its outer verifier exited 1 on an expected cache-key equality check even though the recorded assertions matched as multisets. It emitted no acceptance seal. The R1 wrapper trace, checksum manifests and raw stock evidence are retained in the qualified R1 paths. Only R2 supplies canonical acceptance on this private revision. Required hosted CI, fold and landing review remain separate.
