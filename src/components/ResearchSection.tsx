import { ArrowUpRight, Crosshair, Route, ScanEye } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";
import AttentionExperiment from "./AttentionExperiment";
import "./research-lab.css";
import { LAB_EASE } from "../lib/labMotion";

const studies = [
  { kind: "fixation", name: "Fixation", zh: "注视", icon: ScanEye, en: "Where attention stays", title: "注意力停留在哪里", textEn: "Move across the field, then hold still. Watch a moment of attention become a measurable duration.", textZh: "在画布上移动，再停留片刻。看一次注意力停留，如何转化为可观察的时长。" },
  { kind: "scanpath", name: "Scanpath", zh: "扫视路径", icon: Route, en: "How information is found", title: "信息如何被找到", textEn: "Visit the five nodes in your own order. Each jump reveals another step in your information search.", textZh: "按自己的顺序经过五个信息节点。每一次跳转，都留下寻找信息的路径。" },
  { kind: "aoi", name: "Areas of interest", zh: "兴趣区", icon: Crosshair, en: "What the task demands", title: "任务真正需要什么", textEn: "Explore three interface regions. Time spent in each area changes its share of attention.", textZh: "探索三个界面区域。停留时间的变化，让不同信息的注意力占比逐渐显现。" },
] as const;

export default function ResearchSection() {
  const { language } = useLanguage();
  const en = language === "en";
  const reduced = useReducedMotion();
  return (
    <section id="research" className="research-section" aria-labelledby="research-title">
      <div className="research-ticker mono-label" aria-label={en ? "Perception plus cognition plus behavior leads to design" : "感知、认知与行为，共同指向设计"}><span>PERCEPTION</span><span aria-hidden="true">+</span><span>COGNITION</span><span aria-hidden="true">+</span><span>BEHAVIOR</span><span aria-hidden="true">→</span><span>DESIGN</span></div>
      <div className="section-width research-inner">
        <div className="research-heading">
          <p className="mono-label">{en ? "THE HUMAN PERSPECTIVE" : "从人的视角出发"}</p>
          <h2 id="research-title">{en ? <>Attention comes<br /><em>before interaction.</em></> : <>先理解注意力，<br /><em>再定义交互。</em></>}</h2>
          <p>{en ? "My practice begins with a question: how do people see, understand, and act in complex environments? Eye-tracking makes these questions measurable." : "在复杂环境里，人如何看见信息、理解信息并作出行动？我用眼动研究与人因方法，为设计建立可观察、可验证的依据。"}</p>
          <Link to="/projects/conning-display">{en ? "Inside the eye-tracking study" : "走进眼动研究项目"}<ArrowUpRight size={17} /></Link>
        </div>
        <div className="research-lab-intro">
          <span className="mono-label"><i aria-hidden="true" />{en ? "03 / ATTENTION EXPERIMENTS" : "03 / 注意力交互实验"}</span>
          <p>{en ? "Move, pause, explore. Follow the attention you give." : "移动、停留、探索，观察注意力留下的痕迹。"}</p>
        </div>
        <div className="attention-experiment-grid">
          {studies.map((study, index) => {
            const Icon = study.icon;
            return (
              <motion.article key={study.kind} className="attention-experiment-card" aria-labelledby={`experiment-title-${study.kind}`}
                initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.45, delay: index * 0.07, ease: LAB_EASE }}>
                <header className="attention-experiment-heading mono-label">
                  <h3 id={`experiment-title-${study.kind}`}><span>0{index + 1}</span> / {en ? study.name : study.zh}</h3>
                  <Icon size={15} aria-hidden="true" />
                </header>
                <AttentionExperiment kind={study.kind} en={en} />
                <div className="attention-experiment-caption">
                  <h4>{en ? study.en : study.title}</h4>
                  <p>{en ? study.textEn : study.textZh}</p>
                </div>
              </motion.article>
            );
          })}
        </div>
        <p className="research-lab-note mono-label">{en ? "POINTER SIMULATION · NOT MEASURED EYE DATA · Auto-play when idle. Use Tab and arrow keys to explore, or tap a node / region." : "指针模拟 · 非真实眼动数据 · 空闲时自动演示；可用 Tab 与方向键探索，或轻触节点 / 区域。"}</p>
      </div>
    </section>
  );
}
