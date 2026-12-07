/* Required-field marker for every form on the site. The asterisk is for the
   eye; the input's own `required` attribute tells screen readers. Put
   <RequiredNote> once at the top of a form so the star is explained. */
const REQUIRED: Record<string, string> = {
    en: "Required",
    zh: "必填",
    ko: "필수",
    ja: "必須",
    fr: "Obligatoire",
    es: "Obligatorio",
};

export function Req() {
    return (
        <span className="req" aria-hidden="true">
            *
        </span>
    );
}

export function RequiredNote({ locale = "en", label, className = "" }: { locale?: string; label?: string; className?: string }) {
    return (
        <p className={`req-note ${className}`.trim()}>
            <span className="req" aria-hidden="true">
                *
            </span>{" "}
            {label ?? REQUIRED[locale] ?? REQUIRED.en}
        </p>
    );
}
