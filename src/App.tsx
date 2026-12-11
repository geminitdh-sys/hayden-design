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
import { LanguageProvider } from "./context/LanguageContext";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { routerBasename } from "./lib/assetUrl";

const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter basename={routerBasename()}>
        <ScrollToRoute />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<Suspense fallback={<main aria-busy="true" className="min-h-screen bg-background" />}><ProjectDetail /></Suspense>} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

function ScrollToRoute() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const hash = window.location.hash;
    const section = hash ? document.getElementById(hash.slice(1)) : null;
    if (section) {
      section.scrollIntoView({ behavior: "instant", block: "start" });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname]);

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
