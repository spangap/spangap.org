# spangap.github.io

The Spangap website, and the flashmon page it serves. Published by
`.github/workflows/pages.yml` — a GitHub Actions deploy, not "deploy from a
branch", because the images have to be copied in at deploy time.

## What the published site is made of

| Path | Comes from | How |
| --- | --- | --- |
| `/`, `/overview/`, … | this repo | Jekyll |
| `/flashmon/` | `spangap/flashmon` | checked out and copied at deploy time |
| `/builds/<catalogue>/` | releases in `spangap/spangap-demo` | downloaded at deploy time |

No build output is committed here. Every deploy rebuilds the site from scratch,
so the published site is exactly the sum of those three at that moment. It
runs on every push to `main`, on a manual dispatch, and on the
`catalogue-published` dispatch below.

## The images

The images are the Spangap reference device (`spangap/spangap-demo`) for every
board. Each catalogue is **one release** in `spangap/spangap-demo`, tagged
`catalogue-<name>`, whose assets are the contents of the workspace's
`spangap-builds/<name>/` verbatim. Building and publishing one:

```sh
cd <workspace>/spangap-builds/stable && spangap make-builds
spangap publish-builds --notify spangap/spangap.github.io   # on the host
```

`publish-builds` mirrors the directory onto the release, and `--notify` fires
the dispatch that redeploys this site with it. A release asset cannot be
fetched cross-origin by a browser, which is why the deploy copies the images
into the site instead of linking them. The `catalogues` file lists which
catalogues the site carries; a published catalogue missing from it is not
served.

## Layout

| Path | What it is |
| --- | --- |
| `_config.yml` | Site title, tagline, nav order, permalink style |
| `_layouts/default.html` | The page chrome: header, sidebar, article card, footer |
| `_layouts/doc.html` | Bare skeleton for standalone documents that carry their own CSS |
| `assets/css/site.css` | The whole design, in one file |
| `index.md`, `overview.md`, … | The pages |
| `catalogues` | Which image catalogues the site offers |
| `.github/workflows/pages.yml` | The deploy |

Pages get `layout: default` automatically; only front matter that differs needs
stating. `permalink: pretty` means `overview.md` is served at `/overview/`, which
is what the `nav:` entries in `_config.yml` point at — add a page and its nav
entry together.

The design is shared with [reticulous.github.io](https://github.com/reticulous/reticulous.github.io);
`site.css` and `_layouts/` are identical in the two repos and `--brand` is the
one token that differs, so a change to either belongs in both.

A screenshot goes in as a `figure.shot` whose image is wrapped in a button —
`default.html` carries one overlay and a delegating click handler, so that
markup is the whole of it and clicking the shot enlarges it (click anywhere, or
Esc, to dismiss):

```html
<figure class="shot">
<button type="button"><img src="{{ '/assets/img/thing.png' | relative_url }}" width="3200" height="2400" alt="…"></button>
<figcaption>…</figcaption>
</figure>
```

State the file's real pixel dimensions in `width`/`height` — the CSS scales it
to the column, and the attributes keep the page from reflowing as it loads.

## Working on it

Editing a `.md` file and pushing is the whole workflow. A local preview has no
`/flashmon/` and no `/builds/` — those are laid in by the deploy. To preview
the pages locally:

```sh
bundle install
bundle exec jekyll serve --livereload
```

## Publishing a standalone document

A designed HTML document — the kind produced as a Claude artifact — is a
*fragment*: it starts at `<title>` and brings its own `<style>`, but has no
`<!doctype>`, `<html>`, `<head>` or `<body>`. `_layouts/doc.html` supplies
exactly the skeleton such a fragment assumes, and deliberately does not load
`site.css`, so the document's own design is the only one on the page.

Drop the file in and put two lines of front matter at the top:

```
---
layout: doc
title: SUPE
---
```

Front matter switches Liquid on for that file, so a document containing `{{` or
`{%` — template code samples, mostly — needs those spans wrapped in
`{% raw %}` … `{% endraw %}`. A document with no braces needs nothing.

## The domain

The site answers on `spangap.github.io` until **Settings → Pages → Custom
domain** names `spangap.org` and the DNS records point at GitHub. A site
published by a workflow takes its domain from that setting alone; a `CNAME`
file in the repo does nothing. Note that
`spangap.org/install.sh` is served elsewhere today and is what
`getting-started.md` tells people to pipe into a shell; it must keep working
across any such cutover.
