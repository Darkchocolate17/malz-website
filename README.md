# MALZ Products India – website

Static website for **MALZ Liquid Balm** and the MALZ product family (Chennai).

Live site: https://darkchocolate17.github.io/malz-website/

## What's here

- `index.html` – the single-page site
- `assets/css/main.css` – styles and animations
- `assets/js/main.js` – content, interactions, scroll effects
- `assets/js/bottle3d.js` – the interactive 3D bottle in the hero (three.js, loaded from jsDelivr after the page loads; falls back to a photo)
- `assets/js/icons.js` – inline icons (Lucide, plus custom neck/shoulder icons)
- `assets/img/web/` – images and the promo video

No build step: it is plain HTML, CSS and JavaScript.

## Run locally

```
python -m http.server 8080
```

Then open http://localhost:8080.

## Deploy

GitHub Pages serves the `main` branch from the repository root. Push to `main` and the site updates in a minute or two.
