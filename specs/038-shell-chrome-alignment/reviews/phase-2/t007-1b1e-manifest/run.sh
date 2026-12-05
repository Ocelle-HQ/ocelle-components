#!/usr/bin/env bash
set -euo pipefail
umask 077
bundle=$(dirname "$(realpath "$0")")
root=/workspace/ocelle-components
fold=/workspace/scratch/pr109-phase1-private-fold.e4pvT8MF/checkout
head=a66576dbf817fff788110dfcfda4e0436249478f
base=dc1028234733773ff2b9faee26164d052920407b
peer=4cbe4a622ac2d9def7cab710bbf29ab28028b206
archive=7c34ee170888b648e1ab942b1ba2dd4a8101a508
archive_ref=refs/heads/archive/codex/backlog-handoff-2026-12-04/109-t004-current-main
main=bba4a28db59585c8eebb9ee4ab8c306666359428
lock=/workspace/scratch/post141-replay-wave.lock
export PATH=/workspace/scratch/ocelle-tools/node_modules/.bin:/usr/local/bin:/usr/bin:/bin
export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_NO_REPLACE_OBJECTS=1 GIT_ATTR_NOSYSTEM=1
pins() {
  local listed expected
  listed="$(GIT_TERMINAL_PROMPT=0 timeout 20s git -C "$root" ls-remote origin refs/heads/main refs/heads/038-shell-chrome-alignment refs/pull/142/head "$archive_ref")" || return 75
  expected=$(printf '%s\t%s\n' "$main" refs/heads/main "$base" refs/heads/038-shell-chrome-alignment "$peer" refs/pull/142/head "$archive" "$archive_ref" | LC_ALL=C sort -k2) || return 75
  listed=$(LC_ALL=C sort -k2 <<<"$listed") || return 75
  test "$listed" = "$expected" || return 75
  printf '%s\n' "$listed"
}
resources() {
  local value mount
  for mount in /workspace /tmp; do
    value=$(df -PB1 "$mount" | awk 'NR==2 {print $4}') || return 75
    [[ "$value" =~ ^[0-9]+$ ]] || return 75
    (( value >= 2500000000 )) || return 75
  done
}
test ! -L "$lock"
exec 9>>"$lock"
flock -w 10 9 || exit 75
pins >"$bundle/live-before.tsv"
resources
read_head=$(git -C "$fold" rev-parse refs/heads/codex/109-private-phase2-t006-recorded)
test "$read_head" = "$head"
work=$(mktemp -d /workspace/scratch/pr109-t007-offline.XXXXXXXX)
checkout="$work/checkout"
mkdir "$work"/{home,cache,config,state,data,tmp}
cleanup() {
  local result=$?
  trap - EXIT
  rm -rf -- "$checkout" "$work" || exit 76
  test ! -e "$work" || exit 76
  test ! -L "$work" || exit 76
  printf '%s\n' "$result" >"$bundle/cleanup-exit"
  exit "$result"
}
trap cleanup EXIT
git -c init.templateDir= init --quiet "$checkout"
printf '%s\n' "$fold/.git/objects" >"$checkout/.git/objects/info/alternates"
git -C "$checkout" -c core.hooksPath=/dev/null checkout --quiet --detach "$head"
cd "$checkout"
resources
toolchain=("PATH=$PATH" LANG=C.UTF-8 CI=true "HOME=$work/home" "TMPDIR=$work/tmp"
  "XDG_CACHE_HOME=$work/cache" "XDG_CONFIG_HOME=$work/config" "XDG_STATE_HOME=$work/state" "XDG_DATA_HOME=$work/data"
  PNPM_CONFIG_CACHE_DIR=/workspace/scratch/ocelle-cache/pnpm PNPM_CONFIG_STORE_DIR=/workspace/scratch/ocelle-pnpm-store
  PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false PNPM_CONFIG_OFFLINE=true OCELLE_CHROMIUM_PATH=/usr/bin/chromium
  GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_NO_REPLACE_OBJECTS=1 GIT_ATTR_NOSYSTEM=1)
stock() { env -i "${toolchain[@]}" "$@"; }
test "$(stock node --version)" = v26.13.0
test "$(stock pnpm --version)" = 12.16.1
test "$(git hash-object --no-filters pnpm-lock.yaml)" = 023d382918ffc7c3f093db424bafc986574d3243
metadata=/workspace/scratch/ocelle-cache/pnpm/v12/metadata/https%3A+registry.npmjs.org/@babel/helper-annotate-as-pure.jsonl
printf '%s  %s\n' c825d497973678b65ba64e7f0d3dcecab90fd85040d454ec45201cdce44cc60f "$metadata" | sha256sum --check --status
test ! -e node_modules
cp packages/elements/custom-elements.json "$bundle/base-manifest.json"
stock timeout -k 15s 150s pnpm run setup:offline >"$bundle/setup.stdout" 2>"$bundle/setup.stderr"
resources
stock timeout -k 10s 60s pnpm --filter @ocelle/elements run manifest >"$bundle/generate.stdout" 2>"$bundle/generate.stderr"
python3 "$bundle/regenerate.py" "$bundle/base-manifest.json" packages/elements/custom-elements.json
stock timeout -k 10s 80s pnpm run gate:manifest >"$bundle/manifest.stdout" 2>"$bundle/manifest.stderr"
stock timeout -k 10s 80s node tooling/speckit/bin/component-preflight.ts manifest --base "$base" >"$bundle/preflight.json" 2>"$bundle/preflight.stderr"
stock timeout -k 10s 60s pnpm --silent run gate:plants -- --affected "$base" --list >"$bundle/affected-list.stdout" 2>"$bundle/affected-list.stderr"
jq -e --arg base "$base" '.base == $base and .missingSnapshots == [] and (.overlays|length) == 8
 and all(.overlays[]; .missingFindings == [] and .unexpectedFindings == [])' "$bundle/preflight.json" >/dev/null
git diff --name-only >"$bundle/generated-paths.txt"
test "$(wc -l <"$bundle/generated-paths.txt")" -eq 9
test "$(grep -Ec '^(packages/elements/custom-elements.json|gates/plants/manifest/[^/]+/tree/packages/elements/custom-elements.json)$' "$bundle/generated-paths.txt")" -eq 9
mkdir "$bundle/generated"
while IFS= read -r file; do
  mkdir -p "$bundle/generated/${file%/*}"
  cp -- "$file" "$bundle/generated/$file"
done <"$bundle/generated-paths.txt"
printf '%s  %s\n' c825d497973678b65ba64e7f0d3dcecab90fd85040d454ec45201cdce44cc60f "$metadata" | sha256sum --check --status
pins >"$bundle/live-after.tsv"
cmp "$bundle/live-before.tsv" "$bundle/live-after.tsv"
