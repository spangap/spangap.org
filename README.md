# spangap.org

The Spangap website, and the flashmon page it serves. Published by
`.github/workflows/pages.yml` — a GitHub Actions deploy, not "deploy from a
branch", because the images have to be copied in at deploy time.

## What the published site is made of

| Path | Comes from | How |
| --- | --- | --- |
| `/`, `/overview/`, … | this repo | Jekyll |
| `/flashmon/` | `spangap/flashmon` | checked out and copied at deploy time |
| `/builds/<catalogue>/` | releases in `spangap/spangap-demo` | downloaded at deploy time |
| `/install.sh` | `spangap/spangap` | downloaded at deploy time |

`/project-state/` is the one page whose content is not in any of those: for
each of the spangap, reticulous and sim-mesh organisations it shows the latest
release and every open issue and pull request, fetched by the browser from
GitHub's API when the page is opened. One unauthenticated search request covers
every repository in all three organisations, present or future, and one
releases request per organisation goes to the repository that carries its
releases; the API answers with CORS headers and the limits (ten searches a
minute, sixty other calls an hour, per address) are never approached, so the
page works from a static host with no token. The organisations and their
release repositories are the list at the top of `assets/js/project-state.js`.
The page is unlisted — no nav entry, `sitemap: false` — and reached only by
people who have the URL.

No build output is committed here. Every deploy rebuilds the site from scratch,
so the published site is exactly the sum of those four at that moment. It
runs on every push to `main`, on a manual dispatch, and on the
`catalogue-published` dispatch below.

## The images

The images are the Spangap reference device (`spangap/spangap-demo`) for every
board. Each catalogue is **one release** in `spangap/spangap-demo`, tagged
`catalogue-<name>`, whose assets are the contents of the workspace's
`spangap-builds/<name>/` verbatim. Building and publishing one:

```sh
cd <workspace>/spangap-builds/stable && spangap make-builds
spangap publish-builds   # or --dry-run first
```

`publish-builds` mirrors the directory onto the release, uploading only what
changed, and the catalogue's `notify: spangap/spangap.org` in its `builds.yaml`
makes it fire the dispatch that redeploys this site with it. A release asset cannot be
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
| `assets/js/site.js` | The lightbox, the chrome's one script |
| `assets/css/project-state.css`, `assets/js/project-state.js` | The `/project-state/` page's own style and fetch |
| `index.md`, `overview.md`, … | The pages |
| `catalogues` | Which image catalogues the site offers |
| `.github/workflows/pages.yml` | The deploy |

Pages get `layout: default` automatically; only front matter that differs needs
stating. `permalink: pretty` means `overview.md` is served at `/overview/`, which
is what the `nav:` entries in `_config.yml` point at — add a page and its nav
entry together.

The design is shared with [reticulous.net](https://github.com/reticulous/reticulous.net);
`site.css`, `site.js` and `_layouts/` are identical in the two repos and
`--brand` is the one token that differs, so a change to any of them belongs in
both.

The chrome carries no inline script: its one behaviour is in `assets/js/site.js`,
loaded by `src`. That is what lets a page carry a Content-Security-Policy that
forbids inline script. A page states one as `csp:` in its front matter and the
layout emits it as a `<meta http-equiv>` in the head — the only form GitHub
Pages can deliver, since it sends no response headers of its own. A page that
sets `csp:` must keep its own style and script in files under `assets/` too;
`/project-state/` is the example.

A screenshot goes in as a `figure.shot` whose image is wrapped in a button —
`default.html` carries one overlay and `site.js` a delegating click handler, so
that markup is the whole of it and clicking the shot enlarges it (click
anywhere, or Esc, to dismiss):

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

The site is **`spangap.org`**. Two things put it there, and only one of them
lives in a repo at all:

```
spangap.org.        A      185.199.108.153
spangap.org.        A      185.199.109.153
spangap.org.        A      185.199.110.153
spangap.org.        A      185.199.111.153
spangap.org.        AAAA   2606:50c0:8000::153
spangap.org.        AAAA   2606:50c0:8001::153
spangap.org.        AAAA   2606:50c0:8002::153
spangap.org.        AAAA   2606:50c0:8003::153
www.spangap.org.    CNAME  spangap.github.io.
```

…and **Settings → Pages → Custom domain** on this repo, holding
`spangap.org`, with **Enforce HTTPS** ticked once GitHub has issued the
certificate. All four A records are GitHub's published apex set and belong in
the zone together; the `www` record points at the org's `spangap.github.io`,
not at the apex, and GitHub answers it with a redirect to whichever of the two
the Pages setting names.

There is deliberately **no `CNAME` file** here. That file is how a site
published *from a branch* names its domain. A site published by a workflow —
which this one is, for the reason in **The images** — carries its domain only in
the Pages setting: GitHub writes no `CNAME` file for such a deploy and ignores
one that turns up in the uploaded artifact. `url:` in `_config.yml` names the
domain as well, but only so Jekyll can build canonical links and the sitemap; it
decides nothing about what the site answers on.

`spangap.org/install.sh` is what `getting-started.md` (and the Reticulous
site) tells people to pipe into a shell, so the deploy copies `install.sh`
from `spangap/spangap`'s `main` into the site root. It is as fresh as the last
deploy: a change to the installer reaches the site on the next push here, a
manual dispatch, or a catalogue publish.
