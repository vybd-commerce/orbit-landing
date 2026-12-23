/* POST /api/site/track  (navigator.sendBeacon from redesign/v2-site/src/analytics.js)
   Body: { event, page?, path?, referrer?, props?, utm_source?, utm_medium?, utm_campaign?, ref? }
   The page only sends after the visitor accepts the privacy banner. Stores no IP and no cookie:
   visitor_hash = sha256(ip + user agent + UTC day + HASH_SALT), countable within a day, not across days.
   Always answers 204, so a bad request or a database error never shows on the page. */
import { clean, oneOf, readJson, sha256, sql } from "../oc/_lib.js";

const EVENTS = [
    "Pageview",
    "Consent",
    "Book Call Click",
    "CTA Click",
    "Plan Click",
    "Nav Click",
    "Outbound Click",
    "Social Page Click",
    "Section View",
    "Scroll Depth",
    "Calculator Used",
    "Calculator Band",
    "Capability Open",
    "Capabilities End",
    "Who Tab",
    "Language Change",
    "Hero Question",
    "Margin Toggle",
    "Self-use Waitlist",
] as const;
const PAGES = ["home", "founders", "us", "social", "ecosystem"] as const;

/* Labels, sections, plan names and bands only: up to 8 short string or number values. */
function cleanProps(v: unknown): Record<string, string | number> {
    const out: Record<string, string | number> = {};
    if (!v || typeof v !== "object" || Array.isArray(v)) return out;
    for (const [k, val] of Object.entries(v).slice(0, 8)) {
        if (!/^[a-z_]{1,24}$/.test(k)) continue;
        if (typeof val === "number" && Number.isFinite(val)) out[k] = val;
        else {
            const s = clean(val, 80);
            if (s) out[k] = s;
        }
    }
    return out;
}

const tag = (v: unknown) => {
    const s = clean(v, 64);
    return s && /^[\w.-]+$/.test(s) ? s : null;
};

export async function POST(request: Request) {
    const body = await readJson(request);
    const event = body && oneOf(body.event, EVENTS);
    if (!body || !event) return new Response(null, { status: 204 });

    const h = request.headers;
    const ua = h.get("user-agent") ?? "";
    if (/bot|crawl|spider|preview|headless|lighthouse/i.test(ua)) return new Response(null, { status: 204 });

    let referrer: string | null = null;
    try {
        const r = clean(body.referrer, 500);
        if (r) referrer = new URL(r).hostname.replace(/^www\./, "");
    } catch {
        /* not a URL */
    }

    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const day = new Date().toISOString().slice(0, 10);
    const visitor = await sha256(`${ip}|${ua}|${day}|${process.env.HASH_SALT ?? ""}`);

    try {
        await sql`
            insert into vybd_site_events
                (event, page, path, referrer, props, utm_source, utm_medium, utm_campaign, ref, country, visitor_hash)
            values (${event}, ${oneOf(body.page, PAGES)}, ${clean(body.path, 200)}, ${referrer},
                    ${JSON.stringify(cleanProps(body.props))}::jsonb, ${tag(body.utm_source)}, ${tag(body.utm_medium)},
                    ${tag(body.utm_campaign)}, ${tag(body.ref)}, ${clean(h.get("x-vercel-ip-country"), 4)}, ${visitor})`;
    } catch (err) {
        console.error("site track failed", err);
    }
    return new Response(null, { status: 204 });
}
