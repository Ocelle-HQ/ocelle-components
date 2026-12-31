#!/usr/bin/env bash
# Resolve the same mission/phase directory as the story workflow.
set -euo pipefail
root=$(git rev-parse --show-toplevel)
source "$root/.specify/extensions/story/scripts/common.sh"
feature=$(story_feature_dir)
[[ -n "$feature" ]] || { echo "architecture review: no feature directory" >&2; exit 2; }
if [[ "${1:-}" == remediation-start || "${1:-}" == remediation-preview || "${1:-}" == remediation-candidate ]]; then
  exec node "$root/tooling/speckit/bin/design-evidence.mjs" "$1" "$feature" "${2:-}"
fi
if [[ "${1:-}" == assurance-status ]]; then
  exec node "$root/tooling/speckit/bin/design-evidence.mjs" assurance "$feature" --require-v3
fi
if [[ "${1:-}" == blind-input ]]; then
  exec node "$root/tooling/speckit/bin/design-evidence.mjs" blind-input "$feature"
fi
if [[ "${1:-}" == regression-input ]]; then
  exec node "$root/tooling/speckit/bin/design-evidence.mjs" regression-input "$feature"
fi
if [[ "${1:-}" == testing-input || "${1:-}" == baseline-status || "${1:-}" == baseline-input ]]; then
  exec node "$root/tooling/speckit/bin/design-evidence.mjs" "$1" "$feature" "${2:-}"
fi
if [[ "${1:-}" == testing-phase-* ]]; then
  exec node "$root/tooling/speckit/bin/phase-testing-evidence.mjs" "${1#testing-phase-}" "$feature" "${2:-}" "${3:-}"
fi
if [[ "${1:-}" == execution-input ]]; then
  exec node "$root/tooling/speckit/bin/design-evidence.mjs" architecture-input "$feature"
fi
exec node "$root/tooling/speckit/bin/architecture-evidence.mjs" "${1:-}" "$feature" "${2:-}"
