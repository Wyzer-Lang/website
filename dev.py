#!/usr/bin/env python3

import glob
import http.server
import json
import os
import re
import socketserver

PORT = int(os.environ.get("PORT", "8000"))
ROOT = os.path.dirname(os.path.abspath(__file__))
POSTS_DIR = os.path.join(ROOT, "posts")


def rebuild_posts_index():
    os.makedirs(POSTS_DIR, exist_ok=True)
    posts = []
    bundle = {}
    for path in glob.glob(os.path.join(POSTS_DIR, "*.md")):
        slug = os.path.splitext(os.path.basename(path))[0]
        date = ""
        with open(path, "r", encoding="utf-8") as f:
            raw = f.read()
        bundle[slug] = raw
        for line in raw.splitlines():
            if line.startswith("date:"):
                date = line.split(":", 1)[1].strip()
                break
        posts.append((date, slug))
    posts.sort(reverse=True)
    slugs = [s for _, s in posts]
    with open(os.path.join(POSTS_DIR, "index.json"), "w", encoding="utf-8") as f:
        json.dump(slugs, f, indent=2)
    with open(os.path.join(POSTS_DIR, "bundle.js"), "w", encoding="utf-8") as f:
        f.write("window.WYZER_POSTS_BUNDLE = " + json.dumps(bundle, ensure_ascii=False) + ";\n")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_POST(self):
        if self.path not in ("/api/publish", "/api/delete"):
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(length).decode("utf-8"))
        raw_slug = str(body.get("slug", "")).strip().lower()
        slug = re.sub(r"[^a-z0-9-]+", "-", raw_slug).strip("-")

        if self.path == "/api/delete":
            if not slug:
                self.send_error(400)
                return
            target = os.path.join(POSTS_DIR, f"{slug}.md")
            removed = False
            if os.path.isfile(target):
                os.remove(target)
                removed = True
            rebuild_posts_index()
            resp = json.dumps({"ok": True, "removed": removed, "slug": slug}).encode("utf-8")
        else:
            slug = slug or "untitled-post"
            markdown = str(body.get("markdown", ""))
            os.makedirs(POSTS_DIR, exist_ok=True)
            target = os.path.join(POSTS_DIR, f"{slug}.md")
            with open(target, "w", encoding="utf-8") as f:
                f.write(markdown)
            rebuild_posts_index()
            resp = json.dumps({"ok": True, "path": f"posts/{slug}.md", "slug": slug}).encode("utf-8")

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(resp)))
        self.end_headers()
        self.wfile.write(resp)


if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Wyzer local server running at http://127.0.0.1:{PORT}")
        print(f"Editor: http://127.0.0.1:{PORT}/write.html")
        httpd.serve_forever()
