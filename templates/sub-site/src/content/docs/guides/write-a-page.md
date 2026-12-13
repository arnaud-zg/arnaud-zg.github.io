---
title: Write a page
description: "Frontmatter, headings, links and code."
---

A page starts with its frontmatter: `title` is the page's heading, `description` its summary for
search engines and link previews.

```md
---
title: Deploy
description: "Ship the site on every release."
---
```

## Headings

The title is the page's only first-level heading. Sections start at `##`, and each one appears in
the page's table of contents.

## Links

Link other pages by their address, under the site's base: [components](/sub-site/guides/components/).
Links that leave the site open in a new tab.

## Code

Fenced code gets highlighting and a copy button:

```ts
export const greet = (name: string) => `Hello, ${name}`;
```
