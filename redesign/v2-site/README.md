# Vybd site v2

Static rebuild of the home page and the social-commerce page. Satoshi only, light sections, Motion and anime.js for animation.

- The home page is served at `/` (`middleware.ts` opens `public/home-v2.html`). `/v2` redirects there.
- The social-commerce page is at `/v2/social-commerce` and is `noindex`.

## Edit and rebuild

Edit `src/`, then run `python3 redesign/v2-site/build.py --publish`. It writes both pages into `public/` with site paths. Images live in `public/v2/img/`. The `homeB` / `heroB` files are an unpublished alternative.

## Notes

- `src/analytics.js` is off (`CFG.enabled`) because `/api/site/track` does not exist yet. The privacy banner was removed with it. The home page uses Plausible.
- Keep full `https://www.vybd.ai/...` links in `src/`; `--publish` makes them relative.
