/* Vercel Routing Middleware: sends a first-time visitor on /, /us or /book to the
   same page in their language (/zh, /ko/book, ...).

   The browser's language comes first: a VPN changes the visitor's IP, not
   the language their phone or laptop is set to, so a founder in Shenzhen on
   a US VPN still gets Chinese. Only when the browser asks for English (or
   nothing we speak) does the IP country decide, e.g. an English laptop in
   Seoul gets Korean.

   It never overrides a choice: once someone picks a language in the
   switcher (the vybd_lang cookie), or for crawlers, the URL is served as is.
   Keep LOCALES and LANG_COOKIE in step with src/i18n/locales.ts. */

const LOCALES = ["en", "zh", "ko", "ja", "fr", "es"];
const LANG_COOKIE = "vybd_lang";

/* Countries whose visitors get a locale when their browser says English. */
const COUNTRY_LOCALE: Record<string, string> = {
    CN: "zh",
    TW: "zh",
    HK: "zh",
    MO: "zh",
    SG: "zh",
    KR: "ko",
    JP: "ja",
    FR: "fr",
    BE: "fr",
    LU: "fr",
    MC: "fr",
    ES: "es",
    MX: "es",
    AR: "es",
    CO: "es",
    CL: "es",
    PE: "es",
    VE: "es",
    EC: "es",
    GT: "es",
    CU: "es",
    BO: "es",
    DO: "es",
    HN: "es",
    PY: "es",
    SV: "es",
    NI: "es",
    CR: "es",
    PA: "es",
    UY: "es",
};

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|headless/i;

export const config = {
    matcher: ["/", "/us", "/book", "/zh", "/ko", "/ja", "/fr", "/es"],
};

/* First language in Accept-Language (by q-value) that we speak. */
function fromAcceptLanguage(header: string | null) {
    if (!header) return null;
    const ranked = header
        .split(",")
        .map((part, i) => {
            const [tag, ...params] = part.trim().toLowerCase().split(";");
            const q = params.find((p) => p.trim().startsWith("q="));
            return { lang: tag.split("-")[0], q: q ? Number(q.trim().slice(2)) || 0 : 1, i };
        })
        .filter((r) => r.q > 0)
        .sort((a, b) => b.q - a.q || a.i - b.i);
    return ranked.find((r) => LOCALES.includes(r.lang))?.lang ?? null;
}

function cookie(header: string | null, name: string) {
    return header
        ?.split(";")
        .map((c) => c.trim().split("="))
        .find(([k]) => k === name)?.[1];
}

/* Both landing pages are standalone static pages built from redesign/v2-site.
   "/" is the operations page (public/home-v2.html), English only for now.
   /fr, /zh, ... are the US-entry page (public/us-v2.html), which translates
   itself from the URL; in English it is at /us (vercel.json).
   A vercel.json rewrite can't do this: dist/index.html exists, and Vercel
   serves files before rewrites. Same mechanism as rewrite() in @vercel/functions. */
const HOME = /^\/(zh|ko|ja|fr|es)?\/?$/;
function serveAsIs(request: Request) {
    const { pathname } = new URL(request.url);
    if (!HOME.test(pathname)) return;
    const page = pathname === "/" ? "/home-v2.html" : "/us-v2.html";
    return new Response(null, {
        headers: { "x-middleware-rewrite": new URL(page, request.url).toString() },
    });
}

function redirect(url: URL) {
    return new Response(null, {
        status: 307,
        headers: {
            Location: url.toString(),
            /* The answer depends on these, so caches must not share it. */
            Vary: "Accept-Language, Cookie",
        },
    });
}

export default function middleware(request: Request) {
    const headers = request.headers;
    const url = new URL(request.url);
    /* A language URL is always served as asked. */
    if (url.pathname !== "/" && HOME.test(url.pathname)) return serveAsIs(request);

    /* The operations page is English only. /?lang=en opens it for someone browsing in another language. */
    if (url.pathname === "/" && url.searchParams.get("lang") === "en") return serveAsIs(request);

    const chosen = cookie(headers.get("cookie"), LANG_COOKIE);
    if (chosen) {
        /* Someone who picked a language gets that language's home from "/". */
        if (url.pathname === "/" && chosen !== "en" && LOCALES.includes(chosen)) {
            url.pathname = `/${chosen}`;
            return redirect(url);
        }
        return serveAsIs(request);
    }
    if (BOT.test(headers.get("user-agent") ?? "")) return serveAsIs(request);

    const browser = fromAcceptLanguage(headers.get("accept-language"));
    const locale =
        browser && browser !== "en" ? browser : COUNTRY_LOCALE[headers.get("x-vercel-ip-country") ?? ""] ?? "en";
    if (locale === "en") return serveAsIs(request);

    url.pathname = url.pathname === "/" ? `/${locale}` : `/${locale}${url.pathname}`;
    return redirect(url);
}
