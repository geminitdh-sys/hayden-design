import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "./LanguageSwitcher";
import "./final-sections.css";

export default function Navbar() {
  const { language } = useLanguage();

  const navLinks = [
    { nameEn: "Research", nameZh: "人因研究", slugEn: "Research" },
    { nameEn: "Projects", nameZh: "项目", slugEn: "Projects" },
    { nameEn: "Capabilities", nameZh: "能力", slugEn: "Capabilities" },
    { nameEn: "Process", nameZh: "流程", slugEn: "Process" },
    { nameEn: "About", nameZh: "关于", slugEn: "About" },
    { nameEn: "Contact", nameZh: "联系", slugEn: "Contact" },
  ];

  const getSlug = (slugEn: string) => {
    if (slugEn === "Capabilities") return "#capabilities";
    if (slugEn === "Process") return "#method";
    return `#${slugEn.toLowerCase().replace(/\s+/g, "-")}`;
  };

  return (
    <nav className="portfolio-nav lab-nav" aria-label={language === "en" ? "Main navigation" : "主导航"}>
      <div className="lab-nav-brand-row">
        <a
          href="#home"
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
