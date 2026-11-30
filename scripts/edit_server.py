#!/usr/bin/env python3
"""本地编辑服务：根据网页 URL 找到对应的 Markdown 文件并用 Typora 打开。

只监听 127.0.0.1，供本机浏览器里的“本地编辑”按钮调用。
"""
import json
import os
import re
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")
HOST = "127.0.0.1"
PORT = int(os.environ.get("BLOG_EDIT_PORT", "8787"))
DRY = os.environ.get("BLOG_EDIT_DRY") == "1"

# 同一个文件在这段时间内重复点击，只算一次启动。
COOLDOWN = float(os.environ.get("BLOG_EDIT_COOLDOWN", "5"))
# 编辑器崩溃时不要生成 core（否则 systemd-coredump 会长时间占满 CPU）。
LAUNCH = 'ulimit -c 0 2>/dev/null; exec "$0" "$@"'

_recent = {}
_recent_lock = threading.Lock()


def safe(path):
    path = os.path.realpath(path)
    return path.startswith(os.path.realpath(CONTENT) + os.sep)


def read_url_field(md):
    try:
        with open(md, encoding="utf-8", errors="ignore") as fh:
            head = fh.read(2000)
    except OSError:
        return None
    m = re.search(r'^url:\s*"?([^"\n]+)"?', head, re.M)
    return m.group(1).strip() if m else None


def build_map():
    """URL -> markdown 文件"""
    mapping = {}
    for base, _, files in os.walk(CONTENT):
        for name in files:
            if not name.endswith(".md") or name == "_index.md":
                continue
            md = os.path.join(base, name)
            u = read_url_field(md)
            if u:
                mapping[u.rstrip("/") + "/"] = md
    return mapping


def find_for_path(path):
    path = "/" + path.strip("/") + "/"
    mapping = build_map()
    if path in mapping:
        return mapping[path]

    parts = [p for p in path.strip("/").split("/") if p]
    if not parts:
        return None

    # /posts/<type>/<...> 或 /star/<belong>/<...>
    if parts[0] in ("posts", "star"):
        rel = parts[1:]
        folder = os.path.join(CONTENT, parts[0], *rel)
        if not safe(folder) or not os.path.isdir(folder):
            return None
        if parts[0] == "star":
            info = os.path.join(folder, "Info.md")
            return info if os.path.isfile(info) else None
        md_files = [
            f for f in sorted(os.listdir(folder))
            if f.endswith(".md") and f not in ("_index.md", "Info.md")
        ]
        if not md_files:
            info = os.path.join(folder, "Info.md")
            return info if os.path.isfile(info) else None
        target = os.path.basename(folder.rstrip("/")) + ".md"
        if target in md_files:
            return os.path.join(folder, target)
        return os.path.join(folder, md_files[0])
    return None


def log_path():
    return os.environ.get("BLOG_EDIT_LOG") or os.path.join(
        os.environ.get("XDG_CACHE_HOME") or os.path.expanduser("~/.cache"),
        "blog-pop",
        "editor.log",
    )


def log_tail(limit=20000):
    """取编辑器日志末尾，用于把启动失败的原因回传给网页。"""
    try:
        with open(log_path(), "rb") as fh:
            fh.seek(0, os.SEEK_END)
            size = fh.tell()
            fh.seek(max(0, size - limit))
            data = fh.read().decode("utf-8", "replace")
    except OSError:
        return ""
    # 只关心最近一次启动的输出，避免把上一次的错误当成这次的
    idx = data.rfind("===")
    if idx > 0:
        data = data[idx:]
    lines = [ln.strip() for ln in data.splitlines() if ln.strip() and not ln.startswith("===")]
    for line in reversed(lines):
        if "FATAL" in line or "ERROR" in line:
            return line[:200]
    return lines[-1][:200] if lines else ""


def trim_log(limit=256 * 1024):
    path = log_path()
    try:
        if os.path.getsize(path) > limit:
            with open(path, "rb") as fh:
                fh.seek(-limit, os.SEEK_END)
                keep = fh.read()
            with open(path, "wb") as fh:
                fh.write(keep)
    except OSError:
        pass


def gui_env():
    """补齐图形会话环境。

    服务由 systemd --user 启动时通常拿不到 DISPLAY / WAYLAND_DISPLAY /
    XAUTHORITY，Typora 会直接以 "Missing X server" 退出。这里在每次打开编辑器时
    从用户 systemd 管理器（以及常见 XWayland 认证文件）补齐这些变量。
    """
    env = dict(os.environ)
    if env.get("DISPLAY") or env.get("WAYLAND_DISPLAY"):
        return env

    wanted = (
        "DISPLAY",
        "WAYLAND_DISPLAY",
        "XAUTHORITY",
        "XDG_SESSION_TYPE",
        "XDG_RUNTIME_DIR",
        "DBUS_SESSION_BUS_ADDRESS",
    )
    try:
        out = subprocess.run(
            ["systemctl", "--user", "show-environment"],
            capture_output=True,
            text=True,
            timeout=2,
        ).stdout
    except (OSError, subprocess.SubprocessError):
        out = ""
    for line in out.splitlines():
        if "=" in line:
            key, value = line.split("=", 1)
            if key in wanted and value:
                env[key] = value

    if not env.get("XAUTHORITY"):
        import glob

        runtime = env.get("XDG_RUNTIME_DIR") or "/run/user/%d" % os.getuid()
        auths = sorted(glob.glob(os.path.join(runtime, ".mutter-Xwaylandauth.*")))
        if auths:
            env["XAUTHORITY"] = auths[-1]

    if not env.get("DISPLAY") and not env.get("WAYLAND_DISPLAY"):
        # systemd 管理器里也没有时，退回到最常见的本机显示。
        if os.path.exists("/tmp/.X11-unix/X0"):
            env["DISPLAY"] = ":0"
    return env


def open_file(path):
    if DRY:
        return True, path
    opener = os.environ.get("BLOG_EDITOR")
    if not opener:
        for cand in ("typora", "xdg-open"):
            from shutil import which
            if which(cand):
                opener = cand
                break
    if not opener:
        return False, "找不到 Typora，也没有设置 BLOG_EDITOR"

    # 连点、刷新、Pjax 重复触发都会走到这里：同一文件冷却期内直接当作已打开，
    # 避免一次点击拉起多个编辑器实例（曾导致多个 Typora 同时崩溃 + core 堆积）。
    now = time.monotonic()
    with _recent_lock:
        last = _recent.get(path)
        if last is not None and now - last < COOLDOWN:
            return True, path
        _recent[path] = now
        if len(_recent) > 64:
            for key, ts in list(_recent.items()):
                if now - ts > COOLDOWN * 12:
                    _recent.pop(key, None)

    trim_log()
    try:
        os.makedirs(os.path.dirname(log_path()), exist_ok=True)
        with open(log_path(), "ab") as log:
            log.write(
                ("\n=== %s open %s ===\n" % (time.strftime("%F %T"), path)).encode()
            )
            log.flush()
            proc = subprocess.Popen(
                ["/bin/sh", "-c", LAUNCH, opener, path],
                stdin=subprocess.DEVNULL,
                stdout=log,
                stderr=log,
                start_new_session=True,
                env=gui_env(),
            )
    except OSError as exc:
        return False, "启动 %s 失败：%s" % (opener, exc)

    # Typora 是单实例：已有窗口时，新进程把文件转交给旧进程后自己会立刻退出，
    # 这种情况是正常的。只有明确非 0 退出才当作失败。
    try:
        code = proc.wait(timeout=2.5)
    except subprocess.TimeoutExpired:
        return True, path
    if code == 0:
        return True, path
    if code < 0:
        msg = "%s 启动后立刻崩溃（signal %d）" % (opener, -code)
    else:
        msg = "%s 启动后立刻退出（code %d）" % (opener, code)
    tail = log_tail()
    if tail:
        msg += "：" + tail
    # 启动失败就清掉冷却，让用户能立刻重试。
    with _recent_lock:
        _recent.pop(path, None)
    return False, msg


class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/status":
            self._json(200, {"ok": True, "root": ROOT})
            return
        if u.path == "/edit":
            target = unquote(parse_qs(u.query).get("url", [""])[0])
            if not target:
                self._json(400, {"ok": False, "error": "缺少 url 参数"})
                return
            md = find_for_path(target)
            if not md or not safe(md):
                self._json(404, {"ok": False, "error": "没有找到对应的文件"})
                return
            ok, msg = open_file(md)
            rel = os.path.relpath(md, ROOT)
            self._json(200 if ok else 500, {"ok": ok, "file": rel, "error": None if ok else msg})
            return
        self._json(404, {"ok": False, "error": "not found"})

    def log_message(self, fmt, *args):
        sys.stderr.write("[blog-edit] " + (fmt % args) + "\n")


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"本地编辑服务已启动: http://{HOST}:{PORT}")
    print("保持这个窗口打开，网页上的“本地编辑”按钮才可用。Ctrl+C 结束。")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
