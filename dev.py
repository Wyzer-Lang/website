#!/usr/bin/env python3

import base64
import glob
import http.server
import json
import os
import re
import socketserver
import og_gen

PORT = int(os.environ.get("PORT", "8000"))
ROOT = os.path.dirname(os.path.abspath(__file__))
POSTS_DIR = os.path.join(ROOT, "posts")
OG_DIR = os.path.join(POSTS_DIR, "og")
ASSETS_DIR = os.path.join(POSTS_DIR, "assets")


def parse_frontmatter(raw):
    meta = {"title": "", "date": "", "tag": "News"}
    if raw.startswith("---\n"):
        end_idx = raw.find("\n---\n", 4)
        if end_idx != -1:
            for line in raw[4:end_idx].splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
    return meta


def rebuild_posts_index():
    os.makedirs(POSTS_DIR, exist_ok=True)
    posts = []
    bundle = {}
    for path in glob.glob(os.path.join(POSTS_DIR, "*.md")):
        slug = os.path.splitext(os.path.basename(path))[0]
        with open(path, "r", encoding="utf-8") as f:
            raw = f.read()
        bundle[slug] = raw
        meta = parse_frontmatter(raw)
        og_gen.render_og_png(slug, meta["title"] or slug, meta["tag"], meta["date"], OG_DIR)
        posts.append((meta["date"], slug))
    posts.sort(reverse=True)
    slugs = [s for _, s in posts]
    with open(os.path.join(POSTS_DIR, "index.json"), "w", encoding="utf-8") as f:
        json.dump(slugs, f, indent=2)
    with open(os.path.join(POSTS_DIR, "bundle.js"), "w", encoding="utf-8") as f:
        f.write("window.WYZER_POSTS_BUNDLE = " + json.dumps(bundle, ensure_ascii=False) + ";\n")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, data, status=200):
        resp = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(resp)))
        self.end_headers()
        self.wfile.write(resp)

    def do_POST(self):
        if self.path not in ("/api/publish", "/api/delete", "/api/upload"):
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(length).decode("utf-8"))

        if self.path == "/api/upload":
            raw_name = os.path.basename(str(body.get("filename", "image.png")))
            safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "-", raw_name).strip("-") or "image.png"
            data_url = str(body.get("dataUrl", ""))
            if "," not in data_url:
                self.send_error(400)
                return
            img_bytes = base64.b64decode(data_url.split(",", 1)[1])
            os.makedirs(ASSETS_DIR, exist_ok=True)
            with open(os.path.join(ASSETS_DIR, safe_name), "wb") as f:
                f.write(img_bytes)
            self.send_json({"ok": True, "path": f"posts/assets/{safe_name}"})
            return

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
            for ext in ("png", "svg"):
                og_file = os.path.join(OG_DIR, f"{slug}.{ext}")
                if os.path.isfile(og_file):
                    os.remove(og_file)
            rebuild_posts_index()
            self.send_json({"ok": True, "removed": removed, "slug": slug})
            return

        slug = slug or "untitled-post"
        markdown = str(body.get("markdown", ""))
        os.makedirs(POSTS_DIR, exist_ok=True)
        target = os.path.join(POSTS_DIR, f"{slug}.md")
        with open(target, "w", encoding="utf-8") as f:
            f.write(markdown)
        rebuild_posts_index()
        self.send_json({"ok": True, "path": f"posts/{slug}.md", "slug": slug})


if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Wyzer local server running at http://127.0.0.1:{PORT}")
        print(f"Editor: http://127.0.0.1:{PORT}/write.html")
        httpd.serve_forever()
