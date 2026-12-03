/* Shared helpers for the Outside Context API (/api/oc/*). Files starting with "_" are
   not deployed as routes by Vercel. */
import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL ?? "");

export function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
}

/* Trim, collapse whitespace, cap length. Non-strings become null. */
export function clean(v: unknown, max = 200): string | null {
    if (typeof v !== "string") return null;
    const s = v.replace(/\s+/g, " ").trim().slice(0, max);
    return s || null;
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[]): T | null {
    return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
    try {
        const text = await request.text();
        if (text.length > 8000) return null;
        const body = JSON.parse(text);
        return body && typeof body === "object" && !Array.isArray(body) ? body : null;
    } catch {
        return null;
    }
}

export async function sha256(s: string) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

/* Post one message to Discord. Never throws, gives up after 3s, mentions disabled. */
export async function notifyDiscord(webhook: string | undefined, username: string, content: string) {
    if (!webhook) return;
    try {
        await fetch(webhook, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ username, content: content.slice(0, 1900), allowed_mentions: { parse: [] } }),
            signal: AbortSignal.timeout(3000),
        });
    } catch (err) {
        console.error("discord notify failed", err);
    }
}

/* Constant-time string compare, so response timing doesn't leak a password. */
export function same(a: string, b: string) {
    const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
    let diff = x.length ^ y.length;
    for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
    return diff === 0;
}

/* Admin session token: HMAC of a fixed label under the password. Changing the password signs everyone out. */
export async function sessionToken(secret: string, label: string) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(label));
    return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/* True when the request carries cookie `name` holding the session token for this password. */
export async function hasSession(request: Request, name: string, secret: string, label: string) {
    if (!secret) return false;
    const cookie = (request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(name + "="));
    return !!cookie && same(cookie.slice(name.length + 1), await sessionToken(secret, label));
}

/* Escape for HTML text and attributes. */
export const esc = (v: unknown) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
