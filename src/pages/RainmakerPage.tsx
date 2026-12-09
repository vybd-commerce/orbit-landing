import { SiteFooter } from "@/components/SiteFooter";
import { Req, RequiredNote } from "@/components/Req";
import { normalizeWebsite } from "@/lib/website";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, BadgePercent, Globe, Handshake, Languages, PieChart, Ship, TrendingUp } from "lucide-react";
import { rememberLocale } from "../i18n/locales";
import { track } from "../lib/analytics";
import "./RainmakerPage.css";

/* ── Content (edit here) ─────────────────────────────────────────────────
   English at /rainmaker; Chinese, Korean, Japanese, French and Spanish at
   /zh/rainmaker, /ko/rainmaker, ... Applications post to api/site/_rainmaker.ts, which saves
   them and alerts the team on Discord. */
const APPLY_EMAIL = "hello@vybd.ai";

export type RainmakerLocale = "en" | "zh" | "ko" | "ja" | "fr" | "es";

/* Same languages, labels and cookie as the home page's language menu. */
const LANGS: { locale: RainmakerLocale; label: string; lang: string }[] = [
    { locale: "en", label: "English", lang: "en" },
    { locale: "zh", label: "中文", lang: "zh-CN" },
    { locale: "ko", label: "한국어", lang: "ko" },
    { locale: "ja", label: "日本語", lang: "ja" },
    { locale: "fr", label: "Français", lang: "fr" },
    { locale: "es", label: "Español", lang: "es" },
];
const rainmakerPath = (l: RainmakerLocale) => (l === "en" ? "/rainmaker" : `/${l}/rainmaker`);

const FLAGS = ["cn", "kr", "in", "jp", "vn"] as const;

const ROLE_ICONS = [Handshake, Languages, Ship];
const EARN_ICONS = [BadgePercent, TrendingUp, PieChart];

const COPY = {
    en: {
        seoTitle: "Become a Vybd Rainmaker | Local partners",
        seoDescription:
            "Represent Vybd in your country. Bring manufacturers and brands to the US market and earn commission, a share of revenue or profit, or part ownership.",
        home: "/",
        flags: { cn: "China", kr: "South Korea", in: "India", jp: "Japan", vn: "Vietnam" },
        label: "Rainmaker program",
        title: "Bring brands from your country to the US. Earn as they grow.",
        sub: "We're looking for local representatives in China, South Korea, India and beyond: people who know the makers and brands in their market and want to help them sell in America.",
        roleHead: "What you do",
        role: [
            "Introduce us to manufacturers and brands that are ready for the US.",
            "Be their local point of contact, in their language and time zone.",
            "We handle the US side: the plan, compliance, logistics and operations.",
        ],
        earnHead: "How you earn",
        earn: [
            { title: "Commission", text: "On every brand you bring that starts working with us." },
            { title: "Revenue or profit share", text: "A share of the brand's US revenue or profit as it grows." },
            { title: "Part ownership", text: "Equity in the brands you help build in the US." },
        ],
        note: "The mix depends on the brand and your role. We agree it in writing before you start.",
        applyTitle: "Apply to be a Rainmaker",
        name: "Full name",
        email: "Email",
        location: "Country and city",
        locationPlaceholder: "Shenzhen, China",
        chat: "WeChat, KakaoTalk or WhatsApp",
        optional: "(optional)",
        network: "Which industries or brands do you know?",
        networkPlaceholder: "Skincare makers in Seoul, electronics factories in Shenzhen…",
        link: "LinkedIn or website",
        submit: "Send application",
        fine: "Prefer to write yourself? Email",
        sent: "Application sent. We'll reply within a few days. Questions? Email us at",
        sending: "Sending…",
        failed: "We couldn't send your application. Your answers are still here, so please try again, or email us at",
        end: ".",
    },
    zh: {
        seoTitle: "成为 Vybd 本地合作伙伴 | Rainmaker 计划",
        seoDescription:
            "在您的国家代表 Vybd。把制造商和品牌带进美国市场，获得佣金、收入或利润分成，或品牌股权。",
        home: "/zh",
        flags: { cn: "中国", kr: "韩国", in: "印度", jp: "日本", vn: "越南" },
        label: "Rainmaker 合作伙伴计划",
        title: "把本地品牌带进美国，随品牌成长一起获益。",
        sub: "我们正在中国、韩国、印度等地寻找本地代表：熟悉当地制造商和品牌，并愿意帮助它们进入美国市场的人。",
        roleHead: "您的工作",
        role: [
            "为我们引荐准备好进入美国的制造商和品牌。",
            "用他们的语言、在他们的时区，担任本地对接人。",
            "美国这边由我们负责：市场方案、合规、物流和运营。",
        ],
        earnHead: "您的收益",
        earn: [
            { title: "佣金", text: "每带来一个与我们签约合作的品牌，您都能获得佣金。" },
            { title: "收入或利润分成", text: "随着品牌在美国成长，分享其美国收入或利润。" },
            { title: "品牌股权", text: "在您协助打造的品牌中持有部分股权。" },
        ],
        note: "具体组合取决于品牌和您的角色，开始合作前我们会以书面形式约定。",
        applyTitle: "申请成为 Rainmaker",
        name: "姓名",
        email: "邮箱",
        location: "国家和城市",
        locationPlaceholder: "中国深圳",
        chat: "微信、KakaoTalk 或 WhatsApp",
        optional: "（选填）",
        network: "您熟悉哪些行业或品牌？",
        networkPlaceholder: "深圳的电子工厂、首尔的护肤品制造商……",
        link: "LinkedIn 或网站",
        submit: "发送申请",
        fine: "您也可以直接发邮件至",
        sent: "申请已发送，我们会在几天内回复。如有问题，请发邮件至",
        sending: "正在发送……",
        failed: "申请未能发送。您填写的内容仍然保留，请重试，或发邮件至",
        end: "。",
    },
    ko: {
        seoTitle: "Vybd 현지 파트너 모집 | Rainmaker 프로그램",
        seoDescription:
            "당신의 나라에서 Vybd를 대표하세요. 제조사와 브랜드의 미국 진출을 연결하고 커미션, 매출 또는 수익 배분, 브랜드 지분을 받으세요.",
        home: "/ko",
        flags: { cn: "중국", kr: "대한민국", in: "인도", jp: "일본", vn: "베트남" },
        label: "Rainmaker 파트너 프로그램",
        title: "당신 나라의 브랜드를 미국으로. 브랜드와 함께 성장하세요.",
        sub: "중국, 한국, 인도 등에서 현지 대표를 찾고 있습니다. 현지 제조사와 브랜드를 잘 알고, 그들의 미국 판매를 돕고 싶은 분을 기다립니다.",
        roleHead: "하는 일",
        role: [
            "미국 진출 준비가 된 제조사와 브랜드를 저희에게 소개합니다.",
            "그들의 언어와 시간대로 현지 담당자 역할을 합니다.",
            "미국 쪽은 저희가 맡습니다: 진출 계획, 규제 대응, 물류, 운영.",
        ],
        earnHead: "수익 구조",
        earn: [
            { title: "커미션", text: "소개한 브랜드가 저희와 계약할 때마다 지급됩니다." },
            { title: "매출 또는 수익 배분", text: "브랜드가 성장할수록 미국 매출 또는 수익의 일부를 나눕니다." },
            { title: "브랜드 지분", text: "함께 키운 브랜드의 지분 일부를 받습니다." },
        ],
        note: "구성은 브랜드와 역할에 따라 달라지며, 시작 전에 서면으로 합의합니다.",
        applyTitle: "Rainmaker 지원하기",
        name: "이름",
        email: "이메일",
        location: "국가 및 도시",
        locationPlaceholder: "대한민국 서울",
        chat: "WeChat, 카카오톡 또는 WhatsApp",
        optional: "(선택)",
        network: "잘 아는 업종이나 브랜드는 무엇인가요?",
        networkPlaceholder: "서울의 스킨케어 제조사, 선전의 전자제품 공장…",
        link: "LinkedIn 또는 웹사이트",
        submit: "지원서 보내기",
        fine: "이메일로 직접 보내셔도 됩니다:",
        sent: "지원서가 전송되었습니다. 며칠 안에 답변드리겠습니다. 궁금한 점은 이메일로 보내 주세요:",
        sending: "보내는 중…",
        failed: "지원서를 보내지 못했습니다. 입력한 내용은 그대로 남아 있으니 다시 시도하거나 이메일로 보내 주세요:",
        end: "",
    },
    ja: {
        seoTitle: "Vybd 現地パートナー募集 | Rainmaker プログラム",
        seoDescription:
            "あなたの国で Vybd の代表になりませんか。メーカーやブランドの米国進出をつなぎ、コミッション、売上・利益の分配、またはブランドの持分を得られます。",
        home: "/ja",
        flags: { cn: "中国", kr: "韓国", in: "インド", jp: "日本", vn: "ベトナム" },
        label: "Rainmaker パートナープログラム",
        title: "あなたの国のブランドを米国へ。ブランドの成長とともに報酬を。",
        sub: "中国、韓国、インドなどで現地の代表者を探しています。現地のメーカーやブランドをよく知り、米国での販売を後押ししたい方を歓迎します。",
        roleHead: "あなたの役割",
        role: [
            "米国進出の準備ができたメーカーやブランドを私たちに紹介します。",
            "相手の言語とタイムゾーンで、現地の窓口を担います。",
            "米国側は私たちが担当します：進出計画、規制対応、物流、運営。",
        ],
        earnHead: "報酬の仕組み",
        earn: [
            { title: "コミッション", text: "紹介したブランドが私たちと取引を始めるたびに支払われます。" },
            { title: "売上・利益の分配", text: "ブランドの成長に応じて、米国での売上または利益の一部を分配します。" },
            { title: "ブランドの持分", text: "米国で一緒に育てたブランドの持分の一部を得られます。" },
        ],
        note: "組み合わせはブランドとあなたの役割によって異なり、開始前に書面で合意します。",
        applyTitle: "Rainmaker に応募する",
        name: "氏名",
        email: "メールアドレス",
        location: "国と都市",
        locationPlaceholder: "日本、東京",
        chat: "WeChat、KakaoTalk、LINE または WhatsApp",
        optional: "（任意）",
        network: "詳しい業界やブランドは？",
        networkPlaceholder: "ソウルのスキンケアメーカー、深圳の電子機器工場…",
        link: "LinkedIn またはウェブサイト",
        submit: "応募を送信",
        fine: "メールで直接ご連絡いただくこともできます：",
        sent: "応募を受け付けました。数日以内にご返信します。ご質問はメールでどうぞ：",
        sending: "送信中…",
        failed: "応募を送信できませんでした。入力内容はそのまま残っていますので、もう一度お試しいただくか、メールでご連絡ください：",
        end: "",
    },
    fr: {
        seoTitle: "Devenez Rainmaker Vybd | Partenaires locaux",
        seoDescription:
            "Représentez Vybd dans votre pays. Amenez des fabricants et des marques sur le marché américain et gagnez une commission, une part du chiffre d'affaires ou des bénéfices, ou une part du capital.",
        home: "/fr",
        flags: { cn: "Chine", kr: "Corée du Sud", in: "Inde", jp: "Japon", vn: "Viêt Nam" },
        label: "Programme Rainmaker",
        title: "Amenez les marques de votre pays aux États-Unis. Gagnez à mesure qu'elles grandissent.",
        sub: "Nous recherchons des représentants locaux en Chine, en Corée du Sud, en Inde et au-delà : des personnes qui connaissent les fabricants et les marques de leur marché et veulent les aider à vendre en Amérique.",
        roleHead: "Votre rôle",
        role: [
            "Nous présenter des fabricants et des marques prêts pour les États-Unis.",
            "Être leur interlocuteur local, dans leur langue et leur fuseau horaire.",
            "Nous gérons le côté américain : le plan, la conformité, la logistique et les opérations.",
        ],
        earnHead: "Votre rémunération",
        earn: [
            { title: "Commission", text: "Pour chaque marque que vous amenez et qui commence à travailler avec nous." },
            { title: "Part du chiffre d'affaires ou des bénéfices", text: "Une part du chiffre d'affaires ou des bénéfices américains de la marque, à mesure qu'elle grandit." },
            { title: "Part du capital", text: "Une participation dans les marques que vous aidez à développer aux États-Unis." },
        ],
        note: "La combinaison dépend de la marque et de votre rôle. Nous la fixons par écrit avant de commencer.",
        applyTitle: "Devenir Rainmaker",
        name: "Nom complet",
        email: "E-mail",
        location: "Pays et ville",
        locationPlaceholder: "Lyon, France",
        chat: "WhatsApp, WeChat ou KakaoTalk",
        optional: "(facultatif)",
        network: "Quels secteurs ou quelles marques connaissez-vous ?",
        networkPlaceholder: "Marques de cosmétiques à Paris, fabricants de mode à Lyon…",
        link: "LinkedIn ou site web",
        submit: "Envoyer ma candidature",
        fine: "Vous préférez écrire vous-même ? Écrivez-nous à",
        sent: "Candidature envoyée. Nous vous répondrons d'ici quelques jours. Une question ? Écrivez-nous à",
        sending: "Envoi…",
        failed: "Nous n'avons pas pu envoyer votre candidature. Vos réponses sont toujours là : réessayez, ou écrivez-nous à",
        end: ".",
    },
    es: {
        seoTitle: "Hazte Rainmaker de Vybd | Socios locales",
        seoDescription:
            "Representa a Vybd en tu país. Lleva fabricantes y marcas al mercado de EE. UU. y gana una comisión, una parte de los ingresos o beneficios, o una participación en la propiedad.",
        home: "/es",
        flags: { cn: "China", kr: "Corea del Sur", in: "India", jp: "Japón", vn: "Vietnam" },
        label: "Programa Rainmaker",
        title: "Lleva las marcas de tu país a EE. UU. Gana a medida que crecen.",
        sub: "Buscamos representantes locales en China, Corea del Sur, India y más allá: personas que conocen a los fabricantes y marcas de su mercado y quieren ayudarles a vender en Estados Unidos.",
        roleHead: "Qué haces",
        role: [
            "Nos presentas fabricantes y marcas listos para EE. UU.",
            "Eres su contacto local, en su idioma y su zona horaria.",
            "Nosotros nos encargamos de la parte de EE. UU.: el plan, el cumplimiento normativo, la logística y las operaciones.",
        ],
        earnHead: "Cómo ganas",
        earn: [
            { title: "Comisión", text: "Por cada marca que traes y que empieza a trabajar con nosotros." },
            { title: "Parte de ingresos o beneficios", text: "Una parte de los ingresos o beneficios de la marca en EE. UU. a medida que crece." },
            { title: "Participación en la propiedad", text: "Participación en las marcas que ayudas a construir en EE. UU." },
        ],
        note: "La combinación depende de la marca y de tu papel. La acordamos por escrito antes de empezar.",
        applyTitle: "Solicita ser Rainmaker",
        name: "Nombre completo",
        email: "Correo electrónico",
        location: "País y ciudad",
        locationPlaceholder: "Ciudad de México, México",
        chat: "WhatsApp, WeChat o KakaoTalk",
        optional: "(opcional)",
        network: "¿Qué sectores o marcas conoces?",
        networkPlaceholder: "Marcas de cosmética en Bogotá, fábricas textiles en São Paulo…",
        link: "LinkedIn o sitio web",
        submit: "Enviar solicitud",
        fine: "¿Prefieres escribirnos tú? Escríbenos a",
        sent: "Solicitud enviada. Te responderemos en unos días. ¿Preguntas? Escríbenos a",
        sending: "Enviando…",
        failed: "No pudimos enviar tu solicitud. Tus respuestas siguen aquí: inténtalo de nuevo o escríbenos a",
        end: ".",
    },
};

type Fields = { name: string; email: string; location: string; chat: string; network: string; link: string };
const EMPTY: Fields = { name: "", email: "", location: "", chat: "", network: "", link: "" };

/* /rainmaker: recruits local representatives outside the US. Pitch on the
   left, a short application on the right; stacked on phones. */
/* Shown under the optional link field when it holds something that is not a link. */
const LINK_INVALID: Record<string, string> = {
    en: "Enter a link, like linkedin.com/in/yourname, or leave it empty.",
    zh: "请输入链接，例如 linkedin.com/in/yourname，或留空。",
    ko: "linkedin.com/in/yourname 같은 링크를 입력하거나 비워 두세요.",
    ja: "linkedin.com/in/yourname のようなリンクを入力するか、空欄のままにしてください。",
    fr: "Saisissez un lien, par exemple linkedin.com/in/votrenom, ou laissez vide.",
    es: "Escribe un enlace, por ejemplo linkedin.com/in/tunombre, o déjalo vacío.",
};

export default function RainmakerPage({ locale = "en" }: { locale?: RainmakerLocale }) {
    const c = COPY[locale];
    const [fields, setFields] = useState<Fields>(EMPTY);
    const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
    const [trap, setTrap] = useState(""); // honeypot: people never see it

    useEffect(() => {
        const html = document.documentElement;
        const prevLang = html.lang;
        html.lang = LANGS.find((l) => l.locale === locale)!.lang;
        const prevTitle = document.title;
        document.title = c.seoTitle;
        const metaDesc = document.querySelector('meta[name="description"]');
        const prevDesc = metaDesc?.getAttribute("content") ?? null;
        metaDesc?.setAttribute("content", c.seoDescription);
        return () => {
            html.lang = prevLang;
            document.title = prevTitle;
            if (metaDesc && prevDesc !== null) metaDesc.setAttribute("content", prevDesc);
        };
    }, [locale, c]);

    const [linkError, setLinkError] = useState(false);
    const set = (k: keyof Fields) => (e: { target: { value: string } }) => setFields((f) => ({ ...f, [k]: e.target.value }));

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (status === "sending") return;
        const link = fields.link.trim() ? normalizeWebsite(fields.link) : "";
        if (link === null) {
            setLinkError(true);
            document.getElementById("rm-link")?.focus();
            return;
        }
        setStatus("sending");
        try {
            const res = await fetch("/api/site/rainmaker", {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ ...fields, link, lang: locale, website: trap }),
            });
            /* Check the body too: a missing API answers 200 with the site's HTML. */
            if (!res.ok || (await res.json()).ok !== true) throw new Error(`Rainmaker POST failed: ${res.status}`);
            track("rainmaker_apply", { country: fields.location, lang: locale });
            setStatus("sent");
        } catch (err) {
            console.error(err);
            setStatus("failed");
        }
    }

    return (
        <>
            <main className="rm-page">
                <div className="rm-panel">
                    <section className="rm-info">
                        <div className="rm-top">
                            <a href={c.home} className="rm-back">
                                <ArrowLeft aria-hidden="true" />
                                Vybd
                            </a>
                            {/* Same menu as the home page: the current code over a native select, so phones open their own picker. */}
                            <label className="rm-lang" title="Language">
                                <Globe aria-hidden="true" />
                                <span>{locale.toUpperCase()}</span>
                                <select
                                    aria-label="Language"
                                    value={locale}
                                    onChange={(e) => {
                                        const next = e.target.value as RainmakerLocale;
                                        rememberLocale(next);
                                        track("language_changed", { from: locale, to: next });
                                        window.location.assign(rainmakerPath(next));
                                    }}
                                >
                                    {LANGS.map((l) => (
                                        <option key={l.locale} value={l.locale} lang={l.lang}>
                                            {l.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                        <p className="rm-label">{c.label}</p>
                        <h1 className="rm-title">{c.title}</h1>
                        <p className="rm-sub">{c.sub}</p>
                        <div className="rm-flags">
                            {FLAGS.map((code) => (
                                <img key={code} src={`/images/flags/${code}.svg`} alt={c.flags[code]} width={32} height={32} />
                            ))}
                        </div>

                        <h2 className="rm-head">{c.roleHead}</h2>
                        <ul className="rm-role">
                            {c.role.map((text, i) => {
                                const Icon = ROLE_ICONS[i];
                                return (
                                    <li key={text}>
                                        <Icon aria-hidden="true" />
                                        <span>{text}</span>
                                    </li>
                                );
                            })}
                        </ul>

                        <h2 className="rm-head">{c.earnHead}</h2>
                        <ul className="rm-earn">
                            {c.earn.map(({ title, text }, i) => {
                                const Icon = EARN_ICONS[i];
                                return (
                                    <li key={title}>
                                        <Icon aria-hidden="true" />
                                        <h3>{title}</h3>
                                        <p>{text}</p>
                                    </li>
                                );
                            })}
                        </ul>
                        <p className="rm-note">{c.note}</p>
                    </section>

                    <section className="rm-apply" aria-labelledby="rm-apply-title">
                        <h2 id="rm-apply-title" className="rm-apply-title">
                            {c.applyTitle}
                        </h2>
                        {status === "sent" ? (
                            <p className="rm-sent" role="status">
                                {c.sent} <a href={`mailto:${APPLY_EMAIL}`}>{APPLY_EMAIL}</a>
                                {c.end}
                            </p>
                        ) : (
                            <form className="rm-form" onSubmit={handleSubmit}>
                                <RequiredNote locale={locale} />
                                <label>
                                    <span>
                                        {c.name}
                                        <Req />
                                    </span>
                                    <input required autoComplete="name" maxLength={120} value={fields.name} onChange={set("name")} />
                                </label>
                                <label>
                                    <span>
                                        {c.email}
                                        <Req />
                                    </span>
                                    <input required type="email" autoComplete="email" value={fields.email} onChange={set("email")} />
                                </label>
                                <label>
                                    <span>
                                        {c.location}
                                        <Req />
                                    </span>
                                    <input required placeholder={c.locationPlaceholder} maxLength={120} value={fields.location} onChange={set("location")} />
                                </label>
                                <label>
                                    <span>
                                        {c.chat} <em>{c.optional}</em>
                                    </span>
                                    <input maxLength={120} value={fields.chat} onChange={set("chat")} />
                                </label>
                                <label>
                                    <span>
                                        {c.network}
                                        <Req />
                                    </span>
                                    <textarea
                                        required
                                        rows={4}
                                        maxLength={1500}
                                        placeholder={c.networkPlaceholder}
                                        value={fields.network}
                                        onChange={set("network")}
                                    />
                                </label>
                                <label>
                                    <span>
                                        {c.link} <em>{c.optional}</em>
                                    </span>
                                    <input
                                        id="rm-link"
                                        type="text"
                                        inputMode="url"
                                        autoCapitalize="none"
                                        maxLength={300}
                                        placeholder="linkedin.com/in/…"
                                        value={fields.link}
                                        aria-invalid={linkError || undefined}
                                        aria-describedby={linkError ? "rm-link-err" : undefined}
                                        onChange={(e) => {
                                            set("link")(e);
                                            if (linkError && (!e.target.value.trim() || normalizeWebsite(e.target.value))) setLinkError(false);
                                        }}
                                        onBlur={(e) => setLinkError(e.target.value.trim() !== "" && !normalizeWebsite(e.target.value))}
                                    />
                                    {linkError && (
                                        <small id="rm-link-err" className="rm-field-error" role="alert">
                                            {LINK_INVALID[locale] ?? LINK_INVALID.en}
                                        </small>
                                    )}
                                </label>
                                <div className="rm-trap" aria-hidden="true">
                                    <input name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
                                </div>
                                <button type="submit" className="rm-submit" disabled={status === "sending"}>
                                    {status === "sending" ? c.sending : c.submit}
                                    <ArrowRight aria-hidden="true" strokeWidth={2.25} />
                                </button>
                                {status === "failed" && (
                                    <p className="rm-error" role="alert">
                                        {c.failed} <a href={`mailto:${APPLY_EMAIL}`}>{APPLY_EMAIL}</a>
                                        {c.end}
                                    </p>
                                )}
                                <p className="rm-fine">
                                    {c.fine} <a href={`mailto:${APPLY_EMAIL}`}>{APPLY_EMAIL}</a>
                                    {c.end}
                                </p>
                            </form>
                        )}
                    </section>
                </div>
            </main>
            <SiteFooter locale={locale} />
        </>
    );
}
