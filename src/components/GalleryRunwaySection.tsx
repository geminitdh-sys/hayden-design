import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { WINGS } from "../catalog/runwayChapters";
import { assetUrl } from "../lib/assetUrl";
import "../catalog/runway.css";

const Exhibition = lazy(() => import("../catalog/RunwayExhibition"));
const narrow = "(max-width: 767px), (max-height: 580px)";
export default function GalleryRunwaySection() {
  const root = useRef<HTMLElement>(null);
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(() => !!location.hash && location.hash !== "#home");
  const [mobile, setMobile] = useState(() => matchMedia(narrow).matches);
  const [list, setList] = useState(false);
  const [failed, setFailed] = useState(false);
  const reading = mobile || failed || list;
  useEffect(() => {
    const media = matchMedia(narrow);
    const resize = () => setMobile(media.matches);
    const openHash = () => {
      if (["#projects", ...WINGS.map(w => "#" + w.id)].includes(location.hash)) setMounted(true);
    };
    window.addEventListener("hashchange", openHash);
    media.addEventListener("change", resize);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio > 0) { setMounted(true); observer.disconnect(); }
    }, { threshold: [0, .0001] });
    observer.observe(root.current!);
    return () => { window.removeEventListener("hashchange", openHash); media.removeEventListener("change", resize); observer.disconnect(); };
  }, []);

  const loading = <div className="runway-loading" role="status"><span>{language === "en" ? "Entering the gallery" : "正在进入作品画廊"}</span>
    <a href={assetUrl("projects.html")}>{language === "en" ? "Open the work collection ↗" : "打开作品陈列页 ↗"}</a></div>;
  return <section ref={root} id="projects" className="gallery-runway" data-layout={reading ? "list" : "gallery"} aria-label={language === "en" ? "Selected works and profile" : "作品画廊与个人展厅"}>
    <div className="runway-sticky">
      {mounted ? <Suspense fallback={loading}><Exhibition root={root} reading={reading} mobile={mobile}
        failed={failed} setList={setList} onFailure={() => setFailed(true)} /></Suspense> : loading}
    </div>
    {!reading && WINGS.map(w => <span id={w.id} key={w.id} className="runway-anchor" aria-hidden="true"
      style={{ top: `calc(${w.center * 100}% - ${w.center * 100}svh)` }} />)}
  </section>;
}
