#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLI_ENTRY="$SCRIPT_DIR/bin/ai-context-kit.js"

if ! command -v node >/dev/null 2>&1; then
    echo "[ai-context-kit] node is required to run install.sh" >&2
    exit 1
fi

if [ ! -f "$CLI_ENTRY" ]; then
    echo "[ai-context-kit] CLI entry not found: $CLI_ENTRY" >&2
    exit 1
fi

exec node "$CLI_ENTRY" install "$@"
