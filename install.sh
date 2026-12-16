#!/usr/bin/env bash
#
# Coding Orchestra installer for macOS / Linux / Git Bash.
# Copies the skills into the directory your agent scans for Agent Skills.
#
# Usage:
#   ./install.sh                      English skills -> ~/.claude/skills (Claude Code)
#   ./install.sh --agent codex        -> ~/.agents/skills (Codex)
#   ./install.sh --agent all          both of the above
#   ./install.sh --lang tr            Turkish skills (also: --tr, --en)
#   ./install.sh --project            install into the current project instead of your home
#   ./install.sh --dir PATH           install into the project at PATH
#   ./install.sh --skill NAME         only this skill (repeatable)
#   ./install.sh --prune-legacy       remove v1 skills that no longer exist in v2
#   ./install.sh --force              replace a same-named skill that is not from Coding Orchestra
#   ./install.sh --dry-run            show what would happen, change nothing
#
set -euo pipefail
unset CDPATH
SCRIPT_DIR="$(cd -- "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
CATALOG="$SCRIPT_DIR/installer/releases.sha256"
AGENT=""
LANG_CODE=""
BASE=""
PROJECT=0
PRUNE=0
FORCE=0
DRY=0
ONLY=()
LEGACY=(general-coding bug-fix-refactor fullstack-delivery ui-ux-polish)

fail() { echo "Error: $*" >&2; exit 1; }
language() {
  [[ -z "$LANG_CODE" || "$LANG_CODE" == "$1" ]] || fail "Conflicting languages"
  LANG_CODE="$1"
}
while [[ $# -gt 0 ]]; do
  case "$1" in
    --agent) [[ -z "$AGENT" ]] || fail "Repeated --agent"; AGENT="${2:?--agent needs a value}"; shift 2 ;;
    --lang) language "${2:?--lang needs a value}"; shift 2 ;;
    --en|--tr) language "${1#--}"; shift ;;
    --project) PROJECT=1; shift ;;
    --dir) [[ -z "$BASE" ]] || fail "Repeated --dir"; BASE="${2:?--dir needs a path}"; shift 2 ;;
    --skill) ONLY+=("${2:?--skill needs a name}"); shift 2 ;;
    --prune-legacy) PRUNE=1; shift ;;
    --force) FORCE=1; shift ;;
    --dry-run) DRY=1; shift ;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) fail "Unknown option: $1 (try --help)" ;;
  esac
done

LANG_CODE="${LANG_CODE:-en}"
case "$LANG_CODE" in
  en) SRC="$SCRIPT_DIR/skills"; OTHER="$SCRIPT_DIR/locales/tr/skills" ;;
  tr) SRC="$SCRIPT_DIR/locales/tr/skills"; OTHER="$SCRIPT_DIR/skills" ;;
  *) fail "Unknown language: $LANG_CODE (use en or tr)" ;;
esac
case "${AGENT:-claude}" in
  claude) AGENTS=(.claude) ;;
  codex) AGENTS=(.agents) ;;
  all) AGENTS=(.claude .agents) ;;
  *) fail "Unknown agent: $AGENT (use claude, codex or all)" ;;
esac
if [[ $PROJECT == 1 ]]; then
  [[ -z "$BASE" ]] || fail "Choose --dir or --project"
  BASE="$PWD"
fi
BASE="$(cd -- "${BASE:-${HOME:?Missing home directory}}" && pwd -P)" || fail "Invalid directory"
[[ "$BASE" != / && ! "$BASE" =~ ^[A-Za-z]:/$ ]] || fail "Refusing filesystem root"
if [[ -n "${MSYSTEM:-}" && "$BASE" =~ ^/[A-Za-z]$ ]]; then fail "Refusing drive root"; fi
[[ -d "$SRC" && -f "$CATALOG" ]] || fail "Incomplete installer checkout"
if command -v sha256sum >/dev/null; then HASH=(sha256sum)
elif command -v shasum >/dev/null; then HASH=(shasum -a 256)
else fail "Need sha256sum or shasum"; fi

# Same canonical tree hash as install.ps1 and installer/hash-release.mjs.
# Never follow links or silently omit hidden files, unknown directories or read errors.
fingerprint() (
  [[ ! -L "$1" ]] || exit 1
  cd -- "$1" || exit 1
  {
    find . -mindepth 1 ! -type f -print0 | while IFS= read -r -d '' item; do
      [[ -d "$item" && ! -L "$item" && "$item" != *$'\n'* ]] || exit 1
      printf 'D %s\n' "$item"
    done || exit 1
    # Batch files to avoid spawning a process per file on Git Bash.
    find . -type f -exec "${HASH[@]}" {} + | while IFS= read -r line; do
      [[ "$line" =~ ^[a-f0-9]{64} ]] || exit 1
      printf 'F %s %s\n' "${line:0:64}" "${line:66}"
    done
  } | LC_ALL=C sort | "${HASH[@]}" | cut -d' ' -f1
)
check_dir() {
  [[ ! -L "$1" && ( ! -e "$1" || -d "$1" ) ]] || fail "Unsafe directory: $1"
}
known() { grep -Fqx "$1 $2" "$CATALOG"; }
for agent in "${AGENTS[@]}"; do
  check_dir "$BASE/$agent"
  check_dir "$BASE/$agent/skills"
done
for s in ${ONLY[@]+"${ONLY[@]}"}; do
  [[ "$s" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ && -f "$SRC/$s/SKILL.md" ]] || fail "No such skill: $s"
done
wanted() {
  [[ ${#ONLY[@]} -eq 0 ]] && return 0
  local s
  for s in "${ONLY[@]}"; do [[ "$s" == "$1" ]] && return 0; done
  return 1
}

# Stage outside the agent's scanned directory, on the same volume. If activation
# fails, put the original back. Preserve the recovery directory if that also fails.
stage=""
dest=""
cleanup() {
  [[ -n "$stage" && -d "$stage" ]] || return 0
  if [[ -d "$stage/old" ]]; then
    if [[ -e "$dest" || -L "$dest" ]] || ! mv "$stage/old" "$dest"; then
      echo "Backup retained: $stage/old" >&2
      return 1
    fi
  fi
  rm -rf "$stage"
}
trap cleanup EXIT
trap 'exit 1' INT TERM HUP
replace() {
  stage=$(mktemp -d "$BASE/$agent/.coding-orchestra.XXXXXXXX")
  cp -R "$SRC/$name" "$stage/new"
  copied=$(fingerprint "$stage/new")
  [[ "$copied" == "$expected" ]] || fail "Incomplete copy: $name"
  if [[ -n "$before" ]]; then
    check_dir "$dest"
    mv "$dest" "$stage/old"
    actual=$(fingerprint "$stage/old")
    [[ "$actual" == "$before" ]] || fail "Destination changed: $dest"
  fi
  [[ ! -e "$dest" && ! -L "$dest" ]] || fail "Destination appeared: $dest"
  mv "$stage/new" "$dest"
  saved="$stage"
  stage=""
  if [[ $keep == 1 ]]; then echo "Backup retained: $saved/old"
  else rm -rf "$saved"; fi
}

status=0
[[ $DRY == 0 ]] || echo "Dry run: no changes"
for agent in "${AGENTS[@]}"; do
  target="$BASE/$agent/skills"
  echo "Coding Orchestra ($LANG_CODE) -> $target"
  for dir in "$SRC"/*; do
    name="${dir##*/}"
    [[ -f "$dir/SKILL.md" ]] && wanted "$name" || continue
    check_dir "$dir"
    expected=$(fingerprint "$dir") || fail "Unsafe source: $dir"
    dest="$target/$name"
    check_dir "$dest"
    before=""
    keep=0
    if [[ -d "$dest" ]]; then
      before=$(fingerprint "$dest") || fail "Unsafe destination: $dest"
      if [[ "$before" == "$expected" ]]; then echo "  unchanged $name"; continue; fi
      if ! known "$name" "$before" && [[ "$before" != "$(fingerprint "$OTHER/$name")" ]]; then
        if [[ $FORCE == 0 ]]; then
          echo "  skip $name (local changes or different skill; use --force to back up and replace)"
          status=2
          continue
        fi
        keep=1
        echo "  back up $name"
      fi
    fi
    echo "  install $name"
    if [[ $DRY == 0 ]]; then
      mkdir -p "$target"
      replace
    fi
  done
  for name in "${LEGACY[@]}"; do
    dest="$target/$name"
    check_dir "$dest"
    [[ -d "$dest" ]] || continue
    if [[ $PRUNE == 0 ]]; then echo "  check legacy $name (--prune-legacy)"; continue; fi
    before=$(fingerprint "$dest") || fail "Unsafe destination: $dest"
    if ! known "$name" "$before"; then echo "  skip modified or unknown legacy $name"; status=2; continue; fi
    echo "  remove legacy $name"
    if [[ $DRY == 0 ]]; then
      stage=$(mktemp -d "$BASE/$agent/.coding-orchestra.XXXXXXXX")
      mv "$dest" "$stage/old"
      actual=$(fingerprint "$stage/old")
      [[ "$actual" == "$before" ]] || fail "Destination changed: $dest"
      saved="$stage"
      stage=""
      rm -rf "$saved"
    fi
  done
done
exit "$status"
