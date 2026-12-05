# T009 Stryker publisher entry fingerprints

The exact `09dd69701fceecfce656c2dfb39c93ad50b09748` subject locks `@stryker-mutator/core` 10.1.1. Its stock gate locates the package's `bin/stryker.js`, which imports `dist/src/index.js`. The latter exports the CLI through `dist/src/stryker-cli.js` and also imports `dist/src/stryker.js`.

The exact npm registry version record agreed with the 09dd697 lock stanza's SHA-512 SRI. The bounded 299,881-byte official tarball matched that SRI and had SHA-256 `a879881206a74a610fd922039a2c0289f38b33db687d415e847d6ea81e3c1d0e`. Its version metadata declares the CLI as `./bin/stryker.js`. The five named regular members were streamed and compared as data. All matched the local installation under the same lock bytes.

| Package file | SHA-256 | Official provisioning comparison |
| --- | --- | --- |
| `bin/stryker.js` | `68ff1362368a0cf3d26c4b76955667dff7bf08baffc68d2ffd9bdd0cf6dbbd89` | Matched |
| `package.json` | `1b4b304cebbc3927f5e5d93b8c2e4a21c23c64de48fe4ab22988d3fffadccba2` | Matched |
| `dist/src/index.js` | `f89012348f49ae351445abfc6c892c6618ae4173ed2cb852542ecd35b455a123` | Unobserved by the provisioning probe |
| `dist/src/stryker-cli.js` | `932149a148d9c54d3ec3554f2658d994f352617311d6e1daadec68f34d9d9da6` | Unobserved by the provisioning probe |
| `dist/src/stryker.js` | `40aad2f8b42dd95e4732d5d0aefb9c528f5e3ffae457f00399b146c429210252` | Unobserved by the provisioning probe |

The verified official provisioning manifest in the parent commit binds both matched files to the exact hosted subject. These publisher fingerprints must be checked against the fresh installed entry files before an advisory invocation. The lockfile and package integrity continue to bind the broader package. Raw package executable bytes, archives and Stryker output are absent from this metadata commit. No package install, browser or Stryker process, Mutation result or required CI result was performed or inferred. [Exact npm package record](https://registry.npmjs.org/@stryker-mutator%2fcore/10.1.1)
