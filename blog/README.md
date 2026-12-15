# Blog

One article = one Markdown file in `posts/`, named `<slug>.fr.md` or `<slug>.en.md`.
A translation uses the same slug: the page then follows the FR/EN switch. An article in a single
language is shown in both, with a small "in French" / "en anglais" note.

```markdown
---
title: Un tirage au sort que chacun peut vérifier
date: 2026-12-15
summary: One or two sentences, shown in the lists, the RSS feed and search results.
tags: OnlyCase, sécurité
draft: true
---

Text in Markdown: ## headings, lists, > quotes, ```code```, `code`, **bold**, *italic*, [links](url), ![images](../img/x.webp).
```

Then, from the repository root:

```bash
python3 blog/build.py --drafts   # read drafts locally (python3 -m http.server, then /blog/)
python3 blog/build.py            # before committing: drafts left out, nothing of them published
```

The build writes `blog/index.html`, one page per article, `blog/feed.xml` (RSS) and the three latest
articles on the home page, between the `<!-- blog:... -->` markers of `index.html`. While no article is
published, the home page shows no blog section and no link. Never commit a `--drafts` build.

Images go in `img/` (webp, about 1280 px wide), linked as `../img/name.webp`.

## Ideas

Drawn from the projects on the site; each one is a story with a problem, a choice and what it taught.

- **Bori, from a TypeScript backend to Rust microservices**: why rebuild, what was split, what it cost.
- **Zero-downtime releases with blue/green on a single VPS**: nginx, health checks, rolling back.
- **Backing up a database every night, and actually restoring it**: an untested backup is not a backup.
- **trust, a language that writes Rust backends**: why write a compiler for your own needs.
- **Workshops where teenagers install nothing**: code in the browser, the app runs on their phone.
- **Teaching a computer to recognise images, with 15-year-olds**: explaining AI without the jargon.
- **AI as a first reviewer for student defences**: what it does well, and what stays human.
- **Spotting students who are dropping out, early**: weak signals, relative thresholds.
- **A Grover search database on real IBM quantum processors**: the master's dissertation, made readable.
- **Hannah: translating text into sign language**: the Rust translation service of the final-year project.
- **TacOS: writing a kernel to teach how one works**.
- **From software engineer to Lead Backend at Mazoku**: what changes when you go from writing code to deciding what gets written.
