# Publishing a blog post

The website builds blog posts from the `_blog` folder.

## Fastest method on GitHub

1. Open `_blog` in the repository.
2. Select **Add file → Create new file**.
3. Name the file `YYYY-MM-DD-short-title.md`, for example `2026-12-01-cunningham-correction-factor.md`.
4. Paste this header at the top:

```yaml
---
title: "Your post title"
date: 2026-12-01
excerpt: "One sentence shown on the blog index and in search results."
tags:
  - Aerosol science
  - Research notes
---
```

5. Write the post below the closing `---` using Markdown.
6. Commit the file to the `master` branch. GitHub Pages will publish it automatically.

## Adding images

Upload images to `images/blog/YYYY-MM-DD-short-title/`. In the post, insert:

```markdown
![Clear description of the image](/images/blog/YYYY-MM-DD-short-title/figure.jpg)
```

Use JPG for photographs and PNG or SVG for diagrams. Keep each image below about 1 MB when possible.

The blog index is generated automatically at `/blog/`; do not edit it for each new post.
