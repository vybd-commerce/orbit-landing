import { Lightbulb, MessageCircle, Settings, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { track } from "../../lib/analytics";
import { RdFooter, RdHeader, RdPage } from "./chrome";
import { useTx, type Tx } from "./i18n";
import "./VybdPage.css";

/* /vybd: "Your day-to-day operations, run for you". The landing page version of
   the deck of the same name: one senior operator, the systems run by us, a company
   brain and AI teammates, results, and how we begin. Working URL for now.
   English only. Book-a-call goes to /book. */

const EMAIL = "hello@vybd.ai";

/* Adds "is-in" once the element scrolls into view, for the staged reveals. */
function useInView<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    /* No observer, or reduced motion: show everything at once. */
    const [inView, setInView] = useState(
        () => !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    useEffect(() => {
        const el = ref.current;
        if (!el || inView) return;
        const io = new IntersectionObserver(
            ([e]) => {
                if (e.isIntersecting) {
                    setInView(true);
                    io.disconnect();
                }
            },
            { threshold: 0.3 },
        );
        io.observe(el);
        return () => io.disconnect();
    }, [inView]);
    return [ref, inView] as const;
}

function useCount(to: number, run: boolean, ms = 1400) {
    const [n, setN] = useState(0);
    useEffect(() => {
        if (!run) return;
        let raf = 0;
        const start = performance.now();
        const step = (t: number) => {
            const k = Math.min(1, (t - start) / ms);
            setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
            if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [to, run, ms]);
    return n;
}

const DOMAINS = ["Stock", "Suppliers", "Orders", "Shipping", "Systems", "Accounts"];

function Hero({ tx }: { tx: Tx }) {
    return (
        <section className="vy-hero" id="top" aria-labelledby="vy-h1">
            <div className="wrap">
                <h1 id="vy-h1" className="vy-h1">
                    {tx("Your day-to-day operations,")} <em>{tx("run for you")}</em>
                </h1>
                <p className="vy-lead">
                    {tx(
                        "Stock, suppliers, orders, shipping, systems and accounts. Vybd runs all of it and owns the outcome, so you can spend your time on the product and your customers.",
                    )}
                </p>
                <div className="vy-cta">
                    <a className="btn btn-mint" href="/book" onClick={() => track("vybd_book", { location: "hero" })}>
                        {tx("Book a call")}
                    </a>
                    <a className="btn btn-ghost" href="#results">
                        {tx("See the results")}
                    </a>
                </div>
                <ul className="vy-domains" aria-label={tx("What we run")}>
                    {DOMAINS.map((d, i) => (
                        <li key={d} style={{ animationDelay: `${0.45 + i * 0.08}s` }}>
                            {tx(d)}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

const OFFER = [
    [Users, "One senior person in charge", "An experienced operator runs your operations every day and answers for how they turn out."],
    [Settings, "Your systems, run by us", "ERP, accounting, stock and orders. We take over what you have, or put ours in place."],
    [Lightbulb, "A company brain", "It knows how your business works and is always looking for the next thing to improve."],
    [MessageCircle, "AI teammates", "They sit in your team's chat. Ask about an order, a delivery or a cost at any hour."],
] as const;

function Offer({ tx }: { tx: Tx }) {
    return (
        <section id="what" className="vy-sec" aria-labelledby="vy-h2a">
            <div className="wrap">
                <h2 id="vy-h2a" className="vy-h2">
                    {tx("We take the daily running")} <em>{tx("off your desk")}</em>
                </h2>
                <p className="vy-p">{tx("You keep the brand, the product, the marketing and the customers. We do the rest.")}</p>
                <div className="vy-grid2">
                    {OFFER.map(([Icon, title, text]) => (
                        <article key={title} className="vy-card rv">
                            <span className="vy-icon" aria-hidden="true">
                                <Icon size={22} strokeWidth={1.8} />
                            </span>
                            <div>
                                <h3>{tx(title)}</h3>
                                <p>{tx(text)}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}

const EXPERIENCE = ["L'Oréal", "The Body Shop", "Amazon", "Apple"];
const DUTIES = [
    ["Runs it every day", "Planning, purchasing, stock, suppliers, orders and shipping."],
    ["Deals with problems first", "A late supplier or a lost shipment is handled, then reported to you."],
    ["Sees across the business", "Knows what a sales promotion does to stock, freight and cash."],
    ["Keeps you informed", "One weekly review: what happened, what changed and what needs your decision."],
];

function Operator({ tx }: { tx: Tx }) {
    return (
        <section id="operator" className="vy-sec" aria-labelledby="vy-h2b">
            <div className="wrap">
                <h2 id="vy-h2b" className="vy-h2">
                    {tx("One senior operator,")} <em>{tx("responsible for the outcome")}</em>
                </h2>
                <p className="vy-p">{tx("You deal with one person who has done this job before, at scale.")}</p>
                <div className="vy-split">
                    <div className="vy-navy vy-exp rv">
                        <p className="vy-label">{tx("Our operations expertise comes from")}</p>
                        <ul>
                            {EXPERIENCE.map((c) => (
                                <li key={c}>{c}</li>
                            ))}
                        </ul>
                    </div>
                    <dl className="vy-rows">
                        {DUTIES.map(([t, d]) => (
                            <div key={t} className="rv">
                                <dt>{tx(t)}</dt>
                                <dd>{tx(d)}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
                <p className="vy-fine">{tx("Vybd's operators have worked at these companies. The companies are not affiliated with Vybd.")}</p>
            </div>
        </section>
    );
}

const SYSTEMS = [
    ["ERP", "Run, maintained and kept accurate"],
    ["Accounting", "Books up to date and matched to orders"],
    ["Stock and purchasing", "Planned, ordered and counted"],
    ["Online store and marketplaces", "Listings, prices and stock kept right"],
    ["Warehouse and shipping", "Orders sent, tracked and returned"],
    ["Reporting", "One set of numbers you can rely on"],
];

function Systems({ tx }: { tx: Tx }) {
    return (
        <section id="systems" className="vy-sec" aria-labelledby="vy-h2c">
            <div className="wrap">
                <h2 id="vy-h2c" className="vy-h2">
                    {tx("We run all of it,")} <em>{tx("including the systems")}</em>
                </h2>
                <p className="vy-p">{tx("You don't manage the software, the updates or the people who use it. We do.")}</p>
                <dl className="vy-grid3">
                    {SYSTEMS.map(([t, d]) => (
                        <div key={t} className="rv">
                            <dt>{tx(t)}</dt>
                            <dd>{tx(d)}</dd>
                        </div>
                    ))}
                </dl>
                <div className="vy-grid2 vy-paths">
                    <div className="vy-navy rv">
                        <h3>{tx("Already have these running?")}</h3>
                        <p>{tx("We take them over as they are and keep making them better. Nothing has to be replaced to begin.")}</p>
                    </div>
                    <div className="vy-mintbox rv">
                        <h3>{tx("Nothing in place, or outgrown it?")}</h3>
                        <p>{tx("We deploy our own system, set it up around your business and run it for you.")}</p>
                    </div>
                </div>
                <p className="vy-fine">
                    {tx("Example: Bayangrom uses an ERP we built for its US launch, and has since adapted it for its India operations.")}{" "}
                    <a href="/work/bayangrom">{tx("Read the case study")}</a>
                </p>
            </div>
        </section>
    );
}

const INSIGHTS = [
    ["Where is the increase coming from?", "€26,000 is a supplier delivery that came early. €12,000 is higher freight cost.", "why"],
    ["Problem: linen shirts are behind plan", "Expected sales this month were €40,000 and you're at €22,000. You need a campaign to catch up, or storage costs go up this month.", "problem"],
    ["Bottleneck: the warehouse is filling up", "The shirts arrived on time, but the spring promotion moved to April. We've put the next linen order on hold.", "bottleneck"],
    ["Opportunity: belts are selling faster than expected", "Two retailers sold out early. A larger order is ready for your approval, to arrive by 14 January.", "opportunity"],
];

function Report({ tx }: { tx: Tx }) {
    const [ref, inView] = useInView<HTMLDivElement>();
    const n = useCount(412000, inView);
    return (
        <section id="answers" className="vy-sec" aria-labelledby="vy-h2d">
            <div className="wrap">
                <h2 id="vy-h2d" className="vy-h2">
                    {tx("You ask for a report.")} <em>{tx("We answer the next question too.")}</em>
                </h2>
                <p className="vy-p">{tx("We spot problems, bottlenecks and opportunities early, and tell you what to do about them.")}</p>
                <div ref={ref} className={`vy-split vy-report${inView ? " is-in" : ""}`}>
                    <div className="vy-navy vy-ask">
                        <p className="vy-label">{tx("You ask")}</p>
                        <p className="vy-bubble">{tx("\u201cCan I see the inventory report?\u201d")}</p>
                        <p className="vy-big" aria-label="€412,000">
                            €{n.toLocaleString("en-US")}
                        </p>
                        <p className="vy-dim">{tx("in stock today, up €38,000 on last month")}</p>
                    </div>
                    <ol className="vy-insights">
                        {INSIGHTS.map(([t, d, kind], i) => (
                            <li key={t} className={`vy-ins vy-ins-${kind}`} style={{ transitionDelay: `${0.5 + i * 0.35}s` }}>
                                <h3>{tx(t)}</h3>
                                <p>{tx(d)}</p>
                            </li>
                        ))}
                    </ol>
                </div>
                <p className="vy-fine">{tx("Illustrative example, not client data.")}</p>
            </div>
        </section>
    );
}

const NOTICES = ["A product will run out before the next delivery", "A carrier charged more than it quoted", "Cash is sitting in stock that isn't selling"];
const CHAT = [
    ["Maria", "Where's the Milan order?"],
    ["Vybd", "Left the warehouse at 9:40. Arrives Thursday, tracking DHL 4471."],
    ["Tom", "Can you prep a PO for 600 belts?"],
    ["Vybd", "Ready for your approval: 600 belts, €7,800, lands 14 January."],
    ["Vybd", "Monday summary is in the thread above."],
];

function AlwaysOn({ tx }: { tx: Tx }) {
    const [ref, inView] = useInView<HTMLDivElement>();
    return (
        <section id="brain" className="vy-sec" aria-labelledby="vy-h2e">
            <div className="wrap">
                <h2 id="vy-h2e" className="vy-h2">
                    {tx("Help that")} <em>{tx("doesn't clock off")}</em>
                </h2>
                <p className="vy-p">{tx("Your operator has support working day and night, and so does your team.")}</p>
                <div ref={ref} className={`vy-grid2 vy-always${inView ? " is-in" : ""}`}>
                    <div className="vy-navy">
                        <h3>{tx("The company brain")}</h3>
                        <p>{tx("Keeps track of how your business runs and looks for ways to make it better, without being asked.")}</p>
                        <p className="vy-label">{tx("What it might notice")}</p>
                        <ul className="vy-notices">
                            {NOTICES.map((t, i) => (
                                <li key={t} style={{ transitionDelay: `${0.3 + i * 0.3}s` }}>
                                    {tx(t)}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="vy-mintbox">
                        <h3>{tx("Your AI teammates")}</h3>
                        <p>{tx("In Slack, WhatsApp or Teams with everyone else. Your team asks them things as they would a colleague.")}</p>
                        <div className="vy-chat" aria-label={tx("Example chat")}>
                            <p className="vy-chat-head"># ops <span>· {tx("example")}</span></p>
                            {CHAT.map(([who, text], i) => (
                                <p key={i} className={`vy-msg${who === "Vybd" ? " vy-bot" : ""}`} style={{ transitionDelay: `${0.4 + i * 0.45}s` }}>
                                    <b>{who}</b> {tx(text)}
                                </p>
                            ))}
                        </div>
                    </div>
                </div>
                <p className="vy-fine">{tx("People approve every payment and order. Your data stays in your own accounts and is never shared.")}</p>
            </div>
        </section>
    );
}

const STATS = [
    ["60 days", "to first US orders, from no US presence"],
    ["−28%", "excess inventory"],
    ["−22%", "shipping cost"],
    ["~$180K", "recovered over the year"],
];
const CLIENTS = [
    ["Emsworth", "Hotel-grade towels and robes. We run its Amazon and Shopify stores and helped win pre-orders from US hotels.", "/case-studies/emsworth"],
    ["Ollobot", "Companion robots. We ran the Kickstarter, shipped the orders and handled US certification and import.", ""],
    ["Restaurant clients", "A WhatsApp assistant handles ordering and staff schedules. We plan stock and track costs.", ""],
];

function Results({ tx }: { tx: Tx }) {
    return (
        <section id="results" className="vy-sec" aria-labelledby="vy-h2f">
            <div className="wrap">
                <h2 id="vy-h2f" className="vy-h2">
                    {tx("What it looked like")} <em>{tx("for Bayangrom")}</em>
                </h2>
                <p className="vy-p">{tx("Two founders with an art and apparel brand in India. We set up their US operations and run them.")}</p>
                <dl className="vy-stats">
                    {STATS.map(([v, l]) => (
                        <div key={l} className="rv">
                            <dt>{v}</dt>
                            <dd>{tx(l)}</dd>
                        </div>
                    ))}
                </dl>
                <p className="vy-fine">
                    {tx("Inventory, shipping and savings figures: combined India and US operations, October 2025 to October 2026.")}{" "}
                    <a href="/work/bayangrom">{tx("Read the Bayangrom story")}</a>
                </p>
                <div className="vy-grid3 vy-clients">
                    {CLIENTS.map(([name, text, href]) => (
                        <article key={name} className="vy-card rv">
                            <div>
                                <h3>{name === "Restaurant clients" ? tx(name) : name}</h3>
                                <p>{tx(text)}</p>
                                {href && (
                                    <a className="vy-more" href={href}>
                                        {tx("Read more")} →
                                    </a>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}

const STARTS = [
    ["I spend my week on operations, not on the business.", "One senior operator takes over the daily running and owns the outcome."],
    ["We're always out of stock, or sitting on too much.", "We plan demand, place the orders and manage the stock."],
    ["Everything runs on spreadsheets and on two people.", "If you have a system, we take it over and improve it. If you don't, we deploy ours for you."],
    ["We get reports, but not answers.", "We explain what changed, why, and what we're doing about it."],
    ["We want to sell in the United States.", "We handle import, customs, warehousing, shipping and daily operations there."],
];

function Starts({ tx }: { tx: Tx }) {
    const [open, setOpen] = useState(0);
    return (
        <section id="start" className="vy-sec" aria-labelledby="vy-h2g">
            <div className="wrap">
                <h2 id="vy-h2g" className="vy-h2">
                    {tx("Where companies")} <em>{tx("usually start with us")}</em>
                </h2>
                <p className="vy-p">{tx("Sound familiar? Pick the one closest to you.")}</p>
                <div className="vy-starts">
                    <ul className="vy-quotes" role="tablist" aria-label={tx("What we hear")}>
                        {STARTS.map(([q], i) => (
                            <li key={q}>
                                <button
                                    type="button"
                                    role="tab"
                                    id={`vy-q${i}`}
                                    aria-selected={open === i}
                                    aria-controls="vy-answer"
                                    onClick={() => {
                                        setOpen(i);
                                        track("vybd_start", { pain: i });
                                    }}
                                >
                                    {"\u201c"}
                                    {tx(q)}
                                    {"\u201d"}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div id="vy-answer" className="vy-navy vy-answer" role="tabpanel" aria-labelledby={`vy-q${open}`}>
                        <p className="vy-label">{tx("What we do")}</p>
                        <p key={open} className="vy-answer-text">
                            {tx(STARTS[open][1])}
                        </p>
                        <a className="btn btn-mint" href="/book" onClick={() => track("vybd_book", { location: "start", pain: open })}>
                            {tx("Talk to us about it")}
                        </a>
                    </div>
                </div>
                <p className="vy-fine">{tx("Best suited to product companies with proven demand. Advertising and marketing stay with you.")}</p>
            </div>
        </section>
    );
}

const BEGIN = [
    ["We talk", "You tell us how things run today and what takes up most of your time."],
    ["We look at your operations", "Stock, suppliers, systems, accounts and costs."],
    ["We agree what we take over", "Scope, price and what a good result looks like, in writing."],
    ["Your operator takes over", "From there we run it, and you hear from us every week."],
];

function Begin({ tx }: { tx: Tx }) {
    return (
        <section id="begin" className="vy-begin" aria-labelledby="vy-h2h">
            <div className="wrap">
                <h2 id="vy-h2h" className="vy-h2">
                    {tx("How we")} <em>{tx("begin")}</em>
                </h2>
                <ol className="vy-steps">
                    {BEGIN.map(([t, d], i) => (
                        <li key={t} className="rv">
                            <span className="vy-stepnum">{i + 1}</span>
                            <div>
                                <h3>{tx(t)}</h3>
                                <p>{tx(d)}</p>
                            </div>
                        </li>
                    ))}
                </ol>
                <div className="vy-cta">
                    <a className="btn btn-mint" href="/book" onClick={() => track("vybd_book", { location: "begin" })}>
                        {tx("Book a call")}
                    </a>
                    <a className="btn btn-ghost" href={`mailto:${EMAIL}`}>
                        {EMAIL}
                    </a>
                </div>
            </div>
        </section>
    );
}

export default function VybdPage() {
    const tx = useTx();

    useEffect(() => {
        const prevTitle = document.title;
        document.title = "Vybd | Your day-to-day operations, run for you";
        const metaDesc = document.querySelector('meta[name="description"]');
        const prevDesc = metaDesc?.getAttribute("content") ?? null;
        metaDesc?.setAttribute(
            "content",
            "Stock, suppliers, orders, shipping, systems and accounts. One senior operator, your systems run for you, a company brain and AI teammates. Vybd runs it and owns the outcome.",
        );
        return () => {
            document.title = prevTitle;
            if (metaDesc && prevDesc !== null) metaDesc.setAttribute("content", prevDesc);
        };
    }, []);

    return (
        <RdPage name="vy">
            <RdHeader
                logoHref="/"
                links={[
                    { label: "What we do", href: "#what" },
                    { label: "Systems", href: "#systems" },
                    { label: "Results", href: "#results" },
                    { label: "How we begin", href: "#begin" },
                ]}
                ctaHref="/book"
                ctaLabel="Book a call"
            />
            <Hero tx={tx} />
            <Offer tx={tx} />
            <Operator tx={tx} />
            <Systems tx={tx} />
            <Report tx={tx} />
            <AlwaysOn tx={tx} />
            <Results tx={tx} />
            <Starts tx={tx} />
            <Begin tx={tx} />
            <RdFooter />
        </RdPage>
    );
}
