"""Prepare a Hugo content copy while keeping Typora's HTML in the source files."""
import base64
from pathlib import Path
import re
import shutil
import sys
import unicodedata

FENCE = re.compile(r"^\s*(`{3,}|~{3,})")
# Consume inline code and math before looking for paired, unescaped markers.
INLINE = re.compile(
    r"(`+).*?\1|\$\$.*?\$\$|\$[^$\n]+\$|"
    r"(?<![\\*])\*\*(?!\*)(?P<body>[^*\n`]+?)(?<!\\)\*\*(?!\*)"
)
CAPTION = re.compile(
    r"""( {0,3})<center>\s*(?:<font\s+color\s*=\s*["']?([a-z]+|#[0-9a-f]{3,8})["']?\s*>)?"""
    r"([^<>]+?)(?(2)</font>)\s*</center>\s*", re.I
)


def normalize_bold(match):
    body = match["body"]
    if not body or not (text := body.strip()):
        return match[0]

    # A punctuation mark next to a word can prevent Goldmark from
    # recognizing the delimiter, e.g. 根据**"第一轮单价"**.
    def gap(neighbor, edge):
        punctuation = unicodedata.category(edge)[0] in "PS"
        return " " if neighbor.isalnum() and (edge.isspace() or punctuation) else ""

    line = match.string
    before = line[match.start()-1] if match.start() else ""
    after = line[match.end():match.end()+1]
    return gap(before, body[0]) + "**" + text + "**" + gap(after, body[-1])


def convert(markdown):
    lines = markdown.splitlines(keepends=True)
    fence = None
    front_matter = lines and lines[0].strip() in ("---", "+++")
    for i, line in enumerate(lines):
        if front_matter:
            if i and line.strip() == lines[0].strip():
                front_matter = False
        elif fence:
            if re.fullmatch(fence[0] + "{%d,}" % len(fence), line.strip()):
                fence = None
        elif match := FENCE.match(line):
            fence = match[1]
        elif match := CAPTION.fullmatch(line):
            indent, color, caption = match.groups()
            # Keep caption text out of Hugo's shortcode syntax.
            encoded = base64.b64encode(caption.strip().encode()).decode()
            lines[i] = f'{indent}{{{{< caption "{encoded}" "{color or "inherit"}" >}}}}\n'
        elif not line.startswith(("    ", "\t")):
            if "[]" in line:
                line = re.sub(r"^( {0,3}[-+*][ \t]+)\[\](?=\s|$)", r"\1[ ]", line)
            lines[i] = INLINE.sub(normalize_bold, line) if "**" in line else line
    return "".join(lines)


if __name__ == "__main__":
    target = shutil.copytree("content", Path(sys.argv[1]))
    for path in target.rglob("*.md"):
        source = path.read_text(encoding="utf-8")
        if "<center>" in source.lower() or "**" in source or "[]" in source:
            path.write_text(convert(source), encoding="utf-8")
