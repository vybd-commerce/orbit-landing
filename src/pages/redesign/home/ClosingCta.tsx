import type { ReactNode } from "react";
import { RdLink } from "../chrome";
import type { Tx } from "../i18n";

/* Closing call to book, on navy with shipping routes. Defaults are the US
   copy; the Borderless home (/) passes its own heading and button, and no line. */

const US_TEXT = "Coming to the US or already here, meet one of our operators. Leave the call with a rough plan and an honest reality check.";

export default function ClosingCta({
    tx,
    heading,
    text = US_TEXT,
    button = "Book a call",
    href = "/book",
}: {
    tx: Tx;
    heading?: ReactNode;
    text?: string | null;
    button?: string;
    href?: string;
}) {
    return (
        <section id="contact" style={{ position: "relative", padding: "0 clamp(12px, 2vw, 24px) clamp(12px, 2vw, 24px)" }}>
            <div className="cta-routes" style={{ background: "var(--ink)", color: "#FFFFFF", borderRadius: 36 }}>
                <div className="wrap" style={{ paddingTop: "calc(var(--sec) * 1.25)", paddingBottom: 8 }}>
                    <div
                        className="rv"
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            textAlign: "center",
                            gap: 24,
                            paddingBottom: "calc(var(--sec) * 1.25)",
                        }}
                    >
                        <h2 style={{ margin: 0, fontSize: "clamp(52px, 8.4vw, 120px)", lineHeight: 0.98 }}>
                            {heading ?? (
                                <>
                                    {tx("Your next market")}
                                    <br />
                                    <em style={{ color: "var(--mint)" }}>{tx("is waiting.")}</em>
                                </>
                            )}
                        </h2>
                        {text && <p style={{ margin: 0, maxWidth: 480, fontSize: 20, lineHeight: 1.45, color: "var(--on-navy-2)" }}>{tx(text)}</p>}
                        <RdLink className="btn btn-mint" href={href}>
                            {tx(button)}
                        </RdLink>
                    </div>
                </div>
            </div>
        </section>
    );
}
