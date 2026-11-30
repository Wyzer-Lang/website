set -e

echo "assembling static site..."
rm -rf public
mkdir -p public/posts

cp index.html blog.html 404.html style.css script.js icon.svg public/
cp posts/*.md public/posts/ 2>/dev/null || true

if command -v python3 >/dev/null 2>&1; then
    python3 -c '
import glob, json, os
posts = []
bundle = {}
for path in glob.glob("posts/*.md"):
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
