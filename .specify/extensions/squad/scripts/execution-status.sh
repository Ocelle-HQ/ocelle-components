#!/usr/bin/env bash
# Fail closed on missing, inconsistent or stale review evidence.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
root=$(squad_repo_root)
fd=$(squad_feature_dir)
[[ -n "$fd" ]] || { echo "design evidence: no feature directory" >&2; exit 2; }
exec node "$root/tooling/speckit/bin/design-evidence.mjs" execution-status "$fd" "$@"
