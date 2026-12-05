# Exact replacement-size focused validation

Launcher SHA-256 `3d407cd209635781defc1f9d5279ba0f77df3e8c9b47db5d400f36a5bb1ab70d` exited 0 on private revision `34d8cfb5507ab240e872e0cf2145de600e4fc7c3`, tree `6e5516aab1f45539efb62989901216b104a45293`. Stock Gates passed all 71 exact named cases in the one selected file. Those include acceptance at the inclusive 512 KiB limit and rejection of the one-byte-over case before worker dispatch. The exact expected and actual names match. Scoped Code lint and Test lint each reported zero errors and warnings on the selected file.

All live refs, sparse selection and worktree listings matched across their respective verification points. No supervised descendant remained and private runtime cleanup completed. This receipt covers focused validation and scoped lints for the private revision. Fresh canonical and required hosted CI remain separate.
