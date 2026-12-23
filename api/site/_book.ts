/* POST /api/site/book
   Body: { email, site, revenue, message?, route?, lang?, website? }
   The /book form: stores the request in vybd_book_requests (Neon), then posts it to
   SITE_DISCORD_WEBHOOK_URL so someone emails back to set up the call. Saving comes first,
   so a Discord outage loses nothing. `website` is a honeypot; the brand's site is `site`. */
import { clean, json, notifyDiscord, oneOf, readJson, sql } from "../oc/_lib.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/* Keys of book.bands in src/i18n/messages/en.ts. */
export const REVENUE = ["pre", "lt100k", "to1m", "to10m", "to50m", "over50m"] as const;
/* over10m: requests from before the $10M to $50M split. */
export const REVENUE_LABEL: Record<(typeof REVENUE)[number] | "over10m", string> = {
    pre: "Not selling yet", lt100k: "Under $100k", to1m: "$100k to $1M", to10m: "$1M to $10M", to50m: "$10M to $50M", over50m: "Over $50M", over10m: "Over $10M",
};
const ROUTES = ["launch", "drop", "scale", "operations", "enterprise", "partner"] as const;
const LANGS = ["en", "zh", "ko", "ja", "fr", "es"] as const;

export async function POST(request: Request) {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Could not read that. Please try again." }, 400);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    const site = clean(body.site, 300);
    const revenue = oneOf(body.revenue, REVENUE);
    if (!email || !EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    if (!site || !revenue) return json({ ok: false, error: "Please fill in every field." }, 400);
    const message = clean(body.message, 1500);
    const route = oneOf(body.route, ROUTES);
    const lang = oneOf(body.lang, LANGS);

    try {
        await sql`
            insert into vybd_book_requests (email, site, revenue, message, route, lang)
            values (${email}, ${site}, ${revenue}, ${message}, ${route}, ${lang})`;
    } catch (err) {
        console.error("book request failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    const lines = [
        `**New call request: ${email}**`,
        `Brand website: ${site}`,
        `Current revenue: ${REVENUE_LABEL[revenue]}`,
        `Message: ${message ?? "-"}`,
        `From: ${route ?? "-"} · Language: ${lang ?? "-"}`,
        `Email them to set up the call.`,
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd calls", lines.join("\n"));
    return json({ ok: true });
}
