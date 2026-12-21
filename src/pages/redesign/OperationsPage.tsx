import { ArrowRight, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { track } from "../../lib/analytics";
import { RdFooter, RdHeader, RdLink, RdPage } from "./chrome";
import { useTx, type Tx } from "./i18n";
import { prefersReducedMotion } from "./motion";
import "./OperationsPage.css";

/* /operations: "The next question". The day-to-day operations offer, told as
   the questions an owner asks, each answered in turn. Same offer as /vybd,
   plus the teams, the fee and the margin example. Every fact, figure and
   footnote comes from the sales deck; keep each footnote beside its claim.
   The fees here are for this page only and differ from US Scale (PRODUCT.md).
   English only. */

const EMAIL = "hello@vybd.ai";

/* The question in bold, the answer in light. */
function Ask({ id, q, a }: { id: string; q: string; a: string }) {
    const tx = useTx();
    return (
        <h2 id={id} className="op-h2">
            {tx(q)} <em>{tx(a)}</em>
        </h2>
    );
}

function BookButton({ from, children }: { from: string; children: ReactNode }) {
    return (
        <RdLink className="btn btn-dark" href="/book" onClick={() => track("operations_book", { location: from })}>
            {children}
        </RdLink>
    );
}

/* ---------- hero: one report, and the questions that follow it ---------- */

const FOLLOW_UPS: { q: string; title: string; text: string; bar?: { value: number; label: string }[] }[] = [
    {
        q: "Where is the increase coming from?",
        title: "An early delivery, and freight",
        text: "€26,000 is a supplier delivery that came early. €12,000 is higher freight cost.",
        bar: [
            { value: 26, label: "€26,000 early delivery" },
            { value: 12, label: "€12,000 freight" },
        ],
    },
    {
        q: "Is anything behind plan?",
        title: "Problem: linen shirts are behind plan",
        text: "Expected sales this month were €40,000 and you are at €22,000. You need a marketing campaign to catch up, or your storage costs will go up this month.",
    },
    {
        q: "What will that hold up?",
        title: "Bottleneck: the warehouse is filling up",
        text: "The shirts arrived on time, but the spring promotion moved to April. We have put the next linen order on hold.",
    },
    {
        q: "Is anything going better than planned?",
        title: "Opportunity: belts are selling faster than expected",
        text: "Two retailers sold out early. A larger order is ready for your approval, to arrive by 14 January.",
    },
];

function Exchange({ tx }: { tx: Tx }) {
    const [open, setOpen] = useState<boolean[]>(() => FOLLOW_UPS.map((_, i) => i === 0 || prefersReducedMotion()));
    const toggle = (i: number) => {
        if (!open[i]) track("operations_question", { question: i });
        setOpen((o) => o.map((v, j) => (j === i ? !v : v)));
    };
    return (
        <div className="op-ex" role="group" aria-label={tx("Example: an inventory report and the questions after it")}>
            <div className="op-ex-ask">
                <p className="op-ex-q">{tx("“Can I see the inventory report?”")}</p>
                <div>
                    <p className="op-ex-n">€412,000</p>
                    <p className="op-ex-sub">{tx("in stock today, up €38,000 on last month")}</p>
                </div>
                <p className="op-ex-note">{tx("Illustrative example, not client data")}</p>
            </div>
            <ol className="op-ex-list">
                {FOLLOW_UPS.map((f, i) => (
                    <li key={f.q} className={open[i] ? "is-open" : undefined}>
                        <h3>
                            <button type="button" id={`op-q${i}`} aria-expanded={open[i]} aria-controls={`op-a${i}`} onClick={() => toggle(i)}>
                                {tx(f.q)}
                                <Plus size={20} strokeWidth={1.8} aria-hidden="true" />
                            </button>
                        </h3>
                        <div className="op-ex-a" id={`op-a${i}`} role="region" aria-labelledby={`op-q${i}`}>
                            <div>
                                <p className="op-ex-t">{tx(f.title)}</p>
                                <p>{tx(f.text)}</p>
                                {f.bar && (
                                    <div className="op-ex-bar" aria-hidden="true">
                                        {f.bar.map((b) => (
                                            <span key={b.label} style={{ flexGrow: b.value }}>
                                                {tx(b.label)}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
}

function Hero({ tx }: { tx: Tx }) {
    return (
        <section className="op-hero" id="top" aria-labelledby="op-h1">
            <div className="wrap">
                <div className="op-hero-top">
                    <h1 id="op-h1">
                        Your <span className="op-nb">day-to-day</span> operations, <em>{tx("run for you")}</em>
                    </h1>
                    <div className="op-hero-side">
                        <p>
                            {tx(
                                "Stock, suppliers, orders, shipping, systems and accounts. Vybd runs all of it and owns the outcome, so you can spend your time on the product and your customers.",
                            )}
                        </p>
                        <BookButton from="hero">{tx("Book a call")}</BookButton>
                    </div>
                </div>
                <Exchange tx={tx} />
                <p className="op-hero-close">
                    {tx("You ask for a report.")} <em>{tx("We answer the next question too, and tell you what to do about it.")}</em>
                </p>
            </div>
        </section>
    );
}

/* ---------- who ---------- */

const DUTIES = [
    ["Runs it every day", "Planning, purchasing, stock, suppliers, orders and shipping."],
    ["Deals with problems first", "A late supplier or a lost shipment is handled, then reported to you."],
    ["Sees across the business", "Knows what a sales promotion does to stock, freight and cash."],
    ["Keeps you informed", "One weekly review: what happened, what changed and what needs your decision."],
];

function Who({ tx }: { tx: Tx }) {
    return (
        <section className="op-sec" id="who" aria-labelledby="op-h-who">
            <div className="wrap">
                <Ask id="op-h-who" q="Who is doing all this?" a="One senior operator, responsible for the outcome." />
                <p className="op-lead">{tx("You deal with one person who has done this job before, at scale.")}</p>
                <dl className="op-duties">
                    {DUTIES.map(([t, d]) => (
                        <div key={t}>
                            <dt>{tx(t)}</dt>
                            <dd>{tx(d)}</dd>
                        </div>
                    ))}
                </dl>
                <div className="op-from">
                    <p>{tx("Our operations expertise comes from")}</p>
                    <ul>
                        {["L’Oréal", "The Body Shop", "Amazon", "Apple"].map((c) => (
                            <li key={c}>{c}</li>
                        ))}
                    </ul>
                    <p className="op-fine">{tx("Vybd’s operators have worked at these companies. The companies are not affiliated with Vybd.")}</p>
                </div>
            </div>
        </section>
    );
}

/* ---------- what stays with you ---------- */

const KEEP = ["The brand", "The product", "The marketing", "The customers"];
const TEAMS = [
    ["An operations team", "Planning, purchasing, suppliers, stock, shipping and returns"],
    ["A sales team", "Your online store, marketplaces, listings, prices and orders"],
    ["A finance team", "Books, invoices, supplier bills, margins and reporting"],
];

function Split({ tx }: { tx: Tx }) {
    return (
        <section className="op-sec" id="split" aria-labelledby="op-h-split">
            <div className="wrap">
                <Ask id="op-h-split" q="What do I still have to do?" a="The part only you can do." />
                <div className="op-split">
                    <div className="op-keep">
                        <h3>{tx("You keep")}</h3>
                        <ul>
                            {KEEP.map((k) => (
                                <li key={k}>{tx(k)}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="op-take">
                        <h3>{tx("We bring the teams a larger company would have")}</h3>
                        <dl>
                            {TEAMS.map(([t, d]) => (
                                <div key={t}>
                                    <dt>{tx(t)}</dt>
                                    <dd>{tx(d)}</dd>
                                </div>
                            ))}
                        </dl>
                        <p>
                            {tx(
                                "Hiring for these roles yourself means several salaries, and months of recruiting. A senior operator at this level is hard to attract at your size. With us, that person is there from the start.",
                            )}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ---------- systems ---------- */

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
        <section className="op-sec" id="systems" aria-labelledby="op-h-sys">
            <div className="wrap op-sys">
                <div className="op-sys-l">
                    <Ask id="op-h-sys" q="What about the systems I already have?" a="We run those too." />
                    <p className="op-lead">{tx("You do not manage the software, the updates or the people who use it. We do.")}</p>
                    <div className="op-paths">
                        <div>
                            <h3>{tx("Already have these running?")}</h3>
                            <p>{tx("We take them over as they are and keep making them better. Nothing has to be replaced to begin.")}</p>
                        </div>
                        <div>
                            <h3>{tx("Nothing in place, or outgrown it?")}</h3>
                            <p>{tx("We deploy our own proprietary system, set it up around your business and run it for you.")}</p>
                            <p className="op-fine">
                                {tx("Example: Bayangrom uses an ERP we built for its US launch, and has since adapted it for its India operations.")}
                            </p>
                        </div>
                    </div>
                </div>
                <dl className="op-sys-list">
                    {SYSTEMS.map(([t, d]) => (
                        <div key={t}>
                            <dt>{tx(t)}</dt>
                            <dd>{tx(d)}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}

/* ---------- after hours ---------- */

const NIGHT = [
    {
        title: "The company brain",
        text: "Keeps track of how your business runs and looks for ways to make it better, without being asked.",
        label: "What it might notice",
        items: ["A product will run out before the next delivery", "A carrier charged more than it quoted", "Cash is sitting in stock that is not selling"],
    },
    {
        title: "Your AI teammates",
        text: "In Slack, WhatsApp or Teams with everyone else. Your team asks them things as they would a colleague.",
        label: "What they might do",
        items: ["Tell you where the Milan order is", "Prepare a purchase order for approval", "Send the Monday morning summary"],
    },
];

function Night({ tx }: { tx: Tx }) {
    return (
        <section className="op-night" id="night" aria-labelledby="op-h-night">
            <div className="wrap">
                <Ask id="op-h-night" q="What happens when everyone has gone home?" a="Help that does not clock off." />
                <div className="op-night-cols">
                    {NIGHT.map((n) => (
                        <div key={n.title}>
                            <h3>{tx(n.title)}</h3>
                            <p>{tx(n.text)}</p>
                            <h4>{tx(n.label)}</h4>
                            <ul>
                                {n.items.map((t) => (
                                    <li key={t}>{tx(t)}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
                <p className="op-night-note">
                    <strong>{tx("People approve every payment and order.")}</strong> {tx("Your data stays in your own accounts and is never shared.")}
                </p>
            </div>
        </section>
    );
}

/* ---------- proof ---------- */

const CLIENTS = [
    ["Emsworth", "Hotel-grade towels and robes. We run its Amazon and Shopify stores and helped win pre-orders from US hotels.", "/case-studies/emsworth"],
    ["Ollobot", "Companion robots. We ran the Kickstarter, shipped the orders and handled US certification and import.", ""],
    ["Restaurant clients", "A WhatsApp assistant handles ordering and staff schedules. We plan stock and track costs.", ""],
];

function Proof({ tx }: { tx: Tx }) {
    return (
        <section className="op-sec" id="results" aria-labelledby="op-h-proof">
            <div className="wrap">
                <Ask id="op-h-proof" q="Has it worked for anyone?" a="Here is Bayangrom." />
                <p className="op-lead">{tx("Two founders with an art and apparel brand in India. We set up their US operations and run them.")}</p>
                <ul className="op-says">
                    <li>
                        <b>{tx("60 days")}</b> {tx("to first US orders, from no US presence")}
                    </li>
                    <li>
                        <b>−28%</b> {tx("excess inventory")}
                    </li>
                    <li>
                        <b>−22%</b> {tx("shipping cost")}
                    </li>
                    <li>
                        <b>~$180K</b> {tx("recovered over the year")}
                    </li>
                </ul>
                <p className="op-fine">
                    {tx("Inventory, shipping and savings figures: combined India and US operations, October 2025 to October 2026.")}{" "}
                    <RdLink href="/work/bayangrom">{tx("Read the Bayangrom story")}</RdLink>
                </p>
                <dl className="op-clients">
                    {CLIENTS.map(([name, text, href]) => (
                        <div key={name}>
                            <dt>{tx(name)}</dt>
                            <dd>
                                {tx(text)}
                                {href && (
                                    <>
                                        {" "}
                                        <RdLink href={href}>{tx("Read the case study")}</RdLink>
                                    </>
                                )}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}

/* ---------- cost ---------- */

/* Column heights are to scale: `lo` to `hi` is the range still to agree. */
const RATES = [
    { rate: "23%", lo: 23, hi: 23, at: "$500,000", fee: "$115,000 a year" },
    { rate: "18%", lo: 18, hi: 18, at: "$1 million", fee: "$180,000 a year" },
    { rate: "6–8%", lo: 6, hi: 8, at: "$10 million", fee: "Agreed between us" },
];

function Cost({ tx }: { tx: Tx }) {
    return (
        <section className="op-sec" id="cost" aria-labelledby="op-h-cost">
            <div className="wrap">
                <Ask id="op-h-cost" q="What does it cost?" a="One fee, and the rate falls as you grow." />
                <div className="op-cost">
                    <ol className="op-rates" aria-label={tx("Vybd’s fee as a share of net sales")}>
                        {RATES.map((r) => (
                            <li key={r.at}>
                                <div className="op-rate-col">
                                    <b>{r.rate}</b>
                                    {r.hi > r.lo && <i className="op-rate-range" style={{ height: `${(r.hi - r.lo) * 10}px` }} />}
                                    <i style={{ height: `${r.lo * 10}px` }} />
                                </div>
                                <p>
                                    {tx("of net sales at")} <strong>{tx(r.at)}</strong> {tx("a year")}
                                </p>
                                <p className="op-rate-fee">{tx(r.fee)}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="op-terms">
                        <h3>{tx("What it covers")}</h3>
                        <p>{tx("Your senior operator, the operations, sales and finance teams, the systems, the company brain and the AI teammates.")}</p>
                        <h3>{tx("How it is made up")}</h3>
                        <p>{tx("A fixed monthly amount, a share of net sales and AI usage. AI usage is capped, and the cap only rises if you approve it.")}</p>
                        <h3>{tx("Not included, and billed separately")}</h3>
                        <p>
                            {tx(
                                "Warehousing and storage, fulfilment, last-mile delivery and returns, freight, customs and duties, Shopify and other software, marketplace and payment fees, advertising and marketing.",
                            )}
                        </p>
                    </div>
                </div>
                <p className="op-fine">
                    {tx("Indicative pricing in US dollars. Net sales are after returns, refunds, discounts and tax. Final terms are agreed in writing.")}
                </p>
            </div>
        </section>
    );
}

/* ---------- what you keep ---------- */

const SCENARIOS = [
    { label: "$500,000", other: 64, vybd: 23, keep: 13, profit: "$65,000" },
    { label: "$1 million", other: 64, vybd: 18, keep: 18, profit: "$180,000" },
];

function Keep({ tx }: { tx: Tx }) {
    const [at, setAt] = useState(0);
    const s = SCENARIOS[at];
    return (
        <section className="op-sec" id="keep" aria-labelledby="op-h-keep">
            <div className="wrap">
                <Ask id="op-h-keep" q="What do I keep?" a="More of every dollar as revenue grows." />
                <fieldset className="op-switch">
                    <legend>{tx("Where each $100 goes, at yearly sales of")}</legend>
                    <div>
                        {SCENARIOS.map((x, i) => (
                            <label key={x.label}>
                                <input
                                    type="radio"
                                    name="op-sales"
                                    checked={at === i}
                                    onChange={() => {
                                        setAt(i);
                                        track("operations_margin", { sales: x.label });
                                    }}
                                />
                                <span>{tx(x.label)}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <div className="op-bar" aria-live="polite">
                    <div className="op-bar-o" style={{ flexGrow: s.other }}>
                        <b>${s.other}</b> <span>{tx("Other costs")}</span>
                    </div>
                    <div className="op-bar-v" style={{ flexGrow: s.vybd }}>
                        <b>${s.vybd}</b> <span>Vybd</span>
                    </div>
                    <div className="op-bar-k" style={{ flexGrow: s.keep }}>
                        <b>${s.keep}</b> <span>{tx("You keep")}</span>
                    </div>
                </div>
                <p className="op-keep-line">
                    {tx("Operating profit:")} <b>{s.profit}</b> {tx("a year")}
                </p>
                <p className="op-lead">
                    {tx("Going from $500,000 to $1 million is 2x the revenue and 2.77x the operating profit, with no new hires to run the operations behind it.")}
                </p>
                <p className="op-fine">
                    {tx(
                        "Illustrative, not client data. Product made for $5 and sold online at $25. Other costs are product, freight, duties, warehousing, shipping, marketing, payments and returns. Profit is before tax and your own overheads.",
                    )}
                </p>
            </div>
        </section>
    );
}

/* ---------- fit ---------- */

const FIT = [
    ["“I spend my week on operations, not on the business.”", "One senior operator takes over the daily running and owns the outcome."],
    ["“We are always out of stock, or sitting on too much.”", "We plan demand, place the orders and manage the stock."],
    ["“Everything runs on spreadsheets and on two people.”", "If you have a system, we take it over and improve it. If you do not, we deploy our own proprietary system for you."],
    ["“We get reports, but not answers.”", "We explain what changed, why, and what we are doing about it."],
    ["“We want to sell in the United States.”", "We handle import, customs, warehousing, shipping and daily operations there."],
];

function Fit({ tx }: { tx: Tx }) {
    return (
        <section className="op-sec" id="fit" aria-labelledby="op-h-fit">
            <div className="wrap">
                <Ask id="op-h-fit" q="Is this for a company like mine?" a="It is if you have said one of these." />
                <dl className="op-fit">
                    {FIT.map(([q, a]) => (
                        <div key={q}>
                            <dt>{tx(q)}</dt>
                            <dd>{tx(a)}</dd>
                        </div>
                    ))}
                </dl>
                <p className="op-lead">{tx("Best suited to product companies with proven demand. Advertising and marketing stay with you.")}</p>
            </div>
        </section>
    );
}

/* ---------- begin ---------- */

const BEGIN = [
    ["We talk", "You tell us how things run today and what takes up most of your time."],
    ["We look at your operations", "Stock, suppliers, systems, accounts and costs."],
    ["We agree what we take over", "Scope, price and what a good result looks like, in writing."],
    ["Your operator takes over", "From there we run it, and you hear from us every week."],
];

function Begin({ tx }: { tx: Tx }) {
    return (
        <section className="op-begin" id="begin" aria-labelledby="op-h-begin">
            <div className="wrap">
                <div className="op-begin-l">
                    <Ask id="op-h-begin" q="How do we begin?" a="With your questions." />
                    <div className="op-cta">
                        <BookButton from="begin">
                            {tx("Book a call")} <ArrowRight size={18} aria-hidden="true" />
                        </BookButton>
                        <a className="op-mail" href={`mailto:${EMAIL}`}>
                            {EMAIL}
                        </a>
                    </div>
                </div>
                <ol className="op-steps">
                    {BEGIN.map(([t, d], i) => (
                        <li key={t}>
                            <span aria-hidden="true">{i + 1}</span>
                            <div>
                                <h3>{tx(t)}</h3>
                                <p>{tx(d)}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

export default function OperationsPage() {
    const tx = useTx();

    useEffect(() => {
        const prevTitle = document.title;
        document.title = "Your day-to-day operations, run for you | Vybd";
        return () => {
            document.title = prevTitle;
        };
    }, []);

    return (
        <RdPage name="ops">
            <RdHeader
                logoHref="/"
                links={[
                    { label: "Who runs it", href: "#who" },
                    { label: "Systems", href: "#systems" },
                    { label: "Results", href: "#results" },
                    { label: "Cost", href: "#cost" },
                    { label: "What you keep", href: "#keep" },
                    { label: "How we begin", href: "#begin" },
                ]}
            />
            <main>
                <Hero tx={tx} />
                <Who tx={tx} />
                <Split tx={tx} />
                <Systems tx={tx} />
                <Night tx={tx} />
                <Proof tx={tx} />
                <Cost tx={tx} />
                <Keep tx={tx} />
                <Fit tx={tx} />
                <Begin tx={tx} />
            </main>
            <RdFooter />
        </RdPage>
    );
}
