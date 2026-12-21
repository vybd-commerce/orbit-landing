import { Suspense, lazy, type ReactNode } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import ProductPage from "./pages/ProductPage";
import MarkdownPage from "./pages/MarkdownPage";
import CaseStudiesPage from "./pages/CaseStudiesPage";
import CaseStudyDetailPage from "./pages/CaseStudyDetailPage";
import LabPage from "./pages/LabPage";
import WorkIndexPage from "./pages/WorkIndexPage";
import BayangromCaseStudyPage from "./pages/BayangromCaseStudyPage";
import MockLandingPage from "./pages/MockLandingPage";
import V3LandingPage from "./pages/V3LandingPage";
import ConsultingPage from "./pages/ConsultingPage";
import RainmakerPage from "./pages/RainmakerPage";
import HelloPage from "./pages/HelloPage";
import BookPage from "./pages/BookPage";
import BookThanksPage from "./pages/BookThanksPage";
import RobotsPage from "./pages/RobotsPage";
import RobotsCesPage from "./pages/RobotsCesPage";
import LocaleScope from "./i18n/LocaleScope";
import { LOCALES, localePath, type Locale } from "./i18n/locales";

/* The stack narrative pulls in three, R3F and drei. Kept out of the main
   bundle — it is one route, and a heavy one. */
const StackPage = lazy(() => import("./pages/StackPage"));

/* The redesign (redesign/ holds the designer's prototype). Each page loads
   its own chunk, and suspends again while a non-English dictionary loads. */
const RdHomePage = lazy(() => import("./pages/redesign/HomePage"));
const RdUsPage = lazy(() => import("./pages/redesign/UsPage"));
const RdProductPage = lazy(() => import("./pages/redesign/ProductPage"));
const RdLabPage = lazy(() => import("./pages/redesign/LabPage"));
const RdCaseStudiesPage = lazy(() => import("./pages/redesign/CaseStudiesPage"));
const RdCaseStudyPage = lazy(() => import("./pages/redesign/CaseStudyPage"));
const RdEcosystemPage = lazy(() => import("./pages/redesign/EcosystemPage"));
const EcoWallPage = lazy(() => import("./pages/redesign/EcoWall"));
const RdVybdPage = lazy(() => import("./pages/redesign/VybdPage"));
const RdOperationsPage = lazy(() => import("./pages/redesign/OperationsPage"));
const RdEnterprisePage = lazy(() => import("./pages/redesign/EnterprisePage"));
const RdSignupPage = lazy(() => import("./pages/redesign/SignupPage"));

function Rd({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <LocaleScope locale={locale}>
      <Suspense fallback={null}>{children}</Suspense>
    </LocaleScope>
  );
}

/* In production "/" is home-v2.html (redesign/v2-site, see middleware.ts), a separate page.
   Client-side links to "/" land here, so reload to pick it up, keeping any
   #anchor (/#start, /#compare). Other locales and dev keep the SPA home. */
function EnRoot({ children }: { children: ReactNode }) {
  if (import.meta.env.PROD) {
    window.location.replace("/" + window.location.hash);
    return null;
  }
  return <>{children}</>;
}

function App() {
  return (
    <Router>
      <Routes>
        {/* The root, redesign and booking pages, in every language: / and
            /book in English, /zh, /zh/book and so on for the rest (see
            src/i18n). */}
        {LOCALES.flatMap((locale) => [
          <Route key={`${locale}-home`} path={localePath(locale, "/")} element={locale === "en" ? <EnRoot><Rd locale={locale}><RdHomePage /></Rd></EnRoot> : <Rd locale={locale}><RdHomePage /></Rd>} />,
          <Route key={`${locale}-us`} path={localePath(locale, "/us")} element={<Rd locale={locale}><RdUsPage /></Rd>} />,
          /* The Borderless page's address while it was in preview */
          <Route key={`${locale}-vybd`} path={localePath(locale, "/vybd")} element={<Navigate to={localePath(locale, "/")} replace />} />,
          <Route key={`${locale}-product`} path={localePath(locale, "/product")} element={<Rd locale={locale}><RdProductPage /></Rd>} />,
          <Route key={`${locale}-lab`} path={localePath(locale, "/lab")} element={<Rd locale={locale}><RdLabPage /></Rd>} />,
          <Route key={`${locale}-cases`} path={localePath(locale, "/case-studies")} element={<Rd locale={locale}><RdCaseStudiesPage /></Rd>} />,
          <Route key={`${locale}-case`} path={localePath(locale, "/case-studies/:slug")} element={<Rd locale={locale}><RdCaseStudyPage /></Rd>} />,
          <Route key={`${locale}-book`} path={localePath(locale, "/book")} element={<LocaleScope locale={locale}><BookPage /></LocaleScope>} />,
          <Route key={`${locale}-thanks`} path={localePath(locale, "/book/thanks")} element={<LocaleScope locale={locale}><BookThanksPage /></LocaleScope>} />,
        ])}
        {/* Sign-up for US market-entry partners. English only for now. */}
        <Route path="/ecosystem" element={<Rd locale="en"><RdEcosystemPage /></Rd>} />
        {/* The ecosystem logo wall, full-screen for the CES booth. Not linked; noindex. */}
        <Route path="/ecosystem/wall" element={<Rd locale="en"><EcoWallPage /></Rd>} />
        {/* For established US brands: operations, data and agents. English only for now. */}
        <Route path="/enterprise" element={<Rd locale="en"><RdEnterprisePage /></Rd>} />
        {/* "Your day-to-day operations, run for you": new landing page, working URL. English only. */}
        <Route path="/vybd" element={<Rd locale="en"><RdVybdPage /></Rd>} />
        {/* The same offer told as the owner's questions, with the fee. For comparison with /vybd; noindex. English only. */}
        <Route path="/operations" element={<Rd locale="en"><RdOperationsPage /></Rd>} />
        {/* Foreign Robot Clearinghouse: FCC Covered List and Section 232 guide. English only for now. */}
        <Route path="/robots" element={<RobotsPage />} />
        <Route path="/robots/ces" element={<RobotsCesPage />} />
        {/* Vybd Plan sign-up, until the product's own is live. English only for now. */}
        <Route path="/signup" element={<Rd locale="en"><RdSignupPage /></Rd>} />
        {/* The root before the redesign, kept reachable while it settles */}
        <Route path="/classic" element={<LocaleScope locale="en"><HelloPage /></LocaleScope>} />
        {/* Root with the 360° ring variant of the "why it's hard" section, under review. */}
        <Route path="/ring" element={<LocaleScope locale="en"><HelloPage complexity="ring" /></LocaleScope>} />
        {/* The root's address while it was in review */}
        <Route path="/hello" element={<Navigate to="/" replace />} />
        {/* Previous root, back at its own address */}
        {/* Sign-up for local representatives outside the US */}
        <Route path="/rainmaker" element={<RainmakerPage />} />
        <Route path="/zh/rainmaker" element={<RainmakerPage locale="zh" />} />
        <Route path="/ko/rainmaker" element={<RainmakerPage locale="ko" />} />
        <Route path="/ja/rainmaker" element={<RainmakerPage locale="ja" />} />
        <Route path="/fr/rainmaker" element={<RainmakerPage locale="fr" />} />
        <Route path="/es/rainmaker" element={<RainmakerPage locale="es" />} />
        {/* Previous root, kept reachable at its own address */}
        <Route path="/v4" element={<V3LandingPage />} />
        {/* Earlier roots, kept reachable while the new one settles */}
        <Route path="/old" element={<MockLandingPage />} />
        {/* The V3 page's original address, now served at /v4 */}
        <Route path="/v3" element={<Navigate to="/v4" replace />} />
        {/* Earlier landing page, kept here for reference */}
        <Route path="/mock" element={<LandingPage />} />
        {/* Ops cost curve rebuild, see docs/edits.md */}
        <Route
          path="/stack"
          element={
            <Suspense fallback={null}>
              <StackPage />
            </Suspense>
          }
        />
        <Route path="/classic/product" element={<ProductPage />} />
        <Route path="/consulting" element={<ConsultingPage />} />
        {/* Journey story variant, under review. */}
        <Route path="/consulting/journey" element={<ConsultingPage story="journey" />} />
        {/* Simplified line-art story variant, under review. */}
        <Route path="/consulting/flow" element={<ConsultingPage story="flow" />} />
        <Route path="/classic/case-studies" element={<CaseStudiesPage />} />
        <Route path="/classic/case-studies/:slug" element={<CaseStudyDetailPage />} />
        <Route path="/case-study" element={<Navigate to="/case-studies" replace />} />
        <Route path="/classic/lab" element={<LabPage />} />
        <Route path="/work" element={<WorkIndexPage />} />
        <Route path="/work/bayangrom" element={<BayangromCaseStudyPage />} />
        <Route path="/privacy" element={<MarkdownPage title="Privacy Policy" filePath="/privacy.md" />} />
        <Route path="/terms" element={<MarkdownPage title="Terms of Service" filePath="/terms.md" />} />
      </Routes>
    </Router>
  );
}

export default App;
