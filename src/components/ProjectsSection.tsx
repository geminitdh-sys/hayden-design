import { useRef } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Link } from "react-router-dom";
import { projects } from "../data/projects";
import { useLanguage } from "../context/LanguageContext";
import type { ProjectCategory, ShowcaseProject } from "../types/project";
import ConningResearchConsole from "./ConningResearchConsole";
import HaierExperience from "./HaierExperience";
import ArchiveVault from "./ArchiveVault";
import "./flagship-projects.css";
import { LAB_EASE } from "../lib/labMotion";

const showcases = {
  "conning-display": ConningResearchConsole,
  haier: HaierExperience,
};

const categoryLabels: Record<ProjectCategory, { en: string; zh: string }> = {
  ui: { en: "UI & HMI", zh: "界面设计 / UI & HMI" },
  product: { en: "PRODUCT", zh: "产品设计 / PRODUCT" },
  motion: { en: "MOTION", zh: "视频创作 / MOTION" },
  ai: { en: "AI LAB", zh: "AI 应用 / AI LAB" },
};

const insights = {
  "conning-display": {
    en: "In a sea of information, let attention find what matters first.",
    zh: "让高负荷航行中的每一次注视，都更接近关键任务。",
    contextEn: "VISUAL ATTENTION / MARITIME HMI",
    contextZh: "视觉注意力 / 船舶 HMI",
  },
  haier: {
    en: "Bring interaction back to the hand, the senses, and everyday life.",
    zh: "从屏幕上的指令，回到手边的动作与生活的感知。",
    contextEn: "EMBODIED INTERACTION / HAIER",
    contextZh: "具身交互 / 海尔厨电",
  },
};

export default function ProjectsSection() {
  const { language } = useLanguage();
  const en = language === "en";
  const visibleProjects = projects.filter(project => !project.hidden);
  const flagships = visibleProjects.filter(project => project.tier === "flagship");

  return (
    <section id="projects" className="work-section flagship-work-section">
      <header className="flagship-intro section-width">
        <div className="flagship-section-kicker">
          <span><span className="flagship-cross" aria-hidden="true">+</span>{en ? "FEATURED FLAGSHIP" : "旗舰交互终端 / FEATURED FLAGSHIP"}</span>
          <span>{String(flagships.length).padStart(2, "0")} / {en ? "INTERACTIVE CASES" : "交互案例"}</span>
        </div>
        <div className="flagship-intro-copy">
          <h2>{en ? <>Research, made<br /><em>tangible.</em></> : <>让研究，<br /><em>走进真实场景。</em></>}</h2>
          <div>
            <p>{en ? "Two studies in depth. A wider field of experiments. Explore how human factors become interfaces, objects, and experiences." : "两项深度实践，一组持续生长的探索。看人因研究如何转化为界面、产品与真实体验。"}</p>
            <a href="#archive-vault">{en ? "Browse the full archive" : "浏览全维作品档案"}<ArrowDown size={15} aria-hidden="true" /></a>
          </div>
        </div>
      </header>
      <div className="flagship-terminals">
        {flagships.map((project, index) => <FlagshipTerminal key={project.id} project={project} index={index} en={en} />)}
      </div>
      <ArchiveVault projects={visibleProjects} en={en} />
    </section>
  );
}

function FlagshipTerminal({ project, index, en }: { key?: string; project: ShowcaseProject; index: number; en: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 0.45, 1], [20, 0, -12]);
  const borderColor = useTransform(scrollYProgress, [0, 0.4, 1], ["rgba(210,232,163,0.08)", "rgba(210,232,163,0.24)", "rgba(210,232,163,0.08)"]);
  const context = insights[project.slug as keyof typeof insights];
  const title = en ? project.titleEn : project.titleZh;
  const methods = en ? project.methods : project.methodsZh ?? project.methods;
  const path = `/projects/${project.slug}`;
  const Showcase = showcases[project.slug as keyof typeof showcases];
  if (!Showcase || !context) return null;

  return (
    <article id={`project-${project.slug}`} ref={ref} className="flagship-terminal" aria-labelledby={`flagship-title-${project.slug}`}>
      <div className="section-width">
        <motion.header className="flagship-heading" initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6, ease: LAB_EASE }}>
          <div className="flagship-title-group">
            <div className="flagship-meta"><span className="flagship-number">// {String(index + 1).padStart(2, "0")}</span><div className="flagship-categories">{project.categories.map(category => <span key={category}>{en ? categoryLabels[category].en : categoryLabels[category].zh}</span>)}</div></div>
            <h3 id={`flagship-title-${project.slug}`}><Link to={path}>{title}</Link></h3>
            <p className="flagship-context">{en ? context.contextEn : context.contextZh}</p>
          </div>
          <div className="flagship-insight"><p>{en ? context.en : context.zh}</p><Link className="flagship-case-link" to={path}>{en ? "Explore full case" : "进入完整案例"}<ArrowUpRight size={18} aria-hidden="true" /></Link></div>
        </motion.header>
        <motion.div className="flagship-terminal-frame" style={reduced ? undefined : { y, borderColor }}>
          <span className="flagship-terminal-corner flagship-terminal-corner-start" aria-hidden="true" />
          <Showcase en={en} />
          <span className="flagship-terminal-corner flagship-terminal-corner-end" aria-hidden="true" />
        </motion.div>
        <div className="flagship-footnote">
          <div className="flagship-methods">{methods.map(method => <span key={method}>{method}</span>)}</div>
          <span>{en ? "EXPLORE THE INTERACTIVE PROTOTYPE" : "可直接操作的交互原型"}<span aria-hidden="true">↗</span></span>
        </div>
      </div>
    </article>
  );
}
