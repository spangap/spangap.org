---
title: Project state
description: >-
  Every open issue and pull request across the spangap, reticulous and
  sim-mesh organisations, oldest first.
# Unlisted: not in the nav, not in the sitemap. For people who have the URL.
sitemap: false
# Enforced by the layout as a <meta> policy. GitHub Pages sends no response
# headers of its own, so this is the only way to carry one. No inline script
# runs on this page: the layout's lightbox and this page's fetch are both
# external files under /assets/js/.
csp: >-
  default-src 'none';
  script-src 'self';
  style-src 'self' https://fonts.googleapis.com;
  font-src https://fonts.gstatic.com;
  img-src 'self';
  connect-src https://api.github.com;
  base-uri 'none';
  form-action 'none'
---

Everything that is open across the [spangap](https://github.com/spangap),
[reticulous](https://github.com/reticulous) and
[sim-mesh](https://github.com/sim-mesh) organisations, oldest first. The list
is fetched from GitHub by your browser when the page loads, so it is as current
as the moment you opened it.

<link rel="stylesheet" href="{{ '/assets/css/project-state.css' | relative_url }}">

<p class="state-summary" id="state-summary">Loading…</p>
<div class="tablewrap">
<table class="state-table" id="state-table" hidden>
<thead><tr><th>Open for</th><th>Repository</th><th>What</th><th>Opened by</th></tr></thead>
<tbody></tbody>
</table>
</div>

<script src="{{ '/assets/js/project-state.js' | relative_url }}"></script>
