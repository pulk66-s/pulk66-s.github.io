#!/usr/bin/env python3
"""Build the blog: Markdown articles in blog/posts/ become static pages.

    python3 blog/build.py            # what gets published
    python3 blog/build.py --drafts   # also drafts, to read them locally (do not commit that output)

Writes blog/index.html, blog/<slug>.html, blog/feed.xml, and the latest articles on the home page
(between the <!-- blog:... --> markers of index.html). Python standard library only.
"""
import datetime, html, re, sys
from email.utils import format_datetime
from pathlib import Path

SITE = "https://pulk66-s.github.io"
BLOG = Path(__file__).resolve().parent
ROOT = BLOG.parent
POSTS = BLOG / "posts"
LATEST = 3  # articles shown on the home page
UI = {  # (fr, en)
    "blog": ("Blog", "Blog"),
    "intro": ("Ce que j'apprends en construisant, en mettant en ligne et en formant.",
              "What I learn building, shipping and teaching."),
    "home": ("Retour à l'accueil", "Back to the home page"),
    "all": ("Tous les articles", "All articles"),
    "back": ("Tous les articles", "All articles"),
    "min": ("min de lecture", "min read"),
    "only_fr": ("", "in French"),
    "only_en": ("en anglais", ""),
    "none": ("Les premiers articles arrivent bientôt.", "The first articles are coming soon."),
    "feed": ("Flux RSS", "RSS feed"),
    "draft": ("BROUILLON, non publié", "DRAFT, not published"),
}
MONTHS = {"fr": "janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.".split(),
          "en": "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()}


def both(key, tag="span"):
    fr, en = UI[key]
    return "".join(f'<{tag} lang="{l}">{t}</{tag}>' for l, t in (("fr", fr), ("en", en)) if t)


def day(d, lang):
    return f"{d.day} {MONTHS[lang][d.month - 1]} {d.year}" if lang == "fr" else f"{MONTHS[lang][d.month - 1]} {d.day}, {d.year}"


# ---- Markdown, the subset an article needs: headings, paragraphs, lists, quotes, code, images, links.
def inline(text):
    parts = re.split(r"(`[^`]+`)", text)
    out = []
    for p in parts:
        if p.startswith("`") and p.endswith("`") and len(p) > 1:
            out.append(f"<code>{html.escape(p[1:-1], quote=False)}</code>")
            continue
        p = html.escape(p, quote=False)
        p = re.sub(r"!\[([^\]]*)\]\(([^)\s]+)\)", lambda m: f'<img src="{m[2]}" alt="{m[1]}" loading="lazy">', p)
        p = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", r'<a href="\2">\1</a>', p)
        p = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", p)
        p = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", p)
        p = re.sub(r"(?<!\w)_(?!\s)(.+?)(?<!\s)_(?!\w)", r"<em>\1</em>", p)
        out.append(p)
    return "".join(out)


def markdown(src):
    lines, out, i = src.splitlines(), [], 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
        elif line.startswith("```"):
            lang, code = line[3:].strip(), []
            i += 1
            while i < len(lines) and not lines[i].startswith("```"):
                code.append(lines[i]); i += 1
            i += 1
            cls = f' class="language-{html.escape(lang)}"' if lang else ""
            out.append(f"<pre><code{cls}>{html.escape(chr(10).join(code), quote=False)}</code></pre>")
        elif m := re.match(r"(#{2,4})\s+(.*)", line):
            n = len(m[1])
            ident = re.sub(r"[^\w]+", "-", m[2].lower()).strip("-")
            out.append(f'<h{n} id="{ident}">{inline(m[2])}</h{n}>'); i += 1
        elif re.match(r"^(-{3,}|\*{3,})\s*$", line):
            out.append("<hr>"); i += 1
        elif line.startswith(">"):
            quote = []
            while i < len(lines) and lines[i].startswith(">"):
                quote.append(lines[i][1:].lstrip()); i += 1
            out.append(f"<blockquote>{markdown(chr(10).join(quote))}</blockquote>")
        elif re.match(r"^\s*([-*]|\d+\.)\s+", line):
            ordered = bool(re.match(r"^\s*\d+\.", line))
            items = []
            while i < len(lines) and lines[i].strip():
                if m := re.match(r"^\s*([-*]|\d+\.)\s+(.*)", lines[i]):
                    items.append(m[2])
                else:
                    items[-1] += " " + lines[i].strip()
                i += 1
            tag = "ol" if ordered else "ul"
            out.append(f"<{tag}>" + "".join(f"<li>{inline(t)}</li>" for t in items) + f"</{tag}>")
        elif line.startswith("<"):  # raw HTML block, kept as written
            block = []
            while i < len(lines) and lines[i].strip():
                block.append(lines[i]); i += 1
            out.append("\n".join(block))
        else:
            para = []
            while i < len(lines) and lines[i].strip() and not re.match(r"^(```|#{2,4}\s|>|\s*([-*]|\d+\.)\s)", lines[i]):
                para.append(lines[i].strip()); i += 1
            out.append(f"<p>{inline(' '.join(para))}</p>")
    return "\n".join(out)


# ---- Articles: posts/<slug>.fr.md and/or posts/<slug>.en.md, the same slug for a translation.
class Version:
    def __init__(self, path):
        text = path.read_text(encoding="utf-8")
        m = re.match(r"---\n(.*?)\n---\n(.*)", text, re.S)
        if not m:
            sys.exit(f"{path.name}: front matter missing (--- ... ---)")
        meta = dict(re.match(r"(\w+):\s*(.*)", l).groups() for l in m[1].splitlines() if l.strip())
        for key in ("title", "date", "summary"):
            if not meta.get(key):
                sys.exit(f"{path.name}: '{key}' is missing")
        self.lang = path.suffixes[-2].lstrip(".")
        if self.lang not in ("fr", "en"):
            sys.exit(f"{path.name}: name it <slug>.fr.md or <slug>.en.md")
        self.title, self.summary = meta["title"], meta["summary"]
        self.date = datetime.date.fromisoformat(meta["date"])
        self.tags = [t.strip() for t in meta.get("tags", "").split(",") if t.strip()]
        self.draft = meta.get("draft", "false").lower() == "true"
        self.body = markdown(m[2])
        self.minutes = max(1, round(len(re.sub(r"<[^>]+>", " ", self.body).split()) / 220))


def articles(drafts):
    found = {}
    for path in sorted(POSTS.glob("*.md")):
        v = Version(path)
        if v.draft and not drafts:
            continue
        slug = path.name[: -len(".xx.md")]
        if not re.fullmatch(r"[a-z0-9-]+", slug):
            sys.exit(f"{path.name}: the slug may only use a-z, 0-9 and -")
        found.setdefault(slug, {})[v.lang] = v
    posts = [{"slug": s, "v": v, "date": min(x.date for x in v.values())} for s, v in found.items()]
    return sorted(posts, key=lambda p: (p["date"], p["slug"]), reverse=True)


def per_lang(post, render):
    """Both versions when the article is translated, otherwise the one version, shown in either language."""
    v = post["v"]
    if len(v) == 2:
        return "".join(render(v[l], f' lang="{l}"') for l in ("fr", "en"))
    (only,) = v.values()
    return render(only, "")


def only_note(post):
    v = post["v"]
    return "" if len(v) == 2 else f' <small class="only">{both("only_" + next(iter(v)))}</small>'


def item(post, prefix, heading="h3"):
    def render(v, attr):
        tags = "".join(f"<li>{html.escape(t)}</li>" for t in v.tags)
        draft = f' <mark>{both("draft")}</mark>' if v.draft else ""
        return (f'<div{attr}><p class="when"><time datetime="{v.date}">{day(v.date, v.lang)}</time></p>'
                f'<{heading}><a href="{prefix}{post["slug"]}.html">{html.escape(v.title)}</a>{draft}</{heading}>'
                f'<p>{html.escape(v.summary)}</p>'
                f'<p class="meta"><small>{v.minutes} {UI["min"][0 if v.lang == "fr" else 1]}</small>'
                f'{only_note(post)}</p>{f"<ul class=tags>{tags}</ul>" if tags else ""}</div>')
    return f'<li class="post">{per_lang(post, render)}</li>'


def page(title_fr, title_en, description, body, canonical, prefix="../"):
    return f"""<!doctype html>
<html lang="fr" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title_fr)}</title>
<meta name="description" content="{html.escape(description)}">
<link rel="canonical" href="{SITE}/{canonical}">
<link rel="alternate" type="application/rss+xml" title="Blog, Hugo Marrassé" href="{SITE}/blog/feed.xml">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="{prefix}vendor/pico/pico.amber.min.css">
<link rel="stylesheet" href="{prefix}layout.css">
</head>
<body data-title-fr="{html.escape(title_fr)}" data-title-en="{html.escape(title_en)}">
<main>
{body}
</main>
<script src="{prefix}contact.js"></script>
<script src="{prefix}page.js"></script>
</body>
</html>
"""


def nav(back_href, back_key):
    return (f'<nav><ul><li><a href="{back_href}">{both(back_key)}</a></li></ul>'
            f'<ul><li><a href="feed.xml">{both("feed")}</a></li><li><a href="#" id="lang">English</a></li></ul></nav>')


def blog_index(posts):
    listing = "".join(item(p, "") for p in posts) if posts else f"<li>{both('none', 'p')}</li>"
    body = (f'<section id="blog">{nav("../index.html", "home")}'
            f'<p class="prompt" aria-hidden="true">$ ls blog</p><h1>Blog</h1>'
            f'<p class="lead">{both("intro")}</p><ol class="path posts">{listing}</ol></section>')
    return page("Hugo Marrassé, blog", "Hugo Marrassé, blog",
                "Articles de Hugo Marrassé, développeur backend : construire, mettre en ligne, former.", body, "blog/")


def article_page(post):
    def render(v, attr):
        tags = "".join(f"<li>{html.escape(t)}</li>" for t in v.tags)
        draft = f'<p><mark>{both("draft")}</mark></p>' if v.draft else ""
        return (f'<article class="prose"{attr}><div class="head">{draft}<p class="when"><time datetime="{v.date}">{day(v.date, v.lang)}</time></p>'
                f'<h1>{html.escape(v.title)}</h1><p class="lead">{html.escape(v.summary)}</p>'
                f'<p class="meta"><small>{v.minutes} {UI["min"][0 if v.lang == "fr" else 1]}</small>{only_note(post)}</p>'
                f'{f"<ul class=tags>{tags}</ul>" if tags else ""}</div>{v.body}</article>')
    v = post["v"]
    fr, en = v.get("fr") or v["en"], v.get("en") or v["fr"]
    body = (f'<section>{nav("./", "back")}{per_lang(post, render)}'
            f'<p class="end"><a href="./">{both("back")}</a> · <a href="../index.html#contact">'
            f'<span lang="fr">Me contacter</span><span lang="en">Contact me</span></a></p></section>')
    return page(f"{fr.title}, Hugo Marrassé", f"{en.title}, Hugo Marrassé", fr.summary, body, f"blog/{post['slug']}.html")


def feed(posts):
    entries = []
    for p in posts[:30]:
        for v in p["v"].values():
            when = datetime.datetime.combine(v.date, datetime.time(9), datetime.timezone.utc)
            url = f"{SITE}/blog/{p['slug']}.html"
            entries.append(f"<item><title>{html.escape(v.title)}</title><link>{url}</link>"
                           f'<guid isPermaLink="false">{url}#{v.lang}</guid><pubDate>{format_datetime(when)}</pubDate>'
                           f"<description>{html.escape(v.summary)}</description></item>")
    return ('<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0"><channel>'
            f"<title>Hugo Marrassé, blog</title><link>{SITE}/blog/</link>"
            "<description>Construire, mettre en ligne, former. Building, shipping, teaching.</description>"
            + "".join(entries) + "</channel></rss>\n")


def home(posts):
    """The latest articles on the home page; nothing at all while there is none."""
    index = ROOT / "index.html"
    text = index.read_text(encoding="utf-8")
    section = link = ""
    if posts:
        section = (f'<section id="blog"><p class="prompt" aria-hidden="true">$ ls blog</p><h2>Blog</h2>'
                   f'<ol class="path posts">{"".join(item(p, "blog/") for p in posts[:LATEST])}</ol>'
                   f'<p><a href="blog/">{both("all")} ({len(posts)})</a></p></section>')
        link = '<a href="blog/">Blog</a>'
    for name, content in (("section", section), ("nav", link)):
        text, n = re.subn(rf"<!-- blog:{name} -->.*?<!-- /blog:{name} -->",
                          f"<!-- blog:{name} -->{content}<!-- /blog:{name} -->", text, flags=re.S)
        if n != 1:
            sys.exit(f"index.html: the <!-- blog:{name} --> markers are missing")
    index.write_text(text, encoding="utf-8")


def main():
    drafts = "--drafts" in sys.argv
    posts = articles(drafts)
    for old in BLOG.glob("*.html"):  # an article removed or back to draft disappears
        old.unlink()
    (BLOG / "index.html").write_text(blog_index(posts), encoding="utf-8")
    for p in posts:
        (BLOG / f"{p['slug']}.html").write_text(article_page(p), encoding="utf-8")
    (BLOG / "feed.xml").write_text(feed([p for p in posts if not any(v.draft for v in p["v"].values())]), encoding="utf-8")
    home(posts)
    print(f"{len(posts)} article(s){' (drafts included: do not commit this build)' if drafts else ''}")


if __name__ == "__main__":
    main()
