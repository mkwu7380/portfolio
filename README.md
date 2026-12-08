# Portfolio — Michael Chun Kin Wu

Static portfolio site: CV, professional experience, and projects built across
the Hermes agent profiles (ios, personal, company, trading, sports).

## Structure

```
index.html                 single-page site
assets/css/style.css       styles (dark theme, responsive, print rules)
assets/js/main.js          filters, mobile nav, scroll reveal
assets/img/                screenshots + architecture diagrams (SVG)
cv/cv.html                 print source for the PDF CV
cv/Michael-Chun-Kin-Wu-CV.pdf   downloadable CV
cv/og-card.html            source for the social share image
```

## Local preview

```bash
cd ~/project/portfolio
python3 -m http.server 8899 --bind 127.0.0.1
# open http://127.0.0.1:8899/
```

## Regenerating the CV PDF

The PDF is rendered from `cv/cv.html` with headless Chrome, so it stays
consistent with the site:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$HOME/project/portfolio/cv/Michael-Chun-Kin-Wu-CV.pdf" \
  "file://$HOME/project/portfolio/cv/cv.html"
```

## Regenerating the OG card

```bash
# serve the site, then capture assets/img/og-card.html at 1200x630
# (or open it directly in Chrome and screenshot)
```

## Content source of truth

Professional history and the personal-projects section come from
`~/project/job-hunter/cv/master_cv.md`. Keep the CV and the site in sync when
either changes.

## Deployment

GitHub Pages via the `deploy.yml` workflow — push to `main` and the site
publishes automatically. Repository settings: Pages → Source → GitHub Actions.

## Notes

- No build step, no dependencies, no framework — plain HTML/CSS/JS.
- The scroll-reveal animation degrades safely: without JavaScript (or in a
  background tab where `IntersectionObserver` never fires) all content stays
  visible.
- `prefers-reduced-motion` disables the animation.
