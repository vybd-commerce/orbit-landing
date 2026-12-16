/* /api/site/ecosystem: the /ecosystem partner sign-up and the public logo wall.

   POST (JSON)  { company, name, email, site, role, services?, about?, logo?, show_logo?, ref?, lang?, website? }
                Saves to vybd_ecosystem_partners as 'pending', then posts to SITE_DISCORD_WEBHOOK_URL with a
                review link. `logo` is a data URL the page has already shrunk to 256px (PNG, WebP or JPEG).
                Without one, the site's icon is fetched from Google's favicon service (a fixed host, so the
                server never fetches a URL a visitor typed). `website` is a honeypot.
   GET          { count, partners: [{ id, company, site, logo }] }: approved partners, logos as URLs.
   GET ?img=ID  an approved partner's logo, as an image.
   GET ?icon=example.com   the icon we'd use for that site, for the form's preview.
   GET ?review=ID&sig=…    the review page linked from Discord (sig = HMAC under SITE_ADMIN_PASSWORD).
   POST (form)  { id, sig, action: approve | hide } from that page. A GET never changes anything,
                because Discord fetches links in messages to build previews. */
import { clean, esc, json, notifyDiscord, oneOf, same, sessionToken, sql } from "../oc/_lib.js";
import { normalizeWebsite } from "./_url.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HOST = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const LOGO = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
const MAX_LOGO = 280_000; // data URL characters, about 200 KB of image
const MAX_BODY = 320_000;
const ROLES = ["refer", "receive", "both"] as const;
const LANGS = ["en", "zh", "ko", "ja", "fr", "es"] as const;
const ACTIONS = ["approve", "hide"] as const;

/* Keep in step with SERVICES in src/pages/redesign/EcosystemPage.tsx. */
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

const secret = () => (process.env.SITE_ADMIN_PASSWORD ?? "").trim();
const sign = (id: number) => sessionToken(secret(), `eco-review:${id}`);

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
<style>body{font:16px/1.5 -apple-system,"Segoe UI",sans-serif;max-width:560px;margin:8vh auto;padding:0 20px;color:#0B1A33;background:#F6F5F1}
img{width:120px;height:120px;object-fit:contain;background:#fff;border:1px solid #ddd;border-radius:20px;padding:12px}
dt{color:#5B6577;font-size:13px;margin-top:12px}dd{margin:0}form{display:flex;gap:12px;margin-top:28px}
button{font:inherit;font-weight:600;padding:12px 22px;border:0;border-radius:999px;cursor:pointer}
.ok{background:#2CC9A6}.no{background:#fff;box-shadow:inset 0 0 0 1px #0B1A33}</style></head><body>${body}</body></html>`,
        { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } },
    );

async function checked(id: number, sig: string | null) {
    return !!secret() && !!sig && Number.isSafeInteger(id) && id > 0 && same(sig, await sign(id));
}

export async function GET(request: Request) {
    const q = new URL(request.url).searchParams;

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
            where id = ${id} and status = 'approved' and show_logo and logo is not null`;
        return row ? image(row.logo as string, "public, max-age=3600, s-maxage=86400") : new Response("Not found", { status: 404 });
    }

    if (q.has("review")) {
        const id = Number(q.get("review"));
        const sig = q.get("sig");
        if (!(await checked(id, sig))) return page("<p>This review link isn't valid.</p>", 403);
        const [p] = await sql`select * from vybd_ecosystem_partners where id = ${id}`;
        if (!p) return page("<p>Not found.</p>", 404);
        const logo = p.logo && LOGO.test(p.logo as string) ? `<img src="${esc(p.logo)}" alt="">` : "<p><i>No logo</i></p>";
        return page(`<h1>${esc(p.company)}</h1>${logo}
<dl><dt>Status</dt><dd>${esc(p.status)}${p.show_logo ? "" : " (asked not to show the logo)"}</dd>
<dt>Contact</dt><dd>${esc(p.name)} · ${esc(p.email)}</dd>
<dt>Website</dt><dd><a href="${esc(p.site)}" rel="noopener noreferrer">${esc(p.site)}</a></dd>
<dt>Wants to</dt><dd>${esc(p.role)}</dd>
<dt>Services</dt><dd>${esc((p.services as string[]).join(", ") || "-")}</dd>
<dt>Notes</dt><dd>${esc(p.about ?? "-")}</dd></dl>
<form method="post" action="/api/site/ecosystem">
<input type="hidden" name="id" value="${id}"><input type="hidden" name="sig" value="${esc(sig)}">
<button class="ok" name="action" value="approve">Approve: show on the wall</button>
<button class="no" name="action" value="hide">Hide</button></form>`);
    }

    try {
        const rows = await sql`
            select id, company, site, logo is not null and show_logo as has_logo
            from vybd_ecosystem_partners where status = 'approved'
            order by reviewed_at desc nulls last, id desc limit 500`;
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
    if (!action || !(await checked(id, sig))) return page("<p>This review link isn't valid.</p>", 403);
    const status = action === "approve" ? "approved" : "hidden";
    await sql`update vybd_ecosystem_partners set status = ${status}, reviewed_at = now() where id = ${id}`;
    return page(`<p>${action === "approve" ? "Approved. The logo shows on the wall within a minute." : "Hidden."}</p>
<p><a href="/api/site/ecosystem?review=${id}&amp;sig=${esc(sig)}">Back</a></p>`);
}

export async function POST(request: Request) {
    if ((request.headers.get("content-type") ?? "").startsWith("application/x-www-form-urlencoded")) return review(request);

    const body = await readBody(request);
    if (!body) return json({ ok: false, error: "Could not read that. If you added a big logo, try a smaller one." }, 400);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const company = clean(body.company, 120);
    const name = clean(body.name, 120);
    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    const rawSite = clean(body.site, 300);
    if (!email || !EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);
    if (!company || !name || !rawSite) return json({ ok: false, error: "Please fill in every required field." }, 400);
    const site = normalizeWebsite(rawSite);
    if (!site) return json({ ok: false, field: "site", error: "Enter a website, like example.com." }, 400);

    const role = oneOf(body.role, ROLES) ?? "both";
    const services = Array.isArray(body.services)
        ? [...new Set(body.services.filter((s): s is (typeof SERVICES)[number] => oneOf(s, SERVICES) !== null))]
        : [];
    const about = typeof body.about === "string" ? body.about.trim().slice(0, 1500) || null : null;
    const showLogo = body.show_logo !== false;
    const ref = clean(body.ref, 60);
    const lang = oneOf(body.lang, LANGS);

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
    try {
        const [row] = await sql`
            insert into vybd_ecosystem_partners (company, name, email, site, role, services, about, logo, logo_source, show_logo, ref, lang)
            values (${company}, ${name}, ${email}, ${site}, ${role}, ${services}, ${about}, ${logo}, ${logoSource}, ${showLogo}, ${ref}, ${lang})
            returning id`;
        id = Number(row.id);
    } catch (err) {
        console.error("ecosystem sign-up failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }

    const origin = new URL(request.url).origin;
    const reviewLink = secret() ? `${origin}/api/site/ecosystem?review=${id}&sig=${await sign(id)}` : "(set SITE_ADMIN_PASSWORD to get review links)";
    const roleText = { refer: "refer brands to Vybd", receive: "get brands from Vybd", both: "both ways" }[role];
    const lines = [
        `**New ecosystem partner: ${company}**`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Website: ${site}`,
        `Wants to: ${roleText}`,
        `Services: ${services.join(", ") || "-"}`,
        `Logo: ${logoSource ?? "none"}${showLogo ? "" : " (not for the wall)"}`,
        `Came via: ${ref ?? "-"}`,
        `Notes: ${about ?? "-"}`,
        `Review: ${reviewLink}`,
    ];
    await notifyDiscord(process.env.SITE_DISCORD_WEBHOOK_URL, "Vybd Ecosystem", lines.join("\n"));
    return json({ ok: true });
}
