import { useRef, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Link } from "react-router-dom";
import { projects } from "../data/projects";
import { useLanguage } from "../context/LanguageContext";
import ConningResearchConsole from "./ConningResearchConsole";
import HaierExperience from "./HaierExperience";
import PawMindExperience from "./PawMindExperience";
import CtcDeviceExperience from "./CtcDeviceExperience";

const showcases = {
  "conning-display": ConningResearchConsole,
  haier: HaierExperience,
  pawmind: PawMindExperience,
  "ctc-device": CtcDeviceExperience,
};

const contexts = {
  "conning-display": { en: "HUMAN FACTORS / MARITIME HMI", zh: "人因研究 / 船舶 HMI", accent: "#287c75" },
  haier: { en: "EMBODIED INTERACTION / HAIER", zh: "具身交互 / 海尔", accent: "#e68e58" },
  pawmind: { en: "AI EXPERIENCE / UI & UX", zh: "AI 体验 / UI & UX", accent: "#a16a09" },
  "ctc-device": { en: "MEDICAL EQUIPMENT / PRODUCT", zh: "医疗设备 / 产品设计", accent: "#247a91" },
};

export default function ProjectsSection() {
  const { language } = useLanguage();
  const en = language === "en";
  return (
    <section id="projects" className="work-section">
      <header className="work-intro section-width">
        <div className="mono-label"><span className="index-cross">+</span> SELECTED WORK / 01 - 04</div>
        <h2>{en ? <>Research, made <em>tangible.</em></> : <>让研究，<em>走进真实场景。</em></>}</h2>
        <p>{en ? "Four perspectives on the relationship between people, products, and intelligent systems." : "四个项目，探索人与产品、界面及智能系统的关系。"}</p>
      </header>
      {projects.filter(project => !project.hidden).map(project => <ProjectShowcase key={project.id} project={project} en={en} />)}
    </section>
  );
}

function ProjectShowcase({ project, en }: { key?: string; project: typeof projects[number]; en: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 0.45, 1], [50, 0, -25]);
  const scale = useTransform(scrollYProgress, [0, 0.45, 1], [0.94, 1, 1]);
  const context = contexts[project.slug as keyof typeof contexts];
  const title = en ? project.titleEn : project.titleZh;
  const methods = en ? project.methods : project.methodsZh ?? project.methods;
  const path = `/projects/${project.slug}`;
  const Showcase = showcases[project.slug as keyof typeof showcases];

  return (
    <article id={`project-${project.slug}`} ref={ref} className={`work-chapter work-${project.slug}`} style={{ "--work-accent": context.accent } as CSSProperties}>
      <div className="section-width">
        <div className="work-chapter-top mono-label"><span>{project.number} / {en ? context.en : context.zh}</span><span>2026</span></div>
        <div className="work-heading">
          <motion.h3 initial={reduced ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.65 }}>
            <Link to={path}>{title}<ArrowUpRight aria-hidden="true" /></Link>
          </motion.h3>
          <p>{en ? project.descriptionEn : project.descriptionZh}</p>
        </div>
        <motion.div className="work-artwork" style={reduced ? undefined : { y, scale }}>
          {Showcase && <Showcase en={en} />}
        </motion.div>
        <div className="work-footnote">
          <div className="work-methods">{methods.map(method => <span key={method}>{method}</span>)}</div>
          <Link to={path}>{en ? "Explore case study" : "查看完整项目"}<ArrowUpRight size={17} /></Link>
        </div>
      </div>
    </article>
  );
}
