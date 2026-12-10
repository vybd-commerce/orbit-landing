/* POST /api/site/giveback
   Body: { name, email, brand, site, share?, today?, lang?, website? }
   The /give-back form: stores the sign-up in vybd_giveback_signups (Neon), then posts it to
   SITE_DISCORD_WEBHOOK_URL. Saving comes first, so a Discord outage loses nothing. `website` is a honeypot. */
import { clean, json, notifyDiscord, oneOf, readJson, sql } from "../oc/_lib.js";
import { normalizeWebsite } from "./_url.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LANGS = ["en", "zh", "ko", "ja", "fr", "es"] as const;
const SHARES = ["1%", "2%", "3%", "5%", "products"] as const;

export async function POST(request: Request) {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Could not read that. Please try again." }, 400);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const name = clean(body.name, 120);
    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    const brand = clean(body.brand, 120);
    const rawSite = clean(body.site, 300);
    if (!email || !EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    if (!name || !brand || !rawSite) return json({ ok: false, error: "Please fill in every required field." }, 400);
    const site = normalizeWebsite(rawSite);
    if (!site) return json({ ok: false, field: "site", error: "Enter your brand's website, like yourbrand.com." }, 400);
    const share = oneOf(body.share, SHARES);
    const today = clean(body.today, 1500);
    const lang = oneOf(body.lang, LANGS);

    try {
        await sql`
            insert into vybd_giveback_signups (name, email, brand, site, share, today, lang)
            values (${name}, ${email}, ${brand}, ${site}, ${share}, ${today}, ${lang})`;
    } catch (err) {
        console.error("give-back sign-up failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    const lines = [
        `**New give-back sign-up: ${brand}**`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Website: ${site}`,
        `Share of US sales: ${share ?? "not sure yet"}`,
        `Language: ${lang ?? "-"}`,
        `Gives back today: ${today ?? "-"}`,
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd Give-back", lines.join("\n"));
    return json({ ok: true });
}
