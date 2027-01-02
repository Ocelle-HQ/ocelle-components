#!/usr/bin/env bash
# Prints a JSON array of the tasks.md phases that still need work: a phase with open tasks,
# or a phase whose latest review is not approved (unless the operator accepted that round). Each entry:
#   {"phase":3,"title":"User Story 1 - ...","story":"US1","open":4,"total":6,"latest_round":0,"verdict":"missing"}
# A phase is one "## Phase N: ..." section of tasks.md; user-story phases carry their USn.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

feature_dir=$(story_feature_dir)
root=$(story_repo_root)
mode=units
case "${1:-}" in
  "") ;;
  --require-all) mode=require-all ;;
  --require-phase) mode=require-phase ;;
  --admit-phase) mode=admit-phase ;;
  *) echo "story: unknown units option" >&2; exit 2 ;;
esac
if [[ "$mode" == require-phase || "$mode" == admit-phase ]]; then
  [[ "${2:-}" =~ ^[1-9][0-9]*$ ]] || { echo "story: phase number required" >&2; exit 2; }
  story_phase_table "$feature_dir/tasks.md" | cut -f1 | grep -Fx "$2" >/dev/null || { echo "story: unknown phase" >&2; exit 2; }
fi
# New reviewed execution-contract missions use the stricter gate. Check the first
# phase base too, so deleting the contract during implementation is not an escape.
feature_rel=${feature_dir#"$root"/}
strict=false
[[ -f "$feature_dir/execution-contract.json" ]] && strict=true
if [[ -s "$feature_dir/reviews/phase-1/base.sha" ]]; then
  first_base=$(tr -d '[:space:]' < "$feature_dir/reviews/phase-1/base.sha")
  if [[ "$first_base" =~ ^([a-f0-9]{40}|[a-f0-9]{64})$ ]] && git cat-file -e "$first_base:$feature_rel/execution-contract.json" 2>/dev/null; then strict=true; fi
fi
if $strict; then
  exec node "$root/tooling/speckit/bin/phase-evidence.mjs" "$mode" "$feature_rel" "${2:-}"
fi
# Existing pinned missions/ops retain their old review format.
if [[ "$mode" != units ]]; then
  pending=$("$0")
  node -e 'const p=JSON.parse(process.argv[1]), mode=process.argv[2], n=Number(process.argv[3]); const blocked=mode==="require-all"?p:p.filter(x=>mode==="admit-phase"?x.phase<n:x.phase===n); if(blocked.length){console.error(JSON.stringify(blocked));process.exit(2)} console.log(JSON.stringify({ready:true,legacy:true}));' "$pending" "$mode" "${2:-}"
  exit
fi
tasks="$feature_dir/tasks.md"
[[ -f "$tasks" ]] || { echo "story: no tasks.md in $feature_dir" >&2; exit 1; }

first=1
printf '['
while IFS=$'\t' read -r phase title open total; do
  round=$(story_latest_round "$feature_dir" "$phase")
  verdict=missing
  (( round > 0 )) && verdict=$(story_verdict_of "$feature_dir/reviews/phase-$phase/round-$round.md")
  if (( open == 0 )) && [[ "$verdict" == approved ]]; then continue; fi
  accepted="$feature_dir/reviews/phase-$phase/operator-accepted.md"
  if (( open == 0 )) && [[ -f "$accepted" ]] \
    && [[ "$(sed -n 's/^accepted_round:[[:space:]]*//p' "$accepted")" == "$round" ]]; then continue; fi
  (( total == 0 )) && continue
  story=$(printf '%s' "$title" | grep -oE 'User Story [0-9]+' | head -n 1 | sed 's/User Story /US/' || true)
  (( first )) || printf ','
  first=0
  printf '{"phase":%d,"title":"%s","story":"%s","open":%d,"total":%d,"latest_round":%d,"verdict":"%s"}' \
    "$phase" "$(story_json_escape "$title")" "$story" "$open" "$total" "$round" "$verdict"
done < <(awk '
  function flush() { if (phase != "") printf "%s\t%s\t%d\t%d\n", phase, title, open, total }
  /^## Phase [0-9]+:/ {
    flush()
    phase = $3; sub(/:$/, "", phase)
    title = $0; sub(/^## Phase [0-9]+:[[:space:]]*/, "", title); gsub(/\t/, " ", title)
    open = 0; total = 0; next
  }
  /^## / { flush(); phase = ""; next }
  phase != "" && /^[[:space:]]*- \[[ xX]\] T[0-9]+/ { total++; if ($0 ~ /^[[:space:]]*- \[ \]/) open++ }
  END { flush() }
' "$tasks")
printf ']\n'
