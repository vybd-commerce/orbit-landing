# Vybd site v2

Static rebuild of the home page and the social-commerce page. Satoshi only, light sections, Motion and anime.js for animation.

- Served at `/v2/` and `/v2/social-commerce` (see `vercel.json`). These routes are `noindex` until v2 replaces the live home page.
- Built files live in `public/v2/`. Source lives here in `src/`.
- The published copies in `public/v2/` use absolute paths (`/v2/img/...`, `/v2/social-commerce`, `/v2`). After a rebuild, apply the same path rewrite (the source keeps relative paths so it also works as a standalone preview).

## Edit and rebuild

```sh
cd redesign/v2-site
mkdir -p dist && cp -r ../../public/v2/img dist/   # images the build expects next to the pages
python3 build.py          # writes dist/index.html and dist/social-commerce.html
cp dist/index.html dist/social-commerce.html ../../public/v2/
```

`python3 build.py --b` also builds `dist/index-b.html` (alternative hero, not published).

## Notes

- `src/analytics.js` posts consented events to `/api/site/track`. That endpoint is not in this repo yet, so events are dropped until it ships.
- Booking links point to `https://www.vybd.ai/book`.

## Languages

The pages speak English, 中文, 한국어, 日本語, Français and Español. Translations live in `src/i18n/<locale>.json`, keyed by the English text exactly as it renders (whitespace collapsed); `build.py` inlines the keys each page uses. `src/i18n.js` swaps the text in place before headings are split for animation. Language comes from `?lang=xx`, then the last pick (localStorage), then the site's `vybd_lang` cookie. Product names (Vybd Plan, Test Drop, US Launch, US Scale, Vybd Enterprise) stay in English.

When you change English copy, add the new string to every locale file, or it shows in English there.
