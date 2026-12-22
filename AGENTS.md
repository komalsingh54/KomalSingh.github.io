# Project architecture

- GitHub Pages uses `build:pages` to prerender every public sitemap URL into HTML with its existing React design and metadata; this avoids redirect-only 404s for crawlers.
- Page metadata is declared through `Seo` and collected by `SeoCapture` during static rendering so browser navigation and build output stay aligned.