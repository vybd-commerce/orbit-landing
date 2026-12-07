# Site fixes, 7 December 2026

Branch: `site-fixes-dec-07`. Ten fixes from Rohan's review of the live site, all on top of `main` at `9c5217f`.

| # | What was wrong | What changed | Where |
|---|---|---|---|
| 1 | Two-line headings (the hero, and every animated section heading) ran into each other in Safari. | After a heading's word-by-word rise finishes, it goes back to plain text, so Safari lays it out like any paragraph. The word boxes used during the animation no longer clip with `overflow: clip` (Safari ignores `overflow-clip-margin`). Line height is a touch more open: 1.04 for page titles, 1.08 for section headings. | `redesign/v2-site/src/common.js`, `common.css` |
| 2 | The /book form accepted "none" as a website. | The website must be a real web address (`brand.com`, `www.brand.com/shop` or a full `https://` link). "none", "n/a", "-" and words without a domain are refused, with a message under the field, and the address is stored as a full `https://` link. The server repeats the check, so a request that skips the page can't store "none" either. The Rainmaker "LinkedIn or website" field and the Ecosystem "Website" field get the same check when filled in (both stay optional). | `src/lib/website.ts`, `api/site/_url.ts`, `api/site/_book.ts`, `api/site/_rainmaker.ts`, `src/pages/BookPage.tsx`, `src/pages/RainmakerPage.tsx`, `src/pages/redesign/EcosystemPage.tsx` |
| 3 | Too much space between sections. | Section padding is now 56 to 112 px (was 72 to 168 px), and the large gaps inside sections shrink with it (about a third less at desktop). Case study pages use the same spacing. | `common.css`, `home.css`, `CaseStudyPage.css`, `CaseStudiesPage.css` |
| 4 | The footer had lost the old semicircle with the orbiting dot. | The home, social-commerce and Ask In Kind footers keep all their links and text, and end with the earlier wordmark under a slowly turning ring with the mint dot, redrawn for the navy footer. It stops moving for people who turn motion off. | `build.py` (`ORBIT`), `common.css` |
| 5 | Buttons in the product section opened other pages. | Product names in each capability card's "Where you get it" list, the "Who we help" buttons and the footer's Products links now scroll to the matching price card on the same page (Vybd Plan, Test Drop, US Launch, US Scale) and briefly outline it. Book-a-call links still open the booking page. | `home.html`, `home.js`, `home.css` |
| 6 | "Read the full stories" was hard to see. | It is now a full dark button, centred under the three stories. | `home.html`, `home.css` |
| 7 | Case study pages did not match the rest of the site. | The case study list and all six case pages now use the home page's type weights (bold titles, light second clause), its spacing and its rounded panels. The results band sits inside the page width with a "Results" label. Challenges are a numbered grid like the social-commerce page, not orange "!" tiles. The closing call to action matches the home page's. Content is unchanged. | `src/pages/redesign/CaseStudyPage.tsx`, `CaseStudyPage.css`, `CaseStudiesPage.css` |
| 8 | Forms didn't show which fields are required. | Every form on the site marks required fields with a `*` and explains it once ("* Required", in all six languages): /book, /waitlist, /signup, /ecosystem and /rainmaker. | `src/components/Req.tsx`, the five forms, `src/design-system.css`, `src/home/styles/global.css` |
| 9 | /askinkind sent people straight to askinkind.org, which looks nothing like the rest of the site. | /askinkind is now a page on vybd.ai in the site's design: hero with an example project, how a donation moves, the comparison with crowdfunding, the trust points, and "free for everyone", in all six languages. Its buttons open askinkind.org to browse projects or create an account. /ask-in-kind redirects to it. The askinkind.org app itself lives in another repository and is unchanged. | `redesign/v2-site/src/askinkind.*`, `public/v2/askinkind.html`, `vercel.json` |
| 10 | Clicking the footer email did nothing for people without a mail app. | The partnership and press email in the footer is a button: one click copies hello@vybd.ai, and the label changes to "Copied". If the browser blocks copying, it selects the address and says "Select and copy". This applies to the home page and every other page's footer. | `common.js`, `common.css`, `src/pages/redesign/chrome.tsx`, `base.css` |

## Checked

- Home, social-commerce, Ask In Kind, /book, /waitlist, /ecosystem, the case study list and a case page, at 1440 and 390 px wide: no script errors and no sideways scrolling.
- Headings end as plain text after the animation (0 word boxes left in the hero heading).
- "none" in the /book website field stops the form, moves focus to the field and shows the message.
- Clicking a product name scrolls to and outlines its price card.
- Clicking the footer email puts hello@vybd.ai on the clipboard.
- `tsc` and `vite build` pass.

Safari itself could not be run here. Please check fix 1 on a Mac or iPhone before merging.

## Not changed

- The case pages' header still shows the "Vybd Borderless" logo lockup that every app page uses. The v2 pages show "Vybd". Changing it would touch every page, so it is left for a separate decision.
- Old landing pages that are no longer linked (/v4, /old, /consulting) keep their forms as they were.
