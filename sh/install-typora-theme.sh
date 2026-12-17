#!/usr/bin/env bash
# 安装 Fruit Typora 主题到当前用户配置目录。
set -euo pipefail
cd "$(dirname "$0")/.."

theme_dir="${XDG_CONFIG_HOME:-$HOME/.config}/Typora/themes"
install -Dm644 typora-themes/fruit.css "$theme_dir/fruit.css"
echo "已安装 Fruit Typora 主题：$theme_dir/fruit.css"
echo "重启 Typora，然后在 主题 → Fruit 中启用。"
