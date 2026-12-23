/* POST /api/site/waitlist
   Body: { email, source?, utm_source?, name?, idea?, product?, website? }
   Used by /waitlist (the Vybd app waitlist) and /signup (Vybd Plan, which also sends name and idea),
   and by /founders for the self-use operations tool (product: "ops"). One row per email; `products`
   lists everything that person is waiting for (db/migrations/012). Until that is applied, `source` is set instead.
   Stores rows in vybd_waitlist (Neon, same DATABASE_URL as /api/oc). `website` is a honeypot. */
import { clean, json, oneOf, readJson, sql } from "../oc/_lib.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/* plan: Vybd Plan. ops: the self-use operations tool for brands under $10M. */
const PRODUCTS = ["plan", "ops"] as const;

export async function POST(request: Request) {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Could not read that. Please try again." }, 400);
    if (clean(body.website)) return json({ ok: true }); // honeypot: pretend success

    const email = clean(body.email, 254)?.toLowerCase() ?? null;
    if (!email || !EMAIL.test(email)) return json({ ok: false, field: "email", error: "Enter a valid email address." }, 400);

    const source = clean(body.source, 40);
    const products = [oneOf(body.product, PRODUCTS) ?? "plan"];
    const save = () => sql`
            insert into vybd_waitlist (email, name, idea, source, utm_source, products)
            values (${email}, ${clean(body.name, 120)}, ${clean(body.idea, 1000)}, ${source}, ${clean(body.utm_source, 60)}, ${products})
            on conflict (email) do update set
                name = coalesce(excluded.name, vybd_waitlist.name),
                idea = coalesce(excluded.idea, vybd_waitlist.idea),
                products = array(select distinct unnest(vybd_waitlist.products || excluded.products) order by 1),
                updated_at = now()`;
    /* Before migration 012 there is no products column: keep the sign-up, and mark it in source. */
    const saveWithoutProducts = () => sql`
            insert into vybd_waitlist (email, name, idea, source, utm_source)
            values (${email}, ${clean(body.name, 120)}, ${clean(body.idea, 1000)}, ${source}, ${clean(body.utm_source, 60)})
            on conflict (email) do update set
                name = coalesce(excluded.name, vybd_waitlist.name),
                idea = coalesce(excluded.idea, vybd_waitlist.idea),
                source = case when ${products[0] === "ops"} then excluded.source else vybd_waitlist.source end,
                updated_at = now()`;
    try {
        await save().catch((err: { code?: string }) => {
            if (err?.code !== "42703") throw err; // undefined_column
            return saveWithoutProducts();
        });
        return json({ ok: true });
    } catch (err) {
        console.error("waitlist signup failed", err);
        return json({ ok: false, error: "Something broke on our side. Please try again in a minute." }, 500);
    }
}
