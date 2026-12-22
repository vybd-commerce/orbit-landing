/* POST /api/site/giveback
   Body: { kind?, name, email, brand, site, lang?, website? } plus, for a brand, { give?, share?, today? }
   or, for a nonprofit, { country, city, about, selection, needs, site?, phone?, people?, charity_id?, can_receive?, fcra?, tax?, source? }.
   No `kind` means a brand. `brand` is the organization's name when kind is "nonprofit".
   Brands sign up on /give-back; nonprofits apply on /give-back/join (source "join"). A nonprofit's website is
   optional; in India, FCRA status is required.
   The form: stores the sign-up in vybd_giveback_signups (Neon), then posts it to
   SITE_DISCORD_WEBHOOK_URL. Saving comes first, so a Discord outage loses nothing. `website` is a honeypot. */
import { clean, json, notifyDiscord, oneOf, readJson, sql } from "../oc/_lib.js";
import { normalizeWebsite } from "./_url.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LANGS = ["en", "zh", "ko", "ja", "fr", "es"] as const;
const SHARES = ["1%", "2%", "3%", "5%", "products"] as const;
const KINDS = ["brand", "nonprofit"] as const;
const GIVES = ["sales", "products", "both"] as const;
const RECEIVES = ["pallets", "parcels", "not_yet"] as const;
const FCRA = ["registered", "applied", "no"] as const;
const TAX = ["12A", "80G"] as const;
const SOURCES = ["give-back", "join"] as const;
const INDIA = /^\s*(india|bharat|भारत)\s*$/i;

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
    const source = oneOf(body.source, SOURCES) ?? "give-back";
    const country = nonprofit ? clean(body.country, 80) : null;
    const needs = nonprofit ? clean(body.needs, 1500) : null;
    const city = nonprofit ? clean(body.city, 80) : null;
    const about = nonprofit ? clean(body.about, 1500) : null;
    const selection = nonprofit ? clean(body.selection, 1500) : null;
    const india = nonprofit && !!country && INDIA.test(country);
    const fcra = india ? oneOf(body.fcra, FCRA) : null;
    if (!name || !brand || (!nonprofit && !rawSite) || (nonprofit && (!country || !city || !about || !needs || (source === "join" && !selection))) || (india && !fcra))
        return json({ ok: false, error: "Please fill in every required field." }, 400);
    // A brand must give a website; a nonprofit may leave it empty.
    const site = rawSite ? normalizeWebsite(rawSite) : null;
    if (rawSite && !site && !nonprofit) return json({ ok: false, field: "site", error: "Enter a website, like example.com." }, 400);
    const phone = nonprofit ? clean(body.phone, 40) : null;
    const people = nonprofit ? clean(body.people, 40) : null;
    const tax = india && Array.isArray(body.tax) ? TAX.filter((t) => (body.tax as unknown[]).includes(t)).join(",") || null : null;
    const give = nonprofit ? null : oneOf(body.give, GIVES);
    const share = nonprofit ? null : oneOf(body.share, SHARES);
    const today = nonprofit ? null : clean(body.today, 1500);
    const charityId = nonprofit ? clean(body.charity_id, 80) : null;
    const canReceive = nonprofit ? oneOf(body.can_receive, RECEIVES) : null;
    const lang = oneOf(body.lang, LANGS);

    try {
        await sql`
            insert into vybd_giveback_signups (kind, name, email, brand, site, give, share, today, country, charity_id, needs, can_receive, lang,
                phone, city, about, people, fcra, tax_status, source, selection)
            values (${kind}, ${name}, ${email}, ${brand}, ${site}, ${give}, ${share}, ${today}, ${country}, ${charityId}, ${needs}, ${canReceive}, ${lang},
                ${phone}, ${city}, ${about}, ${people}, ${fcra}, ${tax}, ${source}, ${selection})`;
    } catch (err) {
        console.error("give-back sign-up failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    const details = nonprofit
        ? [
              `Country: ${country}, ${city}`,
              `Phone: ${phone ?? "-"}`,
              `What they do: ${about}`,
              `How they choose recipients: ${selection ?? "-"}`,
              `People served a month: ${people ?? "-"}`,
              `Registration number: ${charityId ?? "-"}`,
              ...(india ? [`FCRA: ${fcra}`, `12A / 80G: ${tax ?? "neither"}`] : []),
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
        `Website: ${site ?? "-"}`,
        `Language: ${lang ?? "-"}`,
        ...details,
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd Give-back", lines.join("\n"));
    return json({ ok: true });
}
