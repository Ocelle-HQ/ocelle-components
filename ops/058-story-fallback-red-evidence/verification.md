# Verification

- The tests-only checkpoint recorded 16 assertion failures across the two distributed shell copies. The post-fold replay reproduced the failures over the base and passed on the corrected head. [Replay](reviews/phase-1/tdd-check.json)
- The independent landing review passed 35 focused integration cases on the exact merge preview. These cases cover setup and log-capture errors, all replay lanes, the structured runner's scaffold behavior, and redaction. The mirrored scripts and configurations matched byte for byte. [Landing review](reviews/landing/round-1.md)
- The local Docker-only affected Plants check selected zero cases. The hosted check covers the full registry and its required engines. [Local receipt](reviews/phase-1/plants.md) · [Hosted checks](https://github.com/Ocelle-HQ/ocelle-components/pull/128/checks)
- The triage record compares the existing Sign-off usage with the post-merge range and records what is known about the historical cleanup-hook timeout. [Triage](../../triage/058-story-fallback-red-evidence.md)
