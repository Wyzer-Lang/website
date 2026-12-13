set -e

echo "assembling static site..."
rm -rf public
mkdir -p public/posts public/posts/og public/posts/assets

cp index.html blog.html 404.html style.css script.js icon.svg public/
cp posts/*.md public/posts/ 2>/dev/null || true
cp -r posts/assets/* public/posts/assets/ 2>/dev/null || true
cp -r posts/og/* public/posts/og/ 2>/dev/null || true

if command -v python3 >/dev/null 2>&1; then
    python3 -c '
import glob, html, json, os, og_gen

site_host = os.environ.get("VERCEL_PROJECT_PRODUCTION_URL") or os.environ.get("VERCEL_URL") or ""
base_url = f"https://{site_host}" if site_host else ""

default_og = og_gen.render_og_png("og-default", "Wyzer Programming Language", "Blog", "", "public")
if os.path.isfile(default_og) and not default_og.endswith(".png"):
    pass

posts = []
bundle = {}
for path in glob.glob("posts/*.md"):
    slug = os.path.splitext(os.path.basename(path))[0]
    meta = {"title": slug, "date": "", "tag": "News", "summary": ""}
    with open(path, "r", encoding="utf-8") as f:
        raw = f.read()
    bundle[slug] = raw
    if raw.startswith("---\n"):
        end_idx = raw.find("\n---\n", 4)
        if end_idx != -1:
            for line in raw[4:end_idx].splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
    og_path = og_gen.render_og_png(slug, meta["title"], meta["tag"], meta["date"], "posts/og")
    og_ext = os.path.splitext(og_path)[1]
    pub_og = os.path.join("public/posts/og", slug + og_ext)
    if os.path.isfile(og_path):
        with open(og_path, "rb") as src, open(pub_og, "wb") as dst:
            dst.write(src.read())

    post_dir = os.path.join("public/post", slug)
    os.makedirs(post_dir, exist_ok=True)
    t = html.escape(meta["title"])
    s = html.escape(meta["summary"] or (meta["title"] + " - Wyzer Blog"))
    img = f"{base_url}/posts/og/{slug}{og_ext}"
    with open(os.path.join(post_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>{t} - Wyzer Blog</title>
<meta name="description" content="{s}">
<meta property="og:type" content="article">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{s}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{s}">
<meta name="twitter:image" content="{img}">
<meta http-equiv="refresh" content="0; url=/blog.html?post={slug}">
<script>location.replace("/blog.html?post={slug}");</script>
</head>
<body>Redirecting to <a href="/blog.html?post={slug}">{t}</a>...</body>
</html>
""")
    posts.append((meta["date"], slug))

posts.sort(reverse=True)
slugs = [s for _, s in posts]
for target in ("posts/index.json", "public/posts/index.json"):
    with open(target, "w", encoding="utf-8") as f:
        json.dump(slugs, f, indent=2)
bundle_js = "window.WYZER_POSTS_BUNDLE = " + json.dumps(bundle, ensure_ascii=False) + ";\n"
for target in ("posts/bundle.js", "public/posts/bundle.js"):
    with open(target, "w", encoding="utf-8") as f:
        f.write(bundle_js)
'
else
    cp posts/index.json public/posts/index.json 2>/dev/null || echo "[]" > public/posts/index.json
    cp posts/bundle.js public/posts/bundle.js 2>/dev/null || echo "window.WYZER_POSTS_BUNDLE = {};" > public/posts/bundle.js
fi

echo "Build complete"
