set -e

echo "assembling static site..."
rm -rf public
mkdir -p public/posts public/posts/og public/posts/assets public/docs

cp index.html blog.html docs.html 404.html style.css docs.css script.js docs.js icon.svg public/
cp posts/*.md public/posts/ 2>/dev/null || true
cp -r posts/assets/* public/posts/assets/ 2>/dev/null || true
cp -r posts/og/* public/posts/og/ 2>/dev/null || true
cp docs/*.md docs/chapters.json public/docs/ 2>/dev/null || true

if command -v python3 >/dev/null 2>&1; then
    python3 -c '
import glob, html, json, os, re, og_gen

site_host = os.environ.get("VERCEL_PROJECT_PRODUCTION_URL") or os.environ.get("VERCEL_URL") or "wyzer-lang.vercel.app"
base_url = f"https://{site_host}"

og_gen.render_og_png("og-default", "Wyzer Programming Language", "Blog", "", "public")

with open("blog.html", "r", encoding="utf-8") as f:
    blog_template = f.read()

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

    page_html = blog_template
    page_html = re.sub(r"<title>.*?</title>", f"<title>{t} - Wyzer Blog</title>", page_html, count=1, flags=re.S)
    page_html = re.sub(r"<meta name=\"description\"[^>]*>", f"<meta name=\"description\" content=\"{s}\">", page_html, count=1)
    page_html = re.sub(r"<meta property=\"og:type\"[^>]*>", "<meta property=\"og:type\" content=\"article\">", page_html, count=1)
    page_html = re.sub(r"<meta property=\"og:title\"[^>]*>", f"<meta property=\"og:title\" content=\"{t}\">", page_html, count=1)
    page_html = re.sub(r"<meta property=\"og:description\"[^>]*>", f"<meta property=\"og:description\" content=\"{s}\">", page_html, count=1)
    page_html = re.sub(r"<meta property=\"og:image\"[^>]*>", f"<meta property=\"og:image\" content=\"{img}\">", page_html, count=1)
    page_html = re.sub(r"<meta name=\"twitter:image\"[^>]*>", f"<meta name=\"twitter:image\" content=\"{img}\">", page_html, count=1)
    page_html = page_html.replace("<head>", "<head>\n    <base href=\"/\">", 1)

    with open(os.path.join(post_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(page_html)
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

if os.path.isfile("docs/chapters.json"):
    with open("docs/chapters.json", "r", encoding="utf-8") as f:
        chapters = json.load(f)
    doc_files = {}
    for ch in chapters:
        md_path = os.path.join("docs", ch["slug"] + ".md")
        if os.path.isfile(md_path):
            with open(md_path, "r", encoding="utf-8") as df:
                doc_files[ch["slug"]] = df.read()
    docs_bundle_js = "window.WYZER_DOCS_BUNDLE = " + json.dumps({"chapters": chapters, "files": doc_files}, ensure_ascii=False) + ";\n"
    for target in ("docs/bundle.js", "public/docs/bundle.js"):
        with open(target, "w", encoding="utf-8") as f:
            f.write(docs_bundle_js)
'
else
    cp posts/index.json public/posts/index.json 2>/dev/null || echo "[]" > public/posts/index.json
    cp posts/bundle.js public/posts/bundle.js 2>/dev/null || echo "window.WYZER_POSTS_BUNDLE = {};" > public/posts/bundle.js
    cp docs/bundle.js public/docs/bundle.js 2>/dev/null || echo "window.WYZER_DOCS_BUNDLE = {chapters:[],files:{}};" > public/docs/bundle.js
fi

echo "Build complete"
