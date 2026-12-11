import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { assetUrl } from "../lib/assetUrl";
import "../catalog/catalog.css";

const ProjectsGallery = lazy(() => import("../catalog/ProjectsGalleryPage"));

/** Share the museum with its standalone page without loading a second scene above the fold. */
export default function HomeGallerySection() {
  const section = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);
  const { language } = useLanguage();
  const en = language === "en";
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio > 0) { setMounted(true); observer.disconnect(); }
    }, { threshold: [0, .001] });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const loading = <div className="home-gallery-loading" role="status">
    <span>{en ? "ENTERING THE GALLERY" : "正在进入作品画廊"}</span>
    <a href={assetUrl("projects.html")}>{en ? "Open the full gallery ↗" : "打开完整画廊 ↗"}</a>
  </div>;
  return <section id="projects" ref={section} className="home-gallery-section" aria-label={en ? "Selected works gallery" : "精选作品画廊"}>
    {mounted ? <Suspense fallback={loading}><ProjectsGallery embedded /></Suspense> : loading}
  </section>;
}
