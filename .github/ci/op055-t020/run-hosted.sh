#!/usr/bin/env bash
set -euo pipefail
umask 077

here=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
arm=${1:-}
[[ "$#" == 1 && ( "$arm" == control || "$arm" == candidate ) ]]
(cd "$here" && sha256sum --quiet -c transport.sha256)
source_checkout=$(pwd -P)
temp_root=$(cd -- "$RUNNER_TEMP" && pwd -P)
out="$temp_root/t020-proof"
run=$(mktemp -d "$temp_root/t020-$arm.XXXXXXXX")
checkout="$run/checkout"
mkdir -- "$out"
phase=identity

record_exit() {
  local status=$?
  printf '%s\n' "$phase" > "$out/last-phase"
  printf '%s\n' "$status" > "$out/wrapper.exit"
  (cd "$out" && find . -maxdepth 1 -type f ! -name receipt.sha256 -print0 | sort -z |
    xargs -0 sha256sum > receipt.sha256) || exit 1
}
trap record_exit EXIT

read -r head tree base node_version pnpm_version cap grace < <(
  jq -er --arg arm "$arm" '[.[$arm].head, .[$arm].tree, .base, .tools.node, .tools.pnpm, .capSeconds, .termGraceSeconds] | @tsv' "$here/pins.json"
)
if [[ "$arm" == control ]]; then
  parent=850aa2061ad78b99afbece7c4134c0709cb00fc2
else
  parent=e9262523b2eadc4daea51170b7f5ebb1f8de7dfb
fi
test "$cap:$grace" = 590:8
test "$(node --version)" = "v$node_version"
test "$(pnpm --version)" = "$pnpm_version"
test "${CI:-}" = true
test -z "${NODE_OPTIONS:-}"
test "$RUNNER_OS/$RUNNER_ARCH/$RUNNER_ENVIRONMENT" = Linux/X64/github-hosted
test "$ImageOS" = ubuntu24
[[ "$ImageVersion" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
test "$(git rev-parse HEAD)" = "$head"
test "$(git rev-parse HEAD^{tree})" = "$tree"
test "$(git show -s --format=%P HEAD)" = "$parent"
test "$(git merge-base "$head" "$base")" = "$base"
test -z "$(git status --porcelain)"
test "$(git diff --name-only e9262523b2eadc4daea51170b7f5ebb1f8de7dfb b35df8d622f30274b1cab997344f99480a09a7e1)" = gates/lib/ci-checks-contract.ts

jq -n --arg run "$GITHUB_RUN_ID" --arg attempt "$GITHUB_RUN_ATTEMPT" \
  --arg workflow "$GITHUB_WORKFLOW_SHA" --arg ref "$GITHUB_REF" --arg arm "$arm" \
  --arg head "$head" --arg tree "$tree" --arg parent "$parent" --arg base "$base" \
  --arg image "$ImageOS/$ImageVersion/$RUNNER_OS/$RUNNER_ARCH" \
  --arg node "$node_version" --arg pnpm "$pnpm_version" \
  --arg selector "$(jq -er .selector "$here/pins.json")" --arg ranges "$(jq -er .ranges "$here/pins.json")" \
  --argjson cap "$cap" --argjson grace "$grace" \
  '{run:$run,attempt:$attempt,workflow:$workflow,ref:$ref,arm:$arm,head:$head,tree:$tree,
    parent:$parent,base:$base,image:$image,node:$node,pnpm:$pnpm,selector:$selector,ranges:$ranges,
    capSeconds:$cap,graceSeconds:$grace,ci:true,externalNodeOptions:false}' > "$out/identity.json"

phase=graph
expected_lock=$(jq -er .installedLockSha256 "$here/pins.json")
printf '%s  %s\n' "$expected_lock" node_modules/.pnpm/lock.yaml | sha256sum --quiet -c -
python3 "$here/receipt.py" graph "$source_checkout" > "$run/graph-source.json"
git clone --quiet --shared --no-checkout --no-tags -- "$source_checkout" "$checkout"
git -C "$checkout" checkout --quiet --detach "$head"
test "$(git -C "$checkout" rev-parse 'HEAD^{tree}')" = "$tree"
test "$(git -C "$checkout" show -s --format=%P HEAD)" = "$parent"

modules=(node_modules packages/elements/node_modules packages/styles/node_modules storybook/node_modules)
for path in "${modules[@]}"; do
  test -d "$source_checkout/$path" && test ! -L "$source_checkout/$path"
  test ! -e "$checkout/$path" && test ! -L "$checkout/$path"
  cp --reflink=auto -a -- "$source_checkout/$path" "$checkout/$path"
done
rm -rf -- "$checkout/node_modules/.vite" "$checkout/node_modules/.vite-temp" \
  "$checkout/node_modules/.vitest" "$checkout/node_modules/.vitest-cache"
python3 "$here/receipt.py" graph "$checkout" > "$run/graph-private.json"
cmp "$run/graph-source.json" "$run/graph-private.json"
cp "$run/graph-private.json" "$out/graph.json"
test -z "$(git -C "$checkout" status --porcelain)"
test ! -e "$checkout/.stryker-tmp"
test ! -e "$checkout/reports/mutation/mutation.json"

phase=selection
(
  cd "$checkout"
  pnpm --silent run gate:mutation -- --base "$base" --plan
) > "$run/plan.json" 2> "$run/plan.stderr"
jq -e --arg arm "$arm" --slurpfile actual "$run/plan.json" '
  (.byArm[$arm].plan | map({files:(.files|join(",")),lines})) == $actual[0]
' "$here/selection.json" >/dev/null
test "$(jq '[.[] | select(.files == "gates/lib/ci-checks-contract.ts:31-60")] | length' "$run/plan.json")" = 1
cp "$run/plan.json" "$out/plan.json"
cp "$here/static-parity.json" "$out/static-parity.json"
cp "$here/source-parity.json" "$out/source-parity.json"
node "$here/observe.mjs" self-test "$run" "$arm" > "$run/observer-witness.txt"
grep -Fxq 'Observed and stock runTool returned identical outputs and exit in the inert two-stream witness.' "$run/observer-witness.txt"

snapshot() {
  jq -n --argjson cpu "$(getconf _NPROCESSORS_ONLN)" \
    --argjson memoryKiB "$(awk '$1 == "MemTotal:" {print $2}' /proc/meminfo)" \
    --argjson availableBytes "$(df -PB1 -- "$checkout" | awk 'NR == 2 { print $4 }')" \
    --arg cgroupMemoryMax "$(cat /sys/fs/cgroup/memory.max 2>/dev/null || printf unavailable)" \
    '{logicalCpu:$cpu,memoryKiB:$memoryKiB,availableBytes:$availableBytes,cgroupMemoryMax:$cgroupMemoryMax}'
}
phase=stock
snapshot > "$out/resources-before.json"
date -u +'%Y-%m-%dT%H:%M:%S.%NZ' > "$out/start.utc"
status=0
timeout --signal=TERM --kill-after="${grace}s" "${cap}s" \
  node "$here/observe.mjs" live "$run" "$arm" > "$run/gate.stdout" 2> "$run/gate.stderr" || status=$?
date -u +'%Y-%m-%dT%H:%M:%S.%NZ' > "$out/finish.utc"
printf '%s\n' "$status" > "$out/outer.exit"
snapshot > "$out/resources-after.json"
phase=receipt
test -z "$(git -C "$checkout" status --porcelain)"
python3 "$here/receipt.py" capture "$run" "$out" "$status"
phase=complete
