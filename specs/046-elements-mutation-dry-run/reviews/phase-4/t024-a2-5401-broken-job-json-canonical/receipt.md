# A2 truncated jobs JSON exact cold canonical

Reviewed launcher SHA-256 `06bddaa66eadcaf0264d859647c1dfc458190e78b6e46601ffdd3c1033ca62ce` exited 0 on private revision `5401b78040fa71cfa1cd4394e4603a8a0c02b978`. Stock Phase 4 canonical passed. The four native roles ran cold and returned 1 for recorded red, 3 for the expected missing-module base, 1 for scaffold red, and 0 for head green. Red and scaffold share all 140 project, file, title, source-text and occurrence identities. Line numbers match the original red producer exactly. Scaffold line numbers reflect the final test overlay. Each raw lane log matches its typed report. Stdout matches the newly generated report.

Separate full-file stock head runs passed 245 ordinary Gates cases and 12 Gates integration cases across five files. Counts were 5 acquire, 67 actions, 60 attempt, 113 provenance and 12 acquisition entry. No failures, skips or todos were recorded. Both checksum manifests, tracked writes, before/after pins and metadata, and supervisor teardown and worktree cleanup were verified.

This receipt covers exact private canonical and full-file head evidence. Required hosted CI, fold and landing review remain separate.
