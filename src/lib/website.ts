/* A website field must hold a real web address: "none", "n/a" or "-" are not
   links. Accepts "brand.com", "www.brand.com/shop" or a full https:// URL and
   returns it as a full https:// URL, or null when it is not a link.
   api/site/_url.ts holds the same check for the server; keep the two in step. */
const PLACEHOLDER = /^(none|n\/?a|na|nil|null|no|nope|not yet|no website|-+|\.+|x+|test|asdf)$/i;

export function normalizeWebsite(input: string): string | null {
    const raw = input.trim();
    if (!raw || PLACEHOLDER.test(raw) || /\s/.test(raw)) return null;
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
    let url: URL;
    try {
        url = new URL(withScheme);
    } catch {
        return null;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase();
    /* a name, a dot, and a top-level domain of letters: brand.com, shop.brand.co.uk */
    if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(host)) return null;
    return url.toString().replace(/\/$/, "");
}
