#!/usr/bin/env bash
# 启动本地博客工作台
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 scripts/blog_studio.py "$@"
