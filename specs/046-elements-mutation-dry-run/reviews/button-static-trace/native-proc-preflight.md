# Private process identity preflight

The Node-only pilot plan remains staged. A private scratch subcomponent at `/workspace/scratch/pr55-proc-admission.8gJzuOIQ` independently reads bounded process metadata. It validates two explicit, distinct process IDs, the direct parent relationship and exact executable, working directory and ordered NUL-delimited arguments. It compares process start ticks and boot identity around the sample and checks executable, working directory and arguments twice. It fails on unavailable or changing measurements.

| Scratch member | SHA-256 |
| --- | --- |
| `identity.mjs` | `03a979e9b96e9b1daaf1bc9b0759d960f818d9ef2684122140ac00d32008c21a` |
| `identity.test.mjs` | `5d8a68761eab4cdf5506e5103de5873405d1bdef9cd107b49f87e30b28506362` |
| `inert.log` | `bf3963a71b8ec2ee355ebecd01d4a86a1cbaa9dc13d0833ef0f37aca5460afaf` |

Pinned Node passed three inert tests using a synthetic proc tree. They cover command names with closing parentheses and spaces, exact argument framing, the direct-child predicate, argument mismatches and over-limit input. No live Stryker process was launched or sampled.

The future supervisor must supply its directly launched stock CLI PID, independently observed stock debug worker PID and independently pinned executable, arguments and sandbox paths for both. It must bind that sample to one factory attachment, check exact installed module paths and hashes, scrub inherited loader and worker overrides, keep the tiny Node fixture inside a bounded release and overall deadline, and compare the untraced and traced stock inventories and outcomes. Those controls, the actual factory attachment and any Chromium timing evidence remain pending.
