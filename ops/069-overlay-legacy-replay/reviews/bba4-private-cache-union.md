# Op 069 private cache-only diagnostic

Signed private revision `2d448bff8772856c321d2c887945f93a6a60f2a9` starts from the reached-red archive `bf0be9399db723aa8e49b7bb190c64cbe56d1525`. It adds the legacy identity and existing parser fingerprint when legacy is present and includes the byte-identical archived parser blob `4dfa65a1d02330f7e7e47afad122b46e1d30fb81`. Ordinary and same-file-helper key construction still uses the established inputs. Changes to the runner's source fingerprint naturally rekey older stored entries.

Independent review matched the exact two-file source diff, unchanged test, and unmodified shared runner, README, lock and config. Scoped strict TypeScript passed with the real parser. The proposed isolated 53-case Gates check is pending. This branch is a private cache diagnostic, with the coordinated Op 069 runner integration and its normal phase and required CI still due.
