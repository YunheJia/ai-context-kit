#!/usr/bin/env bash

set -euo pipefail
shopt -s globstar nullglob

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEMPLATE_DIR="$SCRIPT_DIR/templates"
MANIFEST_FILE="$SCRIPT_DIR/manifest.json"
TIMESTAMP="$(date +%Y%m%d%H%M%S)"
TARGET_DIR=''
SKIP_UPDATE=0

usage() {
    cat <<'EOF'
Usage:
  bash ai-context-kit/install.sh [target-repo]
  bash ai-context-kit/install.sh --skip-update [target-repo]

Options:
  --skip-update   Skip remote update check and install local templates directly
  --help          Show this help message
EOF
}

parse_args() {
    local positional=()

    while [ "$#" -gt 0 ]; do
        case "$1" in
            --skip-update)
                SKIP_UPDATE=1
                ;;
            --help)
                usage
                exit 0
                ;;
            *)
                positional+=("$1")
                ;;
        esac
        shift
    done

    if [ "${#positional[@]}" -gt 1 ]; then
        echo "[ai-context-kit] too many positional arguments" >&2
        usage >&2
        exit 1
    fi

    TARGET_DIR="${positional[0]:-$(pwd)}"
}

read_manifest_value() {
    local path="$1"

    if [ ! -f "$MANIFEST_FILE" ]; then
        echo ""
        return 0
    fi

    python3 - "$MANIFEST_FILE" "$path" <<'PY'
import json
import sys

manifest_file = sys.argv[1]
path = sys.argv[2].split(".")

with open(manifest_file, "r", encoding="utf-8") as f:
    data = json.load(f)

cur = data
for key in path:
    if not isinstance(cur, dict) or key not in cur:
        print("")
        sys.exit(0)
    cur = cur[key]

if isinstance(cur, bool):
    print("true" if cur else "false")
elif cur is None:
    print("")
else:
    print(cur)
PY
}

read_local_hash() {
    local meta_file="$SCRIPT_DIR/.update-meta"

    if [ ! -f "$meta_file" ]; then
        echo ""
        return 0
    fi

    awk -F= '/^hash=/{print $2}' "$meta_file"
}

write_update_meta() {
    local meta_dir="${AI_CONTEXT_META_DIR:-$SCRIPT_DIR}"
    local remote_hash="${AI_CONTEXT_REMOTE_HASH:-${CURRENT_REMOTE_HASH:-}}"
    local repo_url="${CURRENT_REPO_URL:-}"
    local branch="${CURRENT_BRANCH:-}"
    local kit_path="${CURRENT_KIT_PATH:-}"

    if [ -z "$remote_hash" ]; then
        return 0
    fi

    mkdir -p "$meta_dir"
    cat >"$meta_dir/.update-meta" <<EOF
repo_url=$repo_url
branch=$branch
kit_path=$kit_path
hash=$remote_hash
updated_at=$(date +%Y-%m-%dT%H:%M:%S%z)
EOF
}

copy_with_backup() {
    local src="$1"
    local dest="$2"
    local dest_dir

    dest_dir="$(dirname "$dest")"
    mkdir -p "$dest_dir"

    if [ -f "$dest" ]; then
        cp "$dest" "${dest}.bak.${TIMESTAMP}"
        echo "[ai-context-kit] backup: $dest -> ${dest}.bak.${TIMESTAMP}"
    fi

    cp "$src" "$dest"
    echo "[ai-context-kit] install: $dest"
}

copy_tree_with_backup() {
    local src_root="$1"
    local dest_root="$2"
    local src
    local relative

    for src in "$src_root"/**/*; do
        if [ ! -f "$src" ]; then
            continue
        fi

        relative="${src#"$src_root"/}"
        copy_with_backup "$src" "$dest_root/$relative"
    done
}

self_update_if_needed() {
    local update_enabled
    local repo_url
    local branch
    local kit_path
    local remote_hash
    local local_hash
    local tmp_dir
    local latest_dir

    if [ "$SKIP_UPDATE" -eq 1 ] || [ "${AI_CONTEXT_INTERNAL_UPDATE:-0}" = "1" ]; then
        return 0
    fi

    update_enabled="$(read_manifest_value "update.enabled")"
    repo_url="$(read_manifest_value "update.repo_url")"
    branch="$(read_manifest_value "update.branch")"
    kit_path="$(read_manifest_value "update.kit_path")"

    if [ "$update_enabled" = "false" ]; then
        echo "[ai-context-kit] update check disabled"
        return 0
    fi

    if [ -z "$repo_url" ]; then
        echo "[ai-context-kit] update repo is not configured, skip update check"
        return 0
    fi

    if ! command -v git >/dev/null 2>&1; then
        echo "[ai-context-kit] git is unavailable, skip update check"
        return 0
    fi

    branch="${branch:-main}"
    kit_path="${kit_path:-ai-context-kit}"
    remote_hash="$(git ls-remote "$repo_url" "refs/heads/$branch" 2>/dev/null | awk 'NR==1 {print $1}')"

    if [ -z "$remote_hash" ]; then
        echo "[ai-context-kit] failed to fetch remote hash, skip update check"
        return 0
    fi

    CURRENT_REMOTE_HASH="$remote_hash"
    CURRENT_REPO_URL="$repo_url"
    CURRENT_BRANCH="$branch"
    CURRENT_KIT_PATH="$kit_path"

    local_hash="$(read_local_hash)"
    if [ "$local_hash" = "$remote_hash" ]; then
        echo "[ai-context-kit] already up to date"
        return 0
    fi

    echo "[ai-context-kit] update detected, pulling latest kit from $branch"
    tmp_dir="$(mktemp -d 2>/dev/null || mktemp -d -t ai-context-kit)"

    if ! git clone --depth 1 --branch "$branch" "$repo_url" "$tmp_dir/repo" >/dev/null 2>&1; then
        echo "[ai-context-kit] failed to clone latest kit, continue with local version"
        rm -rf "$tmp_dir"
        return 0
    fi

    latest_dir="$tmp_dir/repo/$kit_path"
    if [ ! -f "$latest_dir/install.sh" ]; then
        echo "[ai-context-kit] latest kit is missing install.sh, continue with local version"
        rm -rf "$tmp_dir"
        return 0
    fi

    if AI_CONTEXT_INTERNAL_UPDATE=1 \
        AI_CONTEXT_META_DIR="$SCRIPT_DIR" \
        AI_CONTEXT_REMOTE_HASH="$remote_hash" \
        bash "$latest_dir/install.sh" "$TARGET_DIR"; then
        rm -rf "$tmp_dir"
        exit 0
    fi

    echo "[ai-context-kit] latest kit install failed, continue with local version"
    rm -rf "$tmp_dir"
}

parse_args "$@"

if [ ! -d "$TARGET_DIR" ]; then
    echo "[ai-context-kit] target repo does not exist: $TARGET_DIR" >&2
    exit 1
fi

self_update_if_needed

copy_with_backup \
    "$TEMPLATE_DIR/.cursor/rules/low-token-context-routing.mdc" \
    "$TARGET_DIR/.cursor/rules/low-token-context-routing.mdc"

copy_with_backup \
    "$TEMPLATE_DIR/.cursor/rules/context-expansion-guardrails.mdc" \
    "$TARGET_DIR/.cursor/rules/context-expansion-guardrails.mdc"

copy_tree_with_backup \
    "$TEMPLATE_DIR/docs/ai-context" \
    "$TARGET_DIR/docs/ai-context"

write_update_meta
echo "[ai-context-kit] done"
