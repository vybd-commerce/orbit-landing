import { SiteFooter } from "@/components/SiteFooter";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import CaseStudiesSection from "../components/case-studies/CaseStudiesSection";
import { caseStudies } from "../data/caseStudies";
import "./LandingPage.css";
import "./CaseStudies.css";

export default function CaseStudiesPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="landing-page lp-theme-dark">
      <div className="lp-header-wrapper">
        <header className="lp-header">
          <a href="/" className="lp-logo">
            <span className="lp-logo-text">Vybd</span>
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
              <li><a href="/#functions">How it works</a></li>
              <li><a href="/lab">Lab</a></li>
            </ul>
          </nav>

          <div className="lp-header-cta">
            <button
              className="lp-btn lp-btn-primary"
              onClick={() => (window.location.href = "/auth")}
            >Contact sales</button>
          </div>
        </header>
      </div>

      {/* ── Sticky mobile CTA (header's CTA is hidden below 930px) ── */}
      <div className="lp-mobile-sticky-cta">
        <button className="lp-btn lp-btn-primary" onClick={() => (window.location.href = "/auth")}>Contact sales</button>
      </div>

      <main className="case-page-shell">
        <CaseStudiesSection items={caseStudies} />
      </main>

      <SiteFooter />
    </div>
  );
}
