#!/usr/bin/env bash
# 安装 Blog Pop Typora 主题到当前用户配置目录。
set -euo pipefail
cd "$(dirname "$0")/.."

theme_dir="${XDG_CONFIG_HOME:-$HOME/.config}/Typora/themes"
install -Dm644 typora-themes/blog-pop.css "$theme_dir/blog-pop.css"
echo "已安装 Blog Pop Typora 主题：$theme_dir/blog-pop.css"
echo "重启 Typora，然后在 主题 → Blog Pop 中启用。"
