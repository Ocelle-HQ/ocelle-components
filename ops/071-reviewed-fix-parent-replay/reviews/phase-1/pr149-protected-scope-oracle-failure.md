# T004 protected-scope test oracle

The reviewed focused launcher `ab37a43c7858f3cd43ffa8a053916494e3b3fd61d8ea589464e7044fa6114cd7` exited 1 at `a10af851314b05edb84f736ad1a499e5f5ab58b4`. The stock Gates inventory recorded seven passing cases and one failed assertion. The untracked protected-scope case reached the stock rejection, which reported `invalid Git NUL record` instead of the committed-file error the test expected. The tracking-ref case passed. The two scoped lint commands were never reached.

The exact literal-path `git ls-tree --full-tree -z` query for an untracked path returns an empty result. The stock NUL-record decoder rejects that result before the committed-file parser can check its shape. Tests-only successor `b1ae279ef0c6a54fe313b9283436a33f7dce0d4c` adds the stock query's `-z` flag to the fixture assertion and expects the actual decoder rejection. Independent static review confirmed the changes are limited to those two lines. Fresh execution is pending.

Offline setup, unchanged before and after ref pins and worktree registrations, descendant drain, and private checkout cleanup were verified. [Raw SHA-256 manifest](pr149-protected-scope-oracle-failure/MANIFEST.sha256) and [stock inventory](pr149-protected-scope-oracle-failure/actual-inventory.json).
