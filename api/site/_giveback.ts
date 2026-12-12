/* POST /api/site/giveback
   Body: { kind?, name, email, brand, site, lang?, website? } plus, for a brand, { give?, share?, today? }
   or, for a nonprofit, { country, needs, charity_id?, can_receive? }. No `kind` means a brand.
   `brand` is the organization's name when kind is "nonprofit".
   The /give-back form: stores the sign-up in vybd_giveback_signups (Neon), then posts it to
   SITE_DISCORD_WEBHOOK_URL. Saving comes first, so a Discord outage loses nothing. `website` is a honeypot. */
import { clean, json, notifyDiscord, oneOf, readJson, sql } from "../oc/_lib.js";
import { normalizeWebsite } from "./_url.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LANGS = ["en", "zh", "ko", "ja", "fr", "es"] as const;
const SHARES = ["1%", "2%", "3%", "5%", "products"] as const;
const KINDS = ["brand", "nonprofit"] as const;
const GIVES = ["sales", "products", "both"] as const;
const RECEIVES = ["pallets", "parcels", "not_yet"] as const;

export async function POST(request: Request) {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Could not read that. Please try again." }, 400);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const name = clean(body.name, 120);
    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    const brand = clean(body.brand, 120);
    const rawSite = clean(body.site, 300);
    if (!email || !EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    const kind = oneOf(body.kind, KINDS) ?? "brand";
    const nonprofit = kind === "nonprofit";
    const country = nonprofit ? clean(body.country, 80) : null;
    const needs = nonprofit ? clean(body.needs, 1500) : null;
    if (!name || !brand || !rawSite || (nonprofit && (!country || !needs))) return json({ ok: false, error: "Please fill in every required field." }, 400);
    const site = normalizeWebsite(rawSite);
    if (!site) return json({ ok: false, field: "site", error: "Enter a website, like example.com." }, 400);
    const give = nonprofit ? null : oneOf(body.give, GIVES);
    const share = nonprofit ? null : oneOf(body.share, SHARES);
    const today = nonprofit ? null : clean(body.today, 1500);
    const charityId = nonprofit ? clean(body.charity_id, 80) : null;
    const canReceive = nonprofit ? oneOf(body.can_receive, RECEIVES) : null;
    const lang = oneOf(body.lang, LANGS);

    try {
        await sql`
            insert into vybd_giveback_signups (kind, name, email, brand, site, give, share, today, country, charity_id, needs, can_receive, lang)
            values (${kind}, ${name}, ${email}, ${brand}, ${site}, ${give}, ${share}, ${today}, ${country}, ${charityId}, ${needs}, ${canReceive}, ${lang})`;
    } catch (err) {
        console.error("give-back sign-up failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    const details = nonprofit
        ? [
              `Country: ${country}`,
              `Registration number: ${charityId ?? "-"}`,
              `Can receive deliveries: ${canReceive ?? "-"}`,
              `Needs: ${needs}`,
          ]
        : [
              `Would give: ${give ?? "not sure yet"}`,
              `Share of US sales: ${share ?? "not sure yet"}`,
              `Gives back today: ${today ?? "-"}`,
          ];
    const lines = [
        `**New give-back ${nonprofit ? "nonprofit application" : "brand sign-up"}: ${brand}**`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Website: ${site}`,
        `Language: ${lang ?? "-"}`,
        ...details,
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd Give-back", lines.join("\n"));
    return json({ ok: true });
}
