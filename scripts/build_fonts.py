#!/usr/bin/env python3
"""生成站点自托管字体分片 + @font-face 样式。

为什么要分片：
  字体要自托管（不依赖 CDN），但整副中文字体动辄 20MB+，直接上线会让
  首屏等很久。所以按字符分成两片，并用 unicode-range 标注，浏览器只下载
  页面真正用到的那一片：

    common  站内已有的字符（导航、标题、正文都覆盖）—— 每页必下，小
    ext     GB2312 其余汉字（新文章出现生僻字时才会用到）—— 按需下载

用法：
  ./scripts/build_fonts.py                  # 用默认源重新生成
  ./scripts/build_fonts.py --font wenkai=/path/to/LXGWWenKai-Regular.ttf

默认源：
  ~/.cache/blog-pop/LXGWWenKai-Regular.ttf（霞鹜文楷 v1.520，SIL OFL）
  缺失时自动下载。

授权：
  - 霞鹜文楷 LXGW WenKai：SIL Open Font License 1.1，可再分发。
  - Aa松柳楷体（uikai.woff2）：无开源授权，仅本站个人非商业使用；
    源文件只留在本机 ~/.local/share/myblog/，不放进仓库。站内用中性
    family 名 "SiteSerif" 引用，避免和正文文楷混淆。

输出：
  static/fonts/wenkai-{common,ext}.woff2
  static/fonts/siteserif-{common,ext}.woff2
  assets/css/extended/fonts.css
"""

from __future__ import annotations

import argparse
import glob
import os
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = os.path.join(ROOT, "static", "fonts")
CSS_OUT = os.path.join(ROOT, "assets", "css", "extended", "fonts.css")

# family 名 -> CSS 里使用的字体名
FAMILIES = {
    "wenkai": "LXGW WenKai",
    "siteserif": "SiteSerif",
}

WENKAI_CACHE = os.path.expanduser("~/.cache/blog-pop")
WENKAI_FILE = "LXGWWenKai-Regular.ttf"
WENKAI_URL = (
    "https://github.com/lxgw/LxgwWenKai/releases/download/v1.520/"
    "LXGWWenKai-Regular.ttf"
)

DEFAULT_SOURCES = {
    # 霞鹜文楷 v1.520（SIL OFL），缺失时自动下载到缓存目录
    "wenkai": os.path.join(WENKAI_CACHE, WENKAI_FILE),
    # 界面用的松柳楷：源文件只在本机，不进仓库
    "siteserif": os.path.expanduser("~/.local/share/myblog/uikai-source.woff2"),
}

EXTRA_PUNCT = "，。！？；：、“”‘’（）《》〈〉【】—…·￥％＋－×÷＝＃＠＆０１２３４５６７８９「」『』"


def site_chars() -> set[str]:
    """站内用到的字符（内容 + 模板 + 配置）。"""
    chars: set[str] = set()
    patterns = [
        "content/**/*.*",
        "layouts/**/*.*",
        "i18n/*",
        "data/**/*",
        # 主题自带的中文文案（上一篇/下一篇、目录标题等）
        "themes/PaperMod/i18n/*.yaml",
        # 已渲染的页面，兜住模板里拼出来、源码里搜不到的字符
        "public/**/*.html",
    ]
    for pat in patterns:
        for path in glob.glob(os.path.join(ROOT, pat), recursive=True):
            if not os.path.isfile(path):
                continue
            if os.path.splitext(path)[1].lower() not in (".md", ".html", ".yaml", ".yml", ".json", ".txt"):
                continue
            try:
                with open(path, encoding="utf-8", errors="ignore") as fh:
                    chars.update(fh.read())
            except OSError:
                pass
    for extra in ("hugo.yaml",):
        p = os.path.join(ROOT, extra)
        if os.path.exists(p):
            with open(p, encoding="utf-8", errors="ignore") as fh:
                chars.update(fh.read())

    chars.update(chr(i) for i in range(0x20, 0x7F))
    chars.update(EXTRA_PUNCT)
    return {c for c in chars if c not in "\r\n\t" and ord(c) >= 0x20}


def gb2312_chars() -> set[str]:
    out: set[str] = set()
    for hi in range(0xA1, 0xF8):
        for lo in range(0xA1, 0xFF):
            try:
                out.add(bytes([hi, lo]).decode("gb2312"))
            except Exception:
                pass
    return out


def subset(src: str, chars: set[str], out: str) -> None:
    text_file = out + ".chars.txt"
    with open(text_file, "w", encoding="utf-8") as fh:
        fh.write("".join(sorted(chars)))
    try:
        subprocess.run(
            [
                sys.executable, "-m", "fontTools.subset", src,
                "--text-file=" + text_file,
                "--flavor=woff2",
                "--layout-features=*",
                "--no-hinting",
                "--output-file=" + out,
            ],
            check=True,
        )
    finally:
        os.unlink(text_file)


def unicode_range(path: str, merge_gap: int = 0) -> str:
    """从子集字体的 cmap 反推 unicode-range，保证浏览器只在需要时下载。

    merge_gap > 0 时把小间隔并进同一段，缩短 CSS。被并进来的字符若属于
    另一片，由「后声明的片优先」规则处理（见下方生成顺序）。
    """
    from fontTools.ttLib import TTFont

    font = TTFont(path)
    points = sorted(font.getBestCmap().keys())
    font.close()

    ranges: list[tuple[int, int]] = []
    start = prev = points[0]
    for cp in points[1:]:
        if cp <= prev + 1 + merge_gap:
            prev = cp
            continue
        ranges.append((start, prev))
        start = prev = cp
    ranges.append((start, prev))

    parts = []
    for a, b in ranges:
        parts.append(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}")
    return ", ".join(parts)


def face_block(family: str, url: str, display: str, ranges: str) -> str:
    return (
        "@font-face {\n"
        f'    font-family: "{family}";\n'
        f'    src: url("{url}") format("woff2");\n'
        "    font-style: normal;\n"
        "    font-weight: 400;\n"
        f"    font-display: {display};\n"
        f"    unicode-range: {ranges};\n"
        "}\n"
    )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", action="append", default=[], metavar="NAME=PATH",
                    help="字体源文件，NAME 取 wenkai / siteserif")
    args = ap.parse_args()

    sources = dict(DEFAULT_SOURCES)
    for item in args.font:
        name, _, path = item.partition("=")
        sources[name] = path

    if not os.path.exists(sources["wenkai"]):
        print(f"文楷源文件不在缓存里，下载中：{WENKAI_URL}")
        os.makedirs(WENKAI_CACHE, exist_ok=True)
        urllib.request.urlretrieve(WENKAI_URL, sources["wenkai"])

    common = site_chars()
    ext = gb2312_chars() - common
    print(f"common: {len(common)} 字符   ext: {len(ext)} 字符")

    os.makedirs(FONT_DIR, exist_ok=True)
    blocks: list[str] = []

    for key, family in FAMILIES.items():
        src = sources.get(key)
        if not src or not os.path.exists(src):
            print(f"!! 缺少 {key} 源文件: {src}，跳过", file=sys.stderr)
            continue

        # ext 先注册、用粗略区间；common 后注册、用精确区间。
        # 两者重叠时「后声明的 common 优先」，所以页面只含常用字时
        # 浏览器不会去下载 ext（已用 Chromium 验证）。
        for part, chars, display, gap in (
            ("ext", ext, "swap", 1024),
            ("common", common, "block", 0),
        ):
            out = os.path.join(FONT_DIR, f"{key}-{part}.woff2")
            subset(src, chars, out)
            size = os.path.getsize(out) / 1024
            print(f"  {key}-{part}.woff2  {size:7.0f} KB")
            blocks.append(
                face_block(family, f"/fonts/{key}-{part}.woff2", display,
                           unicode_range(out, gap))
            )

    header = (
        "/* 自动生成：./scripts/build_fonts.py —— 不要手改这个文件。\n"
        "   字体分片：common = 站内已有字符，ext = GB2312 其余汉字（按需下载）。\n"
        "   ext 先声明、common 后声明：重叠部分 common 优先，因此只有真正\n"
        "   用到生僻字时才会下载 ext。common 用 block，避免「先显示后备字体\n"
        "   再跳变」；ext 用 swap，生僻字先显示后备字形，字体到达后只替换该字。\n"
        "   LXGW WenKai 遵循 SIL Open Font License 1.1；SiteSerif 仅本站\n"
        "   个人非商业使用，源文件不入库。*/\n"
    )
    with open(CSS_OUT, "w", encoding="utf-8") as fh:
        fh.write(header + "\n" + "\n".join(blocks))

    print(f"已写入 {os.path.relpath(CSS_OUT, ROOT)} ({os.path.getsize(CSS_OUT)/1024:.0f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
