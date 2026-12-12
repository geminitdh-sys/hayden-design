/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useLayoutEffect } from "react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import GalleryRunwaySection from "./components/GalleryRunwaySection";
import AmbientCursorSpotlight from "./components/AmbientCursorSpotlight";
import TelemetryHud from "./components/TelemetryHud";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { BrowserRouter, Link, Route, Routes, useLocation, useParams, useSearchParams } from "react-router-dom";
import { routerBasename } from "./lib/assetUrl";

const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const Su7Case = lazy(() => import("./pages/Su7Case"));
const BeyondTheScreen = lazy(() => import("./app/beyond-the-screen-preview/page"));

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter basename={routerBasename()}>
        <ScrollToRoute />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/beyond-the-screen-preview" element={
            <Suspense fallback={<main aria-busy="true" className="min-h-screen bg-[#0A0A0B]" />}>
              <BeyondTheScreen />
            </Suspense>
          } />
          <Route path="/projects/:slug" element={<Suspense fallback={<main aria-busy="true" className="min-h-screen bg-background" />}><ProjectRoute /></Suspense>} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

function ProjectRoute() {
  const { slug } = useParams();
  const [search] = useSearchParams();
  const { language } = useLanguage();
  if (slug === "su7") return <Su7Case />;
  if (slug !== "haier" || search.get("view") === "pages") return <ProjectDetail />;

  const en = language === "en";
  return (
    <div className="bg-[#0a0a0b]">
      <nav aria-label={en ? "Case navigation" : "作品导航"}
        className="mx-auto flex w-[91%] max-w-[1380px] items-center justify-between border-b border-white/10 py-5 text-xs text-[#b8b8be] max-[960px]:max-w-[600px]">
        <Link to="/#projects" className="transition-colors hover:text-white">
          ←　{en ? "Back to gallery" : "返回画廊"}
        </Link>
        <Link to="?view=pages" className="transition-colors hover:text-white">
          {en ? "Original case study" : "查看原版图文"}　→
        </Link>
      </nav>
      <BeyondTheScreen />
    </div>
  );
}

function ScrollToRoute() {
  const { pathname, search } = useLocation();

  useLayoutEffect(() => {
    const hash = window.location.hash;
    const section = hash ? document.getElementById(hash.slice(1)) : null;
    if (section) {
      section.scrollIntoView({ behavior: "instant", block: "start" });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname, search]);

  return null;
}

function HomePage() {
  return (
    <div id="sentinel-landing-wrapper" className="lab-home bg-hero-bg min-h-screen relative font-sora selection:bg-primary/30 selection:text-white">
      <AmbientCursorSpotlight />
      <TelemetryHud />
      <Navbar />
      <HeroSection />
      <GalleryRunwaySection />
    </div>
  );
}
