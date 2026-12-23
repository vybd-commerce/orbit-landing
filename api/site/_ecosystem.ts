/* /api/site/ecosystem: the /ecosystem partner sign-up, referral links and invites, the partner page
   (/ecosystem/partner) and the public logo wall. Needs db/migrations/008 and 011.

   POST (JSON)  sign-up: { company, name, title?, email, phone, country, us_regions?, site, role, services?, about?,
                logo?, show_logo?, consent, ref?, lang?, website? }
                Saves the partner as 'pending' with its own ref_code, links it to whoever referred it (the ?ref=
                code it came with, else the earliest invite for its email), posts to SITE_DISCORD_WEBHOOK_URL with a
                review link and answers { ok, link, dashboard } so the page can show the partner's referral link.
                `logo` is a data URL the page has already shrunk to 256px. Without one, the site's icon comes from
                Google's favicon service (a fixed host, so the server never fetches a URL a visitor typed).
                `website` is a honeypot.
   POST (JSON)  invite: { action: "invite", p, k, email, company? } from the partner page. Logs the invite; once the
                partner is approved, Vybd also emails the invitee (if email is set up).
   GET          { count, partners: [{ id, company, site, logo }] }: partners on the wall, logos as URLs.
   GET ?img=ID  a wall partner's logo, as an image.
   GET ?icon=example.com   the icon we'd use for that site, for the form's preview.
   GET ?ref=CODE           { company } of the partner behind a referral code, for "Invited by ...".
   GET ?p=ID&k=SIG         the partner page's data: status, referral link, invites and who joined.
   GET ?review=ID&sig=…    the review page linked from Discord.
   POST (form)  { id, sig, action: approve | agreement | hide } from that page. A GET never changes anything,
                because Discord fetches links in messages to build previews.

   Every signed link is an HMAC under SITE_ADMIN_PASSWORD (review: "eco-review:ID", partner page: "eco-partner:ID").
   Email goes out through Resend when RESEND_API_KEY and ECOSYSTEM_MAIL_FROM are set; without them nothing is
   emailed and the Discord message says so.

   A logo shows on the wall once the partner is approved AND has signed the referral agreement. */
import { clean, esc, json, notifyDiscord, oneOf, same, sessionToken, sql } from "../oc/_lib.js";
import { normalizeWebsite } from "./_url.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HOST = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const LOGO = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
const CODE = /^[a-z0-9]{6,16}$/;
const MAX_LOGO = 280_000; // data URL characters, about 200 KB of image
const MAX_BODY = 320_000;
const ROLES = ["refer", "receive", "both"] as const;
const LANGS = ["en", "zh", "ko", "ja", "fr", "es"] as const;
const ACTIONS = ["approve", "agreement", "hide"] as const;
const SIGNUPS_PER_10_MIN = 40; // all visitors together: a brake on scripted sign-ups
const INVITES_PER_DAY = 50; // per partner

/* Keep in step with SERVICES in redesign/v2-site/src/ecosystem.html. */
export const SERVICES = [
    "Market-entry consulting",
    "Export & trade advisory",
    "Agency or studio",
    "Investor or accelerator",
    "3PL & fulfillment",
    "Packaging & labeling",
    "Customs & freight",
    "Compliance (FDA, FCC, CPSC)",
    "Accounting & tax",
    "Retail & marketplace ops",
    "Robotics integration",
    "Field service & maintenance",
    "Equipment leasing & finance",
    "Other",
] as const;

type Row = Record<string, unknown>;

const secret = () => (process.env.SITE_ADMIN_PASSWORD ?? "").trim();
const sign = (label: string, id: number) => sessionToken(secret(), `${label}:${id}`);
const signReview = (id: number) => sign("eco-review", id);
const signPartner = (id: number) => sign("eco-partner", id);

/* A phone number: digits with the usual separators, 7 to 15 digits in all. */
function phoneOf(v: unknown) {
    const s = clean(v, 40);
    if (!s || !/^\+?[\d\s().-]+$/.test(s)) return null;
    const digits = s.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15 ? s : null;
}

function newCode() {
    const abc = "abcdefghjkmnpqrstuvwxyz23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

const partnerLink = async (origin: string, id: number) => `${origin}/ecosystem/partner?p=${id}&k=${await signPartner(id)}`;
const referralLink = (origin: string, code: string) => `${origin}/ecosystem?ref=${code}`;

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
    try {
        const text = await request.text();
        if (text.length > MAX_BODY) return null;
        const body = JSON.parse(text);
        return body && typeof body === "object" && !Array.isArray(body) ? body : null;
    } catch {
        return null;
    }
}

/* Email through Resend. Never throws; false when email isn't set up or the send failed. */
const mailReady = () => !!process.env.RESEND_API_KEY && !!process.env.ECOSYSTEM_MAIL_FROM;
async function sendMail(to: string, subject: string, text: string) {
    if (!mailReady()) return false;
    try {
        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
            body: JSON.stringify({ from: process.env.ECOSYSTEM_MAIL_FROM, to: [to], reply_to: "hello@vybd.ai", subject, text }),
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) console.error("ecosystem mail failed", res.status, await res.text().catch(() => ""));
        return res.ok;
    } catch (err) {
        console.error("ecosystem mail failed", err);
        return false;
    }
}

const welcomeMail = (company: string, link: string, dash: string) =>
    `Hi,

Thanks for joining the Vybd Ecosystem with ${company}. We review every sign-up within 3 working days.

Your referral link:
${link}
Send it to brands. Anyone who signs up through it is credited to you.

See who you invited, who is waiting for review and who joined:
${dash}
Keep this link private. It works without a password.

After we approve you, we'll send the one-page referral agreement. No fee is due without it, and your logo goes on the partner wall once it's signed.

Questions? Reply to this email.

Vybd`;

const approvedMail = (company: string, dash: string) =>
    `Hi,

${company} is approved for the Vybd Ecosystem.

Next, we'll send you the one-page referral agreement. Once it's signed, your logo goes on the partner wall at vybd.ai/ecosystem and referral fees can be paid.

Your partner page, with your referral link and everyone you invited:
${dash}

Vybd`;

const inviteMail = (from: string, link: string) =>
    `Hi,

${from} invited you to the Vybd Ecosystem, a referral network for 3PLs, packaging suppliers, customs brokers, consultants and other companies that work with brands selling in the US.

Partners refer brands to Vybd and earn 2% of what each brand pays Vybd for its first 6 to 12 months. Vybd refers brands to partners on the same terms.

Join in 2 minutes:
${link}

You got this email because ${from} entered your address. If you don't want to hear about it, ignore this email: we won't write again.

Vybd`;

/* The site's icon from Google's favicon service, as a data URL, or null when it has none. */
async function siteIcon(host: string): Promise<string | null> {
    try {
        const res = await fetch(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=256`, {
            signal: AbortSignal.timeout(4000),
        });
        const type = res.headers.get("content-type")?.split(";")[0] ?? "";
        if (!res.ok || !/^image\/(png|webp|jpeg)$/.test(type)) return null;
        const buf = new Uint8Array(await res.arrayBuffer());
        if (buf.length < 200 || buf.length > 200_000) return null; // tiny = Google's blank globe
        let bin = "";
        for (const b of buf) bin += String.fromCharCode(b);
        return `data:${type};base64,${btoa(bin)}`;
    } catch {
        return null;
    }
}

function image(dataUrl: string, cache: string) {
    const [head, b64] = dataUrl.split(",", 2);
    const type = head.slice(5, head.indexOf(";"));
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return new Response(bytes, {
        headers: { "content-type": type, "cache-control": cache, "x-content-type-options": "nosniff" },
    });
}

const page = (body: string, status = 200) =>
    new Response(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Ecosystem review</title>
<style>body{font:16px/1.5 -apple-system,"Segoe UI",sans-serif;max-width:620px;margin:8vh auto;padding:0 20px;color:#0B1A33;background:#F6F5F1}
img{width:120px;height:120px;object-fit:contain;background:#fff;border:1px solid #ddd;border-radius:20px;padding:12px}
dt{color:#4A5567;font-size:13px;margin-top:12px}dd{margin:0}form{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
button{font:inherit;font-weight:600;padding:12px 22px;border:0;border-radius:999px;cursor:pointer}
.ok{background:#2CC9A6}.no{background:#fff;box-shadow:inset 0 0 0 1px #0B1A33}.note{color:#4A5567;font-size:14px}</style></head><body>${body}</body></html>`,
        { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } },
    );

async function checked(id: number, sig: string | null, signer: (id: number) => Promise<string>) {
    return !!secret() && !!sig && Number.isSafeInteger(id) && id > 0 && same(sig, await signer(id));
}

/* What a partner sees for someone they brought in. */
function stageOf(status: unknown) {
    return status === "approved" ? "joined" : status === "hidden" ? "declined" : "pending";
}

async function dashboard(origin: string, id: number) {
    const [p] = (await sql`
        select id, company, name, status, ref_code, created_at, approved_at, agreement_signed_at, show_logo
        from vybd_ecosystem_partners where id = ${id}`) as Row[];
    if (!p) return null;
    const [invites, referred] = (await Promise.all([
        sql`select i.email, i.company, i.created_at, i.emailed_at, j.company as joined_company, j.status as joined_status
            from vybd_ecosystem_invites i left join vybd_ecosystem_partners j on j.id = i.joined_id
            where i.partner_id = ${id} order by i.created_at desc limit 500`,
        sql`select id, company, email, status, created_at from vybd_ecosystem_partners
            where referred_by = ${id} order by created_at desc limit 500`,
    ])) as Row[][];

    /* One row per person: invites first, then sign-ups that came straight through the link. */
    const seen = new Set<string>();
    type Person = { company: string | null; email: string | null; stage: string; emailed: boolean; date: unknown };
    const people: Person[] = invites.map((i) => {
        seen.add(String(i.email));
        return {
            company: (i.joined_company ?? i.company ?? null) as string | null,
            email: i.email as string,
            stage: i.joined_status ? stageOf(i.joined_status) : "invited",
            emailed: !!i.emailed_at,
            date: i.created_at,
        };
    });
    for (const r of referred) {
        if (seen.has(String(r.email).toLowerCase())) continue;
        /* They came through the link without being invited by email: show their company, not their address. */
        people.push({ company: r.company as string, email: null, stage: stageOf(r.status), emailed: false, date: r.created_at });
    }
    const counts = { invited: 0, pending: 0, joined: 0, declined: 0 } as Record<string, number>;
    for (const x of people) counts[x.stage]++;

    return {
        ok: true,
        partner: {
            company: p.company,
            status: p.status,
            onWall: p.status === "approved" && !!p.agreement_signed_at && !!p.show_logo,
            agreement: !!p.agreement_signed_at,
            since: p.created_at,
        },
        link: referralLink(origin, String(p.ref_code)),
        canEmail: p.status === "approved" && mailReady(),
        people,
        counts,
    };
}

export async function GET(request: Request) {
    const url = new URL(request.url);
    const q = url.searchParams;

    if (q.has("icon")) {
        const host = (q.get("icon") ?? "").toLowerCase().replace(/^www\./, "");
        if (!HOST.test(host)) return new Response("Bad host", { status: 400 });
        const icon = await siteIcon(host);
        return icon ? image(icon, "public, max-age=86400") : new Response(null, { status: 204 });
    }

    if (q.has("img")) {
        const id = Number(q.get("img"));
        if (!Number.isSafeInteger(id)) return new Response("Not found", { status: 404 });
        const [row] = await sql`
            select logo from vybd_ecosystem_partners
            where id = ${id} and status = 'approved' and agreement_signed_at is not null and show_logo and logo is not null`;
        return row ? image(row.logo as string, "public, max-age=3600, s-maxage=86400") : new Response("Not found", { status: 404 });
    }

    if (q.has("ref")) {
        const code = (q.get("ref") ?? "").toLowerCase();
        if (!CODE.test(code)) return json({ ok: false }, 404);
        const [row] = await sql`select company from vybd_ecosystem_partners where ref_code = ${code} and status <> 'hidden'`;
        return row ? json({ ok: true, company: row.company }) : json({ ok: false }, 404);
    }

    if (q.has("p")) {
        const id = Number(q.get("p"));
        if (!(await checked(id, q.get("k"), signPartner))) return json({ ok: false, error: "This link isn't valid. Email hello@vybd.ai and we'll send you a new one." }, 403);
        try {
            const data = await dashboard(url.origin, id);
            return data ? json(data) : json({ ok: false, error: "We couldn't find this partner." }, 404);
        } catch (err) {
            console.error("ecosystem dashboard failed", err);
            return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
        }
    }

    if (q.has("review")) {
        const id = Number(q.get("review"));
        const sig = q.get("sig");
        if (!(await checked(id, sig, signReview))) return page("<p>This review link isn't valid.</p>", 403);
        const [p] = (await sql`
            select p.*, r.company as referrer from vybd_ecosystem_partners p
            left join vybd_ecosystem_partners r on r.id = p.referred_by where p.id = ${id}`) as Row[];
        if (!p) return page("<p>Not found.</p>", 404);
        const [{ c: invited }] = (await sql`select count(*)::int as c from vybd_ecosystem_invites where partner_id = ${id}`) as Row[];
        const logo = p.logo && LOGO.test(p.logo as string) ? `<img src="${esc(p.logo)}" alt="">` : "<p><i>No logo</i></p>";
        const status = p.status === "approved" ? (p.agreement_signed_at ? "approved, agreement signed (on the wall)" : "approved, waiting for the agreement") : String(p.status);
        const buttons = [
            p.status !== "approved" ? `<button class="ok" name="action" value="approve">Approve</button>` : "",
            p.status === "approved" && !p.agreement_signed_at ? `<button class="ok" name="action" value="agreement">Agreement signed: show on the wall</button>` : "",
            p.status !== "hidden" ? `<button class="no" name="action" value="hide">Decline / hide</button>` : "",
        ].join("");
        return page(`<h1>${esc(p.company)}</h1>${logo}
<dl><dt>Status</dt><dd>${esc(status)}${p.show_logo ? "" : " (asked not to show the logo)"}</dd>
<dt>Contact</dt><dd>${esc(p.name)}${p.title ? `, ${esc(p.title)}` : ""} · <a href="mailto:${esc(p.email)}">${esc(p.email)}</a> · ${esc(p.phone ?? "-")}</dd>
<dt>Website</dt><dd><a href="${esc(p.site)}" rel="noopener noreferrer">${esc(p.site)}</a></dd>
<dt>Based in</dt><dd>${esc(p.country ?? "-")}</dd>
<dt>Covers in the US</dt><dd>${esc(p.us_regions ?? "-")}</dd>
<dt>Wants to</dt><dd>${esc(p.role)}</dd>
<dt>Services</dt><dd>${esc((p.services as string[]).join(", ") || "-")}</dd>
<dt>Referred by</dt><dd>${esc(p.referrer ?? "-")}</dd>
<dt>Has invited</dt><dd>${esc(invited)}</dd>
<dt>Notes</dt><dd>${esc(p.about ?? "-")}</dd></dl>
${buttons ? `<form method="post" action="/api/site/ecosystem">
<input type="hidden" name="id" value="${id}"><input type="hidden" name="sig" value="${esc(sig)}">${buttons}</form>` : ""}
<p class="note">Approving emails the partner${mailReady() ? "" : " (email isn't set up: send it yourself)"}. The logo goes on the wall only after the agreement is signed.</p>`);
    }

    try {
        const rows = await sql`
            select id, company, site, logo is not null and show_logo as has_logo
            from vybd_ecosystem_partners where status = 'approved' and agreement_signed_at is not null
            order by agreement_signed_at desc, id desc limit 500`;
        const partners = rows
            .filter((r) => r.has_logo)
            .map((r) => ({ id: Number(r.id), company: r.company, site: r.site, logo: `/api/site/ecosystem?img=${r.id}` }));
        return new Response(JSON.stringify({ count: rows.length, partners }), {
            headers: { "content-type": "application/json", "cache-control": "public, max-age=30, s-maxage=30, stale-while-revalidate=300" },
        });
    } catch (err) {
        console.error("ecosystem wall failed", err);
        return json({ count: 0, partners: [] }, 500);
    }
}

async function review(request: Request) {
    const form = await request.formData().catch(() => null);
    const id = Number(form?.get("id"));
    const sig = String(form?.get("sig") ?? "");
    const action = oneOf(form?.get("action"), ACTIONS);
    if (!action || !(await checked(id, sig, signReview))) return page("<p>This review link isn't valid.</p>", 403);
    const origin = new URL(request.url).origin;
    let note = "";
    if (action === "approve") {
        const [p] = (await sql`
            update vybd_ecosystem_partners set status = 'approved', approved_at = coalesce(approved_at, now()), reviewed_at = now()
            where id = ${id} returning company, email`) as Row[];
        if (p) {
            const sent = await sendMail(String(p.email), "You're approved for the Vybd Ecosystem", approvedMail(String(p.company), await partnerLink(origin, id)));
            note = sent
                ? "Approved, and we emailed them. Send the referral agreement next."
                : `Approved. Email isn't set up, so send them their partner page yourself: ${esc(await partnerLink(origin, id))}`;
        }
    } else if (action === "agreement") {
        await sql`update vybd_ecosystem_partners set agreement_signed_at = now(), reviewed_at = now() where id = ${id} and status = 'approved'`;
        note = "Agreement recorded. The logo shows on the wall within a minute (if they chose to show it).";
    } else {
        await sql`update vybd_ecosystem_partners set status = 'hidden', reviewed_at = now() where id = ${id}`;
        note = "Hidden. They're off the wall, and their referrals list shows them as declined.";
    }
    return page(`<p>${note}</p><p><a href="/api/site/ecosystem?review=${id}&amp;sig=${esc(sig)}">Back</a></p>`);
}

async function invite(request: Request, body: Record<string, unknown>) {
    const id = Number(body.p);
    if (!(await checked(id, typeof body.k === "string" ? body.k : null, signPartner))) return json({ ok: false, error: "This link isn't valid." }, 403);
    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    if (!email || !EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    const company = clean(body.company, 120);

    const [me] = (await sql`select company, email, status, ref_code from vybd_ecosystem_partners where id = ${id}`) as Row[];
    if (!me || me.status === "hidden") return json({ ok: false, error: "This partner account is closed." }, 403);
    if (String(me.email).toLowerCase() === email) return json({ ok: false, field: "email", error: "That's your own email." }, 400);
    const [{ c: today }] = (await sql`select count(*)::int as c from vybd_ecosystem_invites where partner_id = ${id} and created_at > now() - interval '1 day'`) as Row[];
    if (Number(today) >= INVITES_PER_DAY) return json({ ok: false, error: `That's ${INVITES_PER_DAY} invites today. Please try again tomorrow.` }, 429);

    /* Already a partner? Then there's nothing to invite them to; show them as theirs only if they came through this partner. */
    const [existing] = (await sql`select id, referred_by from vybd_ecosystem_partners where lower(email) = ${email} and status <> 'hidden' limit 1`) as Row[];
    if (existing && Number(existing.referred_by) !== id) return json({ ok: false, field: "email", error: "This person is already in the Vybd Ecosystem." }, 409);

    const [row] = (await sql`
        insert into vybd_ecosystem_invites (partner_id, email, company, joined_id)
        values (${id}, ${email}, ${company}, ${existing ? Number(existing.id) : null})
        on conflict (partner_id, email) do nothing returning id`) as Row[];
    if (!row) return json({ ok: false, field: "email", error: "You've already invited this email." }, 409);

    let emailed = false;
    if (!existing && me.status === "approved") {
        emailed = await sendMail(email, `${me.company} invited you to the Vybd Ecosystem`, inviteMail(String(me.company), referralLink(new URL(request.url).origin, String(me.ref_code))));
        if (emailed) await sql`update vybd_ecosystem_invites set emailed_at = now() where id = ${row.id}`;
    }
    return json({ ok: true, emailed });
}

export async function POST(request: Request) {
    if ((request.headers.get("content-type") ?? "").startsWith("application/x-www-form-urlencoded")) return review(request);

    const body = await readBody(request);
    if (!body) return json({ ok: false, error: "Could not read that. If you added a big logo, try a smaller one." }, 400);
    if (body.action === "invite") return invite(request, body);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const company = clean(body.company, 120);
    const name = clean(body.name, 120);
    const title = clean(body.title, 120);
    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    const rawPhone = clean(body.phone, 40);
    const country = clean(body.country, 80);
    const usRegions = clean(body.us_regions, 300);
    const rawSite = clean(body.site, 300);
    if (!company || !name || !email || !rawPhone || !country || !rawSite) return json({ ok: false, error: "Please fill in every required field." }, 400);
    if (!EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    const phone = phoneOf(rawPhone);
    if (!phone) return json({ ok: false, field: "phone", error: "Enter a phone number with the country code, like +1 312 555 0123." }, 400);
    const site = normalizeWebsite(rawSite);
    if (!site) return json({ ok: false, field: "site", error: "Enter a website, like example.com." }, 400);
    if (body.consent !== true) return json({ ok: false, field: "consent", error: "Please agree to the terms to join." }, 400);

    const role = oneOf(body.role, ROLES) ?? "both";
    const services = Array.isArray(body.services)
        ? [...new Set(body.services.filter((s): s is (typeof SERVICES)[number] => oneOf(s, SERVICES) !== null))]
        : [];
    const about = typeof body.about === "string" ? body.about.trim().slice(0, 1500) || null : null;
    const showLogo = body.show_logo !== false;
    const refCode = typeof body.ref === "string" && CODE.test(body.ref.toLowerCase()) ? body.ref.toLowerCase() : null;
    const lang = oneOf(body.lang, LANGS);
    const origin = new URL(request.url).origin;

    try {
        /* One sign-up per email. Send the existing partner their links again rather than showing them here. */
        const [dupe] = (await sql`select id, company, ref_code from vybd_ecosystem_partners where lower(email) = ${email} and status <> 'hidden' limit 1`) as Row[];
        if (dupe) {
            const sent = await sendMail(email, "Your Vybd Ecosystem links", welcomeMail(String(dupe.company), referralLink(origin, String(dupe.ref_code)), await partnerLink(origin, Number(dupe.id))));
            return json({
                ok: false,
                code: "exists",
                error: sent
                    ? "This email is already in the Vybd Ecosystem. We've emailed your referral link and partner page to it again."
                    : "This email is already in the Vybd Ecosystem. Email hello@vybd.ai and we'll send your partner page again.",
            }, 409);
        }
        const [{ c: recent }] = (await sql`select count(*)::int as c from vybd_ecosystem_partners where created_at > now() - interval '10 minutes'`) as Row[];
        if (Number(recent) >= SIGNUPS_PER_10_MIN) return json({ ok: false, error: "We're getting a lot of sign-ups right now. Please try again in a few minutes." }, 429);
    } catch (err) {
        console.error("ecosystem sign-up check failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    let logo: string | null = null;
    let logoSource: "upload" | "site" | null = null;
    if (typeof body.logo === "string" && body.logo) {
        if (body.logo.length > MAX_LOGO || !LOGO.test(body.logo)) {
            return json({ ok: false, field: "logo", error: "That logo didn't work. Try a PNG or JPG under 2 MB." }, 400);
        }
        logo = body.logo;
        logoSource = "upload";
    } else {
        logo = await siteIcon(new URL(site).hostname.replace(/^www\./, ""));
        logoSource = logo ? "site" : null;
    }

    let id: number;
    let code = newCode();
    let referrer: Row | undefined;
    try {
        /* Who gets credit: the referral link it arrived with, else whoever invited this email first. */
        if (refCode) [referrer] = (await sql`select id, company from vybd_ecosystem_partners where ref_code = ${refCode} and status <> 'hidden'`) as Row[];
        if (!referrer) {
            [referrer] = (await sql`
                select p.id, p.company from vybd_ecosystem_invites i join vybd_ecosystem_partners p on p.id = i.partner_id
                where i.email = ${email} and p.status <> 'hidden' order by i.created_at limit 1`) as Row[];
        }
        for (let tries = 0; ; tries++) {
            try {
                const [row] = await sql`
                    insert into vybd_ecosystem_partners (company, name, title, email, phone, country, us_regions, site, role, services, about,
                        logo, logo_source, show_logo, ref, ref_code, referred_by, consent_at, lang)
                    values (${company}, ${name}, ${title}, ${email}, ${phone}, ${country}, ${usRegions}, ${site}, ${role}, ${services}, ${about},
                        ${logo}, ${logoSource}, ${showLogo}, ${refCode}, ${code}, ${referrer ? Number(referrer.id) : null}, now(), ${lang})
                    returning id`;
                id = Number(row.id);
                break;
            } catch (err) {
                if (tries < 3 && /ref_idx|unique/i.test(String(err))) {
                    code = newCode(); // a code collision: try another
                    continue;
                }
                throw err;
            }
        }
        await sql`update vybd_ecosystem_invites set joined_id = ${id} where email = ${email} and joined_id is null`;
    } catch (err) {
        console.error("ecosystem sign-up failed", err);
        return json({ ok: false, error: "That did not go through. Please try again, or email hello@vybd.ai." }, 500);
    }

    const link = referralLink(origin, code);
    const dash = secret() ? await partnerLink(origin, id) : null;
    const mailed = dash ? await sendMail(email, "Welcome to the Vybd Ecosystem: your referral link", welcomeMail(company, link, dash)) : false;

    const [sameSite] = (await sql`
        select id, company from vybd_ecosystem_partners where id <> ${id} and site = ${site} and status <> 'hidden' limit 1`) as Row[];
    const reviewLink = secret() ? `${origin}/api/site/ecosystem?review=${id}&sig=${await signReview(id)}` : "(set SITE_ADMIN_PASSWORD to get review links)";
    const roleText = { refer: "refer brands to Vybd", receive: "get brands from Vybd", both: "both ways" }[role];
    const lines = [
        `**New ecosystem partner: ${company}** (review within 3 working days)`,
        `Name: ${name}${title ? `, ${title}` : ""}`,
        `Email: ${email} · Phone: ${phone}`,
        `Website: ${site}${sameSite ? ` (same website as #${sameSite.id} ${sameSite.company})` : ""}`,
        `Based in: ${country}${usRegions ? ` · US coverage: ${usRegions}` : ""}`,
        `Wants to: ${roleText}`,
        `Services: ${services.join(", ") || "-"}`,
        `Logo: ${logoSource ?? "none"}${showLogo ? "" : " (not for the wall)"}`,
        `Referred by: ${referrer ? `${referrer.company} (#${referrer.id})` : "-"}`,
        `Notes: ${about ?? "-"}`,
        `Welcome email: ${mailed ? "sent" : "not sent (email isn't set up)"}`,
        `Review: ${reviewLink}`,
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd Ecosystem", lines.join("\n"));
    return json({ ok: true, link, dashboard: dash, emailed: mailed });
}
