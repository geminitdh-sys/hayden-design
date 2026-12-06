/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useLayoutEffect } from "react";
import { MotionConfig } from "motion/react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import ResearchSection from "./components/ResearchSection";
import ProjectsSection from "./components/ProjectsSection";
import CapabilitiesSection from "./components/CapabilitiesSection";
import MethodSection from "./components/MethodSection";
import AboutSection from "./components/AboutSection";
import ContactSection from "./components/ContactSection";
import SystemFooter from "./components/SystemFooter";
import SectionDivider from "./components/SectionDivider";
import { LAB_EASE } from "./lib/labMotion";
import AmbientCursorSpotlight from "./components/AmbientCursorSpotlight";
import TelemetryHud from "./components/TelemetryHud";
import { LanguageProvider } from "./context/LanguageContext";
import ProjectDetail from "./pages/ProjectDetail";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { routerBasename } from "./lib/assetUrl";

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter basename={routerBasename()}>
        <ScrollToRoute />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<ProjectDetail />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

function ScrollToRoute() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    const section = hash ? document.getElementById(hash.slice(1)) : null;
    if (section) {
      section.scrollIntoView({ behavior: "instant", block: "start" });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname, hash]);

  return null;
}

function HomePage() {
  return (
    <div id="sentinel-landing-wrapper" className="lab-home bg-hero-bg min-h-screen relative font-sora selection:bg-primary/30 selection:text-white">
      <AmbientCursorSpotlight />
      <TelemetryHud />
      <Navbar />
      <HeroSection />
      <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: LAB_EASE }}>
        <SectionDivider />
        <ResearchSection />
        <SectionDivider />
        <ProjectsSection />
        <SectionDivider />
        <CapabilitiesSection />
        <SectionDivider />
        <MethodSection />
        <SectionDivider />
        <AboutSection />
        <SectionDivider />
        <ContactSection />
        <SectionDivider />
        <SystemFooter />
      </MotionConfig>
    </div>
  );
}
