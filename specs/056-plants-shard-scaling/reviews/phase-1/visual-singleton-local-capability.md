# Visual singleton local capability check

The exact PR #145 attempt 1 synthetic checkout `09dd69701fceecfce656c2dfb39c93ad50b09748` is locally available. Its tree is `7f328c90868237a11392a23257eb1ef4cfc43f38` and its ordered parents are `bba4a28d` and `3d5cb2ed`. The singleton `visual/fail-token-changed` has no engine override. The stock Plant resolves `both` and requires Docker and Podman, with Skopeo for the Podman path.

Read-only capability checks found Docker client and server 29.9.2 on Linux amd64, using VFS, and Buildx 0.31.0. Podman and Skopeo were absent from the executor PATH. No default Podman socket was observed. The exact pin in `storybook/visual/container.json` specifies Playwright image digest `sha256:ee15712262f017b8157421b212b12099146645f44b1bc5c0514cbbe6a229b1d0` for `linux/amd64`, Node 26.13.0, and Chromium headless shell 1248.

The stock pin sequence performs a remote manifest probe, a pull for the pinned platform, and a local inspection. An existing image alone would leave the first two stock steps outstanding. No image, container, volume, or gate operation was performed. The exact local timing comparison remains blocked until both engine paths and their normal pin sequence can run. Hosted timing, storage reserve, and full-matrix proof remain open.
