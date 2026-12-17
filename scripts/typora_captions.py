"""Prepare a Hugo content copy while keeping Typora's HTML in the source files."""
import base64
from pathlib import Path
import re
import shutil
import sys

FENCE = re.compile(r"^\s*(`{3,}|~{3,})")
CAPTION = re.compile(
    r"""( {0,3})<center>\s*(?:<font\s+color\s*=\s*["']?([a-z]+|#[0-9a-f]{3,8})["']?\s*>)?"""
    r"([^<>]+?)(?(2)</font>)\s*</center>\s*", re.I
)


def convert(markdown):
    lines = markdown.splitlines(keepends=True)
    fence = None
    for i, line in enumerate(lines):
        if fence:
            if re.fullmatch(fence[0] + "{%d,}" % len(fence), line.strip()):
                fence = None
        elif match := FENCE.match(line):
            fence = match[1]
        elif match := CAPTION.fullmatch(line):
            indent, color, caption = match.groups()
            # Keep caption text out of Hugo's shortcode syntax.
            encoded = base64.b64encode(caption.strip().encode()).decode()
            lines[i] = f'{indent}{{{{< caption "{encoded}" "{color or "inherit"}" >}}}}\n'
    return "".join(lines)


if __name__ == "__main__":
    target = shutil.copytree("content", Path(sys.argv[1]))
    for path in target.rglob("*.md"):
        source = path.read_text(encoding="utf-8")
        if "<center>" in source.lower():
            path.write_text(convert(source), encoding="utf-8")
