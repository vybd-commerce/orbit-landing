import { useRef, useState, type MouseEvent } from "react";
import { SITE_FOOTER_TEXT } from "./siteFooterText";
import "./SiteFooter.css";

/* The site footer, identical on every page: the same columns, fine print and
   orbiting-ring wordmark as the home page (redesign/v2-site/src/footer.html).
   Its copy and translations come from that page's dictionaries via
   tools/gen_site_footer_i18n.py, so the two cannot drift apart. */

const EMAIL = "hello@vybd.ai";
const LOCALES = ["zh", "ko", "ja", "fr", "es"];

function currentLocale(given?: string) {
    if (given && (given === "en" || LOCALES.includes(given))) return given;
    if (typeof window === "undefined") return "en";
    const m = window.location.pathname.match(/^\/(zh|ko|ja|fr|es)(\/|$)/);
    return m ? m[1] : "en";
}

function CopyMail({ t }: { t: (s: string) => string }) {
    const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
    const timer = useRef<number | undefined>(undefined);
    function copy(e: MouseEvent<HTMLButtonElement>) {
        const btn = e.currentTarget;
        const done = (ok: boolean) => {
            setState(ok ? "ok" : "fail");
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setState("idle"), 2200);
        };
        const fallback = () => {
            const span = btn.querySelector("span");
            if (!span) return done(false);
            const r = document.createRange();
            r.selectNodeContents(span);
            const sel = window.getSelection();
            sel?.removeAllRanges();
            sel?.addRange(r);
            let ok = false;
            try {
                ok = document.execCommand("copy");
            } catch {
                ok = false;
            }
            done(ok);
        };
        try {
            navigator.clipboard.writeText(EMAIL).then(() => done(true), fallback);
        } catch {
            fallback();
        }
    }
    return (
        <button type="button" className={`vf-copy${state === "ok" ? " is-ok" : ""}`} onClick={copy}>
            <span>{EMAIL}</span>
            <em aria-live="polite">{t(state === "ok" ? "Copied" : state === "fail" ? "Select and copy" : "Copy")}</em>
        </button>
    );
}

export function SiteFooter({ locale }: { locale?: string }) {
    const loc = currentLocale(locale);
    const dict = SITE_FOOTER_TEXT[loc] ?? {};
    const t = (s: string) => dict[s] ?? s;
    const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
    return (
        <footer className="vf" data-loc="footer">
            <div className="vf-frame">
                <nav className="vf-cols" aria-label={t("Footer")}>
                    <div>
                        <p className="vf-h">{t("Products")}</p>
                        <a href="/#tier-plan">{t("Vybd Plan (early access)")}</a>
                        <a href="/#tier-drop">Test Drop</a>
                        <a href="/#tier-launch">US Launch</a>
                        <a href="/#tier-scale">US Scale</a>
                        <a href="/#enterprise">Vybd Enterprise</a>
                        <a href="/#pricing">{t("Pricing")}</a>
                    </div>
                    <div>
                        <p className="vf-h">{t("Why Vybd")}</p>
                        <a href="/what-is-vybd">{t("What is Vybd")}</a>
                        <p className="vf-h vf-gap">{t("Partnership & press")}</p>
                        <CopyMail t={t} />
                    </div>
                    <div>
                        <p className="vf-h">{t("Customers")}</p>
                        <a href="/#stories">{t("Case studies")}</a>
                        <a href="/v2/social-commerce">{t("Social-first brands")}</a>
                        <a href="/#calc">{t("Profit calculator")}</a>
                        <a href="/product">{t("How the system works")}</a>
                    </div>
                    <div>
                        <p className="vf-h">{t("Partners")}</p>
                        <a href="/ecosystem">{t("Join the network")}</a>
                        <a href="/ecosystem#who">{t("Customs, 3PLs & agencies")}</a>
                        <a href="/rainmaker">{t("Rainmaker program")}</a>
                    </div>
                    <div>
                        <p className="vf-h">{t("Company")}</p>
                        <a href="/essay">{t("About")}</a>
                        <a href="/lab">{t("Lab")}</a>
                        <a href="/askinkind">Ask In Kind</a>
                        <a href="/give-back">{t("Give back")}</a>
                        <a href="/book">{t("Contact")}</a>
                    </div>
                    <div>
                        <p className="vf-h">{t("Follow us")}</p>
                        <a href="https://www.linkedin.com/company/vybdcommerce" {...ext}>
                            LinkedIn
                        </a>
                        <a href="https://www.instagram.com/vybd.ai/" {...ext}>
                            Instagram
                        </a>
                        <a href="https://x.com/vybdai" {...ext}>
                            X
                        </a>
                    </div>
                </nav>
                <div className="vf-fine">
                    {t("1. Results shown are from named Vybd customers. Results vary by business, and Vybd does not guarantee market entry, sales or growth.")}
                    <br />
                    {t("2. Vybd handles some work directly and coordinates other services through vetted partners; your plan shows who handles what. Vybd does not give legal, tax, immigration or financial advice.")}
                    <br />
                    {t("3. The Control Tower, the Enterprise panel and the first-order card are illustrative. Dollar figures in the calculator are illustrative examples, not quotes.")}
                </div>
                <div className="vf-bottom">
                    <div>
                        <p className="vf-tag">{t("We help you build a business in America.")}</p>
                        <p>{t("© 2026 Vybd. All rights reserved.")}</p>
                    </div>
                    <div className="vf-legal">
                        <a href="/privacy">{t("Privacy and cookie policy")}</a>
                        <a href="/terms">{t("Terms")}</a>
                    </div>
                </div>
            </div>
            <div className="vf-brand" aria-hidden="true">
                <div className="vf-orbit">
                    <div className="vf-ring vf-thin">
                        <i className="vf-planet" />
                    </div>
                    <div className="vf-ring vf-thick" />
                    <span className="vf-mark">Vybd</span>
                </div>
            </div>
        </footer>
    );
}

export default SiteFooter;
