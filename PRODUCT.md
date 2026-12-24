# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Lead audience for the home page (confirmed 2026-12-22):
- **Product brands from $1M to over $50M a year, in any country,** whose supply chain and operations costs keep rising. Speak to the CFO or supply chain lead: operations and supply chain costs typically fall about 10% in the first year (soft wording, never "guaranteed"). Overhead (payroll, software, agencies) folds into one fee; do not say Vybd replaces people. They want what a large company has (senior operators, systems, buying discipline) without building the department. The message: lower costs, better margin, more profit to grow with; they keep the marketing and Vybd runs the rest.

Also primary:
- **Makers outside the US ready to sell there.** Manufacturers and online sellers doing well at home, often in Asia or Europe, who want US customers without opening a US office. Their job: understand the US market, clear regulations and customs, and launch without hiring six separate vendors.
- **Brands already selling in the US who want it to cost less.** Brands under $10M that want inventory, purchasing, landed cost and partner performance under control, plus $50M+ CPG operators (/enterprise) running many lanes on NetSuite, SAP, Dynamics 365 or Odoo.

Secondary audiences: US market-entry service partners (customs brokers, freight, 3PLs, agencies) on /ecosystem, local representatives (/rainmaker), investors and press. Communities, companies and carriers reached through Ask In Kind (/askinkind).

## Product Purpose
Vybd brings the cost of getting a product from the person who makes it to the person who uses it as close to zero as possible. Every cost that's left is visible, justified and earned. Success: makers keep more of each sale, and brands can see and approve every cost in their chain.

## Positioning
**Home page sells one thing: "Your operations, run for you."** (decided 2026-12-24). Under the headline, one outcome shows at a time: lower costs, better margins, fewer stockouts, less cash stuck in stock, no new hires, more profit per sale. The home page and its header carry no ecosystem, give-back, founders or US-entry content. Those pages stay live and in the footer.

Earlier lead, kept for the other pages: **Borderless / zero rent in the chain** (confirmed lead). The usual chain hands much of the price to importer markup, payment delays, marketplace margin and ad platforms ("rent"). Vybd replaces that with services that are priced openly, plus a disclosed Vybd fee (12% in the illustrative $40 example). Mechanism: AI agents and specialists work through one control tower that shares one view of stock, shipping, compliance and orders. The brand approves every big decision.

## Operating Context
Visitors evaluate Vybd before a sales call. They read pricing, use the profit calculator and the Test Drop calculator, check case studies, read the founder essays, then book a call (/book) or start Vybd Plan (/signup). Pages are shared by link in Slack, WhatsApp, LinkedIn and iMessage, so link-preview meta per page matters (`pageMeta.ts`). Many visitors are non-native English speakers. The redesign SPA pages are localized into zh, ko, ja, fr and es.

## Capabilities and Constraints
- Offer map (single source of truth for copy; confirmed 2026-11-12). Every page names and prices these the same way:

  | Visitor | Route | Offer | Primary CTA |
  |---|---|---|---|
  | Exploring the US, self-serve | /waitlist, /signup | Vybd Plan: US research + go-to-market app, $33/mo, first week free. **Not live: early access only** | Get early access |
  | Maker abroad, wants to test | /test-drop | Test Drop: $3,000 + 15% of US sales, up to 500 units | Book a Test Drop intro (/book?for=drop) |
  | Maker abroad or new brand, ready | /us | US Launch: $20,000 once | Plan my launch (/book?for=launch) |
  | Already selling in the US, under $10M | /us#pricing | US Scale: from $3,000/mo + 12% of US sales | Talk to us about US Scale (/book?for=scale) |
  | Product brand, $1M to $50M+, any country | / | Vybd Operations: a named senior operator (10+ years) joins the team with our technology and partners. One fee, a share of the sales of the goods we move: 20% at $1M, 18% at $5M, 16% at $10M, 15% at $25M, 10–15% over $50M, indicative. Covers operator, systems, warehousing and shipping; freight, customs and duties billed at cost; time commitment agreed on the call | Book a call (/book?for=operations) |
  | Solo founder or brand under $10M, wants to run it alone | /founders | Self-use operations tool: same technology and AI teammates, no human operator. **Not live: waitlist only, no price.** Not the same product as Vybd Plan | Join the waitlist |
  | Product company with proven demand, any market | /operations (unlisted, noindex) | Day-to-day operations run by Vybd: 23% of net sales at $500K a year, 18% at $1M, 6–8% at $10M, indicative. **Differs from US Scale; settle before linking it publicly** | Book a call (/book) |
  | $50M+ operator | /enterprise | Vybd Enterprise: custom | Talk to an operator (/book?for=enterprise) |
  | Service partner (broker, 3PL, agency) | /ecosystem | Network listing | Join the network |
  | Local rep outside the US | /rainmaker | Commission / share | Apply |

  Prices live in `src/home/data/pricing.ts`, `src/home/data/testDrop.ts` and `src/pages/redesign/home/Pricing.tsx` + `pricingTiers.ts`; change them together. "Vybd Supply Chain" is retired as a product name. The home page at `/` is the operations page (`redesign/v2-site/src/ops.*`, English only). "Build your business in America" (`redesign/v2-site/src/home.*`) is at `/us`, and at `/zh`, `/ko`, `/ja`, `/fr` and `/es`. `us-en.html` (`src/home/UsApp.tsx`) is the earlier /us and is no longer served. The earlier borderless home is at `/borderless`. One header on every page: `NAV_LINKS` in `src/home/data/nav.ts` and `GLOBAL_NAV` in `src/pages/redesign/chrome.tsx`, kept in step.
- Stack: Vite + React 19 + TypeScript on Vercel. `/` is `public/home-v2.html` and `/us` is `public/us-v2.html`, both built by `redesign/v2-site/build.py`; `/borderless` is `home.html` (src/home/App.tsx). `/test-drop`, `/essay` and `/fundraise` are separate entries. Other routes use the SPA in `index.html`. Routes, i18n and pageMeta must keep working.
- Ask In Kind (askinkind.org) is Vybd's social impact logistics lab: communities post needs as items, companies pledge goods, carriers move them. It is free and holds no cash.

## Brand Commitments
- Name: Vybd. Tagline on the home page: "borderless."
- Voice: plain, direct, short declarative sentences. Numbers shown openly, and illustrative figures are labelled as illustrative.
- Visual identity is fixed: keep the current design system (colors, fonts, components). Redesign work is refinement, improving UX and adjusting UI, not a replacement world (confirmed 2026-11-11).

## Evidence on Hand
- "$3.5M a year in operations, run by Vybd" (stated by the founder, 2026-12-24; first given as $15M, corrected the same day). Shown on `/`. What the figure measures (customer sales or managed spend) is still to be confirmed.
- Customer logos on `/`: `public/images/proof-logos/`, listed in `redesign/v2-site/src/ops.html`.
- Six case studies with real outcomes (`src/pages/redesign/cases.ts`, `caseDetails.ts`): Karama, Kashida Layone, TanRom Lifesciences, Flavor Atlas, Emsworth, The Indian Tapas.
- Founder essays (`src/home/essays/`).
- Bayangrom: zero to first US orders in 60 days; three warehouses (Jersey City, Los Angeles, Arizona), 3-day shipping to over 95% of the US; shipping cost per order $9.20 to $7.15 (−22%), lead time 5.2 to 3.4 days (−35%), −28% excess inventory, −40% stockouts, +6 points gross margin (India and US, October 2025 to October 2026). Do not use the $180K figure on the home page or the story (December 2026 decision). Story page: `redesign/v2-site/src/bayangrom.html`, at /work/bayangrom.
- The home page margin table is a worked example with our own assumptions, not client data. Keep the label.
- Trustpilot widget (`src/components/TrustpilotWidget.tsx`).
- Dollar figures on the home page are illustrative examples, not quotes. Partner scores are examples. Ask In Kind has no platform statistics yet. Do not invent numbers, logos or testimonials.

## Product Principles
1. Show the cost. Every number is visible, and illustrative numbers say so.
2. The brand decides. Vybd automates and advises, but approval stays with the brand.
3. One team, one view. Present the offer as one connected system, not a list of separate services.
4. Plain words for a global reader. Write short and literal, with no idioms.
