(function () {
    const sidebarEl = document.getElementById("docs-sidebar");
    const backdropEl = document.getElementById("docs-backdrop");
    const contentEl = document.getElementById("docs-content");
    const kickerEl = document.getElementById("docs-chapter-kicker");
    const titleEl = document.getElementById("docs-chapter-title");
    const edgePrevEl = document.getElementById("docs-edge-prev");
    const edgeNextEl = document.getElementById("docs-edge-next");
    const pagerEl = document.getElementById("docs-pager");
    const searchInput = document.getElementById("docs-search");
    const searchResults = document.getElementById("docs-search-results");
    const shellEl = document.querySelector(".docs-shell");
    const toggleBtn = document.getElementById("docs-sidebar-toggle");

    if (!sidebarEl || !contentEl) return;

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function renderInline(text) {
        let out = escapeHtml(text);
        out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
        out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
            const ext = url.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
            return '<a href="' + url + '"' + ext + ">" + label + "</a>";
        });
        out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
        return out;
    }

    function slugify(text, seen) {
        let base = text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
        let id = base;
        let i = 2;
        while (seen[id]) {
            id = base + "-" + i;
            i++;
        }
        seen[id] = true;
        return id;
    }

    function highlightCode(code, lang) {
        const keywords = /^(use|fn|let|var|const|comptime|mut|if|else|while|for|in|return|match|struct|enum|pub|import|export|true|false|null|self|as|break|continue|loop|type|impl|trait|mod)$/;
        const types = /^([ui](8|16|32|64|128|size)|f32|f64|bool|str|char|void|Result|Option|Self)$/;
        const src = String(code || "");
        const isShell = /^(bash|sh|zsh|shell|py|python)$/i.test(lang || "");
        let out = "";
        let i = 0;

        while (i < src.length) {
            if (src[i] === "/" && src[i + 1] === "/") {
                let end = src.indexOf("\n", i);
                if (end === -1) end = src.length;
                out += '<span class="tok-cmt">' + escapeHtml(src.slice(i, end)) + "</span>";
                i = end;
            } else if (src[i] === "/" && src[i + 1] === "*") {
                let end = src.indexOf("*/", i + 2);
                end = end === -1 ? src.length : end + 2;
                out += '<span class="tok-cmt">' + escapeHtml(src.slice(i, end)) + "</span>";
                i = end;
            } else if (isShell && src[i] === "#") {
                let end = src.indexOf("\n", i);
                if (end === -1) end = src.length;
                out += '<span class="tok-cmt">' + escapeHtml(src.slice(i, end)) + "</span>";
                i = end;
            } else if (src[i] === '"' || src[i] === "'") {
                const quote = src[i];
                let j = i + 1;
                while (j < src.length && src[j] !== quote) {
                    if (src[j] === "\\") j++;
                    j++;
                }
                if (j < src.length) j++;
                out += '<span class="tok-str">' + escapeHtml(src.slice(i, j)) + "</span>";
                i = j;
            } else if (/[0-9]/.test(src[i]) && (i === 0 || !/[a-zA-Z0-9_]/.test(src[i - 1]))) {
                let j = i;
                while (j < src.length && /[0-9a-fA-FxXbBoO_.uUiIfF]/.test(src[j])) j++;
                out += '<span class="tok-num">' + escapeHtml(src.slice(i, j)) + "</span>";
                i = j;
            } else if (/[a-zA-Z_]/.test(src[i])) {
                let j = i;
                while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j++;
                const word = src.slice(i, j);
                let k = j;
                while (k < src.length && src[k] === " ") k++;
                if (keywords.test(word)) {
                    out += '<span class="tok-kw">' + escapeHtml(word) + "</span>";
                } else if (types.test(word) || /^[A-Z][a-zA-Z0-9_]*$/.test(word)) {
                    out += '<span class="tok-ty">' + escapeHtml(word) + "</span>";
                } else if (src[k] === "(") {
                    out += '<span class="tok-fn">' + escapeHtml(word) + "</span>";
                } else {
                    out += escapeHtml(word);
                }
                i = j;
            } else {
                out += escapeHtml(src[i]);
                i++;
            }
        }
        return out;
    }

    function parseDocsMarkdown(md, chapterNum) {
        const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
        const html = [];
        const toc = [];
        const seen = {};
        let inCode = false;
        let codeLang = "";
        let codeLines = [];
        let inList = false;
        let h2Count = 0;
        let h3Count = 0;
        let i = 0;

        function closeList() {
            if (inList) {
                html.push("</ul>");
                inList = false;
            }
        }

        while (i < lines.length) {
            const line = lines[i];
            if (line.trim().startsWith("```")) {
                closeList();
                if (!inCode) {
                    inCode = true;
                    codeLang = line.trim().slice(3).trim();
                    codeLines = [];
                } else {
                    html.push(
                        '<div class="docs-code-wrap">' +
                        '<button type="button" class="docs-code-copy">Copy</button>' +
                        "<pre><code>" + highlightCode(codeLines.join("\n"), codeLang) + "</code></pre>" +
                        "</div>"
                    );
                    inCode = false;
                    codeLang = "";
                }
                i++;
                continue;
            }
            if (inCode) {
                codeLines.push(line);
                i++;
                continue;
            }

            const trimmed = line.trim();
            if (!trimmed) {
                closeList();
                i++;
                continue;
            }

            if (trimmed.startsWith("> [!")) {
                closeList();
                const m = trimmed.match(/^>\s*\[!([A-Z]+)\]/);
                const label = m ? m[1] : "NOTE";
                const body = [];
                i++;
                while (i < lines.length && lines[i].trim().startsWith(">")) {
                    body.push(lines[i].trim().replace(/^>\s?/, ""));
                    i++;
                }
                html.push(
                    '<div class="docs-callout">' +
                    '<div class="docs-callout-title">' + escapeHtml(label) + "</div>" +
                    "<p>" + renderInline(body.join(" ")) + "</p>" +
                    "</div>"
                );
                continue;
            }

            if (trimmed.startsWith("|") && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
                closeList();
                const parseRow = function (r) {
                    return r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) {
                        return c.trim();
                    });
                };
                const headers = parseRow(trimmed);
                i += 2;
                const rows = [];
                while (i < lines.length && lines[i].trim().startsWith("|")) {
                    rows.push(parseRow(lines[i]));
                    i++;
                }
                const ths = headers.map(function (h) { return "<th>" + renderInline(h) + "</th>"; }).join("");
                const trs = rows.map(function (r) {
                    return "<tr>" + r.map(function (c) { return "<td>" + renderInline(c) + "</td>"; }).join("") + "</tr>";
                }).join("");
                html.push('<div class="docs-table-wrap"><table class="docs-table"><thead><tr>' + ths + "</tr></thead><tbody>" + trs + "</tbody></table></div>");
                continue;
            }

            if (trimmed === "---") {
                closeList();
                html.push("<hr>");
            } else if (trimmed.startsWith("### ")) {
                closeList();
                const text = trimmed.slice(4);
                const id = slugify(text, seen);
                h3Count++;
                const secNum = chapterNum ? chapterNum + "." + (h2Count || 1) + "." + h3Count : "";
                const numSpan = secNum ? '<span class="docs-sec-num">' + secNum + "</span>" : "";
                toc.push({ level: 3, id: id, text: text, num: secNum });
                html.push('<h3 id="' + id + '"><span>' + renderInline(text) + '<a class="docs-heading-anchor" href="#' + id + '">#</a></span>' + numSpan + "</h3>");
            } else if (trimmed.startsWith("## ")) {
                closeList();
                const text = trimmed.slice(3);
                const id = slugify(text, seen);
                h2Count++;
                h3Count = 0;
                const secNum = chapterNum ? chapterNum + "." + h2Count : "";
                const numSpan = secNum ? '<span class="docs-sec-num">' + secNum + "</span>" : "";
                toc.push({ level: 2, id: id, text: text, num: secNum });
                html.push('<h2 id="' + id + '"><span>' + renderInline(text) + '<a class="docs-heading-anchor" href="#' + id + '">#</a></span>' + numSpan + "</h2>");
            } else if (trimmed.startsWith("# ")) {
                closeList();
            } else if (trimmed.startsWith("> ")) {
                closeList();
                const quoteLines = [];
                while (i < lines.length && lines[i].trim().startsWith("> ")) {
                    quoteLines.push(lines[i].trim().slice(2));
                    i++;
                }
                if (html.length === 0) {
                    let cite = "";
                    const lastLine = quoteLines[quoteLines.length - 1] || "";
                    if (quoteLines.length > 1 && /^(--|—)\s*/.test(lastLine)) {
                        cite = "<cite>" + renderInline(lastLine.replace(/^(--|—)\s*/, "")) + "</cite>";
                        quoteLines.pop();
                    }
                    html.push('<blockquote class="book-epigraph">' + renderInline(quoteLines.join(" ")) + cite + "</blockquote>");
                } else {
                    html.push("<blockquote>" + renderInline(quoteLines.join(" ")) + "</blockquote>");
                }
                continue;
            } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                if (!inList) {
                    html.push("<ul>");
                    inList = true;
                }
                html.push("<li>" + renderInline(trimmed.slice(2)) + "</li>");
            } else if (trimmed.startsWith("^note:")) {
                closeList();
                const noteHtml = '<aside class="sidenote">' + renderInline(trimmed.slice(6).trim()) + "</aside>";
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
                html.push("<p>" + renderInline(trimmed) + "</p>");
            }
            i++;
        }
        closeList();
        return { html: html.join("\n"), toc: toc };
    }

    async function loadDocsData() {
        try {
            const res = await fetch("docs/chapters.json", { cache: "no-store" });
            if (res.ok) {
                const chapters = await res.json();
                const files = {};
                await Promise.all(chapters.map(async function (ch) {
                    const r = await fetch("docs/" + encodeURIComponent(ch.slug) + ".md", { cache: "no-store" });
                    if (r.ok) files[ch.slug] = await r.text();
                }));
                return { chapters: chapters, files: files };
            }
        } catch (_) {}
        if (window.WYZER_DOCS_BUNDLE && Array.isArray(window.WYZER_DOCS_BUNDLE.chapters)) {
            return window.WYZER_DOCS_BUNDLE;
        }
        return { chapters: [], files: {} };
    }

    const SIDEBAR_KEY = "wyzer-docs-sidebar-hidden";

    function applySidebarState(hidden) {
        if (!shellEl) return;
        shellEl.classList.toggle("sidebar-collapsed", hidden);
    }

    const savedHidden = localStorage.getItem(SIDEBAR_KEY) === "1";
    const mobileDefault = window.innerWidth <= 820;
    applySidebarState(savedHidden || mobileDefault);

    if (toggleBtn && shellEl) {
        toggleBtn.addEventListener("click", function () {
            const nextHidden = !shellEl.classList.contains("sidebar-collapsed");
            applySidebarState(nextHidden);
            localStorage.setItem(SIDEBAR_KEY, nextHidden ? "1" : "0");
        });
    }

    loadDocsData().then(function (data) {
        const chapters = data.chapters || [];
        const files = data.files || {};
        if (chapters.length === 0) {
            contentEl.innerHTML = "<p>No documentation chapters found.</p>";
            return;
        }

        function renderSidebar(activeSlug, tocItems) {
            const groups = [];
            const groupMap = {};
            chapters.forEach(function (ch) {
                const sec = ch.section || "Documentation";
                if (!groupMap[sec]) {
                    groupMap[sec] = { name: sec, items: [] };
                    groups.push(groupMap[sec]);
                }
                groupMap[sec].items.push(ch);
            });

            sidebarEl.innerHTML =
                '<div class="docs-sidebar-brand">The Wyzer Book</div>' +
                groups.map(function (g) {
                const lis = g.items.map(function (ch) {
                    const isActive = ch.slug === activeSlug;
                    const cls = isActive ? "docs-nav-link active" : "docs-nav-link";
                    let subHtml = "";
                    if (isActive && tocItems && tocItems.length > 0) {
                        const subLis = tocItems.map(function (item) {
                            const subCls = item.level === 3 ? ' class="toc-sub"' : "";
                            return "<li" + subCls + '><a href="#' + escapeHtml(item.id) + '"><span>' + escapeHtml(item.text) + '</span><span class="docs-nav-num">' + escapeHtml(item.num || "") + "</span></a></li>";
                        }).join("");
                        subHtml = '<ul class="docs-sub-list">' + subLis + "</ul>";
                    }
                    return (
                        '<li><a class="' + cls + '" href="docs.html?p=' + encodeURIComponent(ch.slug) + '">' +
                        "<span>" + escapeHtml(ch.title) + "</span>" +
                        '<span class="docs-nav-num">' + escapeHtml((ch.number || "").replace(/\.$/, "")) + "</span>" +
                        "</a>" + subHtml + "</li>"
                    );
                }).join("");
                return (
                    '<div class="docs-nav-section">' +
                    '<div class="docs-nav-section-title">' + escapeHtml(g.name) + "</div>" +
                    '<ul class="docs-nav-list">' + lis + "</ul>" +
                    "</div>"
                );
            }).join("");
        }

        function renderChapter(slug) {
            const idx = chapters.findIndex(function (c) { return c.slug === slug; });
            const activeIdx = idx === -1 ? 0 : idx;
            const ch = chapters[activeIdx];
            const raw = files[ch.slug] || "";
            const chNum = (ch.number || "").replace(/\.$/, "");
            const parsed = parseDocsMarkdown(raw, chNum);

            document.title = ch.title + " - The Wyzer Book";
            renderSidebar(ch.slug, parsed.toc);

            if (kickerEl) {
                if (chNum) {
                    kickerEl.textContent = chNum.padStart(2, "0");
                    kickerEl.style.display = "";
                } else {
                    kickerEl.textContent = "";
                    kickerEl.style.display = "none";
                }
            }
            if (titleEl) {
                titleEl.textContent = ch.title;
            }

            contentEl.innerHTML = parsed.html;
            const firstPara = contentEl.querySelector(":scope > p, :scope > .prose-row > p");
            if (firstPara && !chNum) {
                firstPara.classList.add("book-dropcap");
            }

            contentEl.querySelectorAll(".docs-code-copy").forEach(function (btn) {
                btn.addEventListener("click", function () {
                    const code = btn.nextElementSibling ? btn.nextElementSibling.textContent : "";
                    if (navigator.clipboard) {
                        navigator.clipboard.writeText(code).then(function () {
                            btn.textContent = "Copied";
                            setTimeout(function () { btn.textContent = "Copy"; }, 1400);
                        });
                    }
                });
            });

            if (edgePrevEl) {
                if (activeIdx > 0) {
                    const prev = chapters[activeIdx - 1];
                    edgePrevEl.href = "docs.html?p=" + encodeURIComponent(prev.slug);
                    edgePrevEl.title = prev.number + " " + prev.title;
                    edgePrevEl.hidden = false;
                } else {
                    edgePrevEl.hidden = true;
                }
            }
            if (edgeNextEl) {
                if (activeIdx < chapters.length - 1) {
                    const next = chapters[activeIdx + 1];
                    edgeNextEl.href = "docs.html?p=" + encodeURIComponent(next.slug);
                    edgeNextEl.title = next.number + " " + next.title;
                    edgeNextEl.hidden = false;
                } else {
                    edgeNextEl.hidden = true;
                }
            }

            document.addEventListener("keydown", function onKey(e) {
                if (document.activeElement === searchInput || e.metaKey || e.ctrlKey || e.altKey) return;
                if (e.key === "ArrowLeft" && activeIdx > 0) {
                    document.removeEventListener("keydown", onKey);
                    location.href = "docs.html?p=" + encodeURIComponent(chapters[activeIdx - 1].slug);
                } else if (e.key === "ArrowRight" && activeIdx < chapters.length - 1) {
                    document.removeEventListener("keydown", onKey);
                    location.href = "docs.html?p=" + encodeURIComponent(chapters[activeIdx + 1].slug);
                }
            });
        }

        if (searchInput && searchResults) {
            document.addEventListener("keydown", function (e) {
                if (e.key === "/" && document.activeElement !== searchInput && !e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    searchInput.focus();
                } else if (e.key === "Escape") {
                    searchResults.hidden = true;
                    searchInput.blur();
                }
            });

            searchInput.addEventListener("input", function () {
                const q = searchInput.value.trim().toLowerCase();
                if (!q) {
                    searchResults.hidden = true;
                    searchResults.innerHTML = "";
                    return;
                }
                const hits = [];
                chapters.forEach(function (ch) {
                    const text = files[ch.slug] || "";
                    const idx = text.toLowerCase().indexOf(q);
                    if (ch.title.toLowerCase().includes(q) || idx !== -1) {
                        let snippet = "";
                        if (idx !== -1) {
                            const start = Math.max(0, idx - 35);
                            const end = Math.min(text.length, idx + 85);
                            snippet = text.slice(start, end).replace(/[#*`>\n]+/g, " ").trim();
                        }
                        hits.push({ ch: ch, snippet: snippet });
                    }
                });
                if (hits.length === 0) {
                    searchResults.innerHTML = '<div class="docs-search-item"><div class="docs-search-item-snippet">No matching sections.</div></div>';
                } else {
                    searchResults.innerHTML = hits.map(function (h) {
                        return (
                            '<a class="docs-search-item" href="docs.html?p=' + encodeURIComponent(h.ch.slug) + '">' +
                            '<div class="docs-search-item-title">' + escapeHtml(h.ch.number + " " + h.ch.title) + "</div>" +
                            (h.snippet ? '<div class="docs-search-item-snippet">...' + escapeHtml(h.snippet) + "...</div>" : "") +
                            "</a>"
                        );
                    }).join("");
                }
                searchResults.hidden = false;
            });
        }

        const params = new URLSearchParams(window.location.search);
        renderChapter(params.get("p") || chapters[0].slug);
    });
})();
