---
title: Getting started
description: "Copy the template, name the site, write a first page."
---

1. Copy `templates/sub-site` into your repository, for example as `site/`.
2. In `astro.config.mjs`, set `base` to where the site is served, such as `/my-tool`.
3. In `site.config.mjs`, set the site's `id`, its `sites` entry and the sidebar.
4. Write pages in `src/content/docs`: each Markdown file is one page.
5. Run `pnpm dev` and open the address it prints.

The look comes from `@arnaud-zg/design`: a sub-site holds pages, never styles.

Next: [write a page](/sub-site/guides/write-a-page/).
