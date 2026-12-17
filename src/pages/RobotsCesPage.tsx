import { useEffect, useState } from "react";
import { Menu, X, Check, ArrowRight, FileText, ShieldCheck, Clock } from "lucide-react";
import "./LandingPage.css";
import "./RobotsPage.css";
import "./RobotsCesPage.css";

/* CES 2027 preview of the US Robot Readiness Check (vybd-powers).
   The sample report is fictional and labeled as such. Rule titles, Chinese
   titles and citations come from vybd-powers:
   data-products/us-fcc-wireless/records/rules.yaml. Update both together. */

const BOOK_URL = "https://www.vybd.ai/book";
const RAAS_URL = "/ecosystem#robots";

const RAAS_PARTNERS = ["Integrators who install", "Technicians who service", "Financiers who lease", "Sites that run pilots"];
const DISCLAIMER = "Preliminary assessment for planning purposes only. Not legal advice.";

const STEPS = [
    { icon: Clock, title: "Tell us about one robot", body: "Ten questions about your robot. Under 3 minutes on your phone, in English or Chinese." },
    { icon: ShieldCheck, title: "A person checks it", body: "We check your answers against FCC rules and FCC grant records. A reviewer confirms every FCC ID before anything is sent." },
    { icon: FileText, title: "Get your report", body: "A one-page PDF with a verdict, the reasons, the facts still missing, and your next steps, each with its source." },
];

const CHECKS = [
    {
        tone: "red",
        tag: "In force",
        title: "New foreign-produced advanced robotic devices can't get FCC authorization",
        zh: "新的外国生产的\"先进机器人设备\"无法获得 FCC 设备授权",
        cite: "DA 26-786",
    },
    {
        tone: "green",
        tag: "In force",
        title: "Models authorized before July 28, 2026 can still be imported and sold",
        zh: "2026 年 7 月 28 日前已获授权的型号仍可进口和销售",
        cite: "47 CFR 2.1204(a)(1)",
    },
    {
        tone: "red",
        tag: "In force",
        title: "A module or logic chip from a company named on the Covered List blocks the whole robot",
        zh: "使用 Covered List 点名企业的模块或逻辑芯片，会导致整机无法获得授权",
        cite: "47 CFR 2.903(b)",
    },
    {
        tone: "green",
        tag: "In force",
        title: "Conditional Approval from the Department of War lifts the ban",
        zh: "获得美国战争部\"有条件批准\"的设备可豁免禁令",
        cite: "FCC guidance, Annex A",
    },
    {
        tone: "amber",
        tag: "Waiver",
        title: "Software updates for already authorized robots are allowed until at least Jan 1, 2029",
        zh: "已获授权机器人的软件和固件更新至少在 2029 年 1 月 1 日前获准进行",
        cite: "DA 26-789",
    },
    {
        tone: "amber",
        tag: "Proposed",
        title: "Tighter import limits for covered robots, including trade-show units",
        zh: "拟议规则：收紧受限机器人的进口限制",
        cite: "FR Doc. 2026-16197",
    },
] as const;

/* ── Sample report (fictional product) ───────────────────── */

const SAMPLE = {
    product: "Quadruped robot, model Q4",
    company: "Example Robotics Co., Ltd. (fictional)",
    facts: [
        ["Type", "Mobile ground robot, legged"],
        ["Weight with dock", "18 kg (39.7 lb)"],
        ["Sensors", "Lidar, 4 depth cameras"],
        ["Connectivity", "Wi-Fi 6, LTE"],
        ["Made in", "Shenzhen, China"],
        ["FCC ID", "None yet. New model"],
    ],
    verdict: "Blocked for new FCC authorization today. A route in exists.",
    reasons: [
        {
            text: "It meets every part of the definition: it moves on the ground, weighs over 2 kg with its dock, senses its surroundings, connects at 200 kbps or faster, and runs navigation software.",
            cite: "DA 26-786, Appendix C, Definitions",
        },
        {
            text: "It is made abroad and isn't a US domestic end product, so it counts as foreign-produced.",
            cite: "DA 26-786, Appendix C; 48 CFR 25.101(a)",
        },
        {
            text: "It has no FCC authorization from before July 28, 2026, so it can't use the grandfathering for older models.",
            cite: "47 CFR 2.1204(a)(1); FCC FAQ on robots",
        },
    ],
    missing: [
        "Who makes the Wi-Fi and LTE modules, and what are their FCC IDs? A module from a company on the Covered List would block the robot even with a Conditional Approval.",
        "What share of component cost is US-made? Above 65% with US manufacturing changes the verdict.",
    ],
    assumptions: ["The LTE modem is active in US units.", "The dock ships in the same box as the robot."],
    steps: [
        "Decide on a route: Conditional Approval, a version that falls outside the definition, or US manufacturing.",
        "If Conditional Approval: prepare the ownership, supply chain and onshoring filing for the Department of War.",
        "Bring demo units to US shows only under the trade-show import limit (400 units per model, not for sale). A pending proposal may remove this for covered robots.",
    ],
};

/* ── Page ─────────────────────────────────────────────────── */

export default function RobotsCesPage() {
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        document.title = "US Robot Readiness Check by Vybd | CES 2027";
    }, []);

    const navLinks = [
        { href: "#how", label: "How it works" },
        { href: "#checks", label: "What we check" },
        { href: "#sample", label: "Sample report" },
        { href: "#raas", label: "Robots as a service" },
        { href: "/robots", label: "The rules" },
    ];

    return (
        <div className="landing-page rb-page ces-page">
            {/* ── Header ── */}
            <div className="lp-header-wrapper">
                <header className="lp-header">
                    <a href="/robots" className="lp-logo rb-logo">
                        <span className="lp-logo-text">Vybd</span>
                        <span className="rb-logo-sub">US Robot Readiness Check</span>
                    </a>

                    <input
                        className="lp-menu-toggle"
                        type="checkbox"
                        id="lp-menu-toggle"
                        checked={menuOpen}
                        onChange={() => setMenuOpen(!menuOpen)}
                    />
                    <label className="lp-menu-btn" htmlFor="lp-menu-toggle">
                        {menuOpen ? <X size={22} /> : <Menu size={22} />}
                        <span className="lp-sr-only">Toggle Menu</span>
                    </label>

                    <nav className="lp-nav">
                        <ul>
                            {navLinks.map((l) => (
                                <li key={l.href}>
                                    <a href={l.href} onClick={() => setMenuOpen(false)}>{l.label}</a>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="lp-header-cta">
                        <a className="lp-btn lp-btn-primary" href={BOOK_URL}>Meet us at CES</a>
                    </div>
                </header>
                <div className="rb-announce">
                    CES 2027, Las Vegas: get a free readiness report for one robot. <a href="#sample">See a sample</a>
                    {" · "}Join robots as a service for a free US market report. <a href="#raas">How</a>
                </div>
            </div>

            <div className="lp-mobile-sticky-cta">
                <a className="lp-btn lp-btn-primary" href={BOOK_URL}>Meet us at CES</a>
            </div>

            <main className="rb-main">
                {/* ── Hero ── */}
                <section id="top" className="rb-hero">
                    <p className="rb-eyebrow">CES 2027 · Free for robot makers</p>
                    <h1 className="rb-hero-title">
                        Can your robot<br />sell in the US?
                    </h1>
                    <p className="ces-hero-zh" lang="zh">你的机器人能在美国销售吗？</p>
                    <p className="rb-hero-sub">
                        The US Robot Readiness Check gives you a report on one product: whether the FCC rules block it, why,
                        and what to do next. Every finding cites the rule it comes from. A person reviews every report before
                        it's sent.
                    </p>
                    <div className="rb-hero-cta">
                        <a className="lp-btn lp-btn-accent" href={BOOK_URL}>
                            Book a time at CES <ArrowRight size={16} />
                        </a>
                        <a className="lp-btn lp-btn-secondary" href="#sample">See a sample report</a>
                    </div>
                </section>

                {/* ── How it works ── */}
                <section id="how" className="rb-section">
                    <p className="rb-eyebrow">How it works</p>
                    <h2 className="rb-h2">
                        Three minutes from you. <span className="rb-muted">A reviewed report from us.</span>
                    </h2>
                    <ol className="ces-steps">
                        {STEPS.map((s, i) => (
                            <li key={s.title} className="rb-card">
                                <span className="ces-step-num">{String(i + 1).padStart(2, "0")}</span>
                                <s.icon size={22} className="ces-step-icon" aria-hidden="true" />
                                <h3>{s.title}</h3>
                                <p>{s.body}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                {/* ── What we check ── */}
                <section id="checks" className="rb-section">
                    <p className="rb-eyebrow">What we check</p>
                    <h2 className="rb-h2">
                        Rules you can trace. <span className="rb-muted">Each one cites its source.</span>
                    </h2>
                    <p className="rb-lead">
                        These are some of the FCC rules the check tests your robot against. We keep them current from FCC
                        notices and the federal code, and a person approves every change.
                    </p>
                    <ul className="ces-checks">
                        {CHECKS.map((c) => (
                            <li key={c.title} className="rb-card">
                                <span className={`rb-tag rb-tag--${c.tone}`}>{c.tag}</span>
                                <h3>{c.title}</h3>
                                <p className="ces-zh" lang="zh">{c.zh}</p>
                                <p className="ces-cite">{c.cite}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ── Sample report ── */}
                <section id="sample" className="rb-section">
                    <p className="rb-eyebrow">Sample report</p>
                    <h2 className="rb-h2">
                        What you'll get. <span className="rb-muted">One page, one product.</span>
                    </h2>

                    <article className="ces-report" aria-label="Sample readiness report for a fictional product">
                        <div className="ces-report-ribbon">Sample · fictional product and company</div>

                        <header className="ces-report-head">
                            <div>
                                <p className="ces-report-kicker">US Robot Readiness Check</p>
                                <h3 className="ces-report-title">{SAMPLE.product}</h3>
                                <p className="ces-report-company">{SAMPLE.company}</p>
                            </div>
                            <span className="rb-tag rb-tag--red ces-report-status">Red · Blocked today</span>
                        </header>

                        <dl className="ces-facts">
                            {SAMPLE.facts.map(([k, v]) => (
                                <div key={k}>
                                    <dt>{k}</dt>
                                    <dd>{v}</dd>
                                </div>
                            ))}
                        </dl>

                        <p className="ces-verdict">{SAMPLE.verdict}</p>

                        <div className="ces-report-grid">
                            <div>
                                <h4>Why</h4>
                                <ol className="ces-reasons">
                                    {SAMPLE.reasons.map((r) => (
                                        <li key={r.cite}>
                                            {r.text}
                                            <span className="ces-cite">{r.cite}</span>
                                        </li>
                                    ))}
                                </ol>

                                <h4>What we still need from you</h4>
                                <ul className="ces-missing">
                                    {SAMPLE.missing.map((m) => <li key={m}>{m}</li>)}
                                </ul>

                                <h4>What we assumed</h4>
                                <ul className="ces-assumed">
                                    {SAMPLE.assumptions.map((a) => <li key={a}>{a}</li>)}
                                </ul>
                            </div>

                            <div>
                                <h4>Next steps</h4>
                                <ul className="rb-check-list">
                                    {SAMPLE.steps.map((s) => (
                                        <li key={s}>
                                            <span className="rb-check"><Check size={14} /></span>
                                            {s}
                                        </li>
                                    ))}
                                </ul>

                                <div className="ces-quote">
                                    <div>
                                        <span className="ces-quote-label">Cost</span>
                                        <span className="ces-quote-value">Quoted on your call</span>
                                    </div>
                                    <div>
                                        <span className="ces-quote-label">Lead time</span>
                                        <span className="ces-quote-value">Quoted on your call</span>
                                    </div>
                                </div>

                                <div className="ces-offer">
                                    <p>
                                        <strong>How Vybd can help:</strong> we prepare the Conditional Approval filing, check
                                        your radio modules against the Covered List, and line up US manufacturing partners
                                        if you need them.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <footer className="ces-report-foot">
                            <span>{DISCLAIMER}</span>
                            <span>Rules current as of the report date. Every finding links to its source.</span>
                        </footer>
                    </article>
                </section>

                {/* ── Robots as a service ── */}
                <section id="raas" className="rb-section">
                    <p className="rb-eyebrow">Robots as a service</p>
                    <h2 className="rb-h2">
                        Sign up for robots as a service.<br />
                        <span className="rb-muted">Get a free US market report.</span>
                    </h2>
                    <p className="ces-hero-zh" lang="zh">加入机器人即服务网络，免费获得一份美国市场报告。</p>
                    <p className="rb-lead">
                        US customers want robots without a big upfront bill. We're building the network that gets them
                        there, starting at CES 2027: robot makers, plus the US partners who put robots to work. Sign up and
                        we'll send you a free report on the US market for your robot.
                    </p>
                    <ul className="ces-raas">
                        {RAAS_PARTNERS.map((p) => (
                            <li key={p} className="rb-card">{p}</li>
                        ))}
                    </ul>
                    <div className="rb-hero-cta">
                        <a className="lp-btn lp-btn-accent" href={RAAS_URL}>
                            Sign up for robots as a service <ArrowRight size={16} />
                        </a>
                    </div>
                    <p className="ces-cite">Leasing covers only models cleared for US sale.</p>
                </section>

                {/* ── CTA ── */}
                <section id="book" className="rb-section rb-work">
                    <p className="rb-eyebrow">At CES</p>
                    <h2 className="rb-h2">
                        Bring one robot.<br />
                        <span className="rb-muted">Leave knowing where it stands.</span>
                    </h2>
                    <p className="rb-lead">
                        Book 20 minutes with us in Las Vegas. We'll go through your product, send your report after review,
                        and tell you which route into the US fits it.
                    </p>
                    <div className="rb-hero-cta">
                        <a className="lp-btn lp-btn-accent" href={BOOK_URL}>
                            Book a time at CES <ArrowRight size={16} />
                        </a>
                        <a className="lp-btn lp-btn-secondary" href="/robots">Read the rules first</a>
                    </div>
                </section>
            </main>

            {/* ── Footer ── */}
            <footer className="rb-footer">
                <div className="rb-footer-inner">
                    <div className="rb-footer-about">
                        <a href="/robots" className="lp-logo rb-logo">
                            <span className="lp-logo-text">Vybd</span>
                            <span className="rb-logo-sub">US Robot Readiness Check</span>
                        </a>
                        <p>
                            {DISCLAIMER} The sample report on this page describes a fictional product and company. Confirm your
                            product's status with counsel and the FCC before you ship.
                        </p>
                    </div>
                </div>
                <div className="rb-footer-bottom">
                    <span>A Vybd service</span>
                    <span>© 2026 Vybd. All rights reserved.</span>
                    <div className="lp-footer-legal">
                        <a href="/privacy">Privacy</a>
                        <a href="/terms">Terms</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
