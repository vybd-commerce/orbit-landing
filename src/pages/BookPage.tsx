import { SiteFooter } from "@/components/SiteFooter";
import { Req, RequiredNote } from "@/components/Req";
import { normalizeWebsite } from "@/lib/website";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CircleCheck, UserRound, Video } from "lucide-react";
import { track } from "../lib/analytics";
import { useBookShell } from "../hooks/useBookShell";
import { localePath } from "../i18n/locales";
import { useLocale, useLocalePath, useT } from "../i18n/context";
import "./BookPage.css";

/* Shown if the form fails to send. */
const BOOKING_EMAIL = "hello@vybd.ai";

/* Text for each, in order, is the copy's book.points. */
const POINT_ICONS = [Video, UserRound, CircleCheck];

const FLAGS = ["in", "kr", "cn"] as const;

/* Which CTA sent them: /book?for=drop|launch|scale|enterprise|partner.
   Picks the copy variant and is stored with the request. */
type Route = keyof ReturnType<typeof useT>["book"]["variants"];
const ROUTES = ["launch", "drop", "scale", "enterprise", "partner"] as const satisfies readonly Route[];
function routeFromQuery(): Route | null {
    const v = new URLSearchParams(window.location.search).get("for");
    return (ROUTES as readonly string[]).includes(v ?? "") ? (v as Route) : null;
}

type Band = keyof ReturnType<typeof useT>["book"]["bands"];
const BANDS = ["pre", "lt100k", "to1m", "to10m", "over10m"] as const satisfies readonly Band[];

/* /book: details on the left, a short form on the right (email,
   brand website, current revenue, an optional message). It posts to /api/site/book, fires
   "book_request" and moves on to /book/thanks, which says we'll email
   them to set up the call. */
export default function BookPage() {
    const t = useT();
    const locale = useLocale();
    const to = useLocalePath();
    useBookShell(t.meta.bookTitle);
    const navigate = useNavigate();
    const [route] = useState(routeFromQuery);
    const [fields, setFields] = useState({ email: "", site: "", revenue: "", message: "" });
    const [trap, setTrap] = useState(""); // honeypot: people never see it
    const [status, setStatus] = useState<"idle" | "sending" | "failed">("idle");
    const [siteError, setSiteError] = useState(false);
    const variant = route ? t.book.variants[route] : null;
    const points = variant ? [t.book.points[0], variant.operator, t.book.points[2]] : t.book.points;
    const showFlags = variant ? variant.flags : true;
    /* Back to the page that sent them when it is one of ours; home otherwise. */
    const cameFromSite = typeof document !== "undefined" && document.referrer.startsWith(window.location.origin);

    const set = (k: keyof typeof fields) => (e: { target: { value: string } }) => setFields((f) => ({ ...f, [k]: e.target.value }));

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (status === "sending") return;
        /* "none" or "n/a" is not a website: ask for a real link before sending */
        const site = normalizeWebsite(fields.site);
        if (!site) {
            setSiteError(true);
            document.getElementById("bk-site")?.focus();
            return;
        }
        setStatus("sending");
        try {
            const res = await fetch("/api/site/book", {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ ...fields, site, route, lang: locale, website: trap }),
            });
            /* Check the body too: a missing API answers 200 with the site's HTML. */
            if (!res.ok || (await res.json()).ok !== true) throw new Error(`Book POST failed: ${res.status}`);
            track("book_request", { lang: locale, route: route ?? "none", revenue: fields.revenue });
            navigate(localePath(locale, "/book/thanks"));
        } catch (err) {
            console.error(err);
            setStatus("failed");
        }
    }

    return (
        <>
            <main className="bk-page">
                <div className="bk-panel">
                    <section className="bk-info">
                        <a
                            href={to("/")}
                            className="bk-back"
                            onClick={(e) => {
                                if (!cameFromSite) return;
                                e.preventDefault();
                                window.history.back();
                            }}
                        >
                            <ArrowLeft aria-hidden="true" />
                            {t.book.back}
                        </a>
                        <h1 className="bk-title">{variant ? variant.title : t.book.title}</h1>
                        <ul className="bk-points">
                            {POINT_ICONS.map((Icon, i) => (
                                <li key={i}>
                                    <Icon aria-hidden="true" />
                                    <span>{points[i]}</span>
                                </li>
                            ))}
                        </ul>
                        {showFlags && (
                            <div className="bk-proof">
                                <span className="bk-flags">
                                    {FLAGS.map((code) => (
                                        <img key={code} src={`/images/flags/${code}.svg`} alt={t.countries[code]} width={28} height={28} />
                                    ))}
                                </span>
                                <p>{t.book.proof}</p>
                            </div>
                        )}
                    </section>

                    <section className="bk-form-card" aria-labelledby="bk-form-title">
                        <h2 id="bk-form-title" className="bk-form-title">{t.book.formTitle}</h2>
                        <form className="bk-form" onSubmit={handleSubmit}>
                            <RequiredNote label={t.book.required} />
                            <label>
                                <span>
                                    {t.book.email}
                                    <Req />
                                </span>
                                <input required type="email" autoComplete="email" maxLength={254} value={fields.email} onChange={set("email")} />
                            </label>
                            <label>
                                <span>
                                    {t.book.site}
                                    <Req />
                                </span>
                                <input
                                    id="bk-site"
                                    required
                                    type="text"
                                    inputMode="url"
                                    autoCapitalize="none"
                                    autoComplete="url"
                                    maxLength={300}
                                    placeholder={t.book.sitePlaceholder}
                                    value={fields.site}
                                    aria-invalid={siteError || undefined}
                                    aria-describedby={siteError ? "bk-site-err" : undefined}
                                    onChange={(e) => {
                                        set("site")(e);
                                        if (siteError && normalizeWebsite(e.target.value)) setSiteError(false);
                                    }}
                                    onBlur={(e) => setSiteError(e.target.value.trim() !== "" && !normalizeWebsite(e.target.value))}
                                />
                                {siteError && (
                                    <small id="bk-site-err" className="bk-field-error" role="alert">
                                        {t.book.siteInvalid}
                                    </small>
                                )}
                            </label>
                            <label>
                                <span>
                                    {t.book.revenue}
                                    <Req />
                                </span>
                                <select required value={fields.revenue} onChange={set("revenue")}>
                                    <option value="" disabled>
                                        {t.book.choose}
                                    </option>
                                    {BANDS.map((b) => (
                                        <option key={b} value={b}>
                                            {t.book.bands[b]}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                <span>
                                    {t.book.message} <em>{t.book.optional}</em>
                                </span>
                                <textarea rows={3} maxLength={1500} placeholder={t.book.messagePlaceholder} value={fields.message} onChange={set("message")} />
                            </label>
                            <div className="bk-trap" aria-hidden="true">
                                <input name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
                            </div>
                            <button type="submit" className="bk-submit" disabled={status === "sending"}>
                                {status === "sending" ? t.book.sending : t.book.submit}
                                <ArrowRight aria-hidden="true" strokeWidth={2.25} />
                            </button>
                            {status === "failed" && (
                                <p className="bk-error" role="alert">
                                    {t.book.failed} <a href={`mailto:${BOOKING_EMAIL}`}>{BOOKING_EMAIL}</a>
                                    {t.book.failedAfter}
                                </p>
                            )}
                            <p className="bk-note">{t.book.note}</p>
                        </form>
                    </section>
                </div>
            </main>
            <SiteFooter locale={locale} />
        </>
    );
}
