# Verify a completed advisory Actions producer

Provide the pinned JSON producer manifest on standard input and use an existing GitHub token with read access to the repository and Actions metadata.

```sh
node tooling/speckit/bin/mutation-first-use-acquire.ts --stdin < producer-manifest.json
```

The command accepts one UTF-8 JSON document up to 64 KiB with a five-second input deadline. It verifies the pinned checkout, attempt, job, and artifact, then prints one JSON receipt with their verified identities and digests. Input and verification failures exit with status 2 and a reason on stderr.

## Local verification

Commit `e6c46e6d62d0abc8c2206607b060d18fe5af0b86` passed Code lint across 826 files and all 210 focused tests. Independent verification matched the same 140 assertion identities in the signed producer and scaffold red, with an unchanged original producer input. The stock base, scaffold, and green head exited 3, 1, and 0 respectively without resumes. The canonical output SHA-256 is `23dde3987e4a80b27d94a6cc41f361242e30fdf30509c62f757a724c33d78b7d`.

The three producer transport modules match their previously reviewed bytes. Hosted required Mutation, the full CI matrix, and SonarCloud still require verification on the candidate. A3 eligibility and first-use measurement remain open under #40.
