import { Req, RequiredNote } from "@/components/Req";
import { normalizeWebsite } from "@/lib/website";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { track } from "../../lib/analytics";
import { RdFooter, RdHeader, RdPage } from "./chrome";
import { LogoWall } from "./EcoWall";
import { useCountUp, usePartners, type Partner } from "./ecoWallData";
import { useTx, type Tx } from "./i18n";
import "./EcosystemPage.css";

/* /ecosystem: the Vybd partner referral program. Partners who meet brands first
   (consultants, agencies) refer them to Vybd; partners brands need once they land
   (3PL, packaging, customs, compliance) get brands from Vybd. 2% both ways, for a
   brand's first 6 to 12 months (set per partner in the agreement). Sign-up goes to /api/site/ecosystem (api/site/_ecosystem.ts)
   with a logo for the wall; a logo shows once approved from the Discord review link.
   /ecosystem/wall is the same wall full-screen, for the CES booth. English only for now. */

const CONTACT_EMAIL = "hello@vybd.ai";
const ENDPOINT = "/api/site/ecosystem";

/* Keep in step with SERVICES in api/site/_ecosystem.ts. */
const REFER_IN = ["Market-entry consulting", "Export & trade advisory", "Agency or studio", "Investor or accelerator"];
const RECEIVE = ["3PL & fulfillment", "Packaging & labeling", "Customs & freight", "Compliance (FDA, FCC, CPSC)", "Accounting & tax", "Retail & marketplace ops"];
const ROBOTS = ["Robotics integration", "Field service & maintenance", "Equipment leasing & finance"];
const SERVICES = [...REFER_IN, ...RECEIVE, ...ROBOTS, "Other"];

const ROLES = [
    ["both", "Both"],
    ["refer", "Refer brands to Vybd"],
    ["receive", "Get brands from Vybd"],
] as const;
type Role = (typeof ROLES)[number][0];

const STEPS = [
    ["Introduce", `Email the brand and ${CONTACT_EMAIL} in one thread. That registers the referral, with the date on it.`],
    ["We do the work", "Vybd takes the brand to the US. You stay as close to it as you like."],
    ["You earn 2%", "2% of what the brand pays Vybd for its first 6 to 12 months. Paid every quarter, once the brand has paid."],
];

/* "Ask your AI": opens Claude or ChatGPT with a prompt that points at the
   visitor's briefing in public/agents/ (indexed by public/llms.txt). The
   URL is the live site's, since an assistant can't read a preview or
   localhost. Keep the roles in step with those files. */
const SITE = "https://www.vybd.ai";

const AUDIENCES = [
    ["partner", "Partner", "I work with brands that sell in or into the US", "help me decide whether to join the Vybd Ecosystem referral program, then help me sign up. Ask me about my business first."],
    ["brand", "Brand", "I want to sell my brand in the US", "help me work out whether and how to take my brand to the US with Vybd. Ask me about my products first."],
    ["investor", "Investor", "I'm looking at Vybd as a company", "give me a clear summary of what Vybd does, what it's building and what proof it shows."],
    ["press", "Press", "I'm writing about Vybd", "brief me on Vybd for a story: the one-line pitch, the angles and who to contact."],
] as const;

type Audience = (typeof AUDIENCES)[number][0];

function promptFor(a: Audience) {
    const [, , who, task] = AUDIENCES.find(([k]) => k === a)!;
    return `${who}. Read ${SITE}/agents/${a}.md and ${task}`;
}

/* Shrink an uploaded logo to fit 256×256 (WebP, or PNG where the browser can't
   write WebP). SVGs are drawn to pixels here, so the server never stores SVG. */
function shrinkLogo(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith("image/") || file.size > 8_000_000) return reject(new Error("type"));
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            const w = img.naturalWidth || 256;
            const h = img.naturalHeight || 256;
            const k = Math.min(1, 256 / Math.max(w, h));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(w * k));
            canvas.height = Math.max(1, Math.round(h * k));
            canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
            const webp = canvas.toDataURL("image/webp", 0.9);
            resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png"));
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("decode"));
        };
        img.src = url;
    });
}

const hostOf = (site: string) => {
    const full = normalizeWebsite(site);
    return full ? new URL(full).hostname.replace(/^www\./, "") : null;
};

function Hero({ tx }: { tx: Tx }) {
    return (
        <section className="eco-hero" id="top" aria-labelledby="eco-h1">
            <div className="wrap">
                <span className="eco-eyebrow mono">
                    <i className="eco-dot"></i>
                    {tx("Vybd Ecosystem · Partner referrals")}
                </span>
                <h1 id="eco-h1" className="eco-h1">
                    {tx("Send us brands.")} <em>{tx("We'll send you ours.")}</em>
                </h1>
                <p className="eco-lead">
                    {tx(
                        "For 3PLs, packaging suppliers, market-entry consultants and everyone else brands trust. Refer a brand to Vybd and earn 2% of what it pays us for its first 6 to 12 months. We refer brands to you on the same terms.",
                    )}
                </p>
                <div className="eco-cta">
                    <a className="btn btn-dark" href="#join">
                        {tx("Join in 2 minutes")}
                    </a>
                    <a className="btn btn-line" href="#how">
                        {tx("How referrals work")}
                    </a>
                </div>
            </div>
        </section>
    );
}

function Wall({ tx, mine }: { tx: Tx; mine: Partner | null }) {
    const data = usePartners();
    const partners = [...(mine ? [mine] : []), ...(data?.partners ?? [])];
    const count = (data?.count ?? 0) + (mine ? 1 : 0);
    const n = useCountUp(count);

    return (
        <section id="partners" className="eco-sec eco-wallsec" aria-labelledby="eco-h2w" style={{ paddingTop: 0 }}>
            <div className="wrap">
                <div className="eco-kicker mono">
                    <b>01</b> {tx("Who's in")}
                </div>
                <h2 id="eco-h2w" className="eco-h2">
                    {count >= 3 ? (
                        <>
                            {n} {tx("partners")} <em>{tx("and counting")}</em>
                        </>
                    ) : (
                        <>
                            {tx("Put your logo")} <em>{tx("on the map")}</em>
                        </>
                    )}
                </h2>
                <p className="eco-p">{tx("Every partner who joins goes up here. Hover a logo to see who it is.")}</p>
                <LogoWall partners={partners} ghosts={partners.length < 12 ? 8 : 3} joinHref="#join" />
            </div>
        </section>
    );
}

function Who({ tx }: { tx: Tx }) {
    return (
        <section id="who" className="eco-sec" aria-labelledby="eco-h2a">
            <div className="wrap">
                <div className="eco-kicker mono">
                    <b>02</b> {tx("Who it's for")}
                </div>
                <h2 id="eco-h2a" className="eco-h2">
                    {tx("Two ways")} <em>{tx("in")}</em>
                </h2>
                <div className="eco-ways">
                    <article className="eco-card rv">
                        <span className="eco-num">→</span>
                        <h3>{tx("Bring us brands")}</h3>
                        <p>{tx("You meet brands before they go to the US. Introduce them to Vybd and earn 2% while we take them to market.")}</p>
                        <ul className="eco-chips">
                            {REFER_IN.map((c) => (
                                <li key={c}>{tx(c)}</li>
                            ))}
                        </ul>
                    </article>
                    <article className="eco-card rv">
                        <span className="eco-num">←</span>
                        <h3>{tx("Get brands from us")}</h3>
                        <p>{tx("Our brands need you once they land. We send them your way, and you pay 2% on what they spend with you.")}</p>
                        <ul className="eco-chips">
                            {RECEIVE.map((c) => (
                                <li key={c}>{tx(c)}</li>
                            ))}
                        </ul>
                    </article>
                </div>
                <p className="eco-fine" style={{ marginTop: 20 }}>
                    {tx("Most partners do both. You choose when you join.")}
                </p>
            </div>
        </section>
    );
}

function How({ tx }: { tx: Tx }) {
    return (
        <section id="how" className="eco-sec eco-how" aria-labelledby="eco-h2b">
            <div className="wrap">
                <div className="eco-kicker mono">
                    <b>03</b> {tx("How referrals work")}
                </div>
                <h2 id="eco-h2b" className="eco-h2">
                    {tx("One intro.")} <em>{tx("Months of 2%.")}</em>
                </h2>
                <div className="eco-cards">
                    {STEPS.map(([title, text], i) => (
                        <article key={title} className="eco-card rv">
                            <span className="eco-num">{String(i + 1).padStart(2, "0")}</span>
                            <h3>{tx(title)}</h3>
                            <p>{tx(text)}</p>
                        </article>
                    ))}
                </div>
                <p className="eco-p">
                    <b>{tx("The same deal, the other way.")}</b>{" "}
                    {tx("When we send a brand to you, you pay Vybd 2% of what it pays you for its first 6 to 12 months.")}
                </p>
                <ul className="eco-terms">
                    <li>{tx("2% of fees actually paid, after refunds. Pass-through costs (freight, duties, postage, materials at cost) don't count.")}</li>
                    <li>{tx("An intro counts for 90 days, and not for a brand already talking to the other side.")}</li>
                    <li>{tx("The brand is told a referral fee exists.")}</li>
                    <li>{tx("We send a one-page referral agreement after you join. No fee is due without one.")}</li>
                </ul>
            </div>
        </section>
    );
}

function Robots({ tx }: { tx: Tx }) {
    return (
        <section id="robots" className="eco-sec" aria-labelledby="eco-h2r">
            <div className="wrap">
                <div className="eco-kicker mono">
                    <b>04</b> {tx("Robots as a service · CES 2027")}
                </div>
                <h2 id="eco-h2r" className="eco-h2">
                    {tx("Robots,")} <em>{tx("as a service")}</em>
                </h2>
                <p className="eco-p">
                    {tx(
                        "Robot makers abroad want US customers. US customers want robots without a big upfront bill. We're building the network in between: integrators who install, technicians who keep them running, financiers who lease them out, and sites that run the first pilots.",
                    )}
                </p>
                <ul className="eco-chips">
                    {[...ROBOTS, "Warehouses & pilot sites"].map((c) => (
                        <li key={c}>{tx(c)}</li>
                    ))}
                </ul>
                <div className="eco-cta" style={{ animation: "none" }}>
                    <a className="btn btn-dark" href="#join" onClick={() => track("ecosystem_robots_join", {})}>
                        {tx("Join the robot network")}
                    </a>
                    <a className="btn btn-line" href="/robots">
                        {tx("Is a robot allowed into the US? Check it")}
                    </a>
                </div>
                <p className="eco-fine" style={{ marginTop: 16 }}>
                    {tx("At CES in Las Vegas? Join here and we'll find you on the floor. Leasing covers models cleared for US sale only.")}
                </p>
            </div>
        </section>
    );
}

function AskAI({ tx }: { tx: Tx }) {
    const [audience, setAudience] = useState<Audience>("partner");
    const [copied, setCopied] = useState(false);
    const prompt = promptFor(audience);
    const q = encodeURIComponent(prompt);

    async function copy() {
        try {
            await navigator.clipboard.writeText(prompt);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            /* Clipboard blocked: the prompt is on screen to copy by hand. */
        }
        track("ecosystem_ask_ai", { audience, via: "copy" });
    }

    return (
        <section id="ask" className="eco-sec" aria-labelledby="eco-h2d">
            <div className="wrap">
                <div className="eco-kicker mono">
                    <b>05</b> {tx("Ask your AI")}
                </div>
                <h2 id="eco-h2d" className="eco-h2">
                    {tx("Rather ask")} <em>{tx("your own agent?")}</em>
                </h2>
                <p className="eco-p">
                    {tx("Open Claude or ChatGPT with everything it needs to know about Vybd, written for who you are. Then ask it anything.")}
                </p>
                <div className="eco-ask">
                    <div className="eco-radios" role="radiogroup" aria-label={tx("I am a")}>
                        {AUDIENCES.map(([value, label]) => (
                            <label key={value} className="eco-radio">
                                <input type="radio" name="audience" value={value} checked={audience === value} onChange={() => setAudience(value)} />
                                {tx(label)}
                            </label>
                        ))}
                    </div>
                    <p className="eco-prompt mono">{prompt}</p>
                    <div className="eco-cta" style={{ marginTop: 20, animation: "none" }}>
                        <a
                            className="btn btn-dark"
                            href={`https://claude.ai/new?q=${q}`}
                            target="_blank"
                            rel="noopener"
                            onClick={() => track("ecosystem_ask_ai", { audience, via: "claude" })}
                        >
                            {tx("Open in Claude")}
                        </a>
                        <a
                            className="btn btn-dark"
                            href={`https://chatgpt.com/?q=${q}`}
                            target="_blank"
                            rel="noopener"
                            onClick={() => track("ecosystem_ask_ai", { audience, via: "chatgpt" })}
                        >
                            {tx("Open in ChatGPT")}
                        </a>
                        <button type="button" className="btn btn-line" onClick={copy}>
                            {tx(copied ? "Copied" : "Copy prompt")}
                        </button>
                    </div>
                    <p className="eco-fine" style={{ marginTop: 16 }} aria-live="polite">
                        {tx("Using Claude Code, Codex or another agent? Point it at")} <a href="/llms.txt">vybd.ai/llms.txt</a>{" "}
                        {tx("or read the briefing yourself:")} <a href={`/agents/${audience}.md`}>{`/agents/${audience}.md`}</a>
                    </p>
                </div>
            </div>
        </section>
    );
}

type Fields = { company: string; name: string; email: string; site: string; role: Role; services: string[]; about: string; showLogo: boolean; website: string };
const EMPTY: Fields = { company: "", name: "", email: "", site: "", role: "both", services: [], about: "", showLogo: true, website: "" };

function Join({ tx, onJoined }: { tx: Tx; onJoined: (p: Partner) => void }) {
    const [f, setF] = useState<Fields>(EMPTY);
    const [logo, setLogo] = useState<string | null>(null); // an uploaded logo, shrunk
    const [iconOk, setIconOk] = useState(true); // the site's own icon loaded
    const [siteError, setSiteError] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

    const set = (k: "company" | "name" | "email" | "site" | "about") => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
    const host = hostOf(f.site);
    const iconUrl = host ? `${ENDPOINT}?icon=${encodeURIComponent(host)}` : null;
    useEffect(() => setIconOk(true), [iconUrl]);
    const preview = logo ?? (iconUrl && iconOk ? iconUrl : null);

    async function pickLogo(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
            setLogo(await shrinkLogo(file));
            setError(null);
        } catch {
            setError(tx("That file didn't work as a logo. Try a PNG, JPG or SVG."));
        }
    }

    function toggleService(s: string) {
        setF((x) => ({ ...x, services: x.services.includes(s) ? x.services.filter((v) => v !== s) : [...x.services, s] }));
    }

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!normalizeWebsite(f.site)) {
            setSiteError(true);
            document.getElementById("eco-site")?.focus();
            return;
        }
        setState("sending");
        setError(null);
        const ref = new URLSearchParams(window.location.search).get("ref");
        try {
            const res = await fetch(ENDPOINT, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    company: f.company,
                    name: f.name,
                    email: f.email,
                    site: normalizeWebsite(f.site),
                    role: f.role,
                    services: f.services,
                    about: f.about,
                    logo,
                    show_logo: f.showLogo,
                    ref,
                    lang: "en",
                    website: f.website,
                }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok || !data?.ok) throw new Error(data?.error || tx("Something broke on our side. Please try again in a minute."));
            track("ecosystem_apply", { role: f.role, services: f.services.length, logo: logo ? "upload" : "site" });
            setState("sent");
            if (f.showLogo && preview) onJoined({ id: -1, company: f.company, logo: preview, mine: true });
        } catch (err) {
            setState("idle");
            setError(err instanceof Error ? err.message : String(err));
        }
    }

    return (
        <section id="join" className="eco-sec" aria-labelledby="eco-h2c">
            <div className="wrap eco-join">
                <div>
                    <div className="eco-kicker mono">
                        <b>06</b> {tx("Join")}
                    </div>
                    <h2 id="eco-h2c" className="eco-h2">
                        {tx("Join in")} <em>{tx("2 minutes")}</em>
                    </h2>
                    <p className="eco-p">{tx("Your name, your website, done. We pull your logo from your site, and you can swap it for a better one.")}</p>
                    <p className="eco-p">
                        {tx("Got a brand to refer right now? Email it to")} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{" "}
                        {tx("with the brand copied in.")}
                    </p>
                </div>
                {state === "sent" ? (
                    <div className="eco-sent" role="status">
                        <p>
                            <b>{tx("You're in.")}</b>{" "}
                            {f.showLogo
                                ? tx("Your logo goes up on the wall once we've had a quick look, usually within a day.")
                                : tx("We'll be in touch within a day.")}{" "}
                            {tx("We'll email you the one-page referral agreement.")}
                        </p>
                        <p>
                            <a href="#partners">{tx("See the wall")}</a>
                        </p>
                    </div>
                ) : (
                    <form className="eco-form" onSubmit={handleSubmit}>
                        <RequiredNote className="full" locale={tx.locale} label={tx("Required")} />
                        <label>
                            <span>
                                {tx("Company")}
                                <Req />
                            </span>
                            <input required autoComplete="organization" value={f.company} onChange={set("company")} />
                        </label>
                        <label>
                            <span>
                                {tx("Website")}
                                <Req />
                            </span>
                            <input
                                id="eco-site"
                                required
                                type="text"
                                inputMode="url"
                                autoCapitalize="none"
                                autoComplete="url"
                                placeholder="yourcompany.com"
                                value={f.site}
                                aria-invalid={siteError || undefined}
                                aria-describedby={siteError ? "eco-site-err" : undefined}
                                onChange={(e) => {
                                    set("site")(e);
                                    if (siteError && normalizeWebsite(e.target.value)) setSiteError(false);
                                }}
                                onBlur={(e) => setSiteError(e.target.value.trim() !== "" && !normalizeWebsite(e.target.value))}
                            />
                            {siteError && (
                                <small id="eco-site-err" className="eco-field-error" role="alert">
                                    {tx("Enter a link, like yourcompany.com.")}
                                </small>
                            )}
                        </label>
                        <label>
                            <span>
                                {tx("Your name")}
                                <Req />
                            </span>
                            <input required autoComplete="name" value={f.name} onChange={set("name")} />
                        </label>
                        <label>
                            <span>
                                {tx("Work email")}
                                <Req />
                            </span>
                            <input required type="email" autoComplete="email" value={f.email} onChange={set("email")} />
                        </label>

                        <div className="eco-logo full">
                            <div className="eco-logo-box" aria-hidden="true">
                                {preview ? <img src={preview} alt="" onError={() => !logo && setIconOk(false)} /> : <span>{tx("Logo")}</span>}
                            </div>
                            <div>
                                <p className="eco-logo-label">{tx("Your logo")}</p>
                                <p className="eco-fine">
                                    {logo
                                        ? tx("Using the logo you uploaded.")
                                        : preview
                                          ? tx("We found this on your website. Not right?")
                                          : tx("Add your website and we'll find it, or upload one.")}
                                </p>
                                <label className="btn btn-line eco-upload">
                                    {tx(logo ? "Choose another" : "Upload logo")}
                                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={pickLogo} />
                                </label>
                                {logo && (
                                    <button type="button" className="eco-linkbtn" onClick={() => setLogo(null)}>
                                        {tx("Use the one from my site")}
                                    </button>
                                )}
                            </div>
                        </div>

                        <fieldset className="full">
                            <legend>{tx("I want to")}</legend>
                            <div className="eco-radios">
                                {ROLES.map(([value, label]) => (
                                    <label key={value} className="eco-radio">
                                        <input
                                            type="radio"
                                            name="role"
                                            value={value}
                                            checked={f.role === value}
                                            onChange={() => setF((x) => ({ ...x, role: value }))}
                                        />
                                        {tx(label)}
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <fieldset className="full">
                            <legend>
                                {tx("What you do")} <em>{tx("(optional, pick any)")}</em>
                            </legend>
                            <div className="eco-radios">
                                {SERVICES.map((s) => (
                                    <label key={s} className="eco-radio">
                                        <input type="checkbox" checked={f.services.includes(s)} onChange={() => toggleService(s)} />
                                        {tx(s)}
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <label className="full">
                            <span>
                                {tx("Anything we should know?")} <em>{tx("(optional)")}</em>
                            </span>
                            <textarea rows={3} value={f.about} onChange={set("about")} placeholder={tx("Regions, the brands you work with, a brand you'd like to refer...")} />
                        </label>
                        <label className="eco-check full">
                            <input type="checkbox" checked={f.showLogo} onChange={(e) => setF((x) => ({ ...x, showLogo: e.target.checked }))} />
                            <span>{tx("Show our logo on the Vybd partner wall")}</span>
                        </label>
                        <label className="eco-hp" aria-hidden="true">
                            Website
                            <input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF((x) => ({ ...x, website: e.target.value }))} />
                        </label>
                        {error && (
                            <p className="eco-field-error full" role="alert">
                                {error}
                            </p>
                        )}
                        <button type="submit" className="btn btn-dark full" disabled={state === "sending"}>
                            {tx(state === "sending" ? "Joining..." : "Join the ecosystem")}
                        </button>
                        <p className="eco-fine full">
                            {tx("Free to join. Questions?")} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                        </p>
                    </form>
                )}
            </div>
        </section>
    );
}

export default function EcosystemPage() {
    const tx = useTx();
    const [mine, setMine] = useState<Partner | null>(null);

    useEffect(() => {
        const prevTitle = document.title;
        document.title = "Vybd Ecosystem | Refer brands, get referred, 2% both ways";
        const metaDesc = document.querySelector('meta[name="description"]');
        const prevDesc = metaDesc?.getAttribute("content") ?? null;
        metaDesc?.setAttribute(
            "content",
            "3PLs, packaging suppliers, market-entry consultants and other partners: refer brands to Vybd and earn 2%, and get brands referred to you on the same terms. Join in 2 minutes.",
        );
        return () => {
            document.title = prevTitle;
            if (metaDesc && prevDesc !== null) metaDesc.setAttribute("content", prevDesc);
        };
    }, []);

    return (
        <RdPage name="eco">
            <RdHeader
                logoHref="/"
                links={[
                    { label: "Partners", href: "#partners" },
                    { label: "How it works", href: "#how" },
                    { label: "Robots", href: "#robots" },
                ]}
                ctaHref="#join"
                ctaLabel="Join"
            />
            <Hero tx={tx} />
            <Wall tx={tx} mine={mine} />
            <Who tx={tx} />
            <How tx={tx} />
            <Robots tx={tx} />
            <AskAI tx={tx} />
            <Join tx={tx} onJoined={setMine} />
            <RdFooter />
        </RdPage>
    );
}
