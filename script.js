(function () {
    const DRAFT_KEY = "wyzer-blog-drafts";
    const root = document.documentElement;
    const themeToggle = document.getElementById("theme-toggle");
    const themeMenu = document.getElementById("theme-menu");
    const themePicker = document.getElementById("theme-picker");
    const themeOptions = document.querySelectorAll(".theme-option");
    function applyTheme(theme) {
        const chosen = theme || "wyzer";
        if (chosen === "wyzer") {
            root.removeAttribute("data-theme");
        } else {
            root.setAttribute("data-theme", chosen);
        }
        themeOptions.forEach(function (opt) {
            opt.classList.toggle("active", opt.getAttribute("data-theme-val") === chosen);
        });
    }

    if (themeToggle && themeMenu) {
        const savedTheme = localStorage.getItem("wyzer-theme");
        applyTheme(savedTheme || "wyzer");
        themeToggle.addEventListener("click", function (e) {
            e.stopPropagation();
            const isOpen = themeMenu.classList.toggle("open");
            themeToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });

        themeOptions.forEach(function (opt) {
            opt.addEventListener("click", function () {
                const next = opt.getAttribute("data-theme-val");
                applyTheme(next);
                localStorage.setItem("wyzer-theme", next);
                themeMenu.classList.remove("open");
                themeToggle.setAttribute("aria-expanded", "false");
            });
        });

        document.addEventListener("click", function (e) {
            if (themePicker && !themePicker.contains(e.target)) {
                themeMenu.classList.remove("open");
                themeToggle.setAttribute("aria-expanded", "false");
            }
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") {
                themeMenu.classList.remove("open");
                themeToggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    const simpleToggle = document.getElementById("theme-simple-toggle");
    const simpleIcon = document.getElementById("theme-simple-icon");
    if (simpleToggle) {
        function applySimpleTheme(mode) {
            if (mode === "light") {
                root.setAttribute("data-theme", "light");
                if (simpleIcon) simpleIcon.textContent = "☀";
            } else {
                root.removeAttribute("data-theme");
                if (simpleIcon) simpleIcon.textContent = "☾";
            }
        }
        applySimpleTheme(localStorage.getItem("wyzer-site-theme") || "dark");
        simpleToggle.addEventListener("click", function () {
            const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
            applySimpleTheme(next);
            localStorage.setItem("wyzer-site-theme", next);
        });
    }

    const copyBtn = document.getElementById("copy-btn");
    const cloneCmd = document.getElementById("clone-cmd");
    if (copyBtn && cloneCmd && navigator.clipboard) {
        copyBtn.addEventListener("click", function () {
            navigator.clipboard.writeText(cloneCmd.textContent.trim()).then(function () {
                copyBtn.textContent = "Copied";
                setTimeout(function () {
                    copyBtn.textContent = "Copy";
                }, 1500);
            });
        });
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function sanitizeUrl(url) {
        const trimmed = String(url || "").trim();
        if (/^(https?:\/\/|\/|posts\/)/i.test(trimmed)) return trimmed;
        return "";
    }

    function renderInline(text, citeState) {
        let out = escapeHtml(text);
        out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
        out = out.replace(/!\[([^\]]*)\]\(([^\s)"]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, function (_, alt, url, caption) {
            const safe = sanitizeUrl(url);
            if (!safe) return alt;
            const titleAttr = caption ? ' title="' + caption + '"' : "";
            return '<img src="' + safe + '" alt="' + alt + '"' + titleAttr + ' loading="lazy">';
        });
        out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
            const safe = sanitizeUrl(url);
            if (!safe) return label;
            const ext = safe.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
            return '<a href="' + safe + '"' + ext + ">" + label + "</a>";
        });
        if (citeState) {
            out = out.replace(/\[\^([a-zA-Z0-9_-]+)\]/g, function (_, key) {
                if (!citeState.defs[key]) return "[^" + key + "]";
                if (!citeState.numbers[key]) {
                    citeState.order.push(key);
                    citeState.numbers[key] = citeState.order.length;
                }
                const num = citeState.numbers[key];
                return '<sup class="cite-ref" id="cite-ref-' + num + '"><a href="#cite-' + num + '">[' + num + "]</a></sup>";
            });
        }
        out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
        return out;
    }

    function slugifyHeading(text, seen) {
        let base = text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
        let id = base;
        let count = 2;
        while (seen[id]) {
            id = base + "-" + count;
            count++;
        }
        seen[id] = true;
        return id;
    }

    function parseMarkdown(md) {
        const rawLines = String(md || "").replace(/\r\n/g, "\n").split("\n");
        const citeDefs = {};
        const lines = [];
        let scanCode = false;
        for (let i = 0; i < rawLines.length; i++) {
            const l = rawLines[i];
            if (l.trim().startsWith("```")) {
                scanCode = !scanCode;
                lines.push(l);
                continue;
            }
            if (!scanCode) {
                const m = l.match(/^\[\^([a-zA-Z0-9_-]+)\]:\s*(.+)$/);
                if (m) {
                    citeDefs[m[1]] = m[2].trim();
                    continue;
                }
            }
            lines.push(l);
        }

        const citeState = { defs: citeDefs, numbers: {}, order: [] };
        const html = [];
        const sections = [];
        const seenIds = {};
        let inCode = false;
        let codeLines = [];
        let inList = false;

        function closeList() {
            if (inList) {
                html.push("</ul>");
                inList = false;
            }
        }

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.trim().startsWith("```")) {
                closeList();
                if (!inCode) {
                    inCode = true;
                    codeLines = [];
                } else {
                    html.push("<pre><code>" + escapeHtml(codeLines.join("\n")) + "</code></pre>");
                    inCode = false;
                }
                continue;
            }
            if (inCode) {
                codeLines.push(line);
                continue;
            }
            const trimmed = line.trim();
            if (!trimmed) {
                closeList();
                continue;
            }
            const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^\s)"]+)(?:\s+"([^"]*)")?\)$/);
            if (imgMatch) {
                closeList();
                const safe = sanitizeUrl(imgMatch[2]);
                if (safe) {
                    const cap = imgMatch[3] ? "<figcaption>" + renderInline(imgMatch[3], citeState) + "</figcaption>" : "";
                    html.push('<figure class="post-figure"><img src="' + safe + '" alt="' + escapeHtml(imgMatch[1]) + '" loading="lazy">' + cap + "</figure>");
                }
            } else if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
                closeList();
                html.push("<hr>");
            } else if (trimmed.startsWith("### ")) {
                closeList();
                const text = trimmed.slice(4);
                const id = slugifyHeading(text, seenIds);
                sections.push({ level: 3, id: id, text: text });
                html.push('<h3 id="' + id + '">' + renderInline(text, citeState) + "</h3>");
            } else if (trimmed.startsWith("## ")) {
                closeList();
                const text = trimmed.slice(3);
                const id = slugifyHeading(text, seenIds);
                sections.push({ level: 2, id: id, text: text });
                html.push('<h2 id="' + id + '">' + renderInline(text, citeState) + "</h2>");
            } else if (trimmed.startsWith("# ")) {
                closeList();
                const text = trimmed.slice(2);
                const id = slugifyHeading(text, seenIds);
                sections.push({ level: 2, id: id, text: text });
                html.push('<h2 id="' + id + '">' + renderInline(text, citeState) + "</h2>");
            } else if (trimmed.startsWith("> ")) {
                closeList();
                html.push("<blockquote>" + renderInline(trimmed.slice(2), citeState) + "</blockquote>");
            } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                if (!inList) {
                    html.push("<ul>");
                    inList = true;
                }
                html.push("<li>" + renderInline(trimmed.slice(2), citeState) + "</li>");
            } else if (trimmed.startsWith("^note:")) {
                closeList();
                const noteHtml = '<aside class="sidenote">' + renderInline(trimmed.slice(6).trim(), citeState) + "</aside>";
                const last = html.length > 0 ? html[html.length - 1] : "";
                if (last.startsWith("<p>") && last.endsWith("</p>")) {
                    html[html.length - 1] = '<div class="prose-row">' + last + noteHtml + "</div>";
                } else if (last === "</ul>") {
                    const ulIdx = html.lastIndexOf("<ul>");
                    const listHtml = html.slice(ulIdx).join("\n");
                    html.splice(ulIdx, html.length - ulIdx, '<div class="prose-row">' + listHtml + noteHtml + "</div>");
                } else if (last.startsWith('<div class="prose-row">')) {
                    html[html.length - 1] = last.slice(0, -6) + noteHtml + "</div>";
                } else {
                    html.push('<div class="prose-row"><div></div>' + noteHtml + "</div>");
                }
            } else {
                closeList();
                html.push("<p>" + renderInline(trimmed, citeState) + "</p>");
            }
        }
        closeList();
        if (inCode) {
            html.push("<pre><code>" + escapeHtml(codeLines.join("\n")) + "</code></pre>");
        }

        const allCiteKeys = citeState.order.slice();
        Object.keys(citeDefs).forEach(function (k) {
            if (allCiteKeys.indexOf(k) === -1) allCiteKeys.push(k);
        });
        if (allCiteKeys.length > 0) {
            const citeId = slugifyHeading("Citations", seenIds);
            sections.push({ level: 2, id: citeId, text: "Citations" });
            const items = allCiteKeys.map(function (key, idx) {
                const num = citeState.numbers[key] || (idx + 1);
                const back = citeState.numbers[key] ? ' <a href="#cite-ref-' + num + '" class="cite-back" aria-label="Back to reference">&uarr;</a>' : "";
                return '<li id="cite-' + num + '">' + renderInline(citeDefs[key], null) + back + "</li>";
            });
            html.push('<section class="post-citations"><h2 id="' + citeId + '">Citations</h2><ol>' + items.join("") + "</ol></section>");
        }

        return { html: html.join("\n"), sections: sections };
    }

    function renderMarkdown(md) {
        return parseMarkdown(md).html;
    }

    function getDrafts() {
        try {
            const raw = localStorage.getItem(DRAFT_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (_) {
            return [];
        }
    }

    function parsePostFile(slug, raw) {
        const text = String(raw || "").replace(/\r\n/g, "\n");
        const meta = { slug: slug, title: slug, date: "", tag: "News", author: "Wyzer Team", summary: "" };
        let body = text;

        if (text.startsWith("---\n")) {
            const endIdx = text.indexOf("\n---\n", 4);
            if (endIdx !== -1) {
                const fm = text.slice(4, endIdx).split("\n");
                fm.forEach(function (line) {
                    const colon = line.indexOf(":");
                    if (colon !== -1) {
                        const k = line.slice(0, colon).trim();
                        const v = line.slice(colon + 1).trim();
                        if (k) meta[k] = v;
                    }
                });
                body = text.slice(endIdx + 5).trim();
            }
        }

        const sideMarker = "\n<!-- sidenotes -->\n";
        const sideIdx = body.indexOf(sideMarker);
        if (sideIdx !== -1) {
            meta.sideNotes = body.slice(sideIdx + sideMarker.length).trim();
            body = body.slice(0, sideIdx).trim();
        }
        meta.content = body;
        return meta;
    }

    async function loadAllPosts() {
        let published = [];
        try {
            const res = await fetch("posts/index.json");
            if (res.ok) {
                const slugs = await res.json();
                if (Array.isArray(slugs)) {
                    const loaded = await Promise.all(slugs.map(async function (slug) {
                        try {
                            const r = await fetch("posts/" + encodeURIComponent(slug) + ".md");
                            if (!r.ok) return null;
                            return parsePostFile(slug, await r.text());
                        } catch (_) {
                            return null;
                        }
                    }));
                    published = loaded.filter(Boolean);
                }
            }
        } catch (_) {
            published = [];
        }

        if (published.length === 0 && window.WYZER_POSTS_BUNDLE && typeof window.WYZER_POSTS_BUNDLE === "object") {
            published = Object.keys(window.WYZER_POSTS_BUNDLE).map(function (slug) {
                return parsePostFile(slug, window.WYZER_POSTS_BUNDLE[slug]);
            });
        }

        const drafts = getDrafts().map(function (d) {
            return Object.assign({}, d, { isDraft: true });
        });
        const merged = drafts.concat(published);
        merged.sort(function (a, b) {
            return String(b.date || "").localeCompare(String(a.date || ""));
        });
        return merged;
    }

    function renderPostCard(post) {
        const draftBadge = post.isDraft ? '<span class="post-tag post-tag-draft">Local Draft</span>' : "";
        return (
            '<article class="news-item">' +
            '<div class="news-item-meta">' +
            '<span class="post-tag">' + escapeHtml(post.tag || "News") + "</span>" +
            draftBadge +
            "<span>" + escapeHtml(post.date || "") + "</span>" +
            "<span>|</span>" +
            "<span>" + escapeHtml(post.author || "Wyzer Team") + "</span>" +
            "</div>" +
            '<h3><a href="blog.html?post=' + encodeURIComponent(post.slug) + '">' + escapeHtml(post.title) + "</a></h3>" +
            "<p>" + escapeHtml(post.summary || "") + "</p>" +
            "</article>"
        );
    }

    loadAllPosts().then(async function (allPosts) {
        const sidebarList = document.getElementById("sidebar-posts-list");
        if (sidebarList && allPosts.length > 0) {
            const items = allPosts.slice(0, 8).map(function (p) {
                return (
                    '<li><span class="side-post-date">' +
                    escapeHtml(p.date || "") +
                    '</span> <a href="blog.html?post=' +
                    encodeURIComponent(p.slug) +
                    '">' +
                    escapeHtml(p.title) +
                    "</a></li>"
                );
            });
            sidebarList.innerHTML = items.join("");
        }

        const homeNewsList = document.getElementById("home-news-list");
        if (homeNewsList) {
            if (allPosts.length === 0) {
                homeNewsList.innerHTML = '<p class="section-intro">No posts published yet.</p>';
            } else {
                homeNewsList.innerHTML = allPosts.slice(0, 4).map(renderPostCard).join("");
            }
        }

        const blogContainer = document.getElementById("blog-container");
        if (blogContainer) {
            const params = new URLSearchParams(window.location.search);
            const slugParam = params.get("post");
            const toolbar = document.getElementById("blog-toolbar");
            const pageHeader = document.getElementById("blog-page-header");
            const blogMain = document.getElementById("blog-main");
            const blogSidebar = document.getElementById("blog-sidebar");

            if (slugParam) {
                let post = allPosts.find(function (p) { return p.slug === slugParam; });
                if (!post) {
                    try {
                        const directRes = await fetch("posts/" + encodeURIComponent(slugParam) + ".md");
                        if (directRes.ok) {
                            post = parsePostFile(slugParam, await directRes.text());
                        }
                    } catch (_) {}
                }
                if (toolbar) toolbar.style.display = "none";
                if (pageHeader) pageHeader.style.display = "none";

                if (!post) {
                    if (blogMain) blogMain.classList.add("main-layout-single");
                    blogContainer.innerHTML = '<p class="section-intro">Post not found. <a href="blog.html">Return to all posts</a>.</p>';
                } else {
                    document.title = post.title + " - Wyzer Blog";
                    const draftBadge = post.isDraft ? '<span class="post-tag post-tag-draft">Local Draft</span>' : "";
                    const parsed = parseMarkdown(post.content);

                    let sidebarHtml = "";
                    if (parsed.sections.length > 0) {
                        const tocItems = parsed.sections.map(function (sec) {
                            const cls = sec.level === 3 ? ' class="toc-sub"' : "";
                            return "<li" + cls + '><a href="#' + escapeHtml(sec.id) + '">' + escapeHtml(sec.text) + "</a></li>";
                        });
                        sidebarHtml +=
                            '<div class="sidebox">' +
                            '<div class="sidebox-header">Synopsis</div>' +
                            '<nav class="sidebox-body synopsis-nav" aria-label="Synopsis">' +
                            '<ul class="side-links">' + tocItems.join("") + "</ul>" +
                            "</nav>" +
                            "</div>";
                    }

                    if (post.sideNotes && post.sideNotes.trim()) {
                        sidebarHtml +=
                            '<div class="sidebox">' +
                            '<div class="sidebox-header">Side Notes</div>' +
                            '<div class="sidebox-body markdown-body side-notes-body">' +
                            renderMarkdown(post.sideNotes) +
                            "</div>" +
                            "</div>";
                    }

                    if (blogSidebar && sidebarHtml) {
                        blogSidebar.style.display = "flex";
                        blogSidebar.innerHTML = sidebarHtml;
                    } else if (blogMain) {
                        blogMain.classList.add("main-layout-single");
                    }

                    blogContainer.innerHTML =
                        '<a href="blog.html" class="blog-back">&larr; All posts</a>' +
                        '<article class="blog-article">' +
                        '<div class="news-item-meta">' +
                        '<span class="post-tag">' + escapeHtml(post.tag || "News") + "</span>" +
                        draftBadge +
                        "<span>" + escapeHtml(post.date || "") + "</span>" +
                        "<span>|</span>" +
                        "<span>" + escapeHtml(post.author || "Wyzer Team") + "</span>" +
                        "</div>" +
                        '<h2 class="article-title">' + escapeHtml(post.title) + "</h2>" +
                        '<div class="markdown-body">' + parsed.html + "</div>" +
                        "</article>";
                }
            } else {
                if (blogMain) blogMain.classList.add("main-layout-single");
                let activeTag = "All";
                let query = "";

                function renderList() {
                    const filtered = allPosts.filter(function (p) {
                        const matchTag = activeTag === "All" || (p.tag || "News") === activeTag;
                        const q = query.toLowerCase();
                        const matchQ = !q ||
                            (p.title || "").toLowerCase().includes(q) ||
                            (p.summary || "").toLowerCase().includes(q);
                        return matchTag && matchQ;
                    });
                    if (filtered.length === 0) {
                        blogContainer.innerHTML = '<p class="section-intro">No matching posts found.</p>';
                    } else {
                        blogContainer.innerHTML = '<div class="news-list">' + filtered.map(renderPostCard).join("") + "</div>";
                    }
                }

                const filterBtns = document.querySelectorAll(".filter-btn");
                filterBtns.forEach(function (btn) {
                    btn.addEventListener("click", function () {
                        activeTag = btn.getAttribute("data-tag");
                        filterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
                        renderList();
                    });
                });

                const searchInput = document.getElementById("blog-search");
                if (searchInput) {
                    searchInput.addEventListener("input", function () {
                        query = searchInput.value.trim();
                        renderList();
                    });
                }

                renderList();
            }
        }
    });

    const titleEl = document.getElementById("post-title");
    if (titleEl) {
        const slugEl = document.getElementById("post-slug");
        const dateEl = document.getElementById("post-date");
        const tagEl = document.getElementById("post-tag");
        const authorEl = document.getElementById("post-author");
        const summaryEl = document.getElementById("post-summary");
        const contentEl = document.getElementById("post-content");
        const sideNotesEl = document.getElementById("post-sidenotes");

        const prevTitle = document.getElementById("preview-title");
        const prevMeta = document.getElementById("preview-meta");
        const prevSummary = document.getElementById("preview-summary");
        const prevBody = document.getElementById("preview-body");
        const prevSideNotes = document.getElementById("preview-sidenotes");
        const feedbackEl = document.getElementById("writer-feedback");

        let slugTouched = false;
        dateEl.value = new Date().toISOString().slice(0, 10);

        const existingDrafts = getDrafts();
        if (existingDrafts.length > 0) {
            const d = existingDrafts[0];
            titleEl.value = d.title || "";
            slugEl.value = d.slug || "";
            dateEl.value = d.date || dateEl.value;
            tagEl.value = d.tag || "News";
            authorEl.value = d.author || "Wyzer Team";
            summaryEl.value = d.summary || "";
            contentEl.value = d.content || "";
            if (sideNotesEl) sideNotesEl.value = d.sideNotes || "";
            slugTouched = Boolean(d.slug);
        }

        function toSlug(val) {
            return val.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        }

        function currentPost() {
            const title = titleEl.value.trim() || "Untitled Post";
            const postObj = {
                slug: slugEl.value.trim() || toSlug(title) || "untitled-post",
                title: title,
                date: dateEl.value || new Date().toISOString().slice(0, 10),
                tag: tagEl.value || "News",
                author: authorEl.value.trim() || "Wyzer Team",
                summary: summaryEl.value.trim(),
                content: contentEl.value
            };
            if (sideNotesEl && sideNotesEl.value.trim()) {
                postObj.sideNotes = sideNotesEl.value.trim();
            }
            return postObj;
        }

        function updatePreview() {
            const p = currentPost();
            prevTitle.textContent = p.title;
            prevMeta.textContent = p.tag + " | " + p.date + " | " + p.author;
            prevSummary.textContent = p.summary;
            prevBody.innerHTML = renderMarkdown(p.content || "*Start writing to see live preview...*");
            if (prevSideNotes) {
                if (p.sideNotes) {
                    prevSideNotes.style.display = "block";
                    prevSideNotes.innerHTML =
                        "<h3>Side Notes</h3>" +
                        '<div class="markdown-body">' + renderMarkdown(p.sideNotes) + "</div>";
                } else {
                    prevSideNotes.style.display = "none";
                    prevSideNotes.innerHTML = "";
                }
            }
        }

        function notify(msg) {
            feedbackEl.textContent = msg;
            setTimeout(function () {
                if (feedbackEl.textContent === msg) feedbackEl.textContent = "";
            }, 3000);
        }

        titleEl.addEventListener("input", function () {
            if (!slugTouched) slugEl.value = toSlug(titleEl.value);
            updatePreview();
        });
        slugEl.addEventListener("input", function () {
            slugTouched = true;
            updatePreview();
        });
        [dateEl, tagEl, authorEl, summaryEl, contentEl, sideNotesEl].forEach(function (el) {
            if (el) el.addEventListener("input", updatePreview);
        });

        const snippets = {
            h2: "\n## Heading\n",
            h3: "\n### Subheading\n",
            bold: "**bold text**",
            italic: "*italic text*",
            code: "`code`",
            codeblock: "\n```\n// code here\n```\n",
            list: "\n- Item one\n- Item two\n",
            link: "[link text](https://example.com)",
            image: '\n![alt text](posts/assets/image.png "Optional caption")\n',
            citation: "[^1]\n\n[^1]: Author or Source Title, https://example.com",
            sidenote: "\n^note: **Word**: meaning or quick aside.\n"
        };
        document.querySelectorAll(".md-toolbar button[data-md]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                const key = btn.getAttribute("data-md");
                const snippet = snippets[key] || "";
                const start = contentEl.selectionStart || 0;
                const end = contentEl.selectionEnd || 0;
                const val = contentEl.value;
                contentEl.value = val.slice(0, start) + snippet + val.slice(end);
                contentEl.focus();
                updatePreview();
            });
        });

        const uploadBtn = document.getElementById("btn-upload-image");
        const uploadInput = document.getElementById("image-upload-input");
        if (uploadBtn && uploadInput) {
            uploadBtn.addEventListener("click", function () {
                uploadInput.click();
            });
            uploadInput.addEventListener("change", function () {
                const file = uploadInput.files && uploadInput.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = async function () {
                    const dataUrl = reader.result;
                    let imgPath = "posts/assets/" + file.name;
                    if (window.location.protocol.startsWith("http")) {
                        try {
                            const res = await fetch("/api/upload", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ filename: file.name, dataUrl: dataUrl })
                            });
                            if (res.ok) {
                                const data = await res.json();
                                imgPath = data.path;
                                notify("Uploaded image to " + imgPath);
                            }
                        } catch (_) {}
                    }
                    const snippet = "\n![" + file.name + "](" + imgPath + ")\n";
                    const start = contentEl.selectionStart || 0;
                    const end = contentEl.selectionEnd || 0;
                    contentEl.value = contentEl.value.slice(0, start) + snippet + contentEl.value.slice(end);
                    updatePreview();
                    uploadInput.value = "";
                };
                reader.readAsDataURL(file);
            });
        }

        document.getElementById("btn-save-local").addEventListener("click", function () {
            const p = currentPost();
            localStorage.setItem(DRAFT_KEY, JSON.stringify([p]));
            notify("Saved locally. Visible on Home and News & Blog in this browser.");
        });

        function buildMarkdownFile(p) {
            const lines = [
                "---",
                "title: " + p.title,
                "date: " + p.date,
                "tag: " + p.tag,
                "author: " + p.author,
                "summary: " + p.summary,
                "---",
                "",
                p.content.trim()
            ];
            if (p.sideNotes) {
                lines.push("", "<!-- sidenotes -->", "", p.sideNotes.trim());
            }
            lines.push("");
            return lines.join("\n");
        }

        document.getElementById("btn-copy-entry").addEventListener("click", function () {
            const mdText = buildMarkdownFile(currentPost());
            if (navigator.clipboard) {
                navigator.clipboard.writeText(mdText).then(function () {
                    notify("Copied Markdown file to clipboard.");
                });
            }
        });

        document.getElementById("btn-download-posts").addEventListener("click", function () {
            const p = currentPost();
            const mdText = buildMarkdownFile(p);
            const blob = new Blob([mdText], { type: "text/markdown" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = p.slug + ".md";
            a.click();
            URL.revokeObjectURL(url);
            notify("Downloaded " + p.slug + ".md.");
        });

        const publishBtn = document.getElementById("btn-publish-post");
        if (publishBtn) {
            publishBtn.addEventListener("click", async function () {
                const p = currentPost();
                const mdText = buildMarkdownFile(p);

                if (window.location.protocol.startsWith("http")) {
                    try {
                        const res = await fetch("/api/publish", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ slug: p.slug, markdown: mdText })
                        });
                        if (res.ok) {
                            const data = await res.json();
                            localStorage.removeItem(DRAFT_KEY);
                            notify("Posted to " + data.path + " and updated posts index.");
                            refreshManageList();
                            return;
                        }
                    } catch (_) {}
                }

                if (window.showDirectoryPicker) {
                    try {
                        const dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
                        const fileHandle = await dirHandle.getFileHandle(p.slug + ".md", { create: true });
                        const writable = await fileHandle.createWritable();
                        await writable.write(mdText);
                        await writable.close();
                        localStorage.removeItem(DRAFT_KEY);
                        notify("Saved " + p.slug + ".md into selected folder.");
                        return;
                    } catch (err) {
                        if (err && err.name === "AbortError") return;
                    }
                }

                document.getElementById("btn-download-posts").click();
                notify("Run 'python3 dev.py' for 1-click direct saving to posts/.");
            });
        }

        document.getElementById("btn-clear-draft").addEventListener("click", function () {
            localStorage.removeItem(DRAFT_KEY);
            titleEl.value = "";
            slugEl.value = "";
            summaryEl.value = "";
            contentEl.value = "";
            if (sideNotesEl) sideNotesEl.value = "";
            slugTouched = false;
            updatePreview();
            notify("Local draft cleared.");
        });

        async function refreshManageList() {
            const listEl = document.getElementById("manage-posts-list");
            if (!listEl) return;
            const posts = await loadAllPosts();
            if (posts.length === 0) {
                listEl.innerHTML = '<p class="section-intro" style="margin:0;">No posts found.</p>';
                return;
            }
            listEl.innerHTML = posts.map(function (p) {
                const draftTag = p.isDraft ? ' <span class="post-tag post-tag-draft">Local Draft</span>' : "";
                return (
                    '<div class="manage-post-row">' +
                    '<div class="manage-post-info">' +
                    '<span class="post-tag">' + escapeHtml(p.tag || "News") + "</span>" +
                    draftTag +
                    "<strong>" + escapeHtml(p.title) + "</strong>" +
                    '<span class="side-post-date">' + escapeHtml(p.date || "") + "</span>" +
                    "<code>posts/" + escapeHtml(p.slug) + ".md</code>" +
                    "</div>" +
                    '<div class="manage-post-actions">' +
                    '<button type="button" class="btn btn-secondary btn-sm btn-edit-post" data-slug="' + escapeHtml(p.slug) + '">Edit</button>' +
                    '<button type="button" class="btn-danger-sm btn-delete-post" data-slug="' + escapeHtml(p.slug) + '" data-draft="' + (p.isDraft ? "1" : "0") + '">Delete</button>' +
                    "</div>" +
                    "</div>"
                );
            }).join("");

            listEl.querySelectorAll(".btn-edit-post").forEach(function (btn) {
                btn.addEventListener("click", function () {
                    const target = posts.find(function (p) { return p.slug === btn.getAttribute("data-slug"); });
                    if (!target) return;
                    titleEl.value = target.title || "";
                    slugEl.value = target.slug || "";
                    dateEl.value = target.date || dateEl.value;
                    tagEl.value = target.tag || "News";
                    authorEl.value = target.author || "Wyzer Team";
                    summaryEl.value = target.summary || "";
                    contentEl.value = target.content || "";
                    slugTouched = true;
                    updatePreview();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    notify("Loaded " + target.slug + ".md into editor.");
                });
            });

            listEl.querySelectorAll(".btn-delete-post").forEach(function (btn) {
                btn.addEventListener("click", async function () {
                    const slug = btn.getAttribute("data-slug");
                    const isDraft = btn.getAttribute("data-draft") === "1";
                    if (!confirm("Delete post '" + slug + "'?")) return;

                    if (isDraft) {
                        const filtered = getDrafts().filter(function (d) { return d.slug !== slug; });
                        localStorage.setItem(DRAFT_KEY, JSON.stringify(filtered));
                        notify("Removed local draft '" + slug + "'.");
                        refreshManageList();
                        return;
                    }

                    if (window.location.protocol.startsWith("http")) {
                        try {
                            const res = await fetch("/api/delete", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ slug: slug })
                            });
                            if (res.ok) {
                                notify("Deleted posts/" + slug + ".md and updated index.");
                                refreshManageList();
                                return;
                            }
                        } catch (_) {}
                    }

                    if (window.showDirectoryPicker) {
                        try {
                            const dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
                            await dirHandle.removeEntry(slug + ".md");
                            notify("Deleted " + slug + ".md from selected folder.");
                            refreshManageList();
                            return;
                        } catch (err) {
                            if (err && err.name === "AbortError") return;
                        }
                    }

                    notify("Run 'python3 dev.py' for 1-click delete, or remove posts/" + slug + ".md manually.");
                });
            });
        }

        updatePreview();
        refreshManageList();
    }
})();
