import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

/* Small markdown renderer for the legal pages: headings, paragraphs,
   "- " lists, pipe tables, **bold**, *italic* and [links](url). */
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\s][^*]*?)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) =>
      /^(https?:|mailto:|\/)/.test(href) ? `<a href="${href}">${label}</a>` : label,
    );
}

function renderMarkdown(md: string): string {
  const out: string[] = [];
  const blocks = md.replace(/\r\n/g, "\n").split(/\n\s*\n/);
  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) continue;
    const first = lines[0];
    const heading = /^(#{1,4})\s+(.*)$/.exec(first);
    if (heading && lines.length === 1) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (lines.every((l) => /^\s*-\s+/.test(l))) {
      out.push(`<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*-\s+/, ""))}</li>`).join("")}</ul>`);
    } else if (lines.every((l) => l.trim().startsWith("|"))) {
      const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const [head, , ...rows] = lines;
      out.push(
        `<div class="md-table"><table><thead><tr>${cells(head).map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>` +
          `<tbody>${rows.map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
      );
    } else {
      out.push(`<p>${lines.map(inline).join("<br />")}</p>`);
    }
  }
  return out.join("\n");
}

const MD_STYLES = `
.md-body h2 { font-size: 1.5rem; color: var(--ink); margin: 2.5rem 0 1rem; letter-spacing: -.02em; line-height: 1.3; }
.md-body h3 { font-size: 1.15rem; color: var(--ink); margin: 1.75rem 0 .75rem; line-height: 1.4; }
.md-body p { margin: 0 0 1rem; }
.md-body ul { margin: 0 0 1rem; padding-left: 1.4rem; }
.md-body li { margin-bottom: .5rem; }
.md-body strong { color: var(--ink); }
.md-body a { color: var(--mint-ink); text-decoration: underline; overflow-wrap: anywhere; }
.md-body .md-table { overflow-x: auto; margin: 0 0 1.25rem; }
.md-body table { border-collapse: collapse; width: 100%; font-size: .95rem; line-height: 1.5; }
.md-body th, .md-body td { border: 1px solid rgba(15, 27, 51, .15); padding: .6rem .75rem; text-align: left; vertical-align: top; }
.md-body th { color: var(--ink); background: rgba(15, 27, 51, .04); }
@media (max-width: 640px) { .md-page { padding: 1.5rem 1.25rem !important; } .md-page h1 { font-size: 2rem !important; } }
`;

interface MarkdownPageProps {
  title: string;
  filePath: string;
}

export default function MarkdownPage({ title, filePath }: MarkdownPageProps) {
  const navigate = useNavigate();
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMarkdown = async () => {
      try {
        const response = await fetch(filePath);
        const text = await response.text();
        setContent(renderMarkdown(text));
      } catch (error) {
        console.error("Failed to load markdown:", error);
        setContent(renderMarkdown("This page content will be added soon."));
      } finally {
        setLoading(false);
      }
    };

    loadMarkdown();
  }, [filePath]);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--paper)", paddingTop: "4rem" }}>
      <style>{MD_STYLES}</style>
      <div className="md-page" style={{ maxWidth: "900px", margin: "0 auto", padding: "3rem" }}>
        <button
          onClick={() => navigate("/")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            background: "none",
            border: "none",
            color: "var(--mint-ink)",
            cursor: "pointer",
            fontSize: "1rem",
            marginBottom: "2rem",
            fontWeight: 500,
            fontFamily: "inherit",
          }}
        >
          <ArrowLeft size={20} />
          Back to Home
        </button>

        <h1 style={{ fontSize: "2.5rem", marginBottom: "2rem", color: "var(--ink)", fontWeight: 700, letterSpacing: "-.04em" }}>
          {title}
        </h1>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <div
            className="md-body"
            style={{
              color: "var(--ink-2)",
              lineHeight: 1.8,
              fontSize: "1.05rem",
            }}
            dangerouslySetInnerHTML={{ __html: content }}
          />
        )}
      </div>
    </div>
  );
}
