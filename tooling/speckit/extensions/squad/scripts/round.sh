#!/usr/bin/env bash
# Opens the next squad round directory reviews/plan/round-R/ and prints {"round":R,"lenses":[...],"dir":"..."}.
# Round 1 runs every lens; later rounds run fresh eyes, architecture and testability on the fixed spec and plan.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
fd=$(squad_feature_dir); [[ -n "$fd" ]] || { echo "squad: no feature directory" >&2; exit 1; }
[[ -f "$fd/plan.md" ]] || { echo "squad: no plan.md in $fd" >&2; exit 1; }
root=$(squad_repo_root)
base="$fd/reviews/plan"; mkdir -p "$base"
r=$(( $(squad_latest "$base" round- "") + 1 ))
if (( r == 1 )); then
  node "$root/tooling/speckit/bin/design-evidence.mjs" assurance "$fd" --require-v3 >/dev/null
fi
input=$(node "$root/tooling/speckit/bin/design-evidence.mjs" snapshot "$fd" plan)
mkdir -p "$base/round-$r"
git rev-parse HEAD > "$base/round-$r/base.sha"
printf '%s\n' "$input" > "$base/round-$r/input.json"
# Commit the round's opening alone, so the tree is clean before the lenses run (their scope check counts files).
files=("$base/round-$r/base.sha" "$base/round-$r/input.json")
if (( r == 1 )); then
  printf '%s\n' '{"schema":"ocelle-remediation-policy/v2"}' > "$base/remediation-policy.json"
  files+=("$base/remediation-policy.json")
fi
git add -- "${files[@]}"
git commit -q -s -m "docs(plan): open squad round $r" -- "${files[@]}"
if (( r == 1 )); then lenses='["correctness","a11y-security","testability","fresh","architecture"]'; else lenses='["fresh","architecture","testability"]'; fi
printf '{"round":%d,"lenses":%s,"dir":"%s"}\n' "$r" "$lenses" "$(squad_json_escape "$base/round-$r")"
