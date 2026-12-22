/* POST /api/site/mou
   Body: { org, reg_no, country, name, title, email, signature, agree, version, website? }
   The signing form on /give-back/mou?sign=1, the link Vybd sends a nonprofit once it is approved.
   Stores the signature in vybd_giveback_mou (Neon) with the MOU version, IP and browser, then posts it
   to SITE_DISCORD_WEBHOOK_URL so the team can countersign. The MOU takes effect when Vybd countersigns
   (countersigned_at / countersigned_by, filled in by the team). `website` is a honeypot. */
import { clean, json, notifyDiscord, readJson, sql } from "../oc/_lib.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VERSION = /^\d+\.\d+$/;
const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

export async function POST(request: Request) {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Could not read that. Please try again." }, 400);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const org = clean(body.org, 120);
    const regNo = clean(body.reg_no, 80);
    const country = clean(body.country, 80);
    const name = clean(body.name, 120);
    const title = clean(body.title, 120);
    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    const signature = clean(body.signature, 120);
    const version = clean(body.version, 10);
    if (!org || !regNo || !country || !name || !title || !email || !signature || !version)
        return json({ ok: false, error: "Please fill in every field." }, 400);
    if (!EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    if (body.agree !== true) return json({ ok: false, error: "Please confirm you have read the MOU and may sign it." }, 400);
    if (norm(signature) !== norm(name)) return json({ ok: false, field: "signature", error: "Type your full name exactly as above to sign." }, 400);
    if (!VERSION.test(version)) return json({ ok: false, error: "Please reload the page and try again." }, 400);

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const agent = request.headers.get("user-agent")?.slice(0, 300) ?? null;
    let id: string;
    try {
        const rows = (await sql`
            insert into vybd_giveback_mou (org, reg_no, country, name, title, email, signature, version, ip, user_agent)
            values (${org}, ${regNo}, ${country}, ${name}, ${title}, ${email}, ${signature}, ${version}, ${ip}, ${agent})
            returning id`) as { id: string }[];
        id = String(rows[0].id);
    } catch (err) {
        console.error("give-back MOU signature failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    const lines = [
        `**Give-back MOU signed by ${org}** (signature #${id}, MOU version ${version})`,
        `Signed by: ${name}, ${title}`,
        `Email: ${email}`,
        `Registration number: ${regNo}`,
        `Country: ${country}`,
        "Next: check this organization was approved, then countersign and send them a copy.",
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd Give-back", lines.join("\n"));
    return json({ ok: true });
}
