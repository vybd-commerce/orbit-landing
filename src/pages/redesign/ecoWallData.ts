/* Data for the ecosystem logo wall (EcoWall.tsx): approved partners and a count-up. */
import { useEffect, useState } from "react";

const ENDPOINT = "/api/site/ecosystem";

export type Partner = { id: number; company: string; site?: string; logo: string; mine?: boolean };


export function usePartners(pollMs = 0) {
    const [data, setData] = useState<{ count: number; partners: Partner[] } | null>(null);
    useEffect(() => {
        let live = true;
        const load = () =>
            fetch(ENDPOINT, { headers: { accept: "application/json" } })
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => {
                    if (live && d && Array.isArray(d.partners)) setData({ count: Number(d.count) || 0, partners: d.partners });
                })
                .catch(() => {});
        load();
        const t = pollMs ? window.setInterval(load, pollMs) : 0;
        return () => {
            live = false;
            if (t) window.clearInterval(t);
        };
    }, [pollMs]);
    return data;
}

/* Counts up to `to` whenever it changes. */
export function useCountUp(to: number) {
    const [n, setN] = useState(0);
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(to);
        let raf = 0;
        const from = n;
        const start = performance.now();
        const step = (t: number) => {
            const k = Math.min(1, (t - start) / 1200);
            setN(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
            if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [to]);
    return n;
}
