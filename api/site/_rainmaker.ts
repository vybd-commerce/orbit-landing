/* POST /api/site/rainmaker
   Body: { name, email, location, network, chat?, link?, lang?, website? }
   The /rainmaker form: stores the application in vybd_rainmaker_applications (Neon), then posts it to
   SITE_DISCORD_WEBHOOK_URL. Saving comes first, so a Discord outage loses nothing. `website` is a honeypot. */
import { clean, json, notifyDiscord, oneOf, readJson, sql } from "../oc/_lib.js";
import { normalizeWebsite } from "./_url.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LANGS = ["en", "zh", "ko", "ja", "fr", "es"] as const;

export async function POST(request: Request) {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Could not read that. Please try again." }, 400);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const name = clean(body.name, 120);
    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    const location = clean(body.location, 120);
    const network = clean(body.network, 1500);
    if (!email || !EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    if (!name || !location || !network) return json({ ok: false, error: "Please fill in every required field." }, 400);
    const chat = clean(body.chat, 120);
    const rawLink = clean(body.link, 300);
    const link = rawLink ? normalizeWebsite(rawLink) : null;
    if (rawLink && !link) return json({ ok: false, field: "link", error: "Enter a link, like linkedin.com/in/yourname, or leave it empty." }, 400);
    const lang = oneOf(body.lang, LANGS);

    try {
        await sql`
            insert into vybd_rainmaker_applications (name, email, location, chat, network, link, lang)
            values (${name}, ${email}, ${location}, ${chat}, ${network}, ${link}, ${lang})`;
    } catch (err) {
        console.error("rainmaker application failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    const lines = [
        `**New Rainmaker application: ${name} (${location})**`,
        `Email: ${email}`,
        `WeChat / KakaoTalk / WhatsApp: ${chat ?? "-"}`,
        `LinkedIn or website: ${link ?? "-"}`,
        `Language: ${lang ?? "-"}`,
        `Industries and brands: ${network}`,
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd Rainmaker", lines.join("\n"));
    return json({ ok: true });
}
