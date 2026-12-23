# Vybd site v2

Static pages: the home page, the US-entry page, social commerce, give back and the ecosystem. Satoshi only, light sections, Motion and anime.js for animation.

- The home page (`src/ops.*`, English only) is served at `/` (`middleware.ts` opens `public/home-v2.html`). `/v2` redirects there.
- The US-entry page (`src/home.*`) is `public/us-v2.html`: `/us` in English, and `/zh`, `/ko`, `/ja`, `/fr`, `/es`.
- `/?lang=en` opens the home page for someone browsing in another language, who would otherwise be sent to theirs.
- `/ecosystem` and `/ecosystem/partner` need `db/migrations/008` and `011`; the home page waitlist needs `012`.
- The social-commerce page is at `/v2/social-commerce` and is `noindex`.

## Edit and rebuild

Edit `src/`, then run `python3 redesign/v2-site/build.py --publish`. It writes the pages into `public/` with site paths. Images live in `public/v2/img/`.

## Notes

- `src/analytics.js` sends events to `api/site/track.ts` (table `vybd_site_events`, `db/migrations/004`) only after the visitor accepts the privacy banner, and only from vybd.ai. Global Privacy Control and Do Not Track count as declined. Add `?internal=1` once to stop counting your own browser. The home page also loads Plausible.
- Keep full `https://www.vybd.ai/...` links in `src/`; `--publish` makes them relative.
- Booking links point to `https://www.vybd.ai/book`.

## Languages

The pages speak English, 中文, 한국어, 日本語, Français and Español. Translations live in `src/i18n/<locale>.json`, keyed by the English text exactly as it renders (whitespace collapsed); `build.py` inlines the keys each page uses. `src/i18n.js` swaps the text in place before headings are split for animation. Language comes from `?lang=xx`, then the last pick (localStorage), then the site's `vybd_lang` cookie. Product names (Vybd Plan, Test Drop, US Launch, US Scale, Vybd Enterprise) stay in English.

When you change English copy, add the new string to every locale file, or it shows in English there.
