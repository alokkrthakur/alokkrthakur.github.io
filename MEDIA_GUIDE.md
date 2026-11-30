# Adding media coverage

Media items are stored in `_data/media.yml`. Add one block for each article:

```yaml
- story: herbal-cigarettes
  date: "2026-05-30"
  outlet: "Outlet name"
  language: "English"
  title: "Article headline"
  url: "https://full-article-url"
```

Use `story: indoor-air` for the indoor-air-quality group. To create a new research-story section, add a new story name in this data file and a corresponding section in `_pages/media.html`.
