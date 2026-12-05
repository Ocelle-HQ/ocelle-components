# Source attributes focused validation

The reviewed launcher SHA-256 `cfd97d25ee65cf24c5536a956cbd57979323ea35de8e05744864ee049e773e27` exited 0 on private revision `2b2d85334eb08091accbd1b7bbe77a2436729f0a`, tree `1f8126e2219988b2c77237834e504f0fbc3f0f23`. Stock Gates reported ten tests passed in one file. The exact expected and actual names match. Scoped Code lint and Test lint each reported zero errors and warnings on the selected file. Both stderr files and the stock raw streams are retained as emitted.

Public main, PR149 head and synthetic checkout, archive and other guarded refs match before and after the run. The private checkout used the expected sparse selection, process teardown completed, and exact worktree listings matched across cleanup. This receipt covers focused validation and scoped lints for the private revision. Fresh canonical and required hosted CI remain separate.
