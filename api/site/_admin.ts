/* GET /api/site/admin  (served at /analytics via vercel.json)
   Password-protected view of what vybd.ai captures: consented visitor events from vybd_site_events
   (redesign/v2-site/src/analytics.js -> api/site/track.ts) and /book requests from vybd_book_requests.
   Sign-in form; password = SITE_ADMIN_PASSWORD (Vercel env var), kept as an HttpOnly cookie for 14 days.
   ?days=7|30|90 picks the range (default 30). ?format=csv downloads the book requests. */
import { esc, hasSession, same, sessionToken, sql } from "../oc/_lib.js";
import { REVENUE_LABEL } from "./_book.js";

type Row = Record<string, unknown>;

const COOKIE = "site_admin";
const LABEL = "site-admin-session-v1";
const PATH = "/analytics";
const RANGES = [7, 30, 90] as const;
const secret = () => (process.env.SITE_ADMIN_PASSWORD ?? "").trim();

/* The one prop worth grouping by for each event (see the V.track calls in redesign/v2-site/src). */
const DETAIL: Record<string, string> = {
    "Book Call Click": "location", "CTA Click": "cta", "Plan Click": "plan", "Nav Click": "target",
    "Outbound Click": "target", "Social Page Click": "location", "Section View": "section", "Scroll Depth": "depth",
    "Calculator Band": "band", "Capability Open": "card", "Capabilities End": "mode", "Who Tab": "segment",
    "Language Change": "to", Consent: "choice",
};

const CSS = `
:root { --paper:#F6F5F1; --card:#fff; --ink:#0B1A33; --ink-3:#5B6577; --line:rgba(11,26,51,.1); --mint:#2CC9A6; --mint-d:#13987F; --red:#C2462F; }
* { box-sizing:border-box; margin:0; }
body { background:var(--paper); color:var(--ink); font:15px/1.45 Satoshi, -apple-system, "Segoe UI", sans-serif; padding:32px clamp(16px,4vw,48px) 64px; }
h1 { font-size:32px; letter-spacing:-.03em; } h2 { font-size:18px; margin:40px 0 12px; letter-spacing:-.01em; }
a { color:var(--ink); text-underline-offset:.2em; }
.muted { color:var(--ink-3); } .nowrap { white-space:nowrap; } .num { text-align:right; font-variant-numeric:tabular-nums; }
.bar { display:flex; gap:8px 20px; align-items:baseline; flex-wrap:wrap; margin-top:8px; }
.range a { padding:4px 12px; border-radius:999px; text-decoration:none; border:1px solid var(--line); background:var(--card); }
.range a[aria-current] { background:var(--ink); color:#fff; border-color:var(--ink); }
.stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-top:24px; }
.stats div { background:var(--card); border:1px solid var(--line); border-radius:16px; padding:16px 18px; }
.stats b { display:block; font-size:28px; letter-spacing:-.02em; } .stats span { color:var(--ink-3); font-size:14px; }
.grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(320px,1fr)); gap:0 32px; }
table { border-collapse:collapse; width:100%; }
th, td { text-align:left; vertical-align:top; padding:8px 12px 8px 0; border-bottom:1px solid var(--line); }
th { font-weight:500; color:var(--ink-3); white-space:nowrap; font-size:13px; }
.wrap { overflow-x:auto; }
.spark { display:inline-block; height:8px; border-radius:4px; background:var(--mint); vertical-align:middle; min-width:2px; }
.err { margin-top:14px; color:var(--red); }
form.login { max-width:22rem; margin:12vh auto 0; display:flex; flex-direction:column; gap:12px; }
form.login input { font:inherit; font-size:17px; padding:12px 14px; border:1px solid rgba(11,26,51,.16); border-radius:12px; background:var(--card); }
form.login button { font:inherit; font-weight:600; padding:14px; border:0; border-radius:999px; background:var(--ink); color:#fff; cursor:pointer; }
`;

const page = (title: string, body: string, status = 200) =>
    new Response(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`,
        { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } },
    );

const loginPage = (message = "", status = 200) =>
    page("vybd.ai analytics | Sign in", `<form class="login" method="post" action="${PATH}">
<h1>vybd.ai analytics</h1>
<label for="pw" class="muted">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${message ? `<p class="err" role="alert">${esc(message)}</p>` : ""}
<button type="submit">Sign in</button></form>`, status);

export async function POST(request: Request) {
    const expected = secret();
    if (!expected) return loginPage("The password isn't set on the server (SITE_ADMIN_PASSWORD).", 500);
    let given = "";
    try { given = String((await request.formData()).get("password") ?? "").trim(); } catch { /* empty */ }
    if (!same(given, expected)) return loginPage("That password didn't match. Check for typos and try again.", 401);
    return new Response(null, {
        status: 303,
        headers: {
            location: PATH,
            "set-cookie": `${COOKIE}=${await sessionToken(expected, LABEL)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}`,
            "cache-control": "no-store",
        },
    });
}

const n = (v: unknown) => Number(v ?? 0);
const fmt = (v: unknown) => n(v).toLocaleString("en-US");
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "–");
const stamp = (v: unknown) =>
    v ? new Date(String(v)).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }) : "";

const csvCell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/* A small two-column table: label, count, and a bar scaled to the biggest row. */
function top(title: string, rows: Row[], empty = "Nothing yet.") {
    const max = Math.max(1, ...rows.map((r) => n(r.c)));
    return `<section><h2>${esc(title)}</h2><table><tbody>${
        rows.map((r) => `<tr><td>${esc(r.k ?? "(none)")}</td><td class="num">${fmt(r.c)}</td>
<td style="width:35%"><span class="spark" style="width:${Math.round((n(r.c) / max) * 100)}%"></span></td></tr>`).join("") ||
        `<tr><td class="muted">${empty}</td></tr>`
    }</tbody></table></section>`;
}

/* Book requests live in their own table; until its migration (005) is applied, show the page without them. */
async function bookRequests(days: number) {
    try {
        return (await sql`
            select email, site, revenue, message, route, lang, created_at from vybd_book_requests
            where created_at > now() - make_interval(days => ${days}) order by created_at desc limit 500`) as Row[];
    } catch {
        return null;
    }
}

/* Ecosystem partners and their invites (migrations 008 and 009); null until those are applied. */
async function ecosystem() {
    try {
        const [partners, invites] = (await Promise.all([
            sql`select p.id, p.company, p.email, p.phone, p.country, p.status, p.agreement_signed_at, p.created_at, r.company as referrer,
                       (select count(*) from vybd_ecosystem_invites i where i.partner_id = p.id)::int as invited,
                       (select count(*) from vybd_ecosystem_partners x where x.referred_by = p.id)::int as brought
                from vybd_ecosystem_partners p left join vybd_ecosystem_partners r on r.id = p.referred_by
                order by p.created_at desc limit 300`,
            sql`select i.email, i.company, i.created_at, p.company as inviter, j.company as joined, j.status as joined_status
                from vybd_ecosystem_invites i join vybd_ecosystem_partners p on p.id = i.partner_id
                left join vybd_ecosystem_partners j on j.id = i.joined_id order by i.created_at desc limit 300`,
        ])) as Row[][];
        return { partners, invites };
    } catch {
        return null;
    }
}

const ecoStage = (s: unknown) => (s === "approved" ? "Joined" : s === "hidden" ? "Declined" : s ? "Pending review" : "Invited");

export async function GET(request: Request) {
    const expected = secret();
    if (!(await hasSession(request, COOKIE, expected, LABEL))) return loginPage();

    const url = new URL(request.url);
    const asked = Number(url.searchParams.get("days"));
    const days = (RANGES as readonly number[]).includes(asked) ? asked : 30;
    const [requests, eco] = await Promise.all([bookRequests(days), ecosystem()]);

    if (url.searchParams.get("format") === "csv") {
        const cols = ["email", "site", "revenue", "message", "route", "lang", "created_at"];
        const rows = (requests ?? []).map((r) => ({ ...r, revenue: REVENUE_LABEL[r.revenue as keyof typeof REVENUE_LABEL] ?? r.revenue }));
        const body = [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell((r as Row)[c])).join(","))].join("\n");
        return new Response(body, {
            headers: {
                "content-type": "text/csv; charset=utf-8",
                "content-disposition": `attachment; filename="vybd-book-requests-${days}d.csv"`,
                "cache-control": "no-store",
            },
        });
    }

    /* visitor_hash rotates every UTC day, so a "visitor" is one browser on one day. */
    const [[totals], daily, paths, referrers, countries, sources, events, details] = (await Promise.all([
        sql`select count(*) filter (where event = 'Pageview') as views,
                   count(distinct (visitor_hash, created_at::date)) as visitors,
                   count(*) filter (where event = 'Book Call Click') as book_clicks,
                   count(*) filter (where event = 'Consent') as consents
            from vybd_site_events where created_at > now() - make_interval(days => ${days})`,
        sql`select to_char(created_at::date, 'Dy Mon DD') as d,
                   count(*) filter (where event = 'Pageview') as views,
                   count(distinct visitor_hash) as visitors,
                   count(*) filter (where event = 'Book Call Click') as book_clicks
            from vybd_site_events where created_at > now() - make_interval(days => ${days}) group by created_at::date order by created_at::date desc`,
        sql`select path as k, count(*) as c from vybd_site_events where created_at > now() - make_interval(days => ${days}) and event = 'Pageview' group by 1 order by 2 desc limit 12`,
        sql`select referrer as k, count(*) as c from vybd_site_events where created_at > now() - make_interval(days => ${days}) and event = 'Pageview' and referrer is not null group by 1 order by 2 desc limit 12`,
        sql`select country as k, count(distinct (visitor_hash, created_at::date)) as c from vybd_site_events where created_at > now() - make_interval(days => ${days}) group by 1 order by 2 desc limit 12`,
        sql`select concat_ws(' / ', utm_source, utm_medium, utm_campaign) as k, count(*) as c from vybd_site_events
            where created_at > now() - make_interval(days => ${days}) and event = 'Pageview' and utm_source is not null group by 1 order by 2 desc limit 12`,
        sql`select event as k, count(*) as c from vybd_site_events where created_at > now() - make_interval(days => ${days}) group by 1 order by 2 desc`,
        sql`select event, props, count(*) as c from vybd_site_events where created_at > now() - make_interval(days => ${days}) and event <> 'Pageview' group by 1, 2`,
    ])) as Row[][];

    /* Fold each event's props down to its one DETAIL key, then keep the top rows. */
    const folded = new Map<string, number>();
    for (const r of details) {
        const key = DETAIL[String(r.event)];
        const props = (r.props ?? {}) as Record<string, unknown>;
        const label = `${r.event}: ${key && props[key] != null ? String(props[key]) : "–"}`;
        folded.set(label, (folded.get(label) ?? 0) + n(r.c));
    }
    const clicks = [...folded].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, c]) => ({ k, c }));

    const maxViews = Math.max(1, ...daily.map((r) => n(r.views)));
    const range = RANGES.map((d) => `<a href="?days=${d}"${d === days ? ' aria-current="page"' : ""}>${d} days</a>`).join("");

    const html = `
<h1>vybd.ai analytics</h1>
<div class="bar"><span class="range">${range}</span>
<span class="muted">Only visitors who accepted the privacy banner on the home and social pages are counted. No IPs, no cookies.</span></div>

<div class="stats">
  <div><b>${fmt(totals?.visitors)}</b><span>visitors (daily unique)</span></div>
  <div><b>${fmt(totals?.views)}</b><span>pageviews</span></div>
  <div><b>${fmt(totals?.book_clicks)}</b><span>"Book a call" clicks · ${pct(n(totals?.book_clicks), n(totals?.visitors))} of visitors</span></div>
  <div><b>${requests ? fmt(requests.length) : "–"}</b><span>call requests sent${requests ? ` · ${pct(requests.length, n(totals?.book_clicks))} of clicks` : ""}</span></div>
  <div><b>${fmt(totals?.consents)}</b><span>accepted the banner</span></div>
</div>

<h2>By day</h2>
<div class="wrap"><table><thead><tr><th>Day (UTC)</th><th class="num">Visitors</th><th class="num">Pageviews</th><th class="num">Book clicks</th><th></th></tr></thead><tbody>
${daily.map((r) => `<tr><td class="nowrap">${esc(r.d)}</td><td class="num">${fmt(r.visitors)}</td><td class="num">${fmt(r.views)}</td>
<td class="num">${fmt(r.book_clicks)}</td><td style="width:40%"><span class="spark" style="width:${Math.round((n(r.views) / maxViews) * 100)}%"></span></td></tr>`).join("") ||
    `<tr><td colspan="5" class="muted">No events in this range.</td></tr>`}
</tbody></table></div>

<div class="grid">
${top("Pages", paths)}
${top("Referrers", referrers, "No referrers yet.")}
${top("Countries (visitors)", countries)}
${top("Campaigns (utm source / medium / campaign)", sources, "No tagged visits yet.")}
${top("Events", events)}
${top("What people clicked and saw", clicks)}
</div>

<h2>Call requests from /book</h2>
${requests === null
    ? `<p class="muted">The vybd_book_requests table isn't there yet: apply db/migrations/005_vybd_book_requests.sql.</p>`
    : `<p class="bar"><a href="?days=${days}&amp;format=csv">Download CSV</a></p>
<div class="wrap"><table><thead><tr><th>Email</th><th>Brand website</th><th>Revenue</th><th>Message</th><th>From</th><th>Lang</th><th>When (ET)</th></tr></thead><tbody>
${requests.map((r) => `<tr><td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></td><td>${esc(r.site)}</td>
<td class="nowrap">${esc(REVENUE_LABEL[r.revenue as keyof typeof REVENUE_LABEL] ?? r.revenue)}</td><td style="min-width:240px">${esc(r.message ?? "")}</td><td>${esc(r.route ?? "")}</td>
<td>${esc(r.lang ?? "")}</td><td class="nowrap muted">${esc(stamp(r.created_at))}</td></tr>`).join("") ||
        `<tr><td colspan="7" class="muted">No requests in this range.</td></tr>`}
</tbody></table></div>`}

<h2>Ecosystem partners</h2>
${eco === null
    ? `<p class="muted">The ecosystem tables aren't there yet: apply db/migrations/008 and 009.</p>`
    : `<p class="muted">Review and approve from the link in each Discord message. A logo goes on the wall once the partner is approved and the agreement is signed.</p>
<div class="wrap"><table><thead><tr><th>Company</th><th>Contact</th><th>Based in</th><th>Status</th><th>Referred by</th><th class="num">Invited</th><th class="num">Brought in</th><th>Joined (ET)</th></tr></thead><tbody>
${eco.partners.map((r) => `<tr><td>${esc(r.company)}</td><td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a><br><span class="muted">${esc(r.phone ?? "")}</span></td>
<td>${esc(r.country ?? "")}</td><td class="nowrap">${esc(r.status === "approved" ? (r.agreement_signed_at ? "On the wall" : "Approved, no agreement yet") : r.status === "hidden" ? "Hidden" : "Pending review")}</td>
<td>${esc(r.referrer ?? "")}</td><td class="num">${fmt(r.invited)}</td><td class="num">${fmt(r.brought)}</td><td class="nowrap muted">${esc(stamp(r.created_at))}</td></tr>`).join("") ||
        `<tr><td colspan="8" class="muted">No partners yet.</td></tr>`}
</tbody></table></div>
<h2>Ecosystem invites</h2>
<div class="wrap"><table><thead><tr><th>Invited by</th><th>Invitee</th><th>Stage</th><th>When (ET)</th></tr></thead><tbody>
${eco.invites.map((r) => `<tr><td>${esc(r.inviter)}</td><td>${esc(r.joined ?? r.company ?? "")} <span class="muted">${esc(r.email)}</span></td>
<td class="nowrap">${esc(ecoStage(r.joined_status))}</td><td class="nowrap muted">${esc(stamp(r.created_at))}</td></tr>`).join("") ||
        `<tr><td colspan="4" class="muted">No invites yet.</td></tr>`}
</tbody></table></div>`}`;

    return page("vybd.ai analytics", html);
}
