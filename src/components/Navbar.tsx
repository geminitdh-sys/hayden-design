import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "./LanguageSwitcher";
import { assetUrl } from "../lib/assetUrl";
import "./final-sections.css";

export default function Navbar({ page = "home", onProjectsClick }: { page?: "home" | "projects"; onProjectsClick?: () => void }) {
  const { language } = useLanguage();

  const navLinks = [
    { nameEn: "Projects", nameZh: "项目", slugEn: "Projects" },
    { nameEn: "Capabilities", nameZh: "能力", slugEn: "Capabilities" },
    { nameEn: "About", nameZh: "关于", slugEn: "About" },
    { nameEn: "Contact", nameZh: "联系", slugEn: "Contact" },
  ];

  const getSlug = (slugEn: string) => {
    if (slugEn === "Projects") return page === "projects" ? assetUrl("projects.html") : "#projects";
    const hash = slugEn === "Capabilities" ? "#capabilities" : `#${slugEn.toLowerCase().replace(/\s+/g, "-")}`;
    return page === "projects" ? assetUrl(hash) : hash;
  };

  return (
    <nav className="portfolio-nav lab-nav" aria-label={language === "en" ? "Main navigation" : "主导航"}>
      <div className="lab-nav-brand-row">
        <a
          href={page === "projects" ? assetUrl("#home") : "#home"}
          className="lab-nav-brand"
        >
          HAYDEN<span className="nav-brand-mark">+</span>DESIGN
        </a>
        <div className="lab-nav-language-mobile">
          <LanguageSwitcher />
        </div>
      </div>

      <div className="lab-nav-controls">
        <div className="lab-nav-links">
          {navLinks.map((link) => (
            <a
              key={link.slugEn}
              href={getSlug(link.slugEn)}
              aria-current={page === "projects" && link.slugEn === "Projects" ? "page" : undefined}
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                if (page === "projects") {
                  if (link.slugEn === "Projects" && onProjectsClick) { event.preventDefault(); onProjectsClick(); }
                  return;
                }
                const hash = event.currentTarget.hash;
                const target = document.getElementById(hash.slice(1));
                if (!target) return;
                event.preventDefault();
                if (location.hash !== hash) history.pushState(history.state, "", hash);
                const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
                window.scrollTo({top: scrollY + target.getBoundingClientRect().top - margin,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
              }}
            >
              {language === "en" ? link.nameEn : link.nameZh}
            </a>
          ))}
        </div>

        <div className="lab-nav-language-desktop">
          <LanguageSwitcher />
        </div>
      </div>
    </nav>
  );
}
