import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useCountUp, usePartners, type Partner } from "./ecoWallData";
import "./EcoWall.css";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/* The ecosystem logo wall: approved partners from /api/site/ecosystem, laid out on a
   sunflower spiral from the centre and gently drifting. Used in the /ecosystem page
   and full-screen at /ecosystem/wall (the CES booth screen), which polls for new
   partners so the wall grows while people watch. */

const initials = (s: string) =>
    s
        .replace(/[^\p{L}\p{N} ]/gu, "")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]!.toUpperCase())
        .join("") || "•";

function Tile({ p, style }: { p: Partner; style: CSSProperties }) {
    const [broken, setBroken] = useState(false);
    return (
        <li className={`ew-tile${p.mine ? " ew-mine" : ""}`} style={style} title={p.company}>
            {broken ? (
                <span className="ew-initials" aria-hidden="true">
                    {initials(p.company)}
                </span>
            ) : (
                <img src={p.logo} alt="" loading="lazy" onError={() => setBroken(true)} />
            )}
            <span className="ew-name">{p.mine ? `${p.company} · going live soon` : p.company}</span>
        </li>
    );
}

/* `ghosts` empty "your logo" slots trail the real logos, so a young wall still
   reads as an invitation; `joinHref` makes them link to the sign-up. */
export function LogoWall({ partners, ghosts = 6, joinHref, big = false }: { partners: Partner[]; ghosts?: number; joinHref?: string; big?: boolean }) {
    const total = partners.length + ghosts;
    const slots = useMemo(() => {
        /* Sunflower spiral: even spacing that grows outward, centred. */
        const out: { x: number; y: number; dur: number; delay: number; dx: number; dy: number }[] = [];
        for (let i = 0; i < total; i++) {
            const r = Math.sqrt((i + 0.5) / total) * 44;
            const a = i * GOLDEN;
            const seed = Math.sin(i * 12.9898) * 43758.5453;
            const rnd = seed - Math.floor(seed);
            out.push({
                x: 50 + r * Math.cos(a),
                y: 50 + r * Math.sin(a),
                dur: 6 + rnd * 6,
                delay: -rnd * 8,
                dx: (rnd - 0.5) * 18,
                dy: (0.5 - ((rnd * 7) % 1)) * 18,
            });
        }
        return out;
    }, [total]);
    const size = Math.round(Math.max(big ? 64 : 52, Math.min(big ? 150 : 104, (big ? 1100 : 620) / Math.sqrt(total + 1))));

    const styleFor = (i: number, extra = 0): CSSProperties =>
        ({
            left: `${slots[i].x}%`,
            top: `${slots[i].y}%`,
            "--ew-size": `${size}px`,
            "--ew-dur": `${slots[i].dur}s`,
            "--ew-delay": `${slots[i].delay}s`,
            "--ew-dx": `${slots[i].dx}px`,
            "--ew-dy": `${slots[i].dy}px`,
            "--ew-in": `${extra}ms`,
        }) as CSSProperties;

    return (
        <ul className={`ew-wall${big ? " ew-big" : ""}`} aria-label="Partners in the Vybd ecosystem">
            {partners.map((p, i) => (
                <Tile key={p.id} p={p} style={styleFor(i, Math.min(i, 40) * 40)} />
            ))}
            {Array.from({ length: ghosts }, (_, g) => {
                const i = partners.length + g;
                const inner = (
                    <>
                        <span aria-hidden="true">+</span>
                        <span className="ew-ghost-text">Your logo</span>
                    </>
                );
                return (
                    <li key={`g${g}`} className="ew-tile ew-ghost" style={styleFor(i, i * 40)} aria-hidden={g > 0 || undefined}>
                        {joinHref && g === 0 ? <a href={joinHref}>{inner}</a> : inner}
                    </li>
                );
            })}
        </ul>
    );
}

/* /ecosystem/wall: full-screen for the CES booth. Polls every 20s. */
export default function EcoWallPage() {
    const data = usePartners(20000);
    const partners = data?.partners ?? [];
    const n = useCountUp(data?.count ?? 0);

    useEffect(() => {
        const prev = document.title;
        document.title = "Vybd Ecosystem | Live";
        const robots = document.createElement("meta");
        robots.name = "robots";
        robots.content = "noindex";
        document.head.appendChild(robots);
        return () => {
            document.title = prev;
            robots.remove();
        };
    }, []);

    return (
        <main className="ew-screen">
            <header className="ew-head">
                <p className="ew-kicker">
                    <i className="ew-dot"></i> Vybd Ecosystem · live
                </p>
                <h1>
                    <span className="ew-count">{n}</span> {n === 1 ? "partner" : "partners"} <em>and counting</em>
                </h1>
                <p className="ew-sub">Send us brands, we send you ours. 2% both ways.</p>
            </header>
            <LogoWall partners={partners} ghosts={partners.length < 12 ? 8 : 4} big />
            <footer className="ew-foot">
                <p>
                    Add your logo in 2 minutes: <b>vybd.ai/ecosystem</b>
                </p>
            </footer>
        </main>
    );
}
